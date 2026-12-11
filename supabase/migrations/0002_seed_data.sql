-- ============================================================================
-- R.J MOTOCAR RENTALS & TOURS — SEED DATA (details.docx + legacy baseline)
-- ============================================================================

-- 1. SITE SETTINGS
insert into public.site_settings (id)
values (1)
on conflict (id) do nothing;

-- 2. VEHICLES (Fleet from details.docx)
insert into public.vehicles (
  slug, name, category, transmission, seats,
  daily_rate_centavos, with_driver_surcharge_centavos,
  supports_self_drive, supports_with_driver,
  image_url, gallery_urls, specs, sort_order
) values
  (
    'toyota-vios',
    'Toyota Vios',
    'sedan',
    'automatic',
    4,
    150000,
    50000,
    true,
    true,
    '/images/vehicles/vios.jpg',
    array['/images/vehicles/vios.jpg', '/images/vehicles/vios 2.jpg', '/images/vehicles/vios3.jpg', '/images/vehicles/vios4.jpg'],
    '{"capacity":"1–4 pax","fuel":"Gasoline","aircon":"Dual AC","luggage":"2–3 bags"}'::jsonb,
    1
  ),
  (
    'toyota-veloz',
    'Toyota Veloz',
    'mpv',
    'automatic',
    6,
    200000,
    50000,
    true,
    true,
    '/images/vehicles/veloz.jpg',
    array['/images/vehicles/veloz.jpg', '/images/vehicles/veloz2.jpg', '/images/vehicles/veloz3.jpg'],
    '{"capacity":"1–6 pax","fuel":"Gasoline","aircon":"Rear & Front AC","luggage":"4 bags"}'::jsonb,
    2
  ),
  (
    'nissan-urvan-nv350',
    'Nissan Urvan NV350 Premium High Roof',
    'van',
    'manual',
    15,
    300000,
    70000,
    true,
    true,
    '/images/vehicles/nissan.jpg',
    array['/images/vehicles/nissan.jpg', '/images/vehicles/nissan 2.jpg', '/images/vehicles/nissan 3.jpg'],
    '{"capacity":"15-seater","fuel":"Diesel","aircon":"Full Cabin Roof AC","luggage":"Group luggage"}'::jsonb,
    3
  ),
  (
    'honda-adv160',
    'Honda ADV160',
    'motorbike',
    'automatic',
    2,
    80000,
    0,
    true,
    false,
    '/images/vehicles/adv.jpg',
    array['/images/vehicles/adv.jpg', '/images/vehicles/adv 2.jpg', '/images/vehicles/adv 3.jpg'],
    '{"capacity":"1–2 riders","engine":"160cc Automatic","helmet":"2 helmets included","type":"Adventure Scooter"}'::jsonb,
    4
  ),
  (
    'honda-click',
    'Honda Click',
    'motorbike',
    'automatic',
    2,
    50000,
    0,
    true,
    false,
    '/images/vehicles/motorcycles.jpg',
    array['/images/vehicles/motorcycles.jpg'],
    '{"capacity":"1–2 riders","engine":"125cc Automatic","helmet":"2 helmets included","type":"City Scooter"}'::jsonb,
    5
  )
on conflict (slug) do nothing;

