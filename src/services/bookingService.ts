import { isSupabaseConfigured, supabase } from '@/lib/supabase';
import type {
  Booking,
  BookingItem,
  BookingSource,
  BookingStatus,
  RentalMode,
} from '@/types';

export interface OnlineBookingPayload {
  requestId: string;
  serviceType: 'vehicle' | 'tour';
  vehicleId?: string | null;
  tourId?: string | null;
  tierId?: string | null;
  rentalMode: RentalMode;
  startDate: string;
  endDate: string;
  pickupLocation?: string;
  dropoffLocation?: string;
  paxCount: number;
  customerName: string;
  customerPhone: string;
  customerCountry?: string;
  promoCode?: string;
  addons?: { addon_id: string; quantity: number }[];
  notes?: string;
}

export interface StaffBookingPayload {
  requestId: string;
  bookingSource: BookingSource;
  serviceType: 'vehicle' | 'tour';
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  vehicleId?: string | null;
  tourId?: string | null;
  tierId?: string | null;
  driverId?: string | null;
  rentalMode: RentalMode;
  startDate: string;
  endDate: string;
  pickupLocation?: string;
  paxCount: number;
  totalCentavos?: number | null;
  initialStatus?: 'pending' | 'confirmed';
  notes?: string;
}

function mapBookingError(message: string): string {
  if (message.includes('bookings_no_vehicle_overlap')) {
    return 'This vehicle is already reserved for the selected dates. Choose different dates or another vehicle.';
  }
  return message;
}

export async function createOnlineBooking(payload: OnlineBookingPayload): Promise<Booking> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY.');
  }

  const { data, error } = await supabase.rpc('create_online_booking', {
    p_request_id: payload.requestId,
    p_service_type: payload.serviceType,
    p_vehicle_id: payload.vehicleId ?? null,
    p_tour_id: payload.tourId ?? null,
    p_tier_id: payload.tierId ?? null,
    p_rental_mode: payload.rentalMode,
    p_start_date: payload.startDate,
    p_end_date: payload.endDate,
    p_pickup_location: payload.pickupLocation ?? null,
    p_dropoff_location: payload.dropoffLocation ?? null,
    p_pax_count: payload.paxCount,
    p_customer_name: payload.customerName,
    p_customer_phone: payload.customerPhone,
    p_customer_country: payload.customerCountry ?? null,
    p_promo_code: payload.promoCode || null,
    p_addons: payload.addons ?? [],
    p_notes: payload.notes ?? null,
  });

  if (error) throw new Error(mapBookingError(error.message));
  return data as Booking;
}

export async function createStaffBooking(payload: StaffBookingPayload): Promise<Booking> {
  if (!isSupabaseConfigured) {
    throw new Error('Supabase is not configured.');
  }

  const { data, error } = await supabase.rpc('create_staff_booking', {
    p_request_id: payload.requestId,
    p_booking_source: payload.bookingSource,
    p_service_type: payload.serviceType,
    p_customer_name: payload.customerName,
    p_customer_phone: payload.customerPhone,
    p_customer_email: payload.customerEmail || null,
    p_vehicle_id: payload.vehicleId ?? null,
    p_tour_id: payload.tourId ?? null,
    p_tier_id: payload.tierId ?? null,
    p_driver_id: payload.driverId ?? null,
    p_rental_mode: payload.rentalMode,
    p_start_date: payload.startDate,
    p_end_date: payload.endDate,
    p_pickup_location: payload.pickupLocation ?? null,
    p_pax_count: payload.paxCount,
    p_total_centavos: payload.totalCentavos ?? null,
    p_initial_status: payload.initialStatus ?? 'confirmed',
    p_notes: payload.notes ?? null,
  });

  if (error) throw new Error(mapBookingError(error.message));
  return data as Booking;
}

export async function transitionBookingStatus(
  bookingId: string,
  newStatus: BookingStatus,
  options?: { driverId?: string | null; vehicleId?: string | null; notes?: string | null }
): Promise<Booking> {
  const { data, error } = await supabase.rpc('transition_booking_status', {
    p_booking_id: bookingId,
    p_new_status: newStatus,
    p_driver_id: options?.driverId ?? null,
    p_vehicle_id: options?.vehicleId ?? null,
    p_notes: options?.notes ?? null,
  });
  if (error) throw new Error(error.message);
  return data as Booking;
}

export async function submitBookingPaymentProof(
  bookingId: string,
  storagePath: string
): Promise<Booking> {
  const { data, error } = await supabase.rpc('submit_booking_payment_proof', {
    p_booking_id: bookingId,
    p_storage_path: storagePath,
  });
  if (error) throw new Error(error.message);
  return data as Booking;
}

export async function fetchVehicleBookedDates(
  vehicleId: string
): Promise<{ start_date: string; end_date: string }[]> {
  if (!isSupabaseConfigured || !vehicleId) return [];
  const { data, error } = await supabase.rpc('get_vehicle_booked_dates', {
    p_vehicle_id: vehicleId,
  });
  if (error || !data) return [];
  return data as { start_date: string; end_date: string }[];
}

export async function fetchBookings(scope?: {
  clientId?: string;
  driverId?: string;
}): Promise<{ bookings: Booking[]; itemsByBooking: Map<string, BookingItem[]> }> {
  if (!isSupabaseConfigured) {
    return { bookings: [], itemsByBooking: new Map() };
  }

  let query = supabase.from('bookings').select('*').order('created_at', { ascending: false });
  if (scope?.clientId) query = query.eq('client_id', scope.clientId);
  if (scope?.driverId) query = query.eq('driver_id', scope.driverId);

  const [bookingsRes, itemsRes] = await Promise.all([
    query,
    supabase.from('booking_items').select('*'),
  ]);

  if (bookingsRes.error) throw new Error(bookingsRes.error.message);

  const itemsByBooking = new Map<string, BookingItem[]>();
  for (const item of (itemsRes.data ?? []) as BookingItem[]) {
    const arr = itemsByBooking.get(item.booking_id) ?? [];
    arr.push(item);
    itemsByBooking.set(item.booking_id, arr);
  }

  return {
    bookings: (bookingsRes.data ?? []) as Booking[],
    itemsByBooking,
  };
}
