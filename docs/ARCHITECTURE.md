# RJ Motorbike and Car Rental — Architecture & Module Guide

---

## 1. High-Level Stack & Data Flow

```
+-------------------------------------------------------------------+
|                        CLIENT (React 19 + TS)                     |
|  Vite + Tailwind CSS v4 + M3 Tonal / 3D Elevation System          |
|  React Router v7 (Every Page = Separate Lazy-Loaded .tsx File)    |
|  Framer Motion + Lucide React + WebP Client Image Compressor      |
+-------------------------------------------------------------------+
                                 |
                                 v
+-------------------------------------------------------------------+
|                     STATE & DATA RESILIENCE                       |
|  AuthContext (Google OAuth + RBAC Profile)                        |
|  SiteSettingsContext (Zero-Hardcode Public Sections & Contacts)   |
|  NotificationContext (Supabase Realtime Bell & Toast Feed)        |
|  BookingDraftContext (Preserves Guest Draft Across Google Login)  |
+-------------------------------------------------------------------+
                                 |
                                 v
+-------------------------------------------------------------------+
|                        SUPABASE BACKEND                           |
|  PostgreSQL + Row Level Security + SECURITY DEFINER RPCs          |
|  Google OAuth + Realtime (`notifications`, `bookings`)            |
|  Storage: `public-media` (public) & `client-documents` (private)  |
+-------------------------------------------------------------------+
                                 |
                                 v
+-------------------------------------------------------------------+
|                        HOSTING (Render)                           |
|  Static Site (`render.yaml`) -> `dist/` + SPA Rewrite + CSP       |
+-------------------------------------------------------------------+
```

---

## 2. Separate Standalone `.tsx` Pages (Strict Rule)

Every route maps 1:1 to a dedicated `.tsx` file and is lazy-loaded via `React.lazy`.

### 2.1 Public Pages (`src/pages/public/`)

| Route | Component | File | Access |
|---|---|---|---|
| `/` | `HomePage` | `src/pages/public/HomePage.tsx` | Public |
| `/vehicles` | `VehiclesPage` | `src/pages/public/VehiclesPage.tsx` | Public |
| `/vehicles/:slug` | `VehicleDetailPage` | `src/pages/public/VehicleDetailPage.tsx` | Public |
| `/tours` | `ToursPage` | `src/pages/public/ToursPage.tsx` | Public |
| `/tours/:slug` | `TourDetailPage` | `src/pages/public/TourDetailPage.tsx` | Public |
| `/gallery` | `GalleryPage` | `src/pages/public/GalleryPage.tsx` | Public |
| `/spots` | `SpotsPage` | `src/pages/public/SpotsPage.tsx` | Public |
| `/foods` | `LocalFoodsPage` | `src/pages/public/LocalFoodsPage.tsx` | Public |
| `/deals` | `DealsNewsPage` | `src/pages/public/DealsNewsPage.tsx` | Public |
| `/location` | `LocationContactPage` | `src/pages/public/LocationContactPage.tsx` | Public |
| `*` | `NotFoundPage` | `src/pages/public/NotFoundPage.tsx` | Public |

### 2.2 Auth & Client Portal (`src/pages/auth/`, `src/pages/client/`)

| Route | Component | File | Access |
|---|---|---|---|
| `/login` | `LoginPage` | `src/pages/auth/LoginPage.tsx` | Guest (Google OAuth + `?next=`) |
| `/account` | `ClientDashboardPage` | `src/pages/client/ClientDashboardPage.tsx` | `client`+ |
| `/book` | `BookServicePage` | `src/pages/client/BookServicePage.tsx` | `client`+ (Google Sign-In required) |
| `/my-bookings` | `MyBookingsPage` | `src/pages/client/MyBookingsPage.tsx` | `client`+ |
| `/notifications` | `NotificationsPage` | `src/pages/client/NotificationsPage.tsx` | `client`+ |
| `/profile` | `ProfilePage` | `src/pages/client/ProfilePage.tsx` | `client`+ |

### 2.3 Operations, Driver & Admin Portal (`src/pages/admin/`)

