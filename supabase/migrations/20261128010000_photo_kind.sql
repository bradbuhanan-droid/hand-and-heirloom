-- Artisans show two kinds of photos:
--   process  — workmanship: hands at the bench, the craft in progress
--   finished — the finished piece
-- Profiles lead with workmanship.

alter table public.provider_photos
  add column kind text not null default 'finished'
  check (kind in ('process', 'finished'));

create index on public.provider_photos (provider_id, kind, position);

-- Owners can move a photo between the two sets.
grant update (kind) on public.provider_photos to authenticated;
