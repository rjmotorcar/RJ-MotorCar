-- ============================================================================
-- 0003_security_perf_hardening.sql
-- Resolves Supabase security/performance advisor warnings:
-- 1. Revoke anon/public EXECUTE on SECURITY DEFINER functions in public schema
-- 2. Split FOR ALL write policies into INSERT/UPDATE/DELETE to avoid duplicate SELECT policies
-- ============================================================================

-- 1. Function EXECUTE hardening
revoke all on function public.handle_new_user() from public, anon, authenticated;

revoke execute on function public.create_online_booking(
  uuid, text, uuid, uuid, uuid, text, date, date, text, text, integer, text, text, text, text, jsonb, text
) from public, anon;
grant execute on function public.create_online_booking(
  uuid, text, uuid, uuid, uuid, text, date, date, text, text, integer, text, text, text, text, jsonb, text
) to authenticated;

revoke execute on function public.create_staff_booking(
  uuid, text, text, text, text, text, uuid, uuid, uuid, uuid, text, date, date, text, integer, bigint, text, text
) from public, anon;
grant execute on function public.create_staff_booking(
  uuid, text, text, text, text, text, uuid, uuid, uuid, uuid, text, date, date, text, integer, bigint, text, text
) to authenticated;

revoke execute on function public.transition_booking_status(uuid, text, uuid, uuid, text) from public, anon;
grant execute on function public.transition_booking_status(uuid, text, uuid, uuid, text) to authenticated;

revoke execute on function public.record_financial_transaction(uuid, text, text, bigint, text, text) from public, anon;
grant execute on function public.record_financial_transaction(uuid, text, text, bigint, text, text) to authenticated;

revoke execute on function public.admin_manage_user_role(uuid, text, boolean) from public, anon;
grant execute on function public.admin_manage_user_role(uuid, text, boolean) to authenticated;

-- 2. Split FOR ALL policies into explicit INSERT / UPDATE / DELETE policies
drop policy if exists "site_settings_superadmin_write" on public.site_settings;
create policy "site_settings_superadmin_insert"
  on public.site_settings for insert to authenticated
  with check ((select app_private.is_superadmin()));
create policy "site_settings_superadmin_update"
  on public.site_settings for update to authenticated
  using ((select app_private.is_superadmin()))
  with check ((select app_private.is_superadmin()));
create policy "site_settings_superadmin_delete"
  on public.site_settings for delete to authenticated
  using ((select app_private.is_superadmin()));

drop policy if exists "vehicles_admin_write" on public.vehicles;
create policy "vehicles_admin_insert"
  on public.vehicles for insert to authenticated
  with check ((select app_private.is_admin_or_above()));
create policy "vehicles_admin_update"
  on public.vehicles for update to authenticated
  using ((select app_private.is_admin_or_above()))
  with check ((select app_private.is_admin_or_above()));
create policy "vehicles_admin_delete"
  on public.vehicles for delete to authenticated
  using ((select app_private.is_admin_or_above()));

drop policy if exists "tours_admin_write" on public.tour_packages;
create policy "tours_admin_insert"
  on public.tour_packages for insert to authenticated
  with check ((select app_private.is_admin_or_above()));
create policy "tours_admin_update"
  on public.tour_packages for update to authenticated
  using ((select app_private.is_admin_or_above()))
  with check ((select app_private.is_admin_or_above()));
create policy "tours_admin_delete"
  on public.tour_packages for delete to authenticated
  using ((select app_private.is_admin_or_above()));

drop policy if exists "tour_tiers_admin_write" on public.tour_tiers;
create policy "tour_tiers_admin_insert"
  on public.tour_tiers for insert to authenticated
  with check ((select app_private.is_admin_or_above()));
create policy "tour_tiers_admin_update"
  on public.tour_tiers for update to authenticated
  using ((select app_private.is_admin_or_above()))
  with check ((select app_private.is_admin_or_above()));
create policy "tour_tiers_admin_delete"
  on public.tour_tiers for delete to authenticated
  using ((select app_private.is_admin_or_above()));

drop policy if exists "tour_addons_admin_write" on public.tour_addons;
create policy "tour_addons_admin_insert"
  on public.tour_addons for insert to authenticated
  with check ((select app_private.is_admin_or_above()));
create policy "tour_addons_admin_update"
  on public.tour_addons for update to authenticated
  using ((select app_private.is_admin_or_above()))
  with check ((select app_private.is_admin_or_above()));
create policy "tour_addons_admin_delete"
  on public.tour_addons for delete to authenticated
  using ((select app_private.is_admin_or_above()));

drop policy if exists "spots_staff_write" on public.spots;
create policy "spots_staff_insert"
  on public.spots for insert to authenticated
  with check ((select app_private.is_staff_or_above()));
create policy "spots_staff_update"
  on public.spots for update to authenticated
  using ((select app_private.is_staff_or_above()))
  with check ((select app_private.is_staff_or_above()));
create policy "spots_staff_delete"
  on public.spots for delete to authenticated
  using ((select app_private.is_staff_or_above()));

drop policy if exists "local_foods_staff_write" on public.local_foods;
create policy "local_foods_staff_insert"
  on public.local_foods for insert to authenticated
  with check ((select app_private.is_staff_or_above()));
create policy "local_foods_staff_update"
  on public.local_foods for update to authenticated
  using ((select app_private.is_staff_or_above()))
  with check ((select app_private.is_staff_or_above()));
create policy "local_foods_staff_delete"
  on public.local_foods for delete to authenticated
  using ((select app_private.is_staff_or_above()));

drop policy if exists "gallery_staff_write" on public.gallery_items;
create policy "gallery_staff_insert"
  on public.gallery_items for insert to authenticated
  with check ((select app_private.is_staff_or_above()));
create policy "gallery_staff_update"
  on public.gallery_items for update to authenticated
  using ((select app_private.is_staff_or_above()))
  with check ((select app_private.is_staff_or_above()));
create policy "gallery_staff_delete"
  on public.gallery_items for delete to authenticated
  using ((select app_private.is_staff_or_above()));

drop policy if exists "discounts_admin_write" on public.discounts;
create policy "discounts_admin_insert"
  on public.discounts for insert to authenticated
  with check ((select app_private.is_admin_or_above()));
create policy "discounts_admin_update"
  on public.discounts for update to authenticated
  using ((select app_private.is_admin_or_above()))
  with check ((select app_private.is_admin_or_above()));
create policy "discounts_admin_delete"
  on public.discounts for delete to authenticated
  using ((select app_private.is_admin_or_above()));

drop policy if exists "news_staff_write" on public.news_updates;
create policy "news_staff_insert"
  on public.news_updates for insert to authenticated
  with check ((select app_private.is_staff_or_above()));
create policy "news_staff_update"
  on public.news_updates for update to authenticated
  using ((select app_private.is_staff_or_above()))
  with check ((select app_private.is_staff_or_above()));
create policy "news_staff_delete"
  on public.news_updates for delete to authenticated
  using ((select app_private.is_staff_or_above()));
