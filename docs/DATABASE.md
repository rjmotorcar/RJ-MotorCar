# RJ Motorbike and Car Rental — Database Schema, RLS & Security Specification

> **Engine**: Supabase PostgreSQL 15+  
> **Currency**: Integer **centavos** (`*_centavos`, `amount_centavos`)  
> **Timezone**: `Asia/Manila` (`UTC+8`)

---

## 1. Security & RBAC Architecture

- **Private Security Schema (`app_private`)**: Contains helper functions (`role()`, `is_active()`, `is_driver_or_above()`, `is_staff_or_above()`, `is_admin_or_above()`, `is_owner_or_above()`, `is_superadmin()`) and trigger guards (`guard_profile()`). Never exposed directly to PostgREST.
- **Role Hierarchy**:
  - `client` — Default role assigned by `handle_new_user()` trigger on Google OAuth signup.
  - `driver` — Read-only view of assigned bookings + trip status updates.
  - `staff` — Walk-in/call/email/WhatsApp intake, booking verification, payment recording, public CMS posts.
  - `admin` — Full fleet/tour/CMS CRUD, booking approvals, driver assignments, financial entries.
  - `owner` — All admin rights + financial analytics/expenses/profit + user management (`client`, `driver`, `staff`, `admin`).
  - `superadmin` — Full system control including `owner`/`superadmin` role management (with self-demotion/self-deactivation safeguard), `site_settings` visibility toggles, and audit logs.
- **Profile Tamper Guard (`guard_profile()`)**: Blocks any direct client `UPDATE` attempting to escalate `role` or `is_active`. Role and status changes MUST flow through `admin_manage_user_role` (`SECURITY DEFINER`).

---

## 2. Core Tables

### 2.1 `public.profiles`
- `id uuid primary key references auth.users(id) on delete cascade`
- `email text unique not null`
- `full_name text not null`
- `avatar_url text`
- `phone text`
- `address text`
- `driver_license_no text`
- `driver_license_path text` (private `client-documents` path)
- `role text not null default 'client' check (role in ('superadmin','owner','admin','staff','driver','client'))`
- `is_active boolean not null default true`
- `created_at`, `updated_at timestamptz`

### 2.2 `public.site_settings` (Singleton `id = 1`)
Controls zero-hardcode public UI and business policies:
- `id integer primary key default 1 check (id = 1)`
- `business_name`, `tagline`, `hero_title`, `hero_subtitle`, `hero_image_url`, `ticker_text`
- `ticker_enabled boolean default true`
- `contact_name`, `primary_phone`, `secondary_phone`, `whatsapp_number`, `other_phones text[]`, `contact_email`, `address`, `facebook_url`, `map_embed_url`, `video_embed_url`
- `public_sections jsonb` (`{ vehicles: true, tours: true, gallery: true, spots: true, foods: true, deals: true, news: true, ticker: true, video: true }`)
- `booking_rules jsonb` (`{ min_notice_hours: 12, default_deposit_percent: 30, cancellation_window_hours: 24, self_drive_deposit_centavos: 300000 }`)
- `payment_instructions jsonb` (Added in `0004`: `{ gcash_name, gcash_number, bank_name, bank_account_name, bank_account_number, instructions }`)
- `updated_at`, `updated_by uuid`

