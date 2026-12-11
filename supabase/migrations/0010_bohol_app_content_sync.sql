-- ============================================================================
-- RJ MOTORBIKE AND CAR RENTAL — SYNC BOHOL APP CONTENT & ADMIN CONTROLS
-- ============================================================================

-- 1. SITE SETTINGS: Home Content (trust badge, pickup hubs, spotlight, combos, reviews)
alter table public.site_settings
  add column if not exists home_content jsonb not null default '{
    "trust_badge": "4.9 · Rated by 200+ Bohol Travelers",
    "pickup_hubs": [
      "Panglao Airport",
      "Tagbilaran Seaport",
      "Panglao Resort",
      "Tagbilaran City",
      "Calape Hub"
    ],
    "spotlight_badge": "Our Unique Bohol Advantage",
    "spotlight_title": "Every Private Tour Includes a Local Driver-Guide & Photographer",
    "spotlight_description": "Skip awkward selfies. Our drivers know the best crowd-free angles at Chocolate Hills, Man-Made Forest, and Loboc—and love capturing your trip.",
    "reviews": [
      {
        "author": "Mika & Paolo",
        "origin": "Manila",
        "trip_label": "Countryside Tour",
        "rating": 5,
        "quote": "Kuya Jun picked us up right at Panglao Airport and took magazine-worthy couple photos at Chocolate Hills. Cold AC and zero stress!"
      },
      {
        "author": "Clarisse R.",
        "origin": "Cebu",
        "trip_label": "Toyota Veloz",
        "rating": 5,
        "quote": "Cleanest rental car we have had in the Philippines. Handover at Tagbilaran Port took 5 minutes and Samantha was super responsive."
      },
      {
        "author": "Lukas D.",
        "origin": "Germany",
        "trip_label": "Honda ADV160",
        "rating": 5,
        "quote": "Rode the ADV160 from Panglao to Anda and Carmen. Brakes and tires felt brand new, and two clean helmets were included."
      }
    ],
    "multi_day_combos": [
      {
        "id": "combo-bestseller",
        "tag": "Best-Seller Bundle",
        "badge": "Save ₱600",
        "title": "3-Day Bohol Best-Seller Combo",
        "description": "Airport Pickup + Private Countryside Tour + Balicasag Island Hopping Boat.",
        "price_centavos": 520000,
        "price_unit": "/ group",
        "promo_code": ""
      },
      {
        "id": "combo-weekend-self",
        "tag": "Self-Drive Deal",
        "badge": "10% Off + Free Port",
        "title": "Self-Drive Weekend Explorer",
        "description": "3-Day Toyota Vios (₱4,050) or Honda ADV160 (₱2,160) with free port/airport delivery.",
        "price_centavos": 216000,
        "price_unit": "/ 3 days",
        "promo_code": "BOHOL10"
      },
      {
        "id": "combo-barkada-van",
        "tag": "Group Special",
        "badge": "Save ₱800",
        "title": "Barkada Van All-In (2 Days)",
        "description": "2-Day 15-Seater Nissan Urvan with Driver for Countryside Tour + Panglao Tour.",
        "price_centavos": 670000,
        "price_unit": "/ 15 pax",
        "promo_code": ""
      }
    ]
  }'::jsonb;

