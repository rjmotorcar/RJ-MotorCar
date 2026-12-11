-- ============================================================================
-- R.J MOTOCAR RENTALS & TOURS — INITIAL SUPABASE SCHEMA, RLS & RPCs
-- ============================================================================

create extension if not exists "pgcrypto";
create extension if not exists "btree_gist";

-- ----------------------------------------------------------------------------
-- 1. PRIVATE SECURITY SCHEMA (never exposed via PostgREST)
-- ----------------------------------------------------------------------------
create schema if not exists app_private;
revoke all on schema app_private from public, anon;
grant usage on schema app_private to authenticated;

-- ----------------------------------------------------------------------------
-- 2. PROFILES TABLE & AUTH TRIGGER
-- ----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  full_name text not null,
  avatar_url text,
  phone text,
  address text,
  driver_license_no text,
  driver_license_path text,
  role text not null default 'client'
    check (role in ('superadmin', 'owner', 'admin', 'staff', 'driver', 'client')),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_role_idx on public.profiles (role);
create index if not exists profiles_email_lower_idx on public.profiles (lower(email));

-- Role lookup helpers
create or replace function app_private.role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = (select auth.uid())
    and p.is_active = true
  limit 1;
$$;

create or replace function app_private.is_active()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    where p.id = (select auth.uid())
      and p.is_active = true
  );
$$;

create or replace function app_private.is_driver_or_above()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(app_private.role() in ('driver', 'staff', 'admin', 'owner', 'superadmin'), false);
$$;

create or replace function app_private.is_staff_or_above()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(app_private.role() in ('staff', 'admin', 'owner', 'superadmin'), false);
$$;

create or replace function app_private.is_admin_or_above()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(app_private.role() in ('admin', 'owner', 'superadmin'), false);
$$;

create or replace function app_private.is_owner_or_above()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(app_private.role() in ('owner', 'superadmin'), false);
$$;

create or replace function app_private.is_superadmin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(app_private.role() = 'superadmin', false);
$$;

grant execute on function app_private.role() to authenticated;
grant execute on function app_private.is_active() to authenticated;
grant execute on function app_private.is_driver_or_above() to authenticated;
grant execute on function app_private.is_staff_or_above() to authenticated;
grant execute on function app_private.is_admin_or_above() to authenticated;
grant execute on function app_private.is_owner_or_above() to authenticated;
grant execute on function app_private.is_superadmin() to authenticated;

-- Guard against client-side privilege escalation on public.profiles
create or replace function app_private.guard_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if current_setting('app.bypass_profile_guard', true) = 'on' then
    new.updated_at := now();
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.role := 'client';
    new.is_active := true;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if current_user in ('postgres', 'supabase_admin') then
      new.updated_at := now();
      return new;
    end if;

    if new.role is distinct from old.role or new.is_active is distinct from old.is_active then
      raise exception 'Direct modification of role or active status is not allowed';
    end if;
    new.updated_at := now();
    return new;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_guard_profile on public.profiles;
create trigger trg_guard_profile
  before insert or update on public.profiles
  for each row execute function app_private.guard_profile();

-- Auto-create profile on Google OAuth / Auth signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_avatar text;
begin
  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, 'guest'), '@', 1)
  );
  v_avatar := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'avatar_url'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'picture'), '')
  );

  insert into public.profiles (id, email, full_name, avatar_url, role, is_active)
  values (new.id, coalesce(new.email, ''), v_name, v_avatar, 'client', true)
  on conflict (id) do update
    set email = excluded.email,
        full_name = coalesce(nullif(public.profiles.full_name, ''), excluded.full_name),
        avatar_url = coalesce(public.profiles.avatar_url, excluded.avatar_url),
        updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;

create policy "profiles_select_own_or_staff"
  on public.profiles for select
  to authenticated
  using (
    id = (select auth.uid())
    or (select app_private.is_staff_or_above())
  );

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (id = (select auth.uid()) and (select app_private.is_active()))
  with check (id = (select auth.uid()));

