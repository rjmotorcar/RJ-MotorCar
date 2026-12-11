-- ============================================================================
-- RJ MOTORBIKE AND CAR RENTAL — ABOUT US SETTINGS & DEFAULT HERO BACKDROP
-- ============================================================================

alter table public.site_settings
  add column if not exists about_info jsonb not null default '{
    "headline": "About RJ Motorbike and Car Rental",
    "subtitle": "Bohol-based self-drive rentals, chauffeured vehicles, and private island & countryside tours.",
    "story": "Operating from Calape and Tagbilaran City, RJ Motorbike and Car Rental offers well-maintained sedans, MPVs, 15-seater vans, and motorbikes alongside private Bohol tours led by helpful local driver-guides.",
    "highlights": [
      "Self-drive & chauffeured fleet",
      "Calape & Tagbilaran City hubs",
      "Airport, seaport & hotel pickup",
      "Direct call, SMS & WhatsApp support"
    ],
    "operating_hours": "Daily · 6:00 AM – 9:00 PM (PHT)",
    "pickup_notes": "Pick-up and drop-off available at Tagbilaran Seaport, Panglao Airport, Tagbilaran/Panglao resorts, and our Calape hub."
  }'::jsonb;

update public.site_settings
set
  hero_image_url = case
    when hero_image_url = '/images/gallery/anda-white-beach.jpg' then '/images/hero/bohol-coastal-road.jpg'
    else hero_image_url
  end,
  updated_at = timezone('utc', now())
where id = 1;