update public.site_settings
set
  hero_title = 'Bohol’s Most Reliable Self-Drive & Private Tours',
  hero_subtitle = 'Clean, cold-AC cars, motorbikes & private tours with local driver-photographers—delivered to Panglao Airport, Tagbilaran Port, or your resort.',
  about_info = coalesce(about_info, '{}'::jsonb) || jsonb_build_object(
    'headline', 'Born in Calape & Tagbilaran',
    'subtitle', 'Clean, late-model Bohol vehicles and private tours led by local driver-photographers.',
    'story', 'Built for stress-free Bohol trips. From our hubs in Cabayugan, Calape and Manga, Tagbilaran City, RJ Motorbike and Car Rental delivers clean, late-model vehicles and private tours led by warm local driver-photographers.',
    'operating_hours', 'Daily 6:00 AM – 9:00 PM',
    'pickup_notes', 'Free Panglao Airport, Tagbilaran Seaport, and resort meet-and-greet.',
    'team_members', jsonb_build_array(
      jsonb_build_object(
        'name', 'Samantha Jane R. Vallejo',
        'role', 'Operations & Bookings Lead',
        'bio', 'Fast WhatsApp replies & custom Bohol itinerary planning.'
      ),
      jsonb_build_object(
        'name', 'Kuya Jun',
        'role', 'Countryside Guide & Photographer',
        'bio', 'Knows every scenic angle at Chocolate Hills & Bilar Forest.'
      ),
      jsonb_build_object(
        'name', 'Kuya Mark',
        'role', 'Van & Group Specialist',
        'bio', 'Smooth, safe driving for families & 15-pax barkada trips.'
      )
    )
  ),
  updated_at = timezone('utc', now())
where id = 1;

-- 2. TOUR PACKAGES: Duration, Highlight Badge & Explicit Exclusions Note
alter table public.tour_packages
  add column if not exists duration_label text,
  add column if not exists badge_label text,
  add column if not exists exclusions_note text;

update public.tour_packages set
  duration_label = coalesce(duration_label, '8–9 Hours'),
  badge_label = coalesce(badge_label, 'Driver-Guide & Photographer'),
  exclusions_note = coalesce(exclusions_note, 'Fuel, entrance fees & Loboc River buffet tickets (paid directly at stops).')
where slug = 'bohol-countryside-tour';

update public.tour_packages set
  duration_label = coalesce(duration_label, '6–7 Hours'),
  badge_label = coalesce(badge_label, 'Private Boat & Crew'),
  exclusions_note = coalesce(exclusions_note, 'Balicasag turtle paddle boat fee & island lunch unless selected above.')
where slug = 'bohol-island-hopping';

update public.tour_packages set
  duration_label = coalesce(duration_label, '5–6 Hours'),
  badge_label = coalesce(badge_label, 'Driver-Guide & Photographer'),
  exclusions_note = coalesce(exclusions_note, 'Fuel, cave/museum entrance fees, and meals.')
where slug = 'panglao-tour';

update public.tour_packages set
  duration_label = coalesce(duration_label, 'Full Day'),
  badge_label = coalesce(badge_label, 'Thrill Transport'),
  exclusions_note = coalesce(exclusions_note, 'Fuel and Danao Adventure Park ride tickets.')
where slug = 'danao-adventure-park';

update public.tour_packages set
  duration_label = coalesce(duration_label, '10–11 Hours'),
  badge_label = coalesce(badge_label, 'Driver-Guide & Photographer'),
  exclusions_note = coalesce(exclusions_note, 'Fuel, falls/cave pool entrance fees, and lunch.')
where slug = 'anda-candijay-tour';

update public.tour_packages set
  duration_label = coalesce(duration_label, '9–10 Hours'),
  badge_label = coalesce(badge_label, 'Highland Panorama'),
  exclusions_note = coalesce(exclusions_note, 'Fuel, local trekking guide fee & environmental fees.')
where slug = 'alicia-mabini-tour';

update public.tour_packages set
  duration_label = coalesce(duration_label, '3–4 Hours (Evening)'),
  badge_label = coalesce(badge_label, 'Night River Cruise'),
  exclusions_note = coalesce(exclusions_note, 'Fuel and river cruise boat ticket.')
where slug = 'firefly-watching';

update public.tour_packages set
  duration_label = coalesce(duration_label, 'Half-Day'),
  badge_label = coalesce(badge_label, 'Freediving & Snorkel'),
  exclusions_note = coalesce(exclusions_note, 'Fuel, reef entrance & snorkel/freedive guide fees.')
where slug = 'napaling-sardines';