-- 3. TOUR PACKAGES + TIERS + ADDONS
with ins_tours as (
  insert into public.tour_packages (
    slug, name, kind, blurb, poster_url, hero_image_url, gallery_urls, inclusions, stops, is_featured, sort_order
  ) values
    (
      'bohol-countryside-tour',
      'Bohol Countryside Tour',
      'vehicle',
      'Chocolate Hills, Tarsier Sanctuary, Man-Made Forest, Loboc River, and heritage stops.',
      null,
      '/images/6.jpg.webp',
      array['/images/6.jpg.webp', '/images/8.jpg.png', '/images/9.jpg.png', '/images/4.jpg.jpg'],
      array['Driver (guide & photographer)', 'Fuel', 'Hotel pick-up / drop-off'],
      '[{"name":"Blood Compact Shrine"},{"name":"Baclayon Church"},{"name":"Butterfly & Python Sanctuary"},{"name":"ShipHaus"},{"name":"Man-Made Forest"},{"name":"Tarsier Sanctuary"},{"name":"Chocolate Hills"}]'::jsonb,
      true,
      1
    ),
    (
      'bohol-island-hopping',
      'Bohol Island Hopping',
      'boat',
      'Dolphin watching, Balicasag Island reef, Virgin Island sandbar, and turtle sanctuary.',
      '/images/Bohol Island Hopping.png',
      '/images/gallery/hopping-aerial-beach.jpg',
      array['/images/gallery/hopping-aerial-beach.jpg', '/images/gallery/hopping-dolphins.jpg', '/images/gallery/hopping-balicasag.jpg', '/images/gallery/hopping-virgin-island.jpg'],
      array['Private boat', 'Boat guide', 'Life vests', 'Environmental fees', 'Snorkeling gear', 'Pick-up / drop-off'],
      '[{"name":"Dolphin Watching"},{"name":"Balicasag Island"},{"name":"Virgin Island"},{"name":"Fish Sanctuary"},{"name":"Turtle Watching"}]'::jsonb,
      true,
      2
    ),
    (
      'panglao-tour',
      'Panglao Tour',
      'vehicle',
      'Hinagdanan Cave, Bohol Bee Farm, historic churches, Shell Museum, and coastal stops.',
      '/images/Panglao tour.png',
      '/images/gallery/panglao-hinagdanan-cave.jpg',
      array['/images/gallery/panglao-hinagdanan-cave.jpg', '/images/gallery/panglao-church.jpg', '/images/gallery/panglao-shell-museum.jpg', '/images/gallery/panglao-moadto.jpg'],
      array['Driver (guide & photographer)', 'Fuel', 'Pick-up / drop-off'],
      '[{"name":"Hinagdanan Cave","fee_label":"Entrance ₱50"},{"name":"Bohol Bee Farm","fee_label":"Lunch stop"},{"name":"Panglao Church & Bell Tower"},{"name":"Shell Museum","fee_label":"Entrance ₱100"},{"name":"South Farm"},{"name":"Moadto Strip Mall"},{"name":"Oceanica Resort"},{"name":"Dauis Church"}]'::jsonb,
      true,
      3
    ),
    (
      'danao-adventure-park',
      'Danao Adventure Park',
      'vehicle',
      'Full-day thrill transport to Giant Swing, The Plunge, Suislide, Skyride, and Zipbike.',
      null,
      '/images/7.jpg.png',
      array['/images/7.jpg.png', '/images/6.jpg.webp'],
      array['Driver (guide & photographer)', 'Fuel', 'Pick-up / drop-off'],
      '[{"name":"Giant Swing"},{"name":"The Plunge"},{"name":"Suislide"},{"name":"Skyride"},{"name":"Hamster Wheel"},{"name":"Zipbike"}]'::jsonb,
      false,
      4
    ),
    (
      'anda-candijay-tour',
      'Anda Tour + Candijay Tour',
      'vehicle',
      'Cadapdapan Rice Terraces, Can-Umantad Falls, Cabagnow Cave Pool, and Anda White Beach.',
      '/images/Anda Tour.png',
      '/images/gallery/anda-white-beach.jpg',
      array['/images/gallery/anda-white-beach.jpg', '/images/gallery/anda-canumantad-falls.jpg', '/images/gallery/anda-cabagnow-cave-pool.jpg'],
      array['Driver (guide & photographer)', 'Fuel', 'Pick-up / drop-off'],
      '[{"name":"Cadapdapan Rice Terraces"},{"name":"Can-Umantad Falls"},{"name":"Cabagnow Cave Pool"},{"name":"Anda White Beach"}]'::jsonb,
      true,
      5
    ),
    (
      'alicia-mabini-tour',
      'Alicia – Mabini Tour',
      'vehicle',
      'Highland ridge panoramas at Alicia Panoramic Park and Mabini Campsite.',
      null,
      '/images/gallery/anda-canumantad-falls.jpg',
      array['/images/gallery/anda-canumantad-falls.jpg', '/images/6.jpg.webp'],
      array['Driver', 'Fuel', 'Pick-up / drop-off'],
      '[{"name":"Alicia Panoramic Park"},{"name":"Mabini Campsite"}]'::jsonb,
      false,
      6
    ),
    (
      'firefly-watching',
      'Firefly Watching Night Tour',
      'mixed',
      'Evening river cruise through glowing mangrove habitats in Abatan or Loay.',
      null,
      '/images/4.jpg.jpg',
      array['/images/4.jpg.jpg'],
      array['Driver & transport', 'Fuel', 'Pick-up / drop-off'],
      '[{"name":"Mangrove River Cruise"}]'::jsonb,
      false,
      7
    ),
    (
      'napaling-sardines',
      'Napaling Sardines Run Transfer',
      'mixed',
      'Round-trip private transfer to Napaling Reef for freediving and snorkeling with sardines.',
      null,
      '/images/gallery/hopping-balicasag.jpg',
      array['/images/gallery/hopping-balicasag.jpg'],
      array['Driver & transport', 'Fuel', 'Pick-up / drop-off'],
      '[{"name":"Napaling Reef Cliff & Sardine Run"}]'::jsonb,
      false,
      8
    )
  on conflict (slug) do nothing
  returning id, slug
)
select 1;

