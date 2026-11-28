-- =====================================================================
-- Hand & Heirloom Co. — marketplace schema and privacy rules
--
-- Privacy model
--   * Providers: a public profile is visible only after the provider
--     publishes it AND an admin approves the studio. Contact details live
--     in a separate private table and are shown publicly only for the
--     fields the provider switches on (show_phone / show_email / show_website).
--   * Clients: a provider sees a client's request (piece, photos, general
--     area) only after being introduced to it, and never sees the client's
--     name, contact details or address until the client moves forward and
--     the deposit is paid (commission status 'active'). Cancelling removes it.
--   * Money: payments are created and confirmed only by the server
--     (Stripe webhook, service role). The platform fee is taken by Stripe
--     at payment time.
--
-- Every table has Row Level Security on and starts from "nobody sees
-- anything"; each policy below opens one specific door.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Settings (one row). Fee is in basis points: 1500 = 15%.
-- ---------------------------------------------------------------------
create table public.platform_settings (
  id           boolean primary key default true check (id),
  fee_bps      integer not null default 1500 check (fee_bps between 0 and 5000),
  fee_payer    text    not null default 'provider' check (fee_payer in ('provider', 'client')),
  deposit_bps  integer not null default 5000 check (deposit_bps between 1000 and 10000),
  currency     text    not null default 'usd'
);
insert into public.platform_settings default values;

-- ---------------------------------------------------------------------
-- Accounts and roles. Roles are assigned by the signup trigger; nobody
-- can make themselves an admin from the website.
-- ---------------------------------------------------------------------
create table public.accounts (
  id         uuid primary key references auth.users (id) on delete cascade,
  role       text not null check (role in ('client', 'provider', 'admin')),
  created_at timestamptz not null default now()
);

create table public.providers (
  id           uuid primary key default gen_random_uuid(),
  owner_id     uuid not null unique references auth.users (id) on delete cascade,
  display_name text not null default '' check (length(display_name) <= 80),
  studio       text not null default '' check (length(studio) <= 120),
  city         text not null default '' check (length(city) <= 80),
  metro        text check (length(metro) <= 10),
  lat          numeric(5, 2),            -- city-level only (~1 km), never the street
  lng          numeric(5, 2),
  bio          text not null default '' check (length(bio) <= 2000),
  specialties  text[] not null default '{}',
  since        smallint check (since between 1940 and 2100),
  lead_weeks   smallint check (lead_weeks between 1 and 104),
  pieces       integer check (pieces between 0 and 100000),
  show_phone   boolean not null default false,
  show_email   boolean not null default false,
  show_website boolean not null default false,
  published    boolean not null default false,   -- provider's choice
  approved     boolean not null default false,   -- admin's choice, after the studio visit
  created_at   timestamptz not null default now()
);

create table public.provider_private (
  provider_id       uuid primary key references public.providers (id) on delete cascade,
  legal_name        text check (length(legal_name) <= 160),
  phone             text check (length(phone) <= 40),
  email             text check (length(email) <= 254),
  website           text check (website ~* '^https://' and length(website) <= 300),
  street_address    text check (length(street_address) <= 200),
  postal_code       text check (length(postal_code) <= 20),
  stripe_account_id text,                        -- written by the server only
  payouts_enabled   boolean not null default false
);

create table public.provider_photos (
  id          uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.providers (id) on delete cascade,
  path        text not null,                     -- '<provider_id>/<file>' in the 'portfolio' bucket
  caption     text not null default '' check (length(caption) <= 200),
  position    smallint not null default 0,
  created_at  timestamptz not null default now(),
  check (split_part(path, '/', 1) = provider_id::text)
);

create table public.clients (
  id             uuid primary key references auth.users (id) on delete cascade,
  full_name      text check (length(full_name) <= 160),
  email          text check (length(email) <= 254),
  phone          text check (length(phone) <= 40),
  street_address text check (length(street_address) <= 200),
  city           text check (length(city) <= 80),
  postal_code    text check (length(postal_code) <= 20)
);

-- A client's request. Deliberately holds no name, contact or address:
-- that stays in public.clients until the client moves forward.
create table public.requests (
  id          uuid primary key default gen_random_uuid(),
  client_id   uuid not null default auth.uid() references public.clients (id) on delete cascade,
  piece_type  text not null check (length(piece_type) between 1 and 80),
  description text not null default '' check (length(description) <= 3000),
  area_label  text not null default '' check (length(area_label) <= 80),  -- e.g. "Charleston area"
  status      text not null default 'open' check (status in ('open', 'closed')),
  created_at  timestamptz not null default now()
);