-- ----------------------------------------------------------------------------
-- 3. SITE SETTINGS (Zero-hardcode public controller)
-- ----------------------------------------------------------------------------
create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  business_name text not null default 'R.J Motocar Rentals and Tours',
  tagline text not null default 'Bohol Vehicle Rentals & Private Tours',
  hero_title text not null default 'Drive Bohol at your own pace',
  hero_subtitle text not null default 'Clean self-drive cars, vans with driver, and private Bohol day tours.',
  hero_image_url text default '/images/gallery/anda-white-beach.jpg',
  ticker_text text not null default 'Private Bohol tours, self-drive rentals, and airport/seaport pick-up across Tagbilaran, Panglao & Calape.',
  ticker_enabled boolean not null default true,
  contact_name text not null default 'Samantha Jane R. Vallejo',
  primary_phone text not null default '09104654622',
  secondary_phone text not null default '090548049070',
  whatsapp_number text not null default '639104654622',
  other_phones text[] not null default array['09703695668', '09171638283', '09090550985'],
  contact_email text not null default 'vallejosamantha14@gmail.com',
  address text not null default 'Cabayugan, Calape, Bohol & Manga, Tagbilaran City, Bohol',
  facebook_url text not null default 'https://www.facebook.com/',
  map_embed_url text not null default 'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d6410.161551397284!2d123.85630820833124!3d9.692199026347334!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x33aa4b8d0358cafd%3A0xa5e4623de6ddd1f3!2sManga%2C%20Tagbilaran%20City%2C%20Bohol!5e0!3m2!1sen!2sph!4v1754611018381!5m2!1sen!2sph',
  video_embed_url text not null default 'https://www.youtube.com/embed/U3pMgDY1Bgg',
  public_sections jsonb not null default '{"vehicles":true,"tours":true,"gallery":true,"spots":true,"foods":true,"deals":true,"news":true,"ticker":true,"video":true}'::jsonb,
  booking_rules jsonb not null default '{"min_notice_hours":12,"default_deposit_percent":30,"cancellation_window_hours":24,"self_drive_deposit_centavos":300000}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.profiles(id) on delete set null
);

alter table public.site_settings enable row level security;

create policy "site_settings_public_read"
  on public.site_settings for select
  to anon, authenticated
  using (true);

create policy "site_settings_superadmin_write"
  on public.site_settings for all
  to authenticated
  using ((select app_private.is_superadmin()))
  with check ((select app_private.is_superadmin()));