| Route | Component | File | Allowed Roles |
|---|---|---|---|
| `/admin` | `AdminDashboardPage` | `src/pages/admin/AdminDashboardPage.tsx` | `driver`, `staff`, `admin`, `owner`, `superadmin` |
| `/admin/bookings` | `AdminBookingsPage` | `src/pages/admin/AdminBookingsPage.tsx` | `driver` (assigned), `staff`, `admin`, `owner`, `superadmin` |
| `/admin/walk-in` | `AdminWalkInBookingPage` | `src/pages/admin/AdminWalkInBookingPage.tsx` | `staff`, `admin`, `owner`, `superadmin` |
| `/admin/vehicles` | `AdminVehiclesPage` | `src/pages/admin/AdminVehiclesPage.tsx` | `admin`, `owner`, `superadmin` |
| `/admin/tours` | `AdminToursPage` | `src/pages/admin/AdminToursPage.tsx` | `admin`, `owner`, `superadmin` |
| `/admin/gallery` | `AdminGalleryPage` | `src/pages/admin/AdminGalleryPage.tsx` | `staff`, `admin`, `owner`, `superadmin` |
| `/admin/content` | `AdminContentPage` | `src/pages/admin/AdminContentPage.tsx` | `staff`, `admin`, `owner`, `superadmin` |
| `/admin/promos-news` | `AdminPromosNewsPage` | `src/pages/admin/AdminPromosNewsPage.tsx` | `staff`, `admin`, `owner`, `superadmin` |
| `/admin/finances` | `AdminFinancesPage` | `src/pages/admin/AdminFinancesPage.tsx` | `admin` (payments/summary), `owner`, `superadmin` |
| `/admin/users` | `AdminUsersPage` | `src/pages/admin/AdminUsersPage.tsx` | `owner`, `superadmin` |
| `/admin/settings` | `AdminSettingsPage` | `src/pages/admin/AdminSettingsPage.tsx` | `superadmin` |

---

## 3. Directory Structure

```text
R.J Motocar/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── render.yaml
├── .env.example
├── AGENTS.md
├── README.md
├── docs/
│   ├── SPECIFICATION.md
│   ├── DESIGN_SYSTEM.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   └── DEPLOYMENT.md
├── public/
│   └── images/                       # Optimized static fallback & brand assets
├── supabase/
│   ├── migrations/
│   │   ├── 0001_initial_schema.sql
│   │   └── 0002_seed_data.sql
│   └── functions/                    # Optional Edge Functions (e.g. email alerts)
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css                     # Tailwind v4 + M3 tokens + 3D elevation classes
    ├── types/
    │   └── index.ts                  # Strict TypeScript interfaces
    ├── lib/
    │   ├── supabase.ts               # Supabase client singleton
    │   ├── fallbackData.ts           # Offline/unconfigured defaults matching details.docx
    │   ├── currency.ts               # Centavos <-> PHP formatting
    │   ├── dates.ts                  # Asia/Manila date/time helpers
    │   ├── imageCompress.ts          # Client-side Canvas WebP converter
    │   └── csv.ts                    # Formula-injection-safe CSV export
    ├── context/
    │   ├── AuthContext.tsx
    │   ├── SiteSettingsContext.tsx
    │   ├── NotificationContext.tsx
    │   └── BookingDraftContext.tsx
    ├── services/
    │   ├── catalogService.ts         # Vehicles, tours, spots, foods, gallery, deals, news
    │   ├── bookingService.ts         # Online + Walk-in/Call/Email RPC wrappers
    │   ├── financeService.ts         # Transactions, expenses, profit aggregation
    │   ├── notificationService.ts    # Fetch + Realtime subscription + mark read
    │   └── adminService.ts           # User role CRUD, site_settings, storage uploads
    ├── layouts/
    │   ├── PublicLayout.tsx
    │   └── PortalLayout.tsx          # Shared Client/Admin rail + FloatingMobileNav
    ├── components/
    │   ├── ui/                       # M3 buttons, cards, badges, dialogs, inputs
    │   ├── navigation/
    │   │   ├── FloatingMobileNav.tsx # Frosted floating bottom pill nav
    │   │   └── NotificationBell.tsx
    │   ├── motion/
    │   │   ├── AnimatedOutlet.tsx
    │   │   └── TiltCard3D.tsx        # Subtle GPU 3D perspective hover card
    │   ├── auth/
    │   │   ├── ProtectedRoute.tsx
    │   │   └── PublicSectionGuard.tsx
    │   ├── gallery/
    │   │   └── CoverflowGallery.tsx  # 3D touch-swipe coverflow photo stage
    │   ├── booking/
    │   │   └── TourRateCalculator.tsx
    └── pages/
        ├── public/                   # 11 standalone .tsx files
        ├── auth/                     # LoginPage.tsx
        ├── client/                   # 5 standalone .tsx files
        └── admin/                    # 11 standalone .tsx files
```

---

## 4. Key Engineering Patterns

1. **Zero-Ambiguity PostgREST Queries**: Load relational entities via `Promise.all` (`bookings`, `vehicles`, `tour_packages`, `profiles`) and map in memory, or specify exact FK hints (`!bookings_vehicle_id_fkey`).
2. **Client-Side Image Optimization**: Images uploaded in Admin Fleet, Tours, Gallery, Spots, or News are resized (max `1600px` wide) and converted to `image/webp` (`quality: 0.84`) via `imageCompress.ts` before uploading to `public-media`.
3. **CSV Formula-Safe Exports**: Escape cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with a leading apostrophe before download in `AdminFinancesPage.tsx`.
4. **Booking Draft Survival Across OAuth**: Store pending vehicle/tour selection in `sessionStorage` (`rj_booking_draft`) before navigating to `/login?next=/book`, then hydrate `BookServicePage.tsx` automatically once Google OAuth returns.