create table public.request_photos (
  id         uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.requests (id) on delete cascade,
  path       text not null,                      -- '<request_id>/<file>' in the private 'request-photos' bucket
  created_at timestamptz not null default now(),
  check (split_part(path, '/', 1) = request_id::text)
);

create table public.introductions (
  request_id  uuid not null references public.requests (id) on delete cascade,
  provider_id uuid not null references public.providers (id) on delete cascade,
  created_by  uuid default auth.uid(),
  created_at  timestamptz not null default now(),
  primary key (request_id, provider_id)
);

create table public.messages (
  id          uuid primary key default gen_random_uuid(),
  request_id  uuid not null,
  provider_id uuid not null,
  sender_id   uuid not null default auth.uid(),
  body        text not null check (length(body) between 1 and 4000),
  created_at  timestamptz not null default now(),
  foreign key (request_id, provider_id) references public.introductions on delete cascade
);

create table public.commissions (
  id            uuid primary key default gen_random_uuid(),
  request_id    uuid not null,
  provider_id   uuid not null,
  client_id     uuid not null references public.clients (id) on delete cascade,
  description   text not null check (length(description) between 1 and 3000),
  quote_cents   integer not null check (quote_cents between 1000 and 100000000),
  deposit_cents integer not null check (deposit_cents > 0),
  currency      text not null default 'usd',
  fee_bps       integer not null,                -- fee locked in when the quote is made
  fee_payer     text not null check (fee_payer in ('provider', 'client')),
  status        text not null default 'proposed'
                check (status in ('proposed', 'awaiting_deposit', 'active', 'delivered', 'cancelled')),
  created_at    timestamptz not null default now(),
  activated_at  timestamptz,
  delivered_at  timestamptz,
  foreign key (request_id, provider_id) references public.introductions
);

create table public.payments (
  id                      uuid primary key default gen_random_uuid(),
  commission_id           uuid not null references public.commissions (id) on delete cascade,
  kind                    text not null check (kind in ('deposit', 'balance', 'freight')),
  amount_cents            integer not null,      -- the work being paid for
  platform_fee_cents      integer not null,      -- what Hand & Heirloom Co. keeps
  client_total_cents      integer not null,      -- what the client is charged
  stripe_checkout_session text unique,
  stripe_payment_intent   text,
  status                  text not null default 'pending'
                          check (status in ('pending', 'paid', 'refunded', 'failed')),
  created_at              timestamptz not null default now(),
  paid_at                 timestamptz
);

create table public.reviews (
  id            uuid primary key default gen_random_uuid(),
  commission_id uuid not null unique references public.commissions (id) on delete cascade,
  provider_id   uuid not null references public.providers (id) on delete cascade,
  client_id     uuid not null references public.clients (id) on delete cascade,
  rating        smallint not null check (rating between 1 and 5),
  body          text not null check (length(body) between 1 and 1500),
  author_display text not null,                  -- "Eleanor V." — never the full name
  piece_label   text not null default '',
  created_at    timestamptz not null default now()
);

create index on public.provider_photos (provider_id, position);
create index on public.requests (client_id);
create index on public.introductions (provider_id);
create index on public.messages (request_id, provider_id, created_at);
create index on public.commissions (client_id);
create index on public.commissions (provider_id);
create index on public.payments (commission_id);
create index on public.reviews (provider_id);

-- ---------------------------------------------------------------------
-- Helper checks. SECURITY DEFINER so policies can ask "is this user
-- connected to that row?" without tripping over each other's RLS.
-- ---------------------------------------------------------------------
create function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from accounts where id = auth.uid() and role = 'admin')
$$;

create function public.owns_provider(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from providers where id = p and owner_id = auth.uid())
$$;

create function public.my_provider_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from providers where owner_id = auth.uid()
$$;

create function public.provider_is_public(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from providers where id = p and published and approved)
$$;

create function public.owns_request(r uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from requests where id = r and client_id = auth.uid())
$$;

create function public.is_introduced_to(r uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from introductions i join providers p on p.id = i.provider_id
    where i.request_id = r and p.owner_id = auth.uid())
$$;

