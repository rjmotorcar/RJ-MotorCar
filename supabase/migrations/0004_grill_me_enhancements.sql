-- ============================================================================
-- 0004_grill_me_enhancements.sql
-- 1. Payment instructions (GCash / Bank) in site_settings
-- 2. Payment proof path & timestamp on bookings + client upload RPC
-- 3. Public non-PII vehicle booked-dates availability RPC
-- ============================================================================

alter table public.site_settings
  add column if not exists payment_instructions jsonb not null default '{
    "gcash_name": "Samantha Jane R. Vallejo",
    "gcash_number": "09104654622",
    "bank_name": "",
    "bank_account_name": "",
    "bank_account_no": "",
    "notes": "Send your booking code as reference after confirmation."
  }'::jsonb;

alter table public.bookings
  add column if not exists payment_proof_path text,
  add column if not exists payment_proof_uploaded_at timestamptz;

-- Client payment proof submission RPC
create or replace function public.submit_booking_payment_proof(
  p_booking_id uuid,
  p_storage_path text
)
returns public.bookings
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_booking public.bookings%rowtype;
  v_updated public.bookings%rowtype;
begin
  if v_uid is null or not app_private.is_active() then
    raise exception 'Active authenticated account required';
  end if;

  if nullif(trim(p_storage_path), '') is null then
    raise exception 'Payment proof file path is required';
  end if;

  select * into v_booking from public.bookings where id = p_booking_id;
  if not found then
    raise exception 'Booking not found';
  end if;

  if v_booking.client_id <> v_uid and not app_private.is_staff_or_above() then
    raise exception 'Unauthorized';
  end if;

  update public.bookings
  set payment_proof_path = trim(p_storage_path),
      payment_proof_uploaded_at = now(),
      updated_at = now()
  where id = p_booking_id
  returning * into v_updated;

  perform app_private.notify_management(
    v_updated.id,
    'Payment Proof Uploaded',
    v_updated.customer_name || ' uploaded payment proof for ' || v_updated.booking_code || '.',
    'payment_recorded'
  );

  return v_updated;
end;
$$;

revoke execute on function public.submit_booking_payment_proof(uuid, text) from public, anon;
grant execute on function public.submit_booking_payment_proof(uuid, text) to authenticated;

-- Public non-PII vehicle booked-dates lookup (dates only, no customer data)
create or replace function public.get_vehicle_booked_dates(p_vehicle_id uuid)
returns table (start_date date, end_date date)
language sql
stable
security definer
set search_path = ''
as $$
  select b.start_date, b.end_date
  from public.bookings b
  where b.service_type = 'vehicle'
    and b.vehicle_id = p_vehicle_id
    and b.status in ('pending', 'confirmed', 'ongoing')
    and b.end_date >= (now() at time zone 'Asia/Manila')::date
  order by b.start_date asc;
$$;

grant execute on function public.get_vehicle_booked_dates(uuid) to anon, authenticated;