-- Seed Tiers for all tours
insert into public.tour_tiers (tour_id, code, label, pax_label, price_centavos, sort_order)
select t.id, v.code, v.label, v.pax_label, v.price_centavos, v.sort_order
from public.tour_packages t
join (values
  ('bohol-countryside-tour', 'sedan', 'Sedan', '1–4 pax', 250000, 1),
  ('bohol-countryside-tour', 'mpv', 'MPV / SUV', '1–6 pax', 300000, 2),
  ('bohol-countryside-tour', 'van', 'Van', '1–15 pax', 450000, 3),

  ('bohol-island-hopping', 'p1', 'Private Boat', '1–3 pax', 220000, 1),
  ('bohol-island-hopping', 'p2', 'Private Boat', '4–6 pax', 250000, 2),
  ('bohol-island-hopping', 'p3', 'Private Boat', '7–9 pax', 280000, 3),
  ('bohol-island-hopping', 'p4', 'Private Boat', '10–12 pax', 350000, 4),
  ('bohol-island-hopping', 'p5', 'Private Boat', '13–16 pax', 380000, 5),

  ('panglao-tour', 'sedan', 'Sedan', '1–4 pax', 220000, 1),
  ('panglao-tour', 'mpv', 'MPV / SUV', '1–6 pax', 250000, 2),
  ('panglao-tour', 'van', 'Van', '1–15 pax', 300000, 3),

  ('danao-adventure-park', 'sedan', 'Sedan', '1–4 pax', 350000, 1),
  ('danao-adventure-park', 'mpv', 'MPV / SUV', '1–6 pax', 400000, 2),
  ('danao-adventure-park', 'van', 'Van', '1–15 pax', 550000, 3),

  ('anda-candijay-tour', 'sedan', 'Sedan', '1–4 pax', 450000, 1),
  ('anda-candijay-tour', 'mpv', 'MPV / SUV', '1–6 pax', 500000, 2),
  ('anda-candijay-tour', 'van', 'Van', '1–15 pax', 600000, 3),

  ('alicia-mabini-tour', 'sedan', 'Sedan', '1–4 pax', 450000, 1),
  ('alicia-mabini-tour', 'mpv', 'MPV / SUV', '1–6 pax', 500000, 2),
  ('alicia-mabini-tour', 'van', 'Van', '1–15 pax', 600000, 3),

  ('firefly-watching', 'sedan', 'Private Car', '1–4 pax', 180000, 1),
  ('firefly-watching', 'van', 'Private Van', '5–14 pax', 280000, 2),

  ('napaling-sardines', 'sedan', 'Private Car', '1–4 pax', 150000, 1),
  ('napaling-sardines', 'van', 'Private Van', '5–14 pax', 250000, 2)
) as v(slug, code, label, pax_label, price_centavos, sort_order)
  on t.slug = v.slug
where not exists (
  select 1 from public.tour_tiers tt where tt.tour_id = t.id and tt.code = v.code
);