### 2.3 Fleet & Tour Catalog
- **`public.vehicles`**: `id uuid pk`, `slug unique`, `name`, `category` (`sedan | mpv | suv | van | motorbike`), `transmission` (`automatic | manual`), `seats integer`, `daily_rate_centavos bigint`, `with_driver_surcharge_centavos bigint default 0`, `supports_self_drive boolean`, `supports_with_driver boolean`, `plate_number`, `image_url`, `gallery_urls text[]`, `specs jsonb`, `status` (`available | maintenance | inactive`), `is_published boolean`, `sort_order integer`.
- **`public.tour_packages`**: `id uuid pk`, `slug unique`, `name`, `kind` (`vehicle | boat | mixed`), `blurb`, `poster_url`, `hero_image_url`, `gallery_urls text[]`, `inclusions text[]`, `stops jsonb` (`[{ name, fee_label, note }]`), `is_featured boolean`, `is_published boolean`, `sort_order integer`.
- **`public.tour_tiers`**: `id uuid pk`, `tour_id uuid fk -> tour_packages`, `code`, `label`, `pax_label`, `price_centavos bigint`, `sort_order integer`.
- **`public.tour_addons`**: `id uuid pk`, `tour_id uuid fk -> tour_packages`, `group_label`, `label`, `price_centavos bigint`, `is_quantity boolean`, `max_qty integer`, `sort_order integer`.

### 2.4 CMS Content Tables
- **`public.spots`**: `id uuid pk`, `slug unique`, `name`, `municipality`, `category`, `summary`, `entrance_fee_label`, `image_url`, `is_published boolean`, `sort_order integer`.
- **`public.local_foods`**: `id uuid pk`, `stop_name`, `food_name`, `description`, `price_label`, `is_published boolean`, `sort_order integer`.
- **`public.gallery_items`**: `id uuid pk`, `title`, `category` (`vehicles | destinations | island_hopping | boats | moments`), `caption`, `image_url`, `storage_path`, `is_published boolean`, `sort_order integer`, `uploaded_by uuid`.
- **`public.discounts`**: `id uuid pk`, `code unique`, `title`, `description`, `discount_type` (`percent | fixed`), `discount_value bigint` (percent `1–100` or centavos), `applies_to` (`all | vehicle | tour`), `min_spend_centavos bigint default 0`, `max_uses integer`, `used_count integer default 0`, `starts_at timestamptz`, `ends_at timestamptz`, `is_active boolean`, `is_published boolean`.
- **`public.news_updates`**: `id uuid pk`, `slug unique`, `title`, `category` (`promo | advisory | fleet | travel_tip | announcement`), `summary`, `content`, `cover_image_url`, `is_pinned boolean`, `is_published boolean`, `published_at timestamptz`, `author_id uuid`.

### 2.5 Bookings, Finances, Notifications & Audit
- **`public.bookings`**:
  - `id uuid pk`, `booking_code text unique` (e.g. `RJM-2026-0001`), `request_id uuid unique` (idempotency key)
  - `booking_source text not null check (booking_source in ('online','walk_in','call','email','whatsapp'))`
  - `service_type text not null check (service_type in ('vehicle','tour'))`
  - `client_id uuid references public.profiles(id) on delete set null`
  - `customer_name text not null`, `customer_email text`, `customer_phone text not null`, `customer_country text`
  - `vehicle_id uuid references public.vehicles(id) on delete set null`
  - `tour_id uuid references public.tour_packages(id) on delete set null`
  - `tier_id uuid references public.tour_tiers(id) on delete set null`
  - `driver_id uuid references public.profiles(id) on delete set null`
  - `rental_mode text check (rental_mode in ('self_drive','with_driver','tour_package','private_boat'))`
  - `start_date date not null`, `end_date date not null` (checked `end_date >= start_date`)
  - `pickup_location text`, `dropoff_location text`, `pax_count integer default 1`
  - `promo_code text`, `subtotal_centavos bigint`, `discount_centavos bigint default 0`, `total_centavos bigint`
  - `status text not null default 'pending' check (status in ('pending','confirmed','ongoing','completed','cancelled','no_show'))`
  - `payment_status text not null default 'unpaid' check (payment_status in ('unpaid','partial','paid','refunded'))`
  - `payment_proof_path text`, `payment_proof_uploaded_at timestamptz` (Added in `0004`: private `client-documents` path for GCash/bank payment proof)
  - `notes text`, `created_by uuid`, `created_at`, `updated_at timestamptz`
  - **Vehicle Overlap Protection**: Partial exclusion constraint `EXCLUDE USING gist (vehicle_id WITH =, daterange(start_date, end_date, '[]') WITH &&) WHERE (service_type = 'vehicle' AND vehicle_id IS NOT NULL AND status IN ('pending','confirmed','ongoing'))` (requires `btree_gist`).
