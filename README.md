# Hand & Heirloom Co.

*Connecting incredible hands, with your heart.*

A website that connects owners of high-end furniture with master upholsterers near them, and handles the white-glove shipping in between.

It's plain HTML, CSS and JavaScript, so there's nothing to install or build. It's hosted free on **GitHub Pages**, and the site updates on its own every time you push to `main`.

## What's on the site

The site has three pages. The homepage sends each visitor to the right one.

| Page | Who it's for | What's on it |
|---|---|---|
| `index.html` | Everyone | What Hand & Heirloom Co. is, a photo, and two clear paths: "I have a piece to restore" and "I am an upholsterer" |
| `clients.html` | Furniture owners | Artisan finder (city, ZIP or "use my location", specialty filters, profiles, consultation requests), how it works, shipping options, and the **Commission Journal** tracker (try `HH-2041`) |
| `artisans.html` | Upholsterers | Why join, how joining works, and the application form |
| `providers.html` | Everyone | Directory of all artisans, with search and specialty filters |
| `provider.html?id=…` | Everyone | One artisan's profile: photos of their work (click to enlarge), details and client reviews. Includes **Edit profile** for the artisan |

Photos are linked from Unsplash (free license). To use your own, replace the `img` addresses in the HTML files.

## Edit content on GitHub

All the artisans, cities and sample commissions live in [`js/data.js`](js/data.js). To change them, open that file on GitHub, click the pencil, edit and commit. The live site updates in about a minute.

## Artisan profile editing (preview)

On any profile page, **Edit profile** lets an artisan change their studio details, specialties, lead time and bio, and add, caption, reorder or remove photos of their work. For now these edits are saved only in the browser where they were made, so other visitors won't see them. Making edits public needs two more pieces:

1. **Studio sign-in**, so only the artisan can edit their own page.
2. **A place to store profiles and photos**, such as a database with file storage (Supabase or Firebase, for example).

Client reviews are display-only. They should come only from clients whose commission was delivered, which also needs the backend.

## Run it locally

Open `index.html` in a browser. Or run a local server with:

```bash
python3 -m http.server 8000
```

## Publish on GitHub Pages (one time)

1. Create an empty repo on GitHub, for example `hand-and-heirloom`.
2. Push this folder:
   ```bash
   git remote add origin https://github.com/<you>/hand-and-heirloom.git
   git push -u origin main
   ```
3. On GitHub, go to **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions**.

The workflow in `.github/workflows/pages.yml` publishes the site to `https://<you>.github.io/hand-and-heirloom/`. To use a custom domain such as `handandheirloom.com`, add it under Settings → Pages.

## Not built yet

This is the front end only. Consultation requests and artisan applications are saved in the visitor's own browser and aren't sent anywhere yet. The next step is a backend (accounts, payments, real shipment tracking), or a form service as a first step.
