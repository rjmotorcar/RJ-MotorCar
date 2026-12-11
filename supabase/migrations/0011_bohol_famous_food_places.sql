-- ============================================================================
-- RJ MOTORBIKE AND CAR RENTAL — FEATURED BOHOL FOOD PLACES & RESTAURANTS
-- ============================================================================

alter table public.local_foods
  add column if not exists image_url text;

-- Replace individual food dish items with featured Bohol restaurants & food places
delete from public.local_foods
where food_name in (
  'Peanut Kisses',
  'Tableya (Cacao Tablets)',
  'Chicken Inasal & Carinderia',
  'Kalamay',
  'Loboc River Buffet Cruise',
  'Broas (Lady Fingers)',
  'Torta de Baclayon',
  'Sikwate & Ube Biko',
  'Buko & Roadside Refreshments',
  'Overgrown Cafe Pastries & Coffee',
  'Bohol Bee Farm / The Buzzz Cafe',
  'Mist Bohol',
  'Gerarda’s Family Restaurant',
  'Alona Beachfront Grill & Pizza',
  'Bohol Kalamay & Peanut Kisses'
);

insert into public.local_foods (stop_name, food_name, description, price_label, category, image_url, sort_order)
select v.stop_name, v.food_name, v.description, v.price_label, v.category, v.image_url, v.sort_order
from (values
  (
    'Loboc',
    'Loboc River Floating Restaurant',
    'Filipino Buffet + River Cruise',
    '₱₱',
    'Scenic Dining',
    '/images/4.jpg.jpg',
    1
  ),
  (
    'Panglao',
    'Bohol Bee Farm / The Buzzz Cafe',
    'Malunggay & Durian Organic Ice Cream',
    '₱₱',
    'Cafes & Gelato',
    'https://images.unsplash.com/photo-1563805042-7684c019e1cb?auto=format&fit=crop&w=600&q=80',
    2
  ),
  (
    'Panglao',
    'Mist Bohol',
    'Crispy Pata & Tropical Cocktails',
    '₱₱₱',
    'Scenic Dining',
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=600&q=80',
    3
  ),
  (
    'Tagbilaran',
    'Gerarda''s Family Restaurant',
    'Dinakdakan & Boholano Seafood',
    '₱₱',
    'Local Classics',
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=600&q=80',
    4
  ),
  (
    'Alona, Panglao',
    'Toto e Peppino / Alona Beachfront Grill',
    'Wood-Fired Pizza & Fresh Grilled Tuna',
    '₱₱',
    'Local Classics',
    'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80',
    5
  ),
  (
    'Jagna / Tagbilaran',
    'Bohol Kalamay & Peanut Kisses Stops',
    'Coconut-Shell Kalamay & Peanut Kisses',
    '₱',
    'Pasalubong',
    'https://images.unsplash.com/photo-1551024601-bec78aea704b?auto=format&fit=crop&w=600&q=80',
    6
  )
) as v(stop_name, food_name, description, price_label, category, image_url, sort_order)
where not exists (
  select 1 from public.local_foods lf where lf.food_name = v.food_name
);
