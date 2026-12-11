export type UserRole =
  | 'superadmin'
  | 'owner'
  | 'admin'
  | 'staff'
  | 'driver'
  | 'client';

export type VehicleCategory = 'sedan' | 'mpv' | 'suv' | 'van' | 'motorbike';
export type VehicleTransmission = 'automatic' | 'manual';
export type VehicleStatus = 'available' | 'maintenance' | 'inactive';

export type TourKind = 'vehicle' | 'boat' | 'mixed';

export type BookingSource = 'online' | 'walk_in' | 'call' | 'email' | 'whatsapp';
export type BookingServiceType = 'vehicle' | 'tour';
export type RentalMode = 'self_drive' | 'with_driver' | 'tour_package' | 'private_boat';
export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'ongoing'
  | 'completed'
  | 'cancelled'
  | 'no_show';
export type PaymentStatus = 'unpaid' | 'partial' | 'paid' | 'refunded';

export type PaymentMethod = 'cash' | 'gcash' | 'bank_transfer' | 'card';
export type TransactionType = 'payment' | 'deposit' | 'refund';
export type ExpenseCategory =
  | 'fuel'
  | 'maintenance'
  | 'driver_allowance'
  | 'boat_fee'
  | 'marketing'
  | 'permits'
  | 'other';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  phone: string | null;
  address: string | null;
  driver_license_no: string | null;
  driver_license_path: string | null;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface PublicSectionsConfig {
  vehicles: boolean;
  tours: boolean;
  gallery: boolean;
  spots: boolean;
  foods: boolean;
  deals: boolean;
  news: boolean;
  ticker: boolean;
  video: boolean;
}

export interface BookingRulesConfig {
  min_notice_hours: number;
  default_deposit_percent: number;
  cancellation_window_hours: number;
  self_drive_deposit_centavos: number;
}

export interface PaymentInstructionsConfig {
  gcash_name: string;
  gcash_number: string;
  bank_name: string;
  bank_account_name: string;
  bank_account_no: string;
  notes: string;
}

export interface TeamMember {
  name: string;
  role: string;
  bio: string;
}

export interface AboutInfoConfig {
  headline: string;
  subtitle: string;
  story: string;
  highlights: string[];
  operating_hours: string;
  pickup_notes: string;
  instagram_url?: string;
  tiktok_url?: string;
  messenger_url?: string;
  team_members?: TeamMember[];
}

export interface HomeReviewItem {
  author: string;
  origin: string;
  trip_label: string;
  rating: number;
  quote: string;
}

export interface MultiDayComboItem {
  id: string;
  tag: string;
  badge: string;
  title: string;
  description: string;
  price_centavos: number;
  price_unit: string;
  promo_code?: string;
}

export interface HomeContentConfig {
  trust_badge: string;
  pickup_hubs: string[];
  spotlight_badge: string;
  spotlight_title: string;
  spotlight_description: string;
  reviews: HomeReviewItem[];
  multi_day_combos: MultiDayComboItem[];
}

export interface SiteSettings {
  id: number;
  business_name: string;
  tagline: string;
  hero_title: string;
  hero_subtitle: string;
  hero_image_url: string | null;
  ticker_text: string;
  ticker_enabled: boolean;
  contact_name: string;
  primary_phone: string;
  secondary_phone: string;
  whatsapp_number: string;
  other_phones: string[];
  contact_email: string;
  address: string;
  facebook_url: string;
  map_embed_url: string;
  video_embed_url: string;
  public_sections: PublicSectionsConfig;
  booking_rules: BookingRulesConfig;
  payment_instructions: PaymentInstructionsConfig;
  about_info: AboutInfoConfig;
  home_content: HomeContentConfig;
  updated_at: string;
}

export interface Vehicle {
  id: string;
  slug: string;
  name: string;
  category: VehicleCategory;
  transmission: VehicleTransmission;
  seats: number;
  daily_rate_centavos: number;
  with_driver_surcharge_centavos: number;
  supports_self_drive: boolean;
  supports_with_driver: boolean;
  plate_number: string | null;
  image_url: string;
  gallery_urls: string[];
  specs: Record<string, string>;
  status: VehicleStatus;
  is_published: boolean;
  sort_order: number;
}

export interface TourStop {
  name: string;
  fee_label?: string;
  note?: string;
  image_url?: string;
}

export interface TourTier {
  id: string;
  tour_id: string;
  code: string;
  label: string;
  pax_label: string;
  price_centavos: number;
  sort_order: number;
}