-- Seed Optional Add-Ons for Countryside & Island Hopping
insert into public.tour_addons (tour_id, group_label, label, price_centavos, is_quantity, max_qty, sort_order)
select t.id, v.group_label, v.label, v.price_centavos, v.is_quantity, v.max_qty, v.sort_order
from public.tour_packages t
join (values
  ('bohol-countryside-tour', 'Optional Stop', 'Sikatuna Mirror of the World (Extra Transport)', 50000, false, 1, 1),
  ('bohol-island-hopping', 'Round-trip Hotel Transfer', 'Private car: hotel to docking area', 120000, false, 1, 1),
  ('bohol-island-hopping', 'Snorkeling Activity Fee', 'Turtle watching', 30000, true, 16, 2),
  ('bohol-island-hopping', 'Snorkeling Activity Fee', 'Fish feeding', 30000, true, 16, 3),
  ('bohol-island-hopping', 'Snorkeling Activity Fee', 'Paddle boat', 30000, true, 16, 4),
  ('bohol-island-hopping', 'Snorkeling Gear (per set)', 'Mask and breathing tube', 15000, true, 16, 5),
  ('bohol-island-hopping', 'Snorkeling Gear (per set)', 'Snorkeling shoes / slippers', 15000, true, 16, 6)
) as v(slug, group_label, label, price_centavos, is_quantity, max_qty, sort_order)
  on t.slug = v.slug
where not exists (
  select 1 from public.tour_addons ta where ta.tour_id = t.id and ta.label = v.label
);

-- 4. SPOTS TO VISIT (Seeded from Spots to Visit.html)
insert into public.spots (slug, name, municipality, category, summary, entrance_fee_label, image_url, sort_order) values
  ('chocolate-hills', 'Chocolate Hills', 'Carmen', 'Geological Wonder', 'Over 1,200 iconic cone-shaped limestone hills across central Bohol.', 'Viewing deck fee applies', '/images/6.jpg.webp', 1),
  ('atv-ride', 'Chocolate Hills ATV Ride', 'Carmen', 'Adventure', 'Guided all-terrain trail ride around the foothills of Chocolate Hills.', 'Operator rental rate', '/images/7.jpg.png', 2),
  ('tarsier-sanctuary', 'Philippine Tarsier Sanctuary', 'Corella', 'Wildlife', 'Protected forest habitat for one of the world’s smallest primates.', 'Sanctuary fee applies', '/images/8.jpg.png', 3),
  ('man-made-forest', 'Bilar Man-Made Forest', 'Bilar', 'Nature', '2-km canopy tunnel of densely planted red and white mahogany trees.', 'Free roadside stop', '/images/9.jpg.png', 4),
  ('loboc-floating-restaurant', 'Loboc River Floating Cruise', 'Loboc', 'Dining & Culture', 'Emerald river buffet cruise with live folk music and cultural performances.', 'Buffet ticketed', '/images/4.jpg.jpg', 5),
  ('butterfly-and-python', 'Butterfly & Python Sanctuary', 'Bilar', 'Wildlife', 'Bohol Habitat Conservation Center with butterfly garden and reptile exhibits.', 'Entrance fee applies', '/images/11.jpg.png', 6),
  ('baclayon-church', 'Baclayon Church', 'Baclayon', 'Heritage', '1727 coral-stone parish church and heritage museum.', 'Museum fee optional', '/images/12.jpg.png', 7),
  ('blood-compact', 'Blood Compact Shrine (Sandugo)', 'Tagbilaran', 'Heritage', 'Monument marking the 1565 Sandugo peace alliance between Sikatuna and Legazpi.', 'Free stop', '/images/13.jpg.png', 8),
  ('mirror-of-the-world', 'Sikatuna Mirror of the World', 'Sikatuna', 'Botanical Garden', 'Hilltop botanical park featuring miniature global landmarks.', 'Entrance fee applies', '/images/5.jpg.jfif', 9)
on conflict (slug) do nothing;