-- ----------------------------------------------------------------------------
-- 4. CATALOG TABLES (Vehicles, Tours, Spots, Foods, Gallery, Promos, News)
-- ----------------------------------------------------------------------------
create table if not exists public.vehicles (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  category text not null check (category in ('sedan', 'mpv', 'suv', 'van', 'motorbike')),
  transmission text not null default 'automatic' check (transmission in ('automatic', 'manual')),
  seats integer not null check (seats > 0),
  daily_rate_centavos bigint not null check (daily_rate_centavos >= 0),
  with_driver_surcharge_centavos bigint not null default 0 check (with_driver_surcharge_centavos >= 0),
  supports_self_drive boolean not null default true,
  supports_with_driver boolean not null default true,
  plate_number text,
  image_url text not null,
  gallery_urls text[] not null default '{}',
  specs jsonb not null default '{}'::jsonb,
  status text not null default 'available' check (status in ('available', 'maintenance', 'inactive')),
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists vehicles_published_sort_idx on public.vehicles (is_published, sort_order);

alter table public.vehicles enable row level security;

create policy "vehicles_read"
  on public.vehicles for select
  to anon, authenticated
  using (
    is_published = true
    or ((select auth.role()) = 'authenticated' and (select app_private.is_staff_or_above()))
  );

create policy "vehicles_admin_write"
  on public.vehicles for all
  to authenticated
  using ((select app_private.is_admin_or_above()))
  with check ((select app_private.is_admin_or_above()));

create table if not exists public.tour_packages (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  kind text not null default 'vehicle' check (kind in ('vehicle', 'boat', 'mixed')),
  blurb text not null,
  poster_url text,
  hero_image_url text not null,
  gallery_urls text[] not null default '{}',
  inclusions text[] not null default '{}',
  stops jsonb not null default '[]'::jsonb,
  is_featured boolean not null default false,
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tour_packages_published_sort_idx on public.tour_packages (is_published, sort_order);

alter table public.tour_packages enable row level security;

create policy "tours_read"
  on public.tour_packages for select
  to anon, authenticated
  using (
    is_published = true
    or ((select auth.role()) = 'authenticated' and (select app_private.is_staff_or_above()))
  );

create policy "tours_admin_write"
  on public.tour_packages for all
  to authenticated
  using ((select app_private.is_admin_or_above()))
  with check ((select app_private.is_admin_or_above()));

create table if not exists public.tour_tiers (
  id uuid primary key default gen_random_uuid(),
  tour_id uuid not null references public.tour_packages(id) on delete cascade,
  code text not null,
  label text not null,
  pax_label text not null,
  price_centavos bigint not null check (price_centavos >= 0),
  sort_order integer not null default 0
);

create index if not exists tour_tiers_tour_id_idx on public.tour_tiers (tour_id, sort_order);

alter table public.tour_tiers enable row level security;

create policy "tour_tiers_read"
  on public.tour_tiers for select
  to anon, authenticated
  using (true);

create policy "tour_tiers_admin_write"
  on public.tour_tiers for all
  to authenticated
  using ((select app_private.is_admin_or_above()))
  with check ((select app_private.is_admin_or_above()));

create table if not exists public.tour_addons (
  id uuid primary key default gen_random_uuid(),
  tour_id uuid not null references public.tour_packages(id) on delete cascade,
  group_label text not null,
  label text not null,
  price_centavos bigint not null check (price_centavos >= 0),
  is_quantity boolean not null default false,
  max_qty integer not null default 15,
  sort_order integer not null default 0
);

create index if not exists tour_addons_tour_id_idx on public.tour_addons (tour_id, sort_order);

alter table public.tour_addons enable row level security;

create policy "tour_addons_read"
  on public.tour_addons for select
  to anon, authenticated
  using (true);

create policy "tour_addons_admin_write"
  on public.tour_addons for all
  to authenticated
  using ((select app_private.is_admin_or_above()))
  with check ((select app_private.is_admin_or_above()));

create table if not exists public.spots (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  municipality text not null default 'Bohol',
  category text not null default 'Nature',
  summary text not null,
  entrance_fee_label text,
  image_url text not null,
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

alter table public.spots enable row level security;

create policy "spots_read"
  on public.spots for select
  to anon, authenticated
  using (
    is_published = true
    or ((select auth.role()) = 'authenticated' and (select app_private.is_staff_or_above()))
  );

create policy "spots_staff_write"
  on public.spots for all
  to authenticated
  using ((select app_private.is_staff_or_above()))
  with check ((select app_private.is_staff_or_above()));

create table if not exists public.local_foods (
  id uuid primary key default gen_random_uuid(),
  stop_name text not null,
  food_name text not null,
  description text not null,
  price_label text not null,
  is_published boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists local_foods_stop_idx on public.local_foods (stop_name, sort_order);

alter table public.local_foods enable row level security;

create policy "local_foods_read"
  on public.local_foods for select
  to anon, authenticated
  using (
    is_published = true
    or ((select auth.role()) = 'authenticated' and (select app_private.is_staff_or_above()))
  );

create policy "local_foods_staff_write"
  on public.local_foods for all
  to authenticated
  using ((select app_private.is_staff_or_above()))
  with check ((select app_private.is_staff_or_above()));

create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null check (category in ('vehicles', 'destinations', 'island_hopping', 'boats', 'moments')),
  caption text,
  image_url text not null,
  storage_path text,
  is_published boolean not null default true,
  sort_order integer not null default 0,
  uploaded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists gallery_items_cat_sort_idx on public.gallery_items (category, sort_order);

alter table public.gallery_items enable row level security;

create policy "gallery_read"
  on public.gallery_items for select
  to anon, authenticated
  using (
    is_published = true
    or ((select auth.role()) = 'authenticated' and (select app_private.is_staff_or_above()))
  );

create policy "gallery_staff_write"
  on public.gallery_items for all
  to authenticated
  using ((select app_private.is_staff_or_above()))
  with check ((select app_private.is_staff_or_above()));

create table if not exists public.discounts (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  title text not null,
  description text,
  discount_type text not null check (discount_type in ('percent', 'fixed')),
  discount_value bigint not null check (discount_value > 0),
  applies_to text not null default 'all' check (applies_to in ('all', 'vehicle', 'tour')),
  min_spend_centavos bigint not null default 0,
  max_uses integer,
  used_count integer not null default 0,
  starts_at timestamptz,
  ends_at timestamptz,
  is_active boolean not null default true,
  is_published boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.discounts enable row level security;

create policy "discounts_read"
  on public.discounts for select
  to anon, authenticated
  using (
    (is_published = true and is_active = true)
    or ((select auth.role()) = 'authenticated' and (select app_private.is_staff_or_above()))
  );

create policy "discounts_admin_write"
  on public.discounts for all
  to authenticated
  using ((select app_private.is_admin_or_above()))
  with check ((select app_private.is_admin_or_above()));

create table if not exists public.news_updates (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  category text not null default 'announcement'
    check (category in ('promo', 'advisory', 'fleet', 'travel_tip', 'announcement')),
  summary text not null,
  content text not null,
  cover_image_url text,
  is_pinned boolean not null default false,
  is_published boolean not null default true,
  published_at timestamptz not null default now(),
  author_id uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.news_updates enable row level security;

create policy "news_read"
  on public.news_updates for select
  to anon, authenticated
  using (
    is_published = true
    or ((select auth.role()) = 'authenticated' and (select app_private.is_staff_or_above()))
  );

create policy "news_staff_write"
  on public.news_updates for all
  to authenticated
  using ((select app_private.is_staff_or_above()))
  with check ((select app_private.is_staff_or_above()));

-- ----------------------------------------------------------------------------
-- 5. BOOKINGS, BOOKING ITEMS, FINANCES, NOTIFICATIONS & AUDIT
-- ----------------------------------------------------------------------------
create sequence if not exists public.booking_code_seq start 1001;

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_code text unique not null default ('RJM-' || to_char(now() at time zone 'Asia/Manila', 'YYYY') || '-' || lpad(nextval('public.booking_code_seq')::text, 4, '0')),
  request_id uuid unique not null default gen_random_uuid(),
  booking_source text not null default 'online'
    check (booking_source in ('online', 'walk_in', 'call', 'email', 'whatsapp')),
  service_type text not null check (service_type in ('vehicle', 'tour')),
  client_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_email text,
  customer_phone text not null,
  customer_country text,
  vehicle_id uuid references public.vehicles(id) on delete set null,
  tour_id uuid references public.tour_packages(id) on delete set null,
  tier_id uuid references public.tour_tiers(id) on delete set null,
  driver_id uuid references public.profiles(id) on delete set null,
  rental_mode text not null default 'with_driver'
    check (rental_mode in ('self_drive', 'with_driver', 'tour_package', 'private_boat')),
  start_date date not null,
  end_date date not null,
  pickup_location text,
  dropoff_location text,
  pax_count integer not null default 1 check (pax_count > 0),
  promo_code text,
  subtotal_centavos bigint not null check (subtotal_centavos >= 0),
  discount_centavos bigint not null default 0 check (discount_centavos >= 0),
  total_centavos bigint not null check (total_centavos >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'ongoing', 'completed', 'cancelled', 'no_show')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'partial', 'paid', 'refunded')),
  notes text,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_dates_valid check (end_date >= start_date)
);

-- Prevent double-booking a physical vehicle on overlapping active dates
alter table public.bookings
  drop constraint if exists bookings_no_vehicle_overlap;
alter table public.bookings
  add constraint bookings_no_vehicle_overlap
  exclude using gist (
    vehicle_id with =,
    daterange(start_date, end_date, '[]') with &&
  )
  where (service_type = 'vehicle' and vehicle_id is not null and status in ('pending', 'confirmed', 'ongoing'));

create index if not exists bookings_client_id_idx on public.bookings (client_id);
create index if not exists bookings_driver_id_idx on public.bookings (driver_id);
create index if not exists bookings_vehicle_id_idx on public.bookings (vehicle_id);
create index if not exists bookings_tour_id_idx on public.bookings (tour_id);
create index if not exists bookings_status_dates_idx on public.bookings (status, start_date, end_date);

alter table public.bookings enable row level security;

create policy "bookings_select_scoped"
  on public.bookings for select
  to authenticated
  using (
    client_id = (select auth.uid())
    or driver_id = (select auth.uid())
    or (select app_private.is_staff_or_above())
  );

-- All writes happen via SECURITY DEFINER RPCs (create_online_booking, create_staff_booking, transition_booking_status)

create table if not exists public.booking_items (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  label text not null,
  quantity integer not null default 1 check (quantity > 0),
  unit_price_centavos bigint not null check (unit_price_centavos >= 0),
  line_total_centavos bigint not null check (line_total_centavos >= 0)
);

create index if not exists booking_items_booking_id_idx on public.booking_items (booking_id);

alter table public.booking_items enable row level security;

create policy "booking_items_select_scoped"
  on public.booking_items for select
  to authenticated
  using (
    exists (
      select 1 from public.bookings b
      where b.id = booking_id
        and (
          b.client_id = (select auth.uid())
          or b.driver_id = (select auth.uid())
          or (select app_private.is_staff_or_above())
        )
    )
  );

create table if not exists public.financial_transactions (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  tx_type text not null check (tx_type in ('payment', 'deposit', 'refund')),
  payment_method text not null check (payment_method in ('cash', 'gcash', 'bank_transfer', 'card')),
  amount_centavos bigint not null check (amount_centavos > 0),
  reference_no text,
  notes text,
  recorded_by uuid references public.profiles(id) on delete set null,
  recorded_at timestamptz not null default now()
);

create index if not exists fin_tx_booking_id_idx on public.financial_transactions (booking_id);
create index if not exists fin_tx_recorded_at_idx on public.financial_transactions (recorded_at desc);

alter table public.financial_transactions enable row level security;

create policy "fin_tx_select_scoped"
  on public.financial_transactions for select
  to authenticated
  using (
    (select app_private.is_staff_or_above())
    or exists (
      select 1 from public.bookings b
      where b.id = booking_id and b.client_id = (select auth.uid())
    )
  );

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('fuel', 'maintenance', 'driver_allowance', 'boat_fee', 'marketing', 'permits', 'other')),
  description text not null,
  amount_centavos bigint not null check (amount_centavos > 0),
  vehicle_id uuid references public.vehicles(id) on delete set null,
  expense_date date not null default (now() at time zone 'Asia/Manila')::date,
  recorded_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists expenses_date_idx on public.expenses (expense_date desc);
create index if not exists expenses_vehicle_idx on public.expenses (vehicle_id);

alter table public.expenses enable row level security;

create policy "expenses_admin_only"
  on public.expenses for all
  to authenticated
  using ((select app_private.is_admin_or_above()))
  with check ((select app_private.is_admin_or_above()));

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete cascade,
  title text not null,
  message text not null,
  kind text not null default 'system'
    check (kind in ('booking_created', 'booking_confirmed', 'status_changed', 'payment_recorded', 'promo', 'system')),
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_unread_idx on public.notifications (user_id, is_read, created_at desc);

alter table public.notifications enable row level security;

create policy "notifications_own_read"
  on public.notifications for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "notifications_own_update"
  on public.notifications for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_table text not null,
  target_id text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_logs_created_idx on public.audit_logs (created_at desc);

alter table public.audit_logs enable row level security;

create policy "audit_logs_owner_superadmin"
  on public.audit_logs for select
  to authenticated
  using ((select app_private.is_owner_or_above()));

-- Enable Supabase Realtime for notifications & bookings
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'notifications'
  ) then
    alter publication supabase_realtime add table public.notifications;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'bookings'
  ) then
    alter publication supabase_realtime add table public.bookings;
  end if;
