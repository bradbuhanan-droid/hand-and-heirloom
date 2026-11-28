"""
Privacy and payment-rule tests for the Hand & Heirloom Co. database.

Runs the real migration against a throwaway local PostgreSQL, then acts as
each kind of user (visitor, client, provider, admin, server) and checks
exactly what each one can and cannot see or change.

    python3 -m venv .venv && .venv/bin/pip install pgserver psycopg2-binary
    .venv/bin/python supabase/tests/privacy_test.py
"""
import json
import pathlib
import sys
import tempfile
import uuid

import pgserver
import psycopg2
import psycopg2.errors

ROOT = pathlib.Path(__file__).resolve().parents[1]
STUB = ROOT / "tests" / "supabase_stub.sql"
MIGRATIONS = sorted((ROOT / "migrations").glob("*.sql"))

passed, failed = 0, []


def check(name, ok, detail=""):
    global passed
    if ok:
        passed += 1
        print(f"  ok    {name}")
    else:
        failed.append(name)
        print(f"  FAIL  {name}  {detail}")


class DB:
    def __init__(self, uri):
        self.conn = psycopg2.connect(uri)
        self.conn.autocommit = True

    def run(self, sql, params=None, as_user=None, role=None):
        """Run one statement as a given user. Returns rows (or None)."""
        cur = self.conn.cursor()
        cur.execute("begin")
        try:
            if as_user is not None or role is not None:
                r = role or ("authenticated" if as_user else "anon")
                claims = json.dumps({"sub": str(as_user)}) if as_user else ""
                cur.execute("select set_config('request.jwt.claims', %s, true)", (claims,))
                cur.execute(f"set local role {r}")
            cur.execute(sql, params)
            rows = cur.fetchall() if cur.description else None
            cur.execute("commit")
            return rows
        except Exception:
            cur.execute("rollback")
            raise

    def denied(self, sql, params=None, **who):
        """True if the statement is refused (permission error or explicit exception)."""
        try:
            self.run(sql, params, **who)
            return False
        except (psycopg2.errors.InsufficientPrivilege, psycopg2.errors.RaiseException):
            return True


def new_user(db, email, role, name):
    uid = uuid.uuid4()
    db.run("insert into auth.users (id, email, raw_user_meta_data) values (%s, %s, %s)",
           (str(uid), email, json.dumps({"role": role, "name": name})))
    return str(uid)


