-- ============================================================================
-- RJ MOTORBIKE AND CAR RENTAL — OFFICIAL CONTACT, ADDRESS & SOCIAL LINKS SYNC
-- ============================================================================

alter table public.site_settings
  alter column contact_email set default 'rjmotorbikecarrental@gmail.com',
  alter column address set default 'XX2H+85W, Cabulijan, Tubigon, Bohol, Philippines, 6330',
  alter column facebook_url set default 'https://www.facebook.com/rjmotorbikecarrental';

update public.site_settings
set
  primary_phone = '09104654622',
  whatsapp_number = '639104654622',
  contact_email = 'rjmotorbikecarrental@gmail.com',
  address = 'XX2H+85W, Cabulijan, Tubigon, Bohol, Philippines, 6330',
  facebook_url = 'https://www.facebook.com/rjmotorbikecarrental',
  about_info = coalesce(about_info, '{}'::jsonb) || jsonb_build_object(
    'headline', 'Born in Tubigon, Calape & Tagbilaran',
    'story', 'Built for stress-free Bohol trips. Based at Cabulijan, Tubigon with service across Calape, Tagbilaran City, and Panglao, RJ Motorbike and Car Rental delivers clean, late-model vehicles and private tours led by warm local driver-photographers.',
    'operating_hours', 'Always open',
    'pickup_notes', 'Free meet-and-greet & delivery across Tubigon Port, Panglao Airport, Tagbilaran Seaport, and Bohol resorts.',
    'highlights', jsonb_build_array(
      'Always open (24/7 bookings)',
      'Tubigon, Calape & Tagbilaran hubs',
      'Airport, seaport & hotel pickup',
      'Direct call, WhatsApp & Messenger support'
    ),
    'instagram_url', 'https://www.instagram.com/rjmotorbikecarrental',
    'tiktok_url', 'https://www.tiktok.com/@rjmotorbikecarrental',
    'messenger_url', 'https://m.me/rjmotorbikecarrental'
  ),
  home_content = coalesce(home_content, '{}'::jsonb) || jsonb_build_object(
    'pickup_hubs', jsonb_build_array(
      'Panglao Airport',
      'Tagbilaran Seaport',
      'Tubigon Port',
      'Panglao Resort',
      'Tagbilaran City',
      'Calape Hub'
    )
  ),
  updated_at = timezone('utc', now())
where id = 1;
