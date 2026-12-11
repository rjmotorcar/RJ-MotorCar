-- ============================================================================
-- RJ MOTORBIKE AND CAR RENTAL — OFFICIAL BUSINESS NAME UPDATE
-- ============================================================================

alter table public.site_settings
  alter column business_name set default 'RJ Motorbike and Car Rental';

update public.site_settings
set
  business_name = 'RJ Motorbike and Car Rental',
  updated_at = timezone('utc', now())
where id = 1;
