import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import {
  FALLBACK_DISCOUNTS,
  FALLBACK_FOODS,
  FALLBACK_GALLERY,
  FALLBACK_NEWS,
  FALLBACK_SITE_SETTINGS,
  FALLBACK_SPOTS,
  FALLBACK_TOURS,
  FALLBACK_VEHICLES,
} from '@/lib/fallbackData';
import type {
  Discount,
  GalleryItem,
  LocalFood,
  NewsUpdate,
  SiteSettings,
  Spot,
  TourAddon,
  TourPackage,
  TourTier,
  Vehicle,
} from '@/types';

export async function fetchSiteSettings(): Promise<SiteSettings> {
  if (!isSupabaseConfigured) return FALLBACK_SITE_SETTINGS;
  const { data, error } = await supabase
    .from('site_settings')
    .select('*')
    .eq('id', 1)
    .maybeSingle();
  if (error || !data) return FALLBACK_SITE_SETTINGS;
  const row = data as Partial<SiteSettings>;
  return {
    ...FALLBACK_SITE_SETTINGS,
    ...row,
    public_sections: {
      ...FALLBACK_SITE_SETTINGS.public_sections,
      ...(row.public_sections ?? {}),
    },
    booking_rules: {
      ...FALLBACK_SITE_SETTINGS.booking_rules,
      ...(row.booking_rules ?? {}),
    },
    payment_instructions: {
      ...FALLBACK_SITE_SETTINGS.payment_instructions,
      ...(row.payment_instructions ?? {}),
    },
    about_info: {
      ...FALLBACK_SITE_SETTINGS.about_info,
      ...(row.about_info ?? {}),
      highlights: Array.isArray(row.about_info?.highlights)
        ? row.about_info.highlights
        : FALLBACK_SITE_SETTINGS.about_info.highlights,
      team_members: Array.isArray(row.about_info?.team_members)
        ? row.about_info.team_members
        : FALLBACK_SITE_SETTINGS.about_info.team_members,
    },
    home_content: {
      ...FALLBACK_SITE_SETTINGS.home_content,
      ...(row.home_content ?? {}),
      pickup_hubs: Array.isArray(row.home_content?.pickup_hubs) && row.home_content.pickup_hubs.length
        ? row.home_content.pickup_hubs
        : FALLBACK_SITE_SETTINGS.home_content.pickup_hubs,
      reviews: Array.isArray(row.home_content?.reviews)
        ? row.home_content.reviews
        : FALLBACK_SITE_SETTINGS.home_content.reviews,
      multi_day_combos: Array.isArray(row.home_content?.multi_day_combos)
        ? row.home_content.multi_day_combos
        : FALLBACK_SITE_SETTINGS.home_content.multi_day_combos,
    },
    other_phones: Array.isArray(row.other_phones)
      ? row.other_phones
      : FALLBACK_SITE_SETTINGS.other_phones,
  };
}

export async function fetchVehicles(includeUnpublished = false): Promise<Vehicle[]> {
  if (!isSupabaseConfigured) return FALLBACK_VEHICLES;
  let query = supabase.from('vehicles').select('*').order('sort_order', { ascending: true });
  if (!includeUnpublished) query = query.eq('is_published', true);
  const { data, error } = await query;
  if (error || !data?.length) return includeUnpublished ? [] : FALLBACK_VEHICLES;
  return data as Vehicle[];
}

export async function fetchTours(includeUnpublished = false): Promise<TourPackage[]> {
  if (!isSupabaseConfigured) return FALLBACK_TOURS;

  const toursQuery = includeUnpublished
    ? supabase.from('tour_packages').select('*').order('sort_order', { ascending: true })
    : supabase
        .from('tour_packages')
        .select('*')
        .eq('is_published', true)
        .order('sort_order', { ascending: true });

  const [toursRes, tiersRes, addonsRes] = await Promise.all([
    toursQuery,
    supabase.from('tour_tiers').select('*').order('sort_order', { ascending: true }),
    supabase.from('tour_addons').select('*').order('sort_order', { ascending: true }),
  ]);

  if (toursRes.error || !toursRes.data?.length) {
    return includeUnpublished ? [] : FALLBACK_TOURS;
  }

  const tiersByTour = new Map<string, TourTier[]>();
  for (const tier of (tiersRes.data ?? []) as TourTier[]) {
    const list = tiersByTour.get(tier.tour_id) ?? [];
    list.push(tier);
    tiersByTour.set(tier.tour_id, list);
  }

  const addonsByTour = new Map<string, TourAddon[]>();
  for (const addon of (addonsRes.data ?? []) as TourAddon[]) {
    const list = addonsByTour.get(addon.tour_id) ?? [];
    list.push(addon);
    addonsByTour.set(addon.tour_id, list);
  }

  return (toursRes.data as TourPackage[]).map((tour) => ({
    ...tour,
    tiers: tiersByTour.get(tour.id) ?? [],
    addons: addonsByTour.get(tour.id) ?? [],
  }));
}

export async function fetchSpots(includeUnpublished = false): Promise<Spot[]> {
  if (!isSupabaseConfigured) return FALLBACK_SPOTS;
  let query = supabase.from('spots').select('*').order('sort_order', { ascending: true });
  if (!includeUnpublished) query = query.eq('is_published', true);
  const { data, error } = await query;
  if (error || !data?.length) return includeUnpublished ? [] : FALLBACK_SPOTS;
  return data as Spot[];
}

export async function fetchLocalFoods(includeUnpublished = false): Promise<LocalFood[]> {
  if (!isSupabaseConfigured) return FALLBACK_FOODS;
  let query = supabase.from('local_foods').select('*').order('sort_order', { ascending: true });
  if (!includeUnpublished) query = query.eq('is_published', true);
  const { data, error } = await query;
  if (error || !data?.length) return includeUnpublished ? [] : FALLBACK_FOODS;
  return data as LocalFood[];
}

export async function fetchGallery(includeUnpublished = false): Promise<GalleryItem[]> {
  if (!isSupabaseConfigured) return FALLBACK_GALLERY;
  let query = supabase.from('gallery_items').select('*').order('sort_order', { ascending: true });
  if (!includeUnpublished) query = query.eq('is_published', true);
  const { data, error } = await query;
  if (error || !data?.length) return includeUnpublished ? [] : FALLBACK_GALLERY;
  return data as GalleryItem[];
}

export async function fetchDiscounts(includeAll = false): Promise<Discount[]> {
  if (!isSupabaseConfigured) return FALLBACK_DISCOUNTS;
  let query = supabase.from('discounts').select('*').order('created_at', { ascending: false });
  if (!includeAll) query = query.eq('is_published', true).eq('is_active', true);
  const { data, error } = await query;
  if (error || !data) return includeAll ? [] : FALLBACK_DISCOUNTS;
  return data as Discount[];
}

export async function fetchNews(includeUnpublished = false): Promise<NewsUpdate[]> {
  if (!isSupabaseConfigured) return FALLBACK_NEWS;
  let query = supabase
    .from('news_updates')
    .select('*')
    .order('is_pinned', { ascending: false })
    .order('published_at', { ascending: false });
  if (!includeUnpublished) query = query.eq('is_published', true);
  const { data, error } = await query;
  if (error || !data) return includeUnpublished ? [] : FALLBACK_NEWS;
  return data as NewsUpdate[];
}
