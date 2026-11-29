# Drive Media Index

Personal media management for a private film and series library spread across multiple Google Drive accounts. Installable on iPhone and desktop as DMI.

If an existing iPhone Home Screen installation keeps the previous name or icon after reopening, remove that Home Screen installation and add the site again from Safari. Keep the same site URL.

---

## 1. Supabase setup

1. Go to [supabase.com](https://supabase.com) → **New Project**. Name it, set a DB password (save it), pick a nearby region.
2. Once provisioned, open **SQL Editor** → New Query → paste the contents of `sql/schema.sql` → Run.
3. **Authentication → Providers** → confirm Email is enabled. Optionally disable "Confirm email" under Authentication settings since this is single-user.
4. **Authentication → Users** → Add user → enter your email + a password. This is your login for the app.
5. **Project Settings → Data API** → copy the **Project URL**.
6. **Project Settings → API Keys** → copy the **anon public** key.

## 2. TMDB API key

1. Create a free account at [themoviedb.org](https://www.themoviedb.org).
2. Go to Settings → API → request an API key (choose "Developer", free tier is enough).

## 3. Environment variables

Copy `.env.local.example` to `.env.local` and fill in the three values:

```bash
cp .env.local.example .env.local
```

```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
TMDB_API_KEY=your_tmdb_api_key
```

`.env.local` is already gitignored — it will never be committed.

## 4. Run locally

```bash
npm install
npm run dev
```

Visit `http://localhost:3000`. You'll be redirected to `/login` — sign in with the email/password you created in Supabase Auth (step 1.4).

## 5. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git
git push -u origin main
```

(Create the empty private repo on GitHub first if you haven't.)

## 6. Deploy to Vercel

1. Go to [vercel.com/new](https://vercel.com/new) → import your GitHub repo.
2. In the import screen (or Project Settings → Environment Variables afterward), add the same three env vars from step 3.
3. Deploy. Every `git push` to `main` after this auto-redeploys.

## 7. Install on iPhone

1. Open the deployed Vercel URL in **Safari** (must be Safari, not Chrome — iOS only allows installing from Safari).
2. Tap the **Share** button → scroll down → **Add to Home Screen** → Add.
3. The app icon now opens full-screen, no browser chrome, like a native app.

---

## Logging your existing library

There's no bulk import script — the workflow settled on is: **`/manage` is the import mechanism.** Use Add Account to log all 60 accounts first, then Add Film (with TMDB autofill) to log each of the ~363 films + 8 series, one at a time. The Add Film form keeps your last-selected account chosen after each save, so logging several films into the same account in a row doesn't require re-selecting it each time.

## Project structure

```
app/
  (app)/             ← all authenticated pages, wrapped in Navbar via layout.js
    page.js          ← dashboard
    films/
    series/
    storage/
    languages/
    manage/
  login/
  api/tmdb/          ← server-side TMDB proxy (key never exposed to client)
components/          ← shared UI
lib/
  supabase.js        ← browser client
  supabase-server.js ← server client (Server Components)
  data.js            ← server-side data fetching helpers
  colors.js          ← deterministic per-profile color generation (unlimited profiles)
  languages.js       ← language → family classification for the chart
  tmdb-languages.js  ← ISO 639-1 → full language name mapping
sql/schema.sql       ← run this in Supabase SQL Editor
public/
  manifest.json, sw.js, offline.html, icons/
middleware.js         ← redirects unauthenticated requests to /login
```

## Notes on schema vs. original brief

A few deliberate deviations from the original plan, in case anything looks unfamiliar:

- **`profile` is auto-derived** from `accounts.id` via a DB trigger — you only ever type the ID (e.g. `f05`); the profile letter (`F`) is computed automatically and kept in sync, never typed separately.
- **Deleting an account doesn't delete its films** — any films pointing at it become unassigned (`account_id = null`) rather than being cascade-deleted or blocking the delete.
- **Profile colors are generated, not hardcoded** — `lib/colors.js` derives a hue for any profile letter (A, B, ... Z, AA, AB...) using a golden-angle rotation, so adding profile G or H later needs zero code changes.
