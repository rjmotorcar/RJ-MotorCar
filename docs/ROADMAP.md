# RJ Motorbike and Car Rental — Phased Build & Verification Roadmap

> **Workflow Rule**: Complete each phase in order, verify all quality gates (`npx tsc -b`, `npm run lint`, `npm run build`), and keep documentation synchronized.

---

## Phase 1: Foundation, Design Tokens & Supabase Schema
- [x] Scaffold Vite + React 19 + TypeScript + Tailwind CSS v4 (`@tailwindcss/vite`) inside `e:\Programs\R.J Motocar` (keeping legacy HTML/CSS/JS untouched as reference).
- [x] Configure `src/index.css` with Material Design 3 tonal tokens, 3D multi-stage elevation shadows (`--shadow-card`, `--shadow-card-hover`, `--shadow-control`, `--shadow-modal`), `tabular-nums`, and `prefers-reduced-motion` rules.
- [x] Author `supabase/migrations/0001_initial_schema.sql` (`app_private`, `profiles`, `site_settings`, `vehicles`, `tour_packages`, `tour_tiers`, `tour_addons`, `spots`, `local_foods`, `gallery_items`, `discounts`, `news_updates`, `bookings` with GiST overlap protection, `booking_items`, `financial_transactions`, `expenses`, `notifications`, `audit_logs`, Storage buckets, and `SECURITY DEFINER` RPCs).
- [x] Author `supabase/migrations/0002_seed_data.sql` seeded from `details.docx` + legacy reference data.
- [x] Configure `render.yaml` and `.env.example`.

## Phase 2: Core Contexts, Navigation & Public Catalog Pages
- [x] Build `AuthContext.tsx` (Google OAuth + RBAC profile), `SiteSettingsContext.tsx` (zero-hardcode public toggles), `NotificationContext.tsx` (Supabase Realtime), and `BookingDraftContext.tsx`.
- [x] Build `PublicLayout.tsx`, `PortalLayout.tsx`, `FloatingMobileNav.tsx` (floating bottom pill nav for mobile/tablet), `AnimatedOutlet.tsx`, `TiltCard3D.tsx`, and `NotificationBell.tsx`.
- [x] Build all Public standalone `.tsx` pages (`HomePage.tsx`, `VehiclesPage.tsx`, `VehicleDetailPage.tsx`, `ToursPage.tsx`, `TourDetailPage.tsx`, `GalleryPage.tsx`, `SpotsPage.tsx`, `LocalFoodsPage.tsx`, `DealsNewsPage.tsx`, `LocationContactPage.tsx`, `NotFoundPage.tsx`).

## Phase 3: Google OAuth & Client Booking Portal
- [x] Build `LoginPage.tsx` (Google Sign-In with `?next=` + draft preservation).
- [x] Build `ClientDashboardPage.tsx`, `BookServicePage.tsx` (self-drive vs with-driver, tour tiers & add-ons, promo code validation, license upload), `MyBookingsPage.tsx`, `NotificationsPage.tsx`, and `ProfilePage.tsx`.

## Phase 4: Operations, Walk-In Intake, CMS & Financial Command Center
- [x] Build `AdminDashboardPage.tsx`, `AdminBookingsPage.tsx`, `AdminWalkInBookingPage.tsx` (`walk_in`, `call`, `email`, `whatsapp`).
- [x] Build `AdminVehiclesPage.tsx`, `AdminToursPage.tsx`, `AdminGalleryPage.tsx` (WebP optimizer), `AdminContentPage.tsx` (Spots & Foods), `AdminPromosNewsPage.tsx`.
- [x] Build `AdminFinancesPage.tsx` (centavo payment & expense ledger, profit KPIs, breakdowns, CSV & printable receipt export).
- [x] Build `AdminUsersPage.tsx` (`superadmin`, `owner`, `admin`, `staff`, `driver`, `client` CRUD) and `AdminSettingsPage.tsx` (zero-hardcode public section toggles & business settings).

## Phase 5: Quality Gates, Responsive Audit & Deployment Readiness
- [x] Run `npx tsc -b`, `npm run lint`, and `npm run build` with 0 errors/warnings.
- [x] Upgrade Gallery to 3D touch-swipe `CoverflowGallery` + swipeable detail carousels + `PublicSectionGuard` + M3 color contrast refinements + `robots.txt` / SEO meta tags.
- [ ] Delete `_legacy/` manually whenever ready for final GitHub push & Render deploy.