def main():
    tmp = tempfile.mkdtemp(prefix="hh-pg-")
    server = pgserver.get_server(tmp, cleanup_mode="stop")
    db = DB(server.get_uri())
    db.run(STUB.read_text())
    for m in MIGRATIONS:
        db.run(m.read_text())
    db.run("grant all on all tables in schema public to service_role")

    # ---------- people ----------
    admin = new_user(db, "admin@example.test", "client", "Ada Admin")
    db.run("update accounts set role = 'admin' where id = %s", (admin,))
    p1 = new_user(db, "lucien@example.test", "provider", "Lucien Moreau")
    p2 = new_user(db, "adaeze@example.test", "provider", "Adaeze Okafor")
    p3 = new_user(db, "draft@example.test", "provider", "Unpublished Studio")
    p4 = new_user(db, "unvetted@example.test", "provider", "Unvetted Studio")
    c1 = new_user(db, "eleanor@example.test", "client", "Eleanor Vance")
    c2 = new_user(db, "marcus@example.test", "client", "Marcus Tate")
    sneaky = new_user(db, "sneaky@example.test", "admin", "Sneaky")

    pid = {u: db.run("select id from providers where owner_id = %s", (u,))[0][0] for u in (p1, p2, p3, p4)}
    P1, P2, P3, P4 = (str(pid[u]) for u in (p1, p2, p3, p4))

    # providers fill in profiles and choose what to share
    db.run("update providers set studio='Atelier Moreau', city='Charleston, SC', published=true, show_phone=true where owner_id = %s", (p1,), as_user=p1)
    db.run("update provider_private set phone='843-555-0101', legal_name='Lucien A. Moreau', street_address='12 Queen St' where provider_id = %s", (P1,), as_user=p1)
    db.run("update providers set studio='Okafor & Daughters', published=true where owner_id = %s", (p2,), as_user=p2)
    db.run("update provider_private set phone='718-555-0199' where provider_id = %s", (P2,), as_user=p2)
    db.run("update providers set studio='Draft Studio' where owner_id = %s", (p3,), as_user=p3)
    db.run("update providers set studio='Unvetted', published=true where owner_id = %s", (p4,), as_user=p4)
    for p in (P1, P2, P3):
        db.run("select admin_set_provider_approved(%s, true)", (p,), as_user=admin)

    print("\nRoles")
    check("signing up as 'admin' from the website gives a client account",
          db.run("select role from accounts where id = %s", (sneaky,))[0][0] == "client")
    check("a provider cannot approve their own studio",
          db.denied("select admin_set_provider_approved(%s, true)", (P4,), as_user=p4))
    check("a provider cannot set 'approved' directly",
          db.denied("update providers set approved = true where id = %s", (P4,), as_user=p4))

    print("\nProvider privacy")
    public = db.run("select id::text, studio, phone, email from public_providers order by studio", as_user=None, role="anon")
    ids = {r[0] for r in public}
    check("visitors see only published AND approved studios", ids == {P1, P2}, ids)
    lucien = next(r for r in public if r[0] == P1)
    check("a shared phone number is public", lucien[2] == "843-555-0101", lucien)
    check("an unshared email stays hidden", lucien[3] is None, lucien)
    adaeze = next(r for r in public if r[0] == P2)
    check("an unshared phone number stays hidden", adaeze[2] is None, adaeze)
    check("visitors cannot read the providers table directly",
          db.denied("select * from providers", role="anon"))
    check("visitors cannot read private provider details",
          db.denied("select * from provider_private", role="anon"))
    check("a provider cannot read another provider's private details",
          db.run("select count(*) from provider_private where provider_id = %s", (P2,), as_user=p1)[0][0] == 0)
    check("a provider can read their own private details",
          db.run("select legal_name from provider_private where provider_id = %s", (P1,), as_user=p1)[0][0] == "Lucien A. Moreau")
    check("a client cannot read provider private details",
          db.run("select count(*) from provider_private", as_user=c1)[0][0] == 0)
    db.run("update providers set bio = 'hacked' where id = %s", (P2,), as_user=p1)
    check("a provider cannot edit another provider's profile",
          db.run("select bio from providers where id = %s", (P2,))[0][0] != "hacked")
    check("a provider cannot change their own Stripe account",
          db.denied("update provider_private set stripe_account_id = 'acct_x' where provider_id = %s", (P1,), as_user=p1))

    print("\nClient privacy")
    r1 = str(db.run("insert into requests (piece_type, description, area_label) values ('Wingback', 'My father''s chair', 'Charleston area') returning id", as_user=c1)[0][0])
    db.run("insert into request_photos (request_id, path) values (%s, %s)", (r1, f"{r1}/chair.jpg"), as_user=c1)
    db.run("insert into storage.objects (bucket_id, name) values ('request-photos', %s)", (f"{r1}/chair.jpg",), as_user=c1)
    check("a provider cannot create a request",
          db.denied("insert into requests (piece_type) values ('x')", as_user=p1))
    check("another client cannot see the request",
          db.run("select count(*) from requests where id = %s", (r1,), as_user=c2)[0][0] == 0)
    check("a provider cannot see a request before being introduced",
          db.run("select count(*) from requests where id = %s", (r1,), as_user=p1)[0][0] == 0)
    check("visitors cannot see any requests",
          db.denied("select * from requests", role="anon"))
    check("a client cannot be introduced to an unpublished studio",
          db.denied("select introduce_provider(%s, %s)", (r1, P3), as_user=c1))
    check("a client cannot be introduced to an unapproved studio",
          db.denied("select introduce_provider(%s, %s)", (r1, P4), as_user=c1))
    check("a client cannot add introductions to someone else's request",
          db.denied("select introduce_provider(%s, %s)", (r1, P2), as_user=c2))

    db.run("select introduce_provider(%s, %s)", (r1, P1), as_user=c1)
    check("the introduced provider can see the request",
          db.run("select piece_type from requests where id = %s", (r1,), as_user=p1)[0][0] == "Wingback")
    check("the introduced provider can open the request's photos",
          db.run("select count(*) from storage.objects where bucket_id='request-photos'", as_user=p1)[0][0] == 1)
    check("a provider who was not introduced cannot see the request",
          db.run("select count(*) from requests where id = %s", (r1,), as_user=p2)[0][0] == 0)
    check("a provider who was not introduced cannot open its photos",
          db.run("select count(*) from storage.objects where bucket_id='request-photos'", as_user=p2)[0][0] == 0)
    check("the introduced provider still cannot see the client's identity",
          db.run("select count(*) from clients where id = %s", (c1,), as_user=p1)[0][0] == 0)

    db.run("insert into messages (request_id, provider_id, body) values (%s, %s, 'Is the frame original?')", (r1, P1), as_user=p1)
    check("both sides can read their messages",
          db.run("select count(*) from messages", as_user=c1)[0][0] == 1)
    check("an outsider cannot read the messages",
          db.run("select count(*) from messages", as_user=p2)[0][0] == 0)
    check("an outsider cannot post into the conversation",
          db.denied("insert into messages (request_id, provider_id, body) values (%s, %s, 'hi')", (r1, P1), as_user=c2))

    print("\nQuotes, deposit and fee")
    check("a provider who was not introduced cannot quote",
          db.denied("select propose_commission(%s, 'x', 100000)", (r1,), as_user=p2))
    m1 = str(db.run("select propose_commission(%s, 'Re-spring and reupholster in leather', 480000)", (r1,), as_user=p1)[0][0])
    row = db.run("select fee_bps, fee_payer, deposit_cents, status from commissions where id = %s", (m1,), as_user=c1)[0]
    check("the quote locks in the 15% platform fee", row[0] == 1500 and row[1] == "provider", row)
    check("the deposit is 50% of the quote", row[2] == 240000, row)
    check("the client still hidden while the quote is only proposed",
          db.run("select count(*) from clients where id = %s", (c1,), as_user=p1)[0][0] == 0)
    check("a client cannot mark their own commission as paid",
          db.denied("update commissions set status = 'active' where id = %s", (m1,), as_user=c1))
    check("a provider cannot mark a commission as paid",
          db.denied("update commissions set status = 'active' where id = %s", (m1,), as_user=p1))
    check("nobody but the server can record a payment",
          db.denied("insert into payments (commission_id, kind, amount_cents, platform_fee_cents, client_total_cents, status) values (%s, 'deposit', 1, 0, 1, 'paid')", (m1,), as_user=c1))
    check("a client cannot change the fee",
          db.denied("update platform_settings set fee_bps = 0", as_user=c1))

    amt = db.run("select * from checkout_amounts(%s, 'deposit')", (m1,), role="service_role")[0]
    check("deposit checkout: client pays $2,400, platform keeps 15% ($360)",
          amt == (240000, 36000, 240000), amt)
    amt = db.run("select * from checkout_amounts(%s, 'balance')", (m1,), role="service_role")[0]
    check("balance checkout: remaining $2,400, platform keeps $360", amt == (240000, 36000, 240000), amt)
    check("a client cannot call the fee calculation",
          db.denied("select * from checkout_amounts(%s, 'deposit')", (m1,), as_user=c1))
    check("a visitor cannot call the fee calculation",
          db.denied("select * from checkout_amounts(%s, 'deposit')", (m1,), role="anon"))

    # the Stripe webhook (server, service role) confirms the deposit
    db.run("update commissions set status='active', activated_at=now() where id = %s", (m1,), role="service_role")
    check("after the deposit, the engaged provider sees the client's contact details",
          db.run("select full_name, email from clients where id = %s", (c1,), as_user=p1)[0] == ("Eleanor Vance", "eleanor@example.test"))
    check("other providers still cannot see the client",
          db.run("select count(*) from clients where id = %s", (c1,), as_user=p2)[0][0] == 0)
    check("the engaged provider cannot see other clients",
          db.run("select count(*) from clients where id = %s", (c2,), as_user=p1)[0][0] == 0)
    contact = db.run("select phone from provider_contact_for(%s)", (m1,), as_user=c1)
    check("the client gets the provider's contact details", contact and contact[0][0] == "843-555-0101", contact)
    check("an outsider cannot get the provider's contact details through the commission",
          db.run("select count(*) from provider_contact_for(%s)", (m1,), as_user=c2)[0][0] == 0)
    check("a paid commission cannot be cancelled without the concierge",
          db.denied("select cancel_commission(%s)", (m1,), as_user=c1))

    print("\nReviews")
    check("no review before delivery",
          db.denied("select leave_review(%s, 5::smallint, 'Lovely')", (m1,), as_user=c1))
    check("another provider cannot mark the piece delivered",
          db.denied("select mark_delivered(%s)", (m1,), as_user=p2))
    db.run("select mark_delivered(%s)", (m1,), as_user=p1)
    check("another client cannot review it",
          db.denied("select leave_review(%s, 1::smallint, 'Bad')", (m1,), as_user=c2))
    db.run("select leave_review(%s, 5::smallint, 'It holds me the way it held him.')", (m1,), as_user=c1)
    try:
        db.run("select leave_review(%s, 5::smallint, 'Again')", (m1,), as_user=c1)
        once = False
    except psycopg2.errors.UniqueViolation:
        once = True
    check("a client can review only once", once)
    rv = db.run("select author_display, piece_label from reviews", role="anon")
    check("the public sees the review with first name and initial only", rv == [("Eleanor V.", "Wingback")], rv)
    check("the public cannot see which client wrote a review",
          db.denied("select client_id from reviews", role="anon"))
    check("other signed-in users cannot see which client wrote a review",
          db.denied("select client_id from reviews", as_user=p2))
    check("the client can tell they've already reviewed this commission",
          db.run("select count(*) from reviews where commission_id = %s", (m1,), as_user=c1)[0][0] == 1)
    pub = db.run("select review_count, rating from public_providers where id = %s", (P1,), role="anon")[0]
    check("the studio's public rating updates", pub[0] == 1 and float(pub[1]) == 5.0, pub)

    print("\nFee paid by the client instead")
    db.run("update platform_settings set fee_payer = 'client', fee_bps = 1200")
    r3 = str(db.run("insert into requests (piece_type) values ('Ottoman') returning id", as_user=c1)[0][0])
    db.run("select introduce_provider(%s, %s)", (r3, P2), as_user=c1)
    m3 = str(db.run("select propose_commission(%s, 'Ottoman in mohair', 100000)", (r3,), as_user=p2)[0][0])
    amt = db.run("select * from checkout_amounts(%s, 'deposit')", (m3,), role="service_role")[0]
    check("12% client-paid fee: $500 deposit + $60 service fee = $560", amt == (50000, 6000, 56000), amt)
    db.run("update platform_settings set fee_bps = 2000")
    amt = db.run("select * from checkout_amounts(%s, 'balance')", (m3,), role="service_role")[0]
    check("changing the fee later does not change a quote already made", amt == (50000, 6000, 56000), amt)
    db.run("update platform_settings set fee_payer = 'provider', fee_bps = 1500")

    print("\nCancellation removes access")
    r2 = str(db.run("insert into requests (piece_type) values ('Chaise') returning id", as_user=c2)[0][0])
    db.run("select introduce_provider(%s, %s)", (r2, P1), as_user=c2)
    m2 = str(db.run("select propose_commission(%s, 'Chaise in velvet', 200000)", (r2,), as_user=p1)[0][0])
    db.run("update commissions set status='active' where id = %s", (m2,), role="service_role")
    check("provider sees client 2 while the commission is active",
          db.run("select count(*) from clients where id = %s", (c2,), as_user=p1)[0][0] == 1)
    db.run("select cancel_commission(%s)", (m2,), as_user=admin)
    check("after cancellation the provider can no longer see client 2",
          db.run("select count(*) from clients where id = %s", (c2,), as_user=p1)[0][0] == 0)

    print("\nPortfolio photos")
    check("a provider can upload to their own portfolio folder",
          not db.denied("insert into storage.objects (bucket_id, name) values ('portfolio', %s)", (f"{P1}/a.jpg",), as_user=p1))
    check("a provider cannot upload into another studio's folder",
          db.denied("insert into storage.objects (bucket_id, name) values ('portfolio', %s)", (f"{P2}/x.jpg",), as_user=p1))
    db.run("insert into provider_photos (provider_id, path, caption) values (%s, %s, 'Draft piece')", (P3, f"{P3}/d.jpg"), as_user=p3)
    check("photos of an unpublished studio are hidden from visitors",
          db.run("select count(*) from provider_photos where provider_id = %s", (P3,), role="anon")[0][0] == 0)
    check("a provider cannot add photos to another studio",
          db.denied("insert into provider_photos (provider_id, path) values (%s, %s)", (P2, f"{P2}/z.jpg"), as_user=p1))
    db.run("insert into provider_photos (provider_id, path, caption, kind) values (%s, %s, 'Tying springs', 'process')", (P1, f"{P1}/bench.jpg"), as_user=p1)
    check("a provider can add a workmanship photo",
          db.run("select kind from provider_photos where path = %s", (f"{P1}/bench.jpg",), role="anon") == [("process",)])
    db.run("update provider_photos set kind = 'finished' where path = %s", (f"{P1}/bench.jpg",), as_user=p1)
    check("a provider can move a photo between workmanship and finished",
          db.run("select kind from provider_photos where path = %s", (f"{P1}/bench.jpg",))[0][0] == "finished")
    db.run("update provider_photos set kind = 'process' where provider_id = %s", (P1,), as_user=p2)
    check("a provider cannot recategorise another studio's photos",
          db.run("select count(*) from provider_photos where provider_id = %s and kind = 'process'", (P1,))[0][0] == 0)
    try:
        db.run("insert into provider_photos (provider_id, path, kind) values (%s, %s, 'other')", (P1, f"{P1}/x.jpg"), as_user=p1)
        bad_kind_rejected = False
    except psycopg2.errors.CheckViolation:
        bad_kind_rejected = True
    check("photo kind must be 'process' or 'finished'", bad_kind_rejected)

    print("\nRequests can't be reopened")
    db.run("update requests set status = 'closed' where id = %s", (r2,), as_user=c2)
    check("a client can close their request",
          db.run("select status from requests where id = %s", (r2,))[0][0] == "closed")
    check("a client cannot reopen a closed request",
          db.denied("update requests set status = 'open' where id = %s", (r2,), as_user=c2))

    print("\nAdmin")
    check("the admin can see every request",
          db.run("select count(*) from requests", as_user=admin)[0][0] == 3)
    check("the admin can see client details",
          db.run("select count(*) from clients", as_user=admin)[0][0] >= 2)

    server.cleanup()
    print(f"\n{passed} passed, {len(failed)} failed")
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
