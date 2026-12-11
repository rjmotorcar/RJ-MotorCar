# RJ Motorbike and Car Rental — Deployment, OAuth & Launch Checklist

---

## 1. Render Static Site Configuration (`render.yaml`)

Hosted as a Render Static Web Service (`dist/`):
- **Node Version**: `22`
- **Build Command**: `npm ci && npm run build`
- **Static Publish Path**: `dist`
- **SPA Rewrite**: `/*` -> `/index.html`
- **Headers**:
  - `Cache-Control: no-cache` on `/index.html`, `/sw.js`, and `/manifest.webmanifest`
  - `Cache-Control: public, max-age=31536000, immutable` on `/assets/*`
  - `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: SAMEORIGIN`
  - Strict `Content-Security-Policy` permitting Supabase (`https://*.supabase.co`, `wss://*.supabase.co`), Google Fonts, and embedded YouTube/Google Maps iframes (`frame-src`).
- **Installable PWA**:
  - `public/manifest.webmanifest` + `public/app-icons/{icon-192,icon-512,maskable-512}.png`
  - `public/sw.js` (offline navigation fallback to `public/offline.html`, registered in production in `src/main.tsx`).

---

## 2. Environment Variables

Set in Render Environment Settings (and `.env.local` for local development—never commit `.env.local`):

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-publishable-key
```

---

## 3. Supabase Dashboard Configuration

1. **Apply Migrations in Order** (via SQL Editor or linked Supabase CLI):
   - `supabase/migrations/0001_initial_schema.sql`
   - `supabase/migrations/0002_seed_data.sql`
   - `supabase/migrations/0003_security_perf_hardening.sql`
   - `supabase/migrations/0004_grill_me_enhancements.sql`
   - `supabase/migrations/0005_rebrand_rj_motorbike_and_car_rental.sql`
   - `supabase/migrations/0006_tour_stop_photos.sql`
   - `supabase/migrations/0007_sync_tour_spots.sql`
   - `supabase/migrations/0008_about_us_settings.sql`
2. **Enable Realtime**:
   - Ensure `public.notifications` and `public.bookings` are added to the `supabase_realtime` publication.
3. **Configure Google OAuth**:
   - In Google Cloud Console, create an OAuth 2.0 Web Client with authorized redirect URI:
     `https://<your-project-ref>.supabase.co/auth/v1/callback`
   - In Supabase Dashboard -> **Authentication -> Providers -> Google**, enter Client ID & Client Secret.
   - In **Authentication -> URL Configuration**, set **Site URL** to your Render URL (`https://rjmotorcar.onrender.com`) and add Redirect URLs:
     - `http://localhost:5173/login`
     - `http://localhost:5173/book`
     - `https://rjmotorcar.onrender.com/login`
     - `https://rjmotorcar.onrender.com/book`
     - `https://rjmotorcar.onrender.com/**`
4. **Bootstrap First Superadmin**:
   - Sign in once with your Google email, then promote your account in Supabase SQL Editor:
     ```sql
     update public.profiles
     set role = 'superadmin'
     where email = 'your-google-email@gmail.com';
     ```

---

## 4. Pre-Deployment Verification & Legacy Cleanup

1. Run local quality gates: `npx tsc -b`, `npm run lint`, `npm run build`.
2. Test Guest browsing -> Google Sign-In redirect -> Booking checkout -> Realtime notification delivery.
3. Test Walk-In / Call / Email booking intake, overlap prevention, driver assignment, and Financial Ledger CSV export.
4. Test Mobile (`375px` with Floating Bottom Nav), Tablet (`768px`), and Desktop (`1280px+`).
5. Once production verification passes, delete the `_legacy/` folder (`_legacy/` is already in `.gitignore`) before your final commit & Render deploy.
