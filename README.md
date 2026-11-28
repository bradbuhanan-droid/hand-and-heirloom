# Hand & Heirloom Co.

*Connecting incredible hands, with your heart.*

A website that connects owners of high-end furniture with master upholsterers near them, and handles the white-glove shipping in between.

The website itself is plain HTML, CSS and JavaScript, so there's nothing to install or build. It's hosted free on **GitHub Pages** and updates every time you push to `main`. Accounts, private data and payments run on **Supabase** and **Stripe Connect**.

## Two modes

| | Preview mode (now) | Live mode |
|---|---|---|
| Turned on by | `js/config.js` left empty | Your Supabase details in `js/config.js` |
| Artisans | Sample studios from `js/data.js` | Real, approved studios |
| Requests and applications | Not sent; forms say so | Sent, from signed-in accounts |
| Payments | None | Stripe Checkout, with your fee taken automatically |

To go live, follow **[docs/SETUP.md](docs/SETUP.md)**.

## Pages

| Page | Who it's for | What's on it |
|---|---|---|
| `index.html` | Everyone | What Hand & Heirloom Co. is, and two clear paths: "I have a piece to restore" and "I am an upholsterer" |
| `clients.html` | Furniture owners | Artisan finder (city, ZIP or "use my location", specialty filters), how it works, shipping options, request a consultation |
| `artisans.html` | Upholsterers | Why join, how joining works, apply |
| `providers.html` | Everyone | Directory of approved artisans |
| `provider.html?id=…` | Everyone | One artisan's work, details, shared contact information and client reviews |
| `account.html` | Signed-in users | Client, artisan and admin dashboards (live mode) |

## How private information is protected

The database enforces privacy. The website can't override it, because every request runs with the signed-in person's own permissions.

- **Artisans**: the public sees a studio only after the artisan publishes it **and** you approve it. Phone, email and website are shown only if the artisan switches each one on. Legal name, address and payout details are never public, and bank details stay with Stripe.
- **Clients**: an artisan sees a request (the piece, photos and a general area) only after being introduced to it. They see the client's name, contact details and address only once the client **moves forward by paying the deposit**, and lose that access if the commission is cancelled. Other artisans never see the client.
- **Payments**: only the server can mark something as paid, and only after Stripe confirms it with a signed message.
- **Reviews**: only from the client of a delivered commission, once, shown with first name and last initial.

`supabase/tests/privacy_test.py` checks all of this: 72 checks covering every kind of user. See [docs/SETUP.md](docs/SETUP.md#checking-the-privacy-rules).

## Your fee

When a client moves forward, Stripe splits the payment. Your percentage goes to you and the rest goes to the artisan. The same happens with the balance on delivery. The default is **15%, deducted from the artisan's payment**. You can change the percentage, or charge it to the client as a service fee instead, in the `platform_settings` table. Each quote locks in the fee that applied when it was sent.

## Project layout

```
index.html, clients.html, artisans.html, providers.html, provider.html, account.html
styles.css
js/data.js        sample content for preview mode
js/config.js      Supabase connection (empty = preview mode)
js/live.js        sign-in, data and file access
js/app.js         shared page behaviour, finder, request form
js/providers.js   directory and profile pages
js/account.js     account dashboards
supabase/migrations/   database tables and privacy rules
supabase/functions/    server code for Stripe (checkout, webhook, artisan payouts)
supabase/tests/        privacy tests
```

## Run it locally

```bash
python3 -m http.server 8000
```

Then open http://localhost:8000.