export interface TourAddon {
  id: string;
  tour_id: string;
  group_label: string;
  label: string;
  price_centavos: number;
  is_quantity: boolean;
  max_qty: number;
  sort_order: number;
}

export interface TourPackage {
  id: string;
  slug: string;
  name: string;
  kind: TourKind;
  blurb: string;
  poster_url: string | null;
  hero_image_url: string;
  gallery_urls: string[];
  inclusions: string[];
  stops: TourStop[];
  duration_label?: string | null;
  badge_label?: string | null;
  exclusions_note?: string | null;
  is_featured: boolean;
  is_published: boolean;
  sort_order: number;
  tiers?: TourTier[];
  addons?: TourAddon[];
}

export interface Spot {
  id: string;
  slug: string;
  name: string;
  municipality: string;
  category: string;
  summary: string;
  entrance_fee_label: string | null;
  image_url: string;
  is_published: boolean;
  sort_order: number;
}

export interface LocalFood {
  id: string;
  stop_name: string;
  food_name: string;
  description: string;
  price_label: string;
  category?: string;
  image_url?: string | null;
  is_published: boolean;
  sort_order: number;
}

export type GalleryCategory =
  | 'vehicles'
  | 'destinations'
  | 'island_hopping'
  | 'boats'
  | 'moments';

export interface GalleryItem {
  id: string;
  title: string;
  category: GalleryCategory;
  caption: string | null;
  image_url: string;
  storage_path: string | null;
  is_published: boolean;
  sort_order: number;
  created_at?: string;
}

export interface Discount {
  id: string;
  code: string;
  title: string;
  description: string | null;
  discount_type: 'percent' | 'fixed';
  discount_value: number;
  applies_to: 'all' | 'vehicle' | 'tour';
  min_spend_centavos: number;
  max_uses: number | null;
  used_count: number;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  is_published: boolean;
}

export interface NewsUpdate {
  id: string;
  slug: string;
  title: string;
  category: 'promo' | 'advisory' | 'fleet' | 'travel_tip' | 'announcement';
  summary: string;
  content: string;
  cover_image_url: string | null;
  is_pinned: boolean;
  is_published: boolean;
  published_at: string;
}

export interface BookingItem {
  id: string;
  booking_id: string;
  label: string;
  quantity: number;
  unit_price_centavos: number;
  line_total_centavos: number;
}

export interface Booking {
  id: string;
  booking_code: string;
  request_id: string;
  booking_source: BookingSource;
  service_type: BookingServiceType;
  client_id: string | null;
  customer_name: string;
  customer_email: string | null;
  customer_phone: string;
  customer_country: string | null;
  vehicle_id: string | null;
  tour_id: string | null;
  tier_id: string | null;
  driver_id: string | null;
  rental_mode: RentalMode;
  start_date: string;
  end_date: string;
  pickup_location: string | null;
  dropoff_location: string | null;
  pax_count: number;
  promo_code: string | null;
  subtotal_centavos: number;
  discount_centavos: number;
  total_centavos: number;
  status: BookingStatus;
  payment_status: PaymentStatus;
  payment_proof_path: string | null;
  payment_proof_uploaded_at: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface FinancialTransaction {
  id: string;
  booking_id: string;
  tx_type: TransactionType;
  payment_method: PaymentMethod;
  amount_centavos: number;
  reference_no: string | null;
  notes: string | null;
  recorded_by: string | null;
  recorded_at: string;
}

export interface Expense {
  id: string;
  category: ExpenseCategory;
  description: string;
  amount_centavos: number;
  vehicle_id: string | null;
  expense_date: string;
  recorded_by: string | null;
  created_at: string;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  booking_id: string | null;
  title: string;
  message: string;
  kind:
    | 'booking_created'
    | 'booking_confirmed'
    | 'status_changed'
    | 'payment_recorded'
    | 'promo'
    | 'system';
  is_read: boolean;
  created_at: string;
}

export interface BookingDraft {
  serviceType: BookingServiceType;
  vehicleId?: string;
  rentalMode?: RentalMode;
  tourId?: string;
  tierId?: string;
  addons?: { addonId: string; label: string; quantity: number; unitPriceCentavos: number }[];
  startDate?: string;
  endDate?: string;
  paxCount?: number;
  pickupLocation?: string;
  notes?: string;
  promoCode?: string;
}