create function public.can_view_request(r uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select public.owns_request(r) or public.is_introduced_to(r) or public.is_admin()
$$;

-- The one door to a client's identity: an active or delivered commission.
create function public.is_engaged_provider_of(c uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from commissions m join providers p on p.id = m.provider_id
    where m.client_id = c and p.owner_id = auth.uid() and m.status in ('active', 'delivered'))
$$;

create function public.is_party_to_commission(m uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from commissions c join providers p on p.id = c.provider_id
    where c.id = m and (c.client_id = auth.uid() or p.owner_id = auth.uid()))
$$;

-- ---------------------------------------------------------------------
-- New users: role comes from signup metadata, but only 'client' or
-- 'provider' — anything else (including 'admin') becomes 'client'.
-- ---------------------------------------------------------------------
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r text := coalesce(new.raw_user_meta_data ->> 'role', 'client');
  pid uuid;
begin
  if r not in ('client', 'provider') then r := 'client'; end if;
  insert into accounts (id, role) values (new.id, r);
  if r = 'provider' then
    insert into providers (owner_id, display_name)
      values (new.id, left(coalesce(new.raw_user_meta_data ->> 'name', ''), 80))
      returning id into pid;
    insert into provider_private (provider_id, email) values (pid, new.email);
  else
    insert into clients (id, full_name, email)
      values (new.id, left(new.raw_user_meta_data ->> 'name', 160), new.email);
  end if;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------
-- Public view of providers: only published + approved studios, and only
-- the contact fields each provider has chosen to share.
-- ---------------------------------------------------------------------
create view public.public_providers with (security_barrier) as
select
  p.id, p.display_name, p.studio, p.city, p.metro, p.lat, p.lng, p.bio,
  p.specialties, p.since, p.lead_weeks, p.pieces,
  case when p.show_phone   then pp.phone   end as phone,
  case when p.show_email   then pp.email   end as email,
  case when p.show_website then pp.website end as website,
  (select count(*)::int from reviews r where r.provider_id = p.id) as review_count,
  (select round(avg(r.rating)::numeric, 2) from reviews r where r.provider_id = p.id) as rating
from providers p
left join provider_private pp on pp.provider_id = p.id
where p.published and p.approved;

-- ---------------------------------------------------------------------
-- Workflow functions. Commissions and reviews are only ever changed
-- through these, so the rules can't be skipped by editing rows directly.
-- ---------------------------------------------------------------------

-- Client asks a specific (public) provider to look at their request.
create function public.introduce_provider(p_request uuid, p_provider uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not (owns_request(p_request) or is_admin()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if not provider_is_public(p_provider) and not is_admin() then
    raise exception 'provider is not available' using errcode = '42501';
  end if;
  insert into introductions (request_id, provider_id) values (p_request, p_provider)
    on conflict do nothing;
end $$;

-- Provider quotes on a request they were introduced to.
create function public.propose_commission(p_request uuid, p_description text, p_quote_cents integer)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  pid uuid := my_provider_id();
  s platform_settings;
  cid uuid;
  new_id uuid;
begin
  if pid is null or not exists (select 1 from introductions where request_id = p_request and provider_id = pid) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if not exists (select 1 from providers where id = pid and approved) then
    raise exception 'studio not yet approved' using errcode = '42501';
  end if;
  select client_id into cid from requests where id = p_request and status = 'open';
  if cid is null then raise exception 'request is closed'; end if;
  select * into s from platform_settings;
  insert into commissions (request_id, provider_id, client_id, description, quote_cents,
                           deposit_cents, currency, fee_bps, fee_payer)
  values (p_request, pid, cid, p_description, p_quote_cents,
          greatest(100, (p_quote_cents::bigint * s.deposit_bps / 10000)::int),
          s.currency, s.fee_bps, s.fee_payer)
  returning id into new_id;
  return new_id;
end $$;

-- Either side can withdraw before the deposit is paid. After that,
-- cancellation (and any refund) goes through an admin.
create function public.cancel_commission(p_commission uuid) returns void
language plpgsql security definer set search_path = public as $$
declare c commissions;
begin
  select * into c from commissions where id = p_commission for update;
  if c.id is null or not (is_party_to_commission(p_commission) or is_admin()) then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if c.status not in ('proposed', 'awaiting_deposit') and not is_admin() then
    raise exception 'paid commissions are cancelled through the concierge';
  end if;
  update commissions set status = 'cancelled' where id = p_commission;
end $$;

create function public.mark_delivered(p_commission uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update commissions set status = 'delivered', delivered_at = now()
  where id = p_commission and status = 'active' and provider_id = my_provider_id();
  if not found then raise exception 'not allowed' using errcode = '42501'; end if;
end $$;

-- Only the client of a delivered commission can review it, once.
create function public.leave_review(p_commission uuid, p_rating smallint, p_body text) returns void
language plpgsql security definer set search_path = public as $$
declare
  c commissions;
  nm text;
  piece text;
begin
  select * into c from commissions where id = p_commission and client_id = auth.uid() and status = 'delivered';
  if c.id is null then raise exception 'not allowed' using errcode = '42501'; end if;
  select coalesce(nullif(trim(full_name), ''), 'Client') into nm from clients where id = c.client_id;
  -- "Eleanor Vance" -> "Eleanor V."
  nm := split_part(nm, ' ', 1) || coalesce(' ' || nullif(left(split_part(nm, ' ', 2), 1), '') || '.', '');
  select piece_type into piece from requests where id = c.request_id;
  insert into reviews (commission_id, provider_id, client_id, rating, body, author_display, piece_label)
  values (c.id, c.provider_id, c.client_id, p_rating, p_body, nm, coalesce(piece, ''));
end $$;

-- Contact details of the provider, for their own engaged client.
create function public.provider_contact_for(p_commission uuid)
returns table (studio text, phone text, email text)
language sql stable security definer set search_path = public as $$
  select p.studio, pp.phone, pp.email
  from commissions c
  join providers p on p.id = c.provider_id
  join provider_private pp on pp.provider_id = p.id
  where c.id = p_commission and c.client_id = auth.uid() and c.status in ('active', 'delivered')
$$;

-- What to charge for a payment, and the platform's share. Used only by the
-- server's checkout function (service role), never callable from a browser.
--   fee_payer = 'provider': client pays the amount; the fee comes out of it.
--   fee_payer = 'client':   client pays amount + fee as a service charge.
create function public.checkout_amounts(p_commission uuid, p_kind text)
returns table (amount_cents integer, platform_fee_cents integer, client_total_cents integer)
language sql stable security definer set search_path = public as $$
  select x.a, y.f, case when c.fee_payer = 'client' then x.a + y.f else x.a end
  from commissions c
  cross join lateral (select case p_kind
                               when 'deposit' then c.deposit_cents
                               when 'balance' then c.quote_cents - c.deposit_cents
                             end as a) x
  cross join lateral (select round(x.a::numeric * c.fee_bps / 10000)::integer as f) y
  where c.id = p_commission and x.a > 0
$$;

create function public.admin_set_provider_approved(p_provider uuid, p_approved boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not allowed' using errcode = '42501'; end if;
  update providers set approved = p_approved where id = p_provider;
end $$;

-- ---------------------------------------------------------------------
-- Privileges: start from nothing, then grant exactly what's needed.
-- ---------------------------------------------------------------------
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all sequences in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

-- helper checks are needed by policies for every caller
grant execute on function
  public.is_admin(), public.owns_provider(uuid), public.my_provider_id(),
  public.provider_is_public(uuid), public.owns_request(uuid), public.is_introduced_to(uuid),
  public.can_view_request(uuid), public.is_engaged_provider_of(uuid),
  public.is_party_to_commission(uuid)
to anon, authenticated;

grant execute on function
  public.introduce_provider(uuid, uuid), public.propose_commission(uuid, text, integer),
  public.cancel_commission(uuid), public.mark_delivered(uuid),
  public.leave_review(uuid, smallint, text), public.provider_contact_for(uuid),
  public.admin_set_provider_approved(uuid, boolean)
to authenticated;

-- server only
revoke execute on function public.checkout_amounts(uuid, text) from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

grant select on public.public_providers  to anon, authenticated;
grant select on public.platform_settings to anon, authenticated;

grant select on public.accounts to authenticated;

grant select on public.providers to authenticated;
grant update (display_name, studio, city, metro, lat, lng, bio, specialties, since, lead_weeks,
              pieces, show_phone, show_email, show_website, published)
  on public.providers to authenticated;

grant select on public.provider_private to authenticated;
grant update (legal_name, phone, email, website, street_address, postal_code)
  on public.provider_private to authenticated;

grant select, insert, delete on public.provider_photos to anon, authenticated;
revoke insert, delete on public.provider_photos from anon;
grant update (caption, position) on public.provider_photos to authenticated;

grant select on public.clients to authenticated;
grant update (full_name, phone, street_address, city, postal_code) on public.clients to authenticated;

grant select, insert on public.requests to authenticated;
grant update (status) on public.requests to authenticated;

grant select, insert, delete on public.request_photos to authenticated;
grant select on public.introductions to authenticated;
grant delete on public.introductions to authenticated;
grant select, insert on public.messages to authenticated;
grant select on public.commissions to authenticated;
grant select on public.payments to authenticated;

-- reviews: the public sees the review, never which client wrote it
grant select (id, provider_id, rating, body, author_display, piece_label, created_at)
  on public.reviews to anon, authenticated;
-- signed-in users can tell which commission a review belongs to (so a client
-- knows they've already reviewed); commission IDs reveal nothing on their own
grant select (commission_id) on public.reviews to authenticated;

-- ---------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------
alter table public.platform_settings enable row level security;
alter table public.accounts          enable row level security;
alter table public.providers         enable row level security;
alter table public.provider_private  enable row level security;
alter table public.provider_photos   enable row level security;
alter table public.clients           enable row level security;
alter table public.requests          enable row level security;
alter table public.request_photos    enable row level security;
alter table public.introductions     enable row level security;
alter table public.messages          enable row level security;
alter table public.commissions       enable row level security;
alter table public.payments          enable row level security;
alter table public.reviews           enable row level security;

create policy "settings are public" on public.platform_settings for select using (true);

create policy "see own account" on public.accounts for select
  using (id = auth.uid() or is_admin());

-- providers: full row only for the owner and admins (public uses the view)
create policy "owner or admin reads provider" on public.providers for select
  using (owner_id = auth.uid() or is_admin());
create policy "owner edits provider" on public.providers for update
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "owner or admin reads private details" on public.provider_private for select
  using (owns_provider(provider_id) or is_admin());
create policy "owner edits private details" on public.provider_private for update
  using (owns_provider(provider_id)) with check (owns_provider(provider_id));

create policy "photos of public studios, or your own" on public.provider_photos for select
  using (provider_is_public(provider_id) or owns_provider(provider_id) or is_admin());
create policy "owner adds photos" on public.provider_photos for insert
  with check (owns_provider(provider_id));
create policy "owner edits photos" on public.provider_photos for update
  using (owns_provider(provider_id)) with check (owns_provider(provider_id));
create policy "owner removes photos" on public.provider_photos for delete
  using (owns_provider(provider_id));

-- clients: self, admin, or the provider of an active/delivered commission
create policy "client identity is private" on public.clients for select
  using (id = auth.uid() or is_admin() or is_engaged_provider_of(id));
create policy "client edits self" on public.clients for update
  using (id = auth.uid()) with check (id = auth.uid());

create policy "request visible to owner, introduced providers, admin" on public.requests for select
  using (client_id = auth.uid() or is_introduced_to(id) or is_admin());
create policy "clients create their own requests" on public.requests for insert
  with check (client_id = auth.uid()
              and exists (select 1 from accounts where id = auth.uid() and role = 'client'));
create policy "client closes own request" on public.requests for update
  using (client_id = auth.uid()) with check (client_id = auth.uid() and status = 'closed');

create policy "request photos follow the request" on public.request_photos for select
  using (can_view_request(request_id));
create policy "client adds request photos" on public.request_photos for insert
  with check (owns_request(request_id));
create policy "client removes request photos" on public.request_photos for delete
  using (owns_request(request_id));

create policy "introductions visible to both sides" on public.introductions for select
  using (owns_request(request_id) or owns_provider(provider_id) or is_admin());
create policy "client or admin removes introduction" on public.introductions for delete
  using (owns_request(request_id) or is_admin());

create policy "messages visible to the two parties" on public.messages for select
  using (owns_request(request_id) or owns_provider(provider_id) or is_admin());
create policy "parties send messages" on public.messages for insert
  with check (sender_id = auth.uid() and (owns_request(request_id) or owns_provider(provider_id)));

create policy "commission visible to its parties" on public.commissions for select
  using (is_party_to_commission(id) or is_admin());

create policy "payments visible to the commission's parties" on public.payments for select
  using (is_party_to_commission(commission_id) or is_admin());

create policy "reviews of public studios are public" on public.reviews for select
  using (provider_is_public(provider_id) or owns_provider(provider_id) or client_id = auth.uid() or is_admin());

-- ---------------------------------------------------------------------
-- File storage
--   portfolio       public bucket: anyone can view a file by its URL
--                   (paths contain random IDs); only the owner can upload.
--   request-photos  private bucket: only the request's client, introduced
--                   providers and admins can open a file.
-- ---------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('portfolio',      'portfolio',      true,  10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('request-photos', 'request-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create function public.folder_uuid(name text) returns uuid
language plpgsql immutable as $$
begin
  return split_part(name, '/', 1)::uuid;
exception when others then
  return null;
end $$;
grant execute on function public.folder_uuid(text) to anon, authenticated;

create policy "portfolio: owner uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio' and public.owns_provider(public.folder_uuid(name)));
create policy "portfolio: owner deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'portfolio' and public.owns_provider(public.folder_uuid(name)));
create policy "request photos: parties read" on storage.objects for select to authenticated
  using (bucket_id = 'request-photos' and public.can_view_request(public.folder_uuid(name)));
create policy "request photos: client uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'request-photos' and public.owns_request(public.folder_uuid(name)));
create policy "request photos: client deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'request-photos' and public.owns_request(public.folder_uuid(name)));