end $$;

-- ----------------------------------------------------------------------------
-- 6. ATOMIC SECURITY DEFINER RPCs
-- ----------------------------------------------------------------------------

-- Helper to notify all active staff/admin/owner/superadmin
create or replace function app_private.notify_management(
  p_booking_id uuid,
  p_title text,
  p_message text,
  p_kind text
)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.notifications (user_id, booking_id, title, message, kind)
  select id, p_booking_id, p_title, p_message, p_kind
  from public.profiles
  where is_active = true
    and role in ('staff', 'admin', 'owner', 'superadmin');
$$;

-- 6.1 Online Booking RPC (Client Google-authenticated)
create or replace function public.create_online_booking(
  p_request_id uuid,
  p_service_type text,
  p_vehicle_id uuid default null,
  p_tour_id uuid default null,
  p_tier_id uuid default null,
  p_rental_mode text default 'with_driver',
  p_start_date date default current_date,
  p_end_date date default current_date,
  p_pickup_location text default null,
  p_dropoff_location text default null,
  p_pax_count integer default 1,
  p_customer_name text default null,
  p_customer_phone text default null,
  p_customer_country text default null,
  p_promo_code text default null,
  p_addons jsonb default '[]'::jsonb,
  p_notes text default null
)
returns public.bookings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_profile public.profiles%rowtype;
  v_existing public.bookings%rowtype;
  v_vehicle public.vehicles%rowtype;
  v_tour public.tour_packages%rowtype;
  v_tier public.tour_tiers%rowtype;
  v_discount public.discounts%rowtype;
  v_days integer;
  v_subtotal bigint := 0;
  v_discount_amt bigint := 0;
  v_total bigint := 0;
  v_addon jsonb;
  v_addon_row public.tour_addons%rowtype;
  v_qty integer;
  v_booking public.bookings%rowtype;