-- 3. VEHICLES: Enrich specs with model_badge and best_for
update public.vehicles
set specs = coalesce(specs, '{}'::jsonb) || '{"model_badge": "2024 Model · Clean", "best_for": "Best for Couples & Countryside"}'::jsonb
where slug = 'toyota-vios';

update public.vehicles
set specs = coalesce(specs, '{}'::jsonb) || '{"model_badge": "2024 Model · Spacious", "best_for": "Best for Families & Luggage"}'::jsonb
where slug = 'toyota-veloz';

update public.vehicles
set specs = coalesce(specs, '{}'::jsonb) || '{"model_badge": "Late-Model · High Roof", "best_for": "Best for Barkada & Groups"}'::jsonb
where slug = 'nissan-urvan-nv350';

update public.vehicles
set specs = coalesce(specs, '{}'::jsonb) || '{"model_badge": "2024 Model · Adventure", "best_for": "Best for Chocolate Hills & Long Rides"}'::jsonb
where slug = 'honda-adv160';

update public.vehicles
set specs = coalesce(specs, '{}'::jsonb) || '{"model_badge": "Fuel-Efficient · Nimble", "best_for": "Best for Panglao Beaches & Cafes"}'::jsonb
where slug = 'honda-click';

-- 4. LOCAL FOODS: Add category column & expand culinary guide entries
alter table public.local_foods
  add column if not exists category text not null default 'Local Classics';

update public.local_foods set category = 'Pasalubong'
where food_name in ('Peanut Kisses', 'Tableya (Cacao Tablets)', 'Kalamay', 'Broas (Lady Fingers)', 'Torta de Baclayon');

update public.local_foods set category = 'Scenic Dining'
where food_name = 'Loboc River Buffet Cruise';

update public.local_foods set category = 'Cafes & Gelato'
where food_name in ('Overgrown Cafe Pastries & Coffee', 'Buko & Roadside Refreshments');

insert into public.local_foods (stop_name, food_name, description, price_label, category, sort_order)
select v.stop_name, v.food_name, v.description, v.price_label, v.category, v.sort_order
from (values
  ('Panglao', 'Bohol Bee Farm / The Buzzz Cafe', 'Organic farm dining famous for malunggay & durian ice cream.', '₱150–₱450', 'Cafes & Gelato', 11),
  ('Panglao', 'Mist Bohol', 'Tropical garden dining known for crispy pata and fresh seafood platters.', '₱450–₱900', 'Scenic Dining', 12),
  ('Tagbilaran', 'Gerarda’s Family Restaurant', 'Classic Boholano heritage dishes, dinakdakan, and grilled seafood.', '₱250–₱550', 'Local Classics', 13),
  ('Alona, Panglao', 'Alona Beachfront Grill & Pizza', 'Fresh grilled tuna and wood-fired pizza steps from Alona shore.', '₱300–₱650', 'Local Classics', 14),
  ('Jagna / Tagbilaran', 'Bohol Kalamay & Peanut Kisses', 'Signature coconut-shell kalamay and peanut cookies to bring home.', '₱50–₱200', 'Pasalubong', 15)
) as v(stop_name, food_name, description, price_label, category, sort_order)
where not exists (
  select 1 from public.local_foods lf where lf.food_name = v.food_name
);

-- 5. NEWS & TRAVEL ADVISORIES: Seed Balicasag daily slot advisory
insert into public.news_updates (slug, title, category, summary, content, cover_image_url, is_pinned)
values
  (
    'balicasag-daily-slot-advisory',
    'Balicasag Island Daily Slot Advisory',
    'advisory',
    'Balicasag marine sanctuary caps daily visitors. Book your private boat at least 2 days ahead so we can secure your reef passes.',
    'Because Balicasag Island limits daily snorkeling and reef visitors for marine conservation, advance slot confirmation is recommended especially on weekends and holidays. Message us right after submitting your reservation so our boat crew can lock in your morning schedule.',
    '/images/gallery/hopping-balicasag.jpg',
    false
  )
on conflict (slug) do nothing;
