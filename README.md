# RJ Motorbike and Car Rental

Modern, Material Design 3-inspired vehicle rental and Bohol tour booking web application for **RJ Motorbike and Car Rental**.

## Stack

- **Frontend:** React 19 + TypeScript (`.tsx`), Vite, Tailwind CSS v4, React Router v7, Framer Motion, Lucide React
- **Backend:** Supabase (PostgreSQL + RLS + RPCs, Google OAuth, Realtime Notifications, Storage)
- **Hosting:** Render Static Web Service (`render.yaml`)

## Key Capabilities

- **Public Catalog (No Login Required):** Interactive fleet catalog (Sedan, MPV/SUV, Van, Motorbikes), Bohol tour packages with live rate/add-on calculators, gallery, Bohol spots, local food guide, active promos, news, and pickup hubs.
- **Client Portal (Google Sign-In):** Reserve vehicles (self-drive or with-driver), avail tour packages, apply promo codes, upload driver's license securely, track booking status, and receive real-time in-app notifications.
- **Operations & Admin Portal:** Walk-in / call / email / WhatsApp booking intake, fleet & tour CMS, zero-hardcode public visibility settings, user & role CRUD (`superadmin`, `owner`, `admin`, `staff`, `driver`, `client`), and a full Financial Ledger (revenue, expenses, deposits, net profit, CSV export).

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and set:
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
3. Run development server:
   ```bash
   npm run dev
   ```

## Quality Gates

```bash
npx tsc -b
npm run lint
npm run build
```

## Documentation

- [AGENTS.md](AGENTS.md) — Coding rules, conventions, and role cheat sheet
- [docs/SPECIFICATION.md](docs/SPECIFICATION.md) — Complete business domain, fleet, tours, bookings, finances
- [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) — Material Design 3 tokens, 3D elevation shadows, motion & mobile floating nav
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Route map (separate `.tsx` per page), directory tree, and data patterns
- [docs/DATABASE.md](docs/DATABASE.md) — Supabase DDL, RLS policies, RPCs, storage buckets, and seed baseline
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — Render deployment, Google OAuth setup, and pre-launch checklist