begin
  if v_uid is null or not app_private.is_active() then
    raise exception 'Active authenticated account required';
  end if;

  -- Idempotency guard
  select * into v_existing from public.bookings where request_id = p_request_id;
  if found then
    return v_existing;
  end if;

  if p_end_date < p_start_date then
    raise exception 'End date must be on or after start date';
  end if;

  select * into v_profile from public.profiles where id = v_uid;
  v_days := (p_end_date - p_start_date) + 1;

  if p_service_type = 'vehicle' then
    select * into v_vehicle from public.vehicles where id = p_vehicle_id and is_published = true;
    if not found or v_vehicle.status <> 'available' then
      raise exception 'Selected vehicle is not available';
    end if;
    if p_rental_mode = 'self_drive' and not v_vehicle.supports_self_drive then
      raise exception 'Self-drive is not enabled for this vehicle';
    end if;
    if p_rental_mode = 'with_driver' and not v_vehicle.supports_with_driver then
      raise exception 'With-driver mode is not enabled for this vehicle';
    end if;
    v_subtotal := v_days * (
      v_vehicle.daily_rate_centavos +
      case when p_rental_mode = 'with_driver' then v_vehicle.with_driver_surcharge_centavos else 0 end
    );
  elsif p_service_type = 'tour' then
    select * into v_tour from public.tour_packages where id = p_tour_id and is_published = true;
    if not found then
      raise exception 'Selected tour package not found';
    end if;
    select * into v_tier from public.tour_tiers where id = p_tier_id and tour_id = p_tour_id;
    if not found then
      raise exception 'Selected tour tier not found';
    end if;
    v_subtotal := v_tier.price_centavos;

    for v_addon in select * from jsonb_array_elements(coalesce(p_addons, '[]'::jsonb)) loop
      select * into v_addon_row
      from public.tour_addons
      where id = (v_addon ->> 'addon_id')::uuid and tour_id = p_tour_id;
      if found then
        v_qty := greatest(1, least(v_addon_row.max_qty, coalesce((v_addon ->> 'quantity')::integer, 1)));
        v_subtotal := v_subtotal + (v_addon_row.price_centavos * v_qty);
      end if;
    end loop;
  else
    raise exception 'Invalid service type';
  end if;

  -- Promo evaluation
  if nullif(trim(p_promo_code), '') is not null then
    select * into v_discount
    from public.discounts
    where upper(code) = upper(trim(p_promo_code))
      and is_active = true
      and (starts_at is null or starts_at <= now())
      and (ends_at is null or ends_at >= now())
      and (applies_to = 'all' or applies_to = p_service_type)
      and (max_uses is null or used_count < max_uses)
      and v_subtotal >= min_spend_centavos;

    if not found then
      raise exception 'Promo code is invalid, expired, or minimum spend not met';
    end if;

    if v_discount.discount_type = 'percent' then
      v_discount_amt := (v_subtotal * v_discount.discount_value) / 100;
    else
      v_discount_amt := least(v_subtotal, v_discount.discount_value);
    end if;

    update public.discounts set used_count = used_count + 1 where id = v_discount.id;
  end if;

  v_total := greatest(0, v_subtotal - v_discount_amt);

  insert into public.bookings (
    request_id, booking_source, service_type, client_id,
    customer_name, customer_email, customer_phone, customer_country,
    vehicle_id, tour_id, tier_id, rental_mode,
    start_date, end_date, pickup_location, dropoff_location, pax_count,
    promo_code, subtotal_centavos, discount_centavos, total_centavos,
    status, notes, created_by
  ) values (
    p_request_id, 'online', p_service_type, v_uid,
    coalesce(nullif(trim(p_customer_name), ''), v_profile.full_name),
    v_profile.email,
    coalesce(nullif(trim(p_customer_phone), ''), v_profile.phone, 'N/A'),
    p_customer_country,
    p_vehicle_id, p_tour_id, p_tier_id, p_rental_mode,
    p_start_date, p_end_date, p_pickup_location, p_dropoff_location, greatest(1, p_pax_count),
    case when v_discount_amt > 0 then upper(trim(p_promo_code)) else null end,
    v_subtotal, v_discount_amt, v_total,
    'pending', p_notes, v_uid
  )
  returning * into v_booking;

  if p_service_type = 'tour' then
    for v_addon in select * from jsonb_array_elements(coalesce(p_addons, '[]'::jsonb)) loop
      select * into v_addon_row
      from public.tour_addons
      where id = (v_addon ->> 'addon_id')::uuid and tour_id = p_tour_id;
      if found then
        v_qty := greatest(1, least(v_addon_row.max_qty, coalesce((v_addon ->> 'quantity')::integer, 1)));
        insert into public.booking_items (booking_id, label, quantity, unit_price_centavos, line_total_centavos)
        values (v_booking.id, v_addon_row.label, v_qty, v_addon_row.price_centavos, v_addon_row.price_centavos * v_qty);
      end if;
    end loop;
  end if;

  insert into public.notifications (user_id, booking_id, title, message, kind)
  values (
    v_uid,
    v_booking.id,
    'Booking Request Received',
    'Your booking ' || v_booking.booking_code || ' is pending confirmation.',
    'booking_created'
  );

  perform app_private.notify_management(
    v_booking.id,
    'New Online Booking',
    v_booking.customer_name || ' submitted ' || v_booking.booking_code || '.',
    'booking_created'
  );

  return v_booking;