-- 5. LOCAL FOODS GUIDE (Seeded from Local Foods.html)
insert into public.local_foods (stop_name, food_name, description, price_label, sort_order)
select v.stop_name, v.food_name, v.description, v.price_label, v.sort_order
from (values
  ('Chocolate Hills', 'Peanut Kisses', 'Crunchy peanut-and-egg-white heritage cookies', '₱50–₱200', 1),
  ('Chocolate Hills', 'Tableya (Cacao Tablets)', 'Pure roasted cacao blocks for hot sikwate', '₱25–₱175', 2),
  ('Chocolate Hills', 'Chicken Inasal & Carinderia', 'Local grilled chicken and home-style rice meals', '₱50–₱150', 3),
  ('Chocolate Hills', 'Kalamay', 'Sticky sweet coconut-milk delicacy in bamboo/shell', '₱50–₱100', 4),
  ('Loboc Floating Restaurant', 'Loboc River Buffet Cruise', 'Full Filipino buffet (rice, pancit, adobo, seafood, kakanin)', '₱800–₱850 / adult', 5),
  ('Baclayon Church', 'Broas (Lady Fingers)', 'Crispy heritage egg-white cookies baked behind the church', '₱50–₱100 / pack', 6),
  ('Baclayon Church', 'Torta de Baclayon', 'Traditional fluffy colonial-style sponge cake', '₱80–₱150 / pack', 7),
  ('Baclayon Church', 'Sikwate & Ube Biko', 'Native hot cacao paired with purple yam sticky rice', '₱50–₱80 / set', 8),
  ('Man-Made Forest', 'Buko & Roadside Refreshments', 'Fresh coconut palm drinks, cold water, and snacks', '₱20–₱60', 9),
  ('Blood Compact', 'Overgrown Cafe Pastries & Coffee', 'Brewed coffee, cakes, and pasalubong snacks', '₱80–₱150', 10)
) as v(stop_name, food_name, description, price_label, sort_order)
where not exists (
  select 1 from public.local_foods lf where lf.stop_name = v.stop_name and lf.food_name = v.food_name
);

-- 6. GALLERY ITEMS
insert into public.gallery_items (title, category, caption, image_url, sort_order)
select v.title, v.category, v.caption, v.image_url, v.sort_order
from (values
  ('Toyota Vios Sedan', 'vehicles', 'Clean 4-seater city & countryside sedan', '/images/vehicles/vios.jpg', 1),
  ('Toyota Veloz MPV', 'vehicles', 'Spacious 6-seater family MPV', '/images/vehicles/veloz.jpg', 2),
  ('Nissan Urvan NV350 High Roof', 'vehicles', '15-seater group tour van', '/images/vehicles/nissan.jpg', 3),
  ('Honda ADV160', 'vehicles', 'Adventure scooter for solo or tandem rides', '/images/vehicles/adv.jpg', 4),
  ('Anda White Beach', 'destinations', 'Fine white sand cove on Bohol’s east coast', '/images/gallery/anda-white-beach.jpg', 5),
  ('Can-Umantad Falls', 'destinations', 'Bohol’s tallest waterfall in Candijay', '/images/gallery/anda-canumantad-falls.jpg', 6),
  ('Cabagnow Cave Pool', 'destinations', 'Natural limestone swimming pool in Anda', '/images/gallery/anda-cabagnow-cave-pool.jpg', 7),
  ('Balicasag Island Reef', 'island_hopping', 'Crystal-clear snorkeling & sea turtle sanctuary', '/images/gallery/hopping-balicasag.jpg', 8),
  ('Virgin Island Sandbar', 'island_hopping', 'Low-tide white sandbar in Panglao', '/images/gallery/hopping-virgin-island.jpg', 9),
  ('Dolphin Watching', 'boats', 'Early-morning wild dolphins off Panglao', '/images/gallery/hopping-dolphins.jpg', 10)
) as v(title, category, caption, image_url, sort_order)
where not exists (
  select 1 from public.gallery_items gi where gi.title = v.title
);

-- 7. SAMPLE ACTIVE PROMO & NEWS
insert into public.discounts (code, title, description, discount_type, discount_value, applies_to, min_spend_centavos)
values
  ('BOHOL10', '10% Off Early Booking', '10% off vehicle rentals and private day tours for bookings ₱2,000+.', 'percent', 10, 'all', 200000)
on conflict (code) do nothing;

insert into public.news_updates (slug, title, category, summary, content, cover_image_url, is_pinned)
values
  (
    'online-booking-now-live',
    'Online Vehicle & Tour Reservations Now Open',
    'announcement',
    'Reserve cars, motorbikes, or private Bohol tours online with instant booking status alerts.',
    'Public visitors can explore full fleet rates and tour calculators anytime. Sign in with Google to reserve your dates, apply promo codes like BOHOL10, and track real-time confirmation updates.',
    '/images/gallery/anda-white-beach.jpg',
    true
  )
on conflict (slug) do nothing;