- **`public.booking_items`**: Line items for selected tour add-ons/quantities (`label`, `quantity`, `unit_price_centavos`, `line_total_centavos`).
- **`public.financial_transactions`**: `id uuid pk`, `booking_id uuid fk`, `tx_type` (`payment | deposit | refund`), `payment_method` (`cash | gcash | bank_transfer | card`), `amount_centavos bigint not null`, `reference_no text`, `notes text`, `recorded_by uuid`, `recorded_at timestamptz`.
- **`public.expenses`**: `id uuid pk`, `category` (`fuel | maintenance | driver_allowance | boat_fee | marketing | permits | other`), `description text not null`, `amount_centavos bigint not null`, `vehicle_id uuid nullable`, `expense_date date not null`, `recorded_by uuid`, `created_at timestamptz`.
- **`public.notifications`**: `id uuid pk`, `user_id uuid references public.profiles(id) on delete cascade`, `booking_id uuid nullable`, `title text not null`, `message text not null`, `kind text` (`booking_created | booking_confirmed | status_changed | payment_recorded | promo | system`), `is_read boolean not null default false`, `created_at timestamptz` (added to `supabase_realtime` publication).
- **`public.audit_logs`**: `id uuid pk`, `actor_id uuid`, `action text`, `target_table text`, `target_id text`, `details jsonb`, `created_at timestamptz`.

---

## 3. Atomic RPC Functions (`SECURITY DEFINER`)

- `create_online_booking(...)` — Validates active client, validates promo code & vehicle availability, computes authoritative totals server-side in centavos, inserts `bookings` + `booking_items`, increments promo usage, and emits notifications to the client and active admins/staff.
- `create_staff_booking(...)` — Verifies `is_staff_or_above()`, records `booking_source` (`walk_in | call | email | whatsapp`), auto-matches `customer_email` to existing `profiles.id` if registered, validates overlap, and inserts `bookings` + notifications.
- `transition_booking_status(...)` — Enforces allowed state transitions (`pending -> confirmed/cancelled`, `confirmed -> ongoing/cancelled/no_show`, `ongoing -> completed`), assigns `driver_id` / `vehicle_id`, notifies client/driver, and logs to `audit_logs`.
- `record_financial_transaction(...)` — Records payment/deposit/refund, recomputes `bookings.payment_status`, notifies client, and logs audit entry.
- `admin_manage_user_role(...)` — Enforces `owner`/`superadmin` hierarchy rules and prevents superadmin self-demotion or self-deactivation.
- `submit_booking_payment_proof(p_booking_id, p_storage_path)` (Added in `0004`) — Allows booking owner (`authenticated`) to submit GCash/bank transfer proof path, notifies active staff/admin/owner/superadmin, and prevents tampering once `payment_status = 'paid'`.
- `get_vehicle_booked_dates(p_vehicle_id)` (Added in `0004`) — Returns non-PII `start_date`, `end_date`, and `status` for `pending`/`confirmed`/`ongoing` bookings so public/client UIs can display booked-date conflict notices (`anon, authenticated`).

---

## 4. Storage Buckets

| Bucket | Public | Max Size | Allowed MIME | Policy |
|---|---|---|---|---|
| `public-media` | `true` | `10 MB` | `image/webp`, `image/jpeg`, `image/png` | Public URL read by direct path (no broad `SELECT` listing policy); `INSERT`/`DELETE` restricted to `is_staff_or_above()`. |
| `client-documents` | `false` | `5 MB` | `image/webp`, `image/jpeg`, `image/png`, `application/pdf` | Signed URL access only for owning `client` (`user_id/` prefix) and `is_staff_or_above()`. |