end;
$$;

grant execute on function public.create_online_booking(
  uuid, text, uuid, uuid, uuid, text, date, date, text, text, integer, text, text, text, text, jsonb, text
) to authenticated;

-- 6.2 Staff/Admin Walk-In, Call, Email, WhatsApp Booking RPC
create or replace function public.create_staff_booking(
  p_request_id uuid,
  p_booking_source text,
  p_service_type text,
  p_customer_name text,
  p_customer_phone text,
  p_customer_email text default null,
  p_vehicle_id uuid default null,
  p_tour_id uuid default null,
  p_tier_id uuid default null,
  p_driver_id uuid default null,
  p_rental_mode text default 'with_driver',
  p_start_date date default current_date,
  p_end_date date default current_date,
  p_pickup_location text default null,
  p_pax_count integer default 1,
  p_total_centavos bigint default null,
  p_initial_status text default 'confirmed',
  p_notes text default null
)
returns public.bookings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_existing public.bookings%rowtype;
  v_matched_client_id uuid;
  v_calc_total bigint := 0;
  v_days integer;
  v_vehicle public.vehicles%rowtype;
  v_tier public.tour_tiers%rowtype;
  v_booking public.bookings%rowtype;
begin
  if not app_private.is_staff_or_above() then
    raise exception 'Staff or management privileges required';
  end if;

  if p_booking_source not in ('walk_in', 'call', 'email', 'whatsapp', 'online') then
    raise exception 'Invalid booking source';
  end if;

  select * into v_existing from public.bookings where request_id = p_request_id;
  if found then
    return v_existing;
  end if;

  if nullif(trim(p_customer_email), '') is not null then
    select id into v_matched_client_id
    from public.profiles
    where lower(email) = lower(trim(p_customer_email))
    limit 1;
  end if;

  v_days := greatest(1, (p_end_date - p_start_date) + 1);

  if p_total_centavos is not null and p_total_centavos >= 0 then
    v_calc_total := p_total_centavos;
  elsif p_service_type = 'vehicle' and p_vehicle_id is not null then
    select * into v_vehicle from public.vehicles where id = p_vehicle_id;
    v_calc_total := v_days * coalesce(v_vehicle.daily_rate_centavos, 0);
  elsif p_service_type = 'tour' and p_tier_id is not null then
    select * into v_tier from public.tour_tiers where id = p_tier_id;
    v_calc_total := coalesce(v_tier.price_centavos, 0);
  end if;

  insert into public.bookings (
    request_id, booking_source, service_type, client_id,
    customer_name, customer_email, customer_phone,
    vehicle_id, tour_id, tier_id, driver_id, rental_mode,
    start_date, end_date, pickup_location, pax_count,
    subtotal_centavos, discount_centavos, total_centavos,
    status, notes, created_by
  ) values (
    p_request_id, p_booking_source, p_service_type, v_matched_client_id,
    trim(p_customer_name), nullif(trim(p_customer_email), ''), trim(p_customer_phone),
    p_vehicle_id, p_tour_id, p_tier_id, p_driver_id, p_rental_mode,
    p_start_date, p_end_date, p_pickup_location, greatest(1, p_pax_count),
    v_calc_total, 0, v_calc_total,
    case when p_initial_status in ('pending', 'confirmed') then p_initial_status else 'confirmed' end,
    p_notes, v_uid
  )
  returning * into v_booking;

  if v_matched_client_id is not null then
    insert into public.notifications (user_id, booking_id, title, message, kind)
    values (
      v_matched_client_id,
      v_booking.id,
      'Reservation Logged',
      'Booking ' || v_booking.booking_code || ' (' || replace(p_booking_source, '_', ' ') || ') was added to your account.',
      'booking_confirmed'
    );
  end if;

  if p_driver_id is not null then
    insert into public.notifications (user_id, booking_id, title, message, kind)
    values (
      p_driver_id,
      v_booking.id,
      'New Trip Assigned',
      'You are assigned to ' || v_booking.booking_code || ' on ' || v_booking.start_date::text || '.',
      'status_changed'
    );
  end if;

  insert into public.audit_logs (actor_id, action, target_table, target_id, details)
  values (v_uid, 'create_staff_booking', 'bookings', v_booking.id::text, jsonb_build_object('source', p_booking_source, 'code', v_booking.booking_code));

  return v_booking;
