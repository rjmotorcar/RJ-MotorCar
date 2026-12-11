-- ============================================================================
-- RJ MOTORBIKE AND CAR RENTAL — SEED DEFAULT ITINERARY STOP PREVIEW PHOTOS
-- ============================================================================

with stop_photo_map (stop_name, default_image_url) as (
  values
    ('Blood Compact Shrine', '/images/13.jpg.png'),
    ('Baclayon Church', '/images/12.jpg.png'),
    ('Butterfly & Python Sanctuary', '/images/11.jpg.png'),
    ('Man-Made Forest', '/images/9.jpg.png'),
    ('Tarsier Sanctuary', '/images/8.jpg.png'),
    ('Chocolate Hills', '/images/6.jpg.webp'),
    ('Dolphin Watching', '/images/gallery/hopping-dolphins.jpg'),
    ('Balicasag Island', '/images/gallery/hopping-balicasag.jpg'),
    ('Virgin Island', '/images/gallery/hopping-virgin-island.jpg'),
    ('Fish Sanctuary', '/images/gallery/hopping-aerial-beach.jpg'),
    ('Turtle Watching', '/images/gallery/hopping-balicasag.jpg'),
    ('Hinagdanan Cave', '/images/gallery/panglao-hinagdanan-cave.jpg'),
    ('Panglao Church & Bell Tower', '/images/gallery/panglao-church.jpg'),
    ('Shell Museum', '/images/gallery/panglao-shell-museum.jpg'),
    ('Moadto Strip Mall', '/images/gallery/panglao-moadto.jpg'),
    ('Oceanica Resort', '/images/gallery/panglao-moadto.jpg'),
    ('Dauis Church', '/images/gallery/panglao-church.jpg'),
    ('Can-Umantad Falls', '/images/gallery/anda-canumantad-falls.jpg'),
    ('Cabagnow Cave Pool', '/images/gallery/anda-cabagnow-cave-pool.jpg'),
    ('Anda White Beach', '/images/gallery/anda-white-beach.jpg'),
    ('Mangrove River Cruise', '/images/4.jpg.jpg'),
    ('Napaling Reef Cliff & Sardine Run', '/images/gallery/hopping-balicasag.jpg')
)
update public.tour_packages tp
set stops = (
  select coalesce(
    jsonb_agg(
      case
        when nullif(trim(coalesce(elem->>'image_url', '')), '') is null
          and m.default_image_url is not null
        then elem || jsonb_build_object('image_url', m.default_image_url)
        else elem
      end
      order by ord
    ),
    '[]'::jsonb
  )
  from jsonb_array_elements(tp.stops) with ordinality as arr(elem, ord)
  left join stop_photo_map m
    on m.stop_name = elem->>'name'
)
where jsonb_typeof(tp.stops) = 'array'
  and jsonb_array_length(tp.stops) > 0;
