# Going live: accounts, privacy and payments

Until `js/config.js` is filled in, the site runs in **preview mode** (sample artisans, nothing saved). These steps connect it to:

- **Supabase**: sign-in, the database (with its privacy rules) and photo storage
- **Stripe Connect**: payments, with your platform fee taken automatically

Do everything in **Stripe test mode** first. No real money moves until you switch to live keys (step 7).

Allow about an hour. Everything is done in the Supabase and Stripe websites; nothing needs installing.

---

## 1. Create the Supabase project

1. Sign up at supabase.com and create a project. Choose a strong database password and keep it somewhere safe.
2. Open **SQL Editor** and run each file in `supabase/migrations`, in order. Paste the whole file, choose **Run**, then do the next:
   1. `20261128000000_marketplace.sql`: tables and privacy rules
   2. `20261128010000_photo_kind.sql`: workmanship vs. finished photos
   - Or, with the Supabase CLI: `supabase link --project-ref <your-ref>` then `supabase db push`.
3. **Authentication → URL Configuration**
   - Site URL: `https://bradbuhanan-droid.github.io/hand-and-heirloom/account.html`
   - Redirect URLs: add the same address.
4. **Authentication → Providers → Email**: keep **Confirm email** on. Set the minimum password length to 10.
5. **Authentication → Attack Protection**: turn on leaked-password protection, plus CAPTCHA if it's offered on your plan.

## 2. Connect the website

Open **Project Settings → API** and copy the **Project URL** and the **anon public** key into `js/config.js`:

```js
window.HH_CONFIG = {
  supabaseUrl: "https://abcdefghijkl.supabase.co",
  supabaseAnonKey: "eyJ..."
};
```

The anon key is meant to be public. The database rules protect the data. **Never** put the `service_role` key or any Stripe key in this file or anywhere else in the repo.

Commit and push. Two minutes later the live site has real accounts.

## 3. Make yourself the admin

1. On the live site, choose **Sign in → Create account** and sign up with your own email. Pick either role.
2. In Supabase **SQL Editor**, run:

```sql
update public.accounts set role = 'admin'
where id = (select id from auth.users where email = 'you@yourdomain.com');
```

Your account page now shows the **Concierge** dashboard. From there you approve studios after their visit and introduce artisans to clients' requests.

## 4. Set up Stripe Connect (test mode)

1. Sign up at stripe.com and make sure **Test mode** is on.
2. **Connect → Get started**: choose **Platform or marketplace**, with **Express** accounts for your artisans. Fill in the platform profile.
3. **Developers → API keys**: copy the **Secret key** (`sk_test_…`). You'll set it as a secret in step 5. Never put it in the repo.

## 5. Deploy the server functions

All in the browser, with nothing to install. Each function is a single file you paste in.

1. Supabase → **Edge Functions → Secrets**. Add two secrets:
   - `STRIPE_SECRET_KEY` = your `sk_test_…` key
   - `SITE_URL` = `https://bradbuhanan-droid.github.io/hand-and-heirloom`
2. **Edge Functions → Deploy a new function → Via Editor**. Create these three. For each one, name it exactly as shown, delete the sample code, paste in the whole file from this repo, and choose **Deploy**:

| Function name | Paste this file | Verify JWT |
|---|---|---|
| `connect-onboarding` | `supabase/functions/connect-onboarding/index.ts` | On (default) |
| `create-checkout` | `supabase/functions/create-checkout/index.ts` | On (default) |
| `stripe-webhook` | `supabase/functions/stripe-webhook/index.ts` | **Off**: open the function's **Details**, turn off "Enforce JWT verification" and save |

The webhook is the only function with JWT verification off, because Stripe has no sign-in token. It checks Stripe's signature on every message instead.

*(Alternatively, with the Supabase CLI: `supabase functions deploy connect-onboarding`, `supabase functions deploy create-checkout`, `supabase functions deploy stripe-webhook --no-verify-jwt`, and `supabase secrets set …`.)*

## 6. Tell Stripe where to send payment confirmations

Stripe needs **two** webhook endpoints, both pointing at the same address:
`https://<your-ref>.supabase.co/functions/v1/stripe-webhook`

| Endpoint | "Listen to" | Events |
|---|---|---|
| Payments | Events on your account | `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired` |
| Artisan accounts | Events on Connected accounts | `account.updated` |

Copy each endpoint's **signing secret** (`whsec_…`) into Supabase → **Edge Functions → Secrets**:

- `STRIPE_WEBHOOK_SECRET` = the Payments endpoint's secret
- `STRIPE_CONNECT_WEBHOOK_SECRET` = the Artisan accounts endpoint's secret

## Try the whole flow (test mode)

1. Sign up as an **artisan** in a private browser window. Fill in the profile, switch on **Published**, and choose **Set up payouts with Stripe**. Stripe's test onboarding accepts test data.
2. As **admin**, approve the studio.
3. Sign up as a **client** in another window and send a request from the artisan's profile.
4. As the artisan, open the request, then message and send a quote. The client's name and address are **not** shown.
5. As the client, choose **Move forward** and pay with card `4242 4242 4242 4242`, any future date and any CVC.
6. As the artisan, refresh. The client's contact details and address now appear.
7. In Stripe, **Payments** shows the charge. **Connect → Collected fees** shows your 15%.
8. As the artisan, choose **Mark as delivered**. The client can then pay the balance and leave a review.

## The fee

The fee lives in the `platform_settings` table (**Table Editor** in Supabase):

| Setting | Default | Meaning |
|---|---|---|
| `fee_bps` | 1500 | Your fee in basis points: 1500 = 15% |
| `fee_payer` | `provider` | `provider`: taken out of the artisan's payment. `client`: added to the client's bill as a service fee |
| `deposit_bps` | 5000 | Deposit as a share of the quote: 5000 = 50% |

Each quote locks in the fee at the moment it's sent, so changing the setting never changes a quote a client is already looking at.

## 7. Before taking real money

- Have a lawyer review: **terms of service** (with a clause that artisans and clients won't take introduced work off the platform), a **privacy policy**, and your **artisan agreement**.
- Add a way for people to delete their account. Supabase can delete a user, and their data is removed with it.
- In Stripe, complete the Connect platform profile and switch to **live mode**. Then repeat steps 5 and 6 with the live keys (`sk_live_…`) and new webhook secrets.
- Turn on **two-step sign-in (MFA)** for your Supabase and Stripe accounts.

## Checking the privacy rules

`supabase/tests/privacy_test.py` runs the real database rules against a throwaway local PostgreSQL. It acts as visitors, clients, artisans, the admin and the payment server, and checks what each one can see and change (72 checks). Run it after any change to the database:

```bash
python3 -m venv .venv
.venv/bin/pip install pgserver psycopg2-binary
.venv/bin/python supabase/tests/privacy_test.py
```