end;
$$;

grant execute on function public.create_staff_booking(
  uuid, text, text, text, text, text, uuid, uuid, uuid, uuid, text, date, date, text, integer, bigint, text, text
) to authenticated;

-- 6.3 Booking Status Transition & Assignment RPC
create or replace function public.transition_booking_status(
  p_booking_id uuid,
  p_new_status text,
  p_driver_id uuid default null,
  p_vehicle_id uuid default null,
  p_notes text default null
)
returns public.bookings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_role text := app_private.role();
  v_booking public.bookings%rowtype;
  v_updated public.bookings%rowtype;
begin
  if v_uid is null or v_role is null then
    raise exception 'Authentication required';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id;
  if not found then
    raise exception 'Booking not found';
  end if;

  if v_role = 'client' then
    if v_booking.client_id <> v_uid or p_new_status <> 'cancelled' or v_booking.status not in ('pending', 'confirmed') then
      raise exception 'Clients may only cancel their own pending or confirmed bookings';
    end if;
  elsif v_role = 'driver' then
    if v_booking.driver_id <> v_uid or p_new_status not in ('ongoing', 'completed') then
      raise exception 'Drivers may only start or complete their assigned trips';
    end if;
  elsif not app_private.is_staff_or_above() then
    raise exception 'Unauthorized';
  end if;

  update public.bookings
  set status = p_new_status,
      driver_id = coalesce(p_driver_id, driver_id),
      vehicle_id = coalesce(p_vehicle_id, vehicle_id),
      notes = coalesce(nullif(trim(p_notes), ''), notes),
      updated_at = now()
  where id = p_booking_id
  returning * into v_updated;

  if v_updated.client_id is not null then
    insert into public.notifications (user_id, booking_id, title, message, kind)
    values (
      v_updated.client_id,
      v_updated.id,
      'Booking ' || initcap(replace(p_new_status, '_', ' ')),
      'Booking ' || v_updated.booking_code || ' is now ' || replace(p_new_status, '_', ' ') || '.',
      case when p_new_status = 'confirmed' then 'booking_confirmed' else 'status_changed' end
    );
  end if;

  if p_driver_id is not null and p_driver_id is distinct from v_booking.driver_id then
    insert into public.notifications (user_id, booking_id, title, message, kind)
    values (
      p_driver_id,
      v_updated.id,
      'Trip Assigned',
      'You are assigned to booking ' || v_updated.booking_code || ' (' || v_updated.start_date::text || ').',
      'status_changed'
    );
  end if;

  insert into public.audit_logs (actor_id, action, target_table, target_id, details)
  values (v_uid, 'transition_booking_status', 'bookings', v_updated.id::text, jsonb_build_object('from', v_booking.status, 'to', p_new_status));

  return v_updated;
end;
$$;

grant execute on function public.transition_booking_status(uuid, text, uuid, uuid, text) to authenticated;

