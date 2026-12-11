-- ============================================================================
-- RJ MOTORBIKE AND CAR RENTAL — SYNC ALL TOUR PACKAGE STOPS INTO PUBLIC.SPOTS
-- ============================================================================

alter table public.spots
  alter column image_url set default '';

insert into public.spots (
  slug, name, municipality, category, summary, entrance_fee_label, image_url, is_published, sort_order
) values
  ('shiphaus', 'ShipHaus', 'Batuan', 'Heritage', 'Unique ship-shaped house museum along the Bohol Countryside tour route.', null, '', true, 10),
  ('dolphin-watching', 'Dolphin Watching', 'Panglao', 'Marine & Island', 'Early-morning wild dolphin sighting cruise off Pamilacan and Balicasag waters.', null, '/images/gallery/hopping-dolphins.jpg', true, 11),
  ('balicasag-island', 'Balicasag Island', 'Panglao', 'Marine & Island', 'Protected marine sanctuary famous for coral reefs, snorkeling, and sea turtles.', null, '/images/gallery/hopping-balicasag.jpg', true, 12),
  ('virgin-island', 'Virgin Island', 'Panglao', 'Marine & Island', 'Crescent white sandbar surrounded by shallow turquoise waters at low tide.', null, '/images/gallery/hopping-virgin-island.jpg', true, 13),
  ('fish-sanctuary', 'Fish Sanctuary', 'Panglao', 'Marine & Island', 'Crystal-clear reef snorkeling zone teeming with colorful tropical reef fish.', null, '/images/gallery/hopping-aerial-beach.jpg', true, 14),
  ('turtle-watching', 'Turtle Watching', 'Panglao', 'Marine & Island', 'Shallow seagrass feeding ground where green sea turtles swim up close.', null, '/images/gallery/hopping-balicasag.jpg', true, 15),
  ('hinagdanan-cave', 'Hinagdanan Cave', 'Dauis, Panglao', 'Nature', 'Naturally lit limestone cavern with an underground lagoon in Dauis, Panglao.', 'Entrance ₱50', '/images/gallery/panglao-hinagdanan-cave.jpg', true, 16),
  ('bohol-bee-farm', 'Bohol Bee Farm', 'Panglao', 'Dining & Culture', 'Clifftop organic farm famous for flower salads, cassava ice cream, and coastal views.', 'Lunch stop', '', true, 17),
  ('panglao-church', 'Panglao Church & Bell Tower', 'Panglao', 'Heritage', 'Historic San Agustin parish church with antique ceiling murals and stone watchtower.', null, '/images/gallery/panglao-church.jpg', true, 18),
  ('shell-museum', 'Shell Museum', 'Panglao', 'Heritage', 'Nova Shell Museum showcasing rare seashell collections from across the Visayas.', 'Entrance ₱100', '/images/gallery/panglao-shell-museum.jpg', true, 19),
  ('south-farm', 'South Farm', 'Panglao', 'Nature', 'Countryside family farm attraction with gardens, animals, and artisan huts in Panglao.', null, '', true, 20),
  ('moadto-strip-mall', 'Moadto Strip Mall', 'Panglao', 'Resort & Leisure', 'Beachfront boardwalk dining, shops, and sunset spots along Doljo Beach.', null, '/images/gallery/panglao-moadto.jpg', true, 21),
  ('oceanica-resort', 'Oceanica Resort', 'Panglao', 'Resort & Leisure', 'Expansive white-sand beachfront resort destination in Panglao.', null, '', true, 22),
  ('dauis-church', 'Dauis Church', 'Dauis, Panglao', 'Heritage', '19th-century coastal parish church featuring a sacred miraculous well by the altar.', null, '/images/gallery/panglao-church.jpg', true, 23),
  ('giant-swing', 'Giant Swing', 'Danao', 'Adventure', 'Soaring canyon pendulum ride suspended high over the Wahig River gorge.', null, '', true, 24),
  ('the-plunge', 'The Plunge', 'Danao', 'Adventure', 'Extreme 45-meter canyon swing drop inside Danao Adventure Park.', null, '', true, 25),
  ('suislide', 'Suislide', 'Danao', 'Adventure', 'High-speed dual zipline gliding across lush Danao mountain ridges.', null, '', true, 26),
  ('skyride', 'Skyride', 'Danao', 'Adventure', 'Open-air cable car overlooking Danao’s dramatic green river canyon.', null, '', true, 27),
  ('hamster-wheel', 'Hamster Wheel', 'Danao', 'Adventure', 'Suspended pedal-powered cable attraction spanning the adventure gorge.', null, '', true, 28),
  ('zipbike', 'Zipbike', 'Danao', 'Adventure', 'Aerial bicycle ride balanced along a steel cable over tropical forest.', null, '', true, 29),
  ('cadapdapan-rice-terraces', 'Cadapdapan Rice Terraces', 'Candijay', 'Nature', 'Lush emerald stepped rice paddies carved across Candijay’s foothills.', null, '', true, 30),
  ('can-umantad-falls', 'Can-Umantad Falls', 'Candijay', 'Nature', 'Bohol’s tallest towering waterfall with a cool turquoise plunge pool.', null, '/images/gallery/anda-canumantad-falls.jpg', true, 31),
  ('cabagnow-cave-pool', 'Cabagnow Cave Pool', 'Anda', 'Nature', 'Deep natural limestone sinkhole with clear turquoise spring water in Anda.', null, '/images/gallery/anda-cabagnow-cave-pool.jpg', true, 32),
  ('anda-white-beach', 'Anda White Beach', 'Anda', 'Marine & Island', 'Powdery quiet white-sand shoreline stretching along Bohol’s eastern peninsula.', null, '/images/gallery/anda-white-beach.jpg', true, 33),
  ('alicia-panoramic-park', 'Alicia Panoramic Park', 'Alicia', 'Nature', 'Sweeping grassy mountain ridges with sunrise and sunset vistas in eastern Bohol.', null, '', true, 34),
  ('mabini-campsite', 'Mabini Campsite', 'Mabini', 'Nature', 'Scenic highland ridge stop overlooking coastal hills in Mabini.', null, '', true, 35),
  ('mangrove-river-cruise', 'Mangrove River Cruise', 'Abatan / Loay', 'Nature', 'Evening paddle and riverboat glide beneath firefly-lit mangrove trees.', null, '/images/4.jpg.jpg', true, 36),
  ('napaling-reef', 'Napaling Reef Cliff & Sardine Run', 'Panglao', 'Marine & Island', 'Cliffside dive entry famous for massive swirling schools of sardines off Panglao.', null, '/images/gallery/hopping-balicasag.jpg', true, 37)
on conflict (slug) do nothing;