-- 6.4 Record Financial Transaction RPC
create or replace function public.record_financial_transaction(
  p_booking_id uuid,
  p_tx_type text,
  p_payment_method text,
  p_amount_centavos bigint,
  p_reference_no text default null,
  p_notes text default null
)
returns public.financial_transactions
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_booking public.bookings%rowtype;
  v_tx public.financial_transactions%rowtype;
  v_net_paid bigint;
  v_new_payment_status text;
begin
  if p_tx_type = 'refund' then
    if not app_private.is_admin_or_above() then
      raise exception 'Admin or Owner privileges required for refunds';
    end if;
  elsif not app_private.is_staff_or_above() then
    raise exception 'Staff or management privileges required';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id;
  if not found then
    raise exception 'Booking not found';
  end if;

  insert into public.financial_transactions (
    booking_id, tx_type, payment_method, amount_centavos, reference_no, notes, recorded_by
  ) values (
    p_booking_id, p_tx_type, p_payment_method, p_amount_centavos, p_reference_no, p_notes, v_uid
  )
  returning * into v_tx;

  select coalesce(sum(
    case
      when tx_type in ('payment', 'deposit') then amount_centavos
      when tx_type = 'refund' then -amount_centavos
      else 0
    end
  ), 0) into v_net_paid
  from public.financial_transactions
  where booking_id = p_booking_id;

  if v_net_paid <= 0 and p_tx_type = 'refund' then
    v_new_payment_status := 'refunded';
  elsif v_net_paid >= v_booking.total_centavos and v_booking.total_centavos > 0 then
    v_new_payment_status := 'paid';
  elsif v_net_paid > 0 then
    v_new_payment_status := 'partial';
  else
    v_new_payment_status := 'unpaid';
  end if;

  update public.bookings
  set payment_status = v_new_payment_status, updated_at = now()
  where id = p_booking_id;

  if v_booking.client_id is not null then
    insert into public.notifications (user_id, booking_id, title, message, kind)
    values (
      v_booking.client_id,
      p_booking_id,
      'Payment Update',
      initcap(p_tx_type) || ' recorded for ' || v_booking.booking_code || '.',
      'payment_recorded'
    );
  end if;

  insert into public.audit_logs (actor_id, action, target_table, target_id, details)
  values (v_uid, 'record_financial_transaction', 'financial_transactions', v_tx.id::text, jsonb_build_object('tx_type', p_tx_type, 'amount_centavos', p_amount_centavos));

  return v_tx;
end;
$$;

grant execute on function public.record_financial_transaction(uuid, text, text, bigint, text, text) to authenticated;

-- 6.5 Admin User Role & Status Management RPC
create or replace function public.admin_manage_user_role(
  p_target_user_id uuid,
  p_new_role text,
  p_is_active boolean
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_caller_role text := app_private.role();
  v_target public.profiles%rowtype;
  v_updated public.profiles%rowtype;
begin
  if not app_private.is_owner_or_above() then
    raise exception 'Owner or Superadmin privileges required';
  end if;

  if p_new_role not in ('superadmin', 'owner', 'admin', 'staff', 'driver', 'client') then
    raise exception 'Invalid role';
  end if;

  if p_target_user_id = v_uid and (p_new_role <> v_caller_role or p_is_active = false) then
    raise exception 'Self-demotion or self-deactivation is blocked';
  end if;

  select * into v_target from public.profiles where id = p_target_user_id;
  if not found then
    raise exception 'Target user not found';
  end if;

  if v_caller_role <> 'superadmin' then
    if v_target.role in ('superadmin', 'owner') or p_new_role in ('superadmin', 'owner') then
      raise exception 'Only Superadmin may manage Owner or Superadmin accounts';
    end if;
  end if;

  perform set_config('app.bypass_profile_guard', 'on', true);

  update public.profiles
  set role = p_new_role,
      is_active = p_is_active,
      updated_at = now()
  where id = p_target_user_id
  returning * into v_updated;

  insert into public.audit_logs (actor_id, action, target_table, target_id, details)
  values (v_uid, 'admin_manage_user_role', 'profiles', p_target_user_id::text, jsonb_build_object('role', p_new_role, 'is_active', p_is_active));

  return v_updated;
end;
$$;

grant execute on function public.admin_manage_user_role(uuid, text, boolean) to authenticated;

-- ----------------------------------------------------------------------------
-- 7. STORAGE BUCKETS & POLICIES
-- ----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('public-media', 'public-media', true, 10485760, array['image/webp', 'image/jpeg', 'image/png']),
  ('client-documents', 'client-documents', false, 5242880, array['image/webp', 'image/jpeg', 'image/png', 'application/pdf'])
on conflict (id) do nothing;

create policy "public_media_staff_insert"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'public-media' and (select app_private.is_staff_or_above()));

create policy "public_media_staff_delete"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'public-media' and (select app_private.is_staff_or_above()));

create policy "client_docs_owner_or_staff_select"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'client-documents'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select app_private.is_staff_or_above())
    )
  );

create policy "client_docs_owner_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'client-documents'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "client_docs_owner_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'client-documents'
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or (select app_private.is_admin_or_above())
    )
  );
