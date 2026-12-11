import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CalendarCheck, Car, Compass, FilePlus2, User } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/context/NotificationContext';
import { fetchBookings } from '@/services/bookingService';
import { fetchTours, fetchVehicles } from '@/services/catalogService';
import { formatPeso } from '@/lib/currency';
import { formatManilaDate } from '@/lib/dates';
import { Badge } from '@/components/ui/Badge';
import type { Booking, TourPackage, Vehicle } from '@/types';

export default function ClientDashboardPage() {
  const { user, profile } = useAuth();
  const { notifications, unreadCount, markRead } = useNotifications();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [tours, setTours] = useState<TourPackage[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user?.id) return;
    Promise.all([
      fetchBookings({ clientId: user.id }),
      fetchVehicles(),
      fetchTours(),
    ])
      .then(([bRes, vList, tList]) => {
        setBookings(bRes.bookings);
        setVehicles(vList);
        setTours(tList);
      })
      .finally(() => setLoading(false));
  }, [user?.id]);

  const activeBookings = bookings.filter((b) =>
    ['pending', 'confirmed', 'ongoing'].includes(b.status)
  );
  const completedCount = bookings.filter((b) => b.status === 'completed').length;
  const latestBooking = activeBookings[0] ?? bookings[0] ?? null;

  function resolveServiceName(b: Booking): string {
    if (b.service_type === 'vehicle') {
      return vehicles.find((v) => v.id === b.vehicle_id)?.name ?? 'Vehicle Rental';
    }
    return tours.find((t) => t.id === b.tour_id)?.name ?? 'Tour Package';
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-primary">
            Welcome, {profile?.full_name?.split(' ')[0] || 'Traveler'}
          </h1>
          <p className="text-sm text-muted">
            Manage reservations, driver’s license details, and trip alerts.
          </p>
        </div>
        <Link
          to="/book"
          className="floating-control inline-flex h-11 items-center gap-2 rounded-full bg-secondary px-5 text-sm font-semibold text-white"
        >
          <FilePlus2 size={16} aria-hidden="true" />
          <span>New Booking</span>
        </Link>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="floating-card p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Active Bookings</p>
          <p className="mt-2 text-3xl font-extrabold text-primary tabular-nums-ui">
            {loading ? '—' : activeBookings.length}
          </p>
        </div>
        <div className="floating-card p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Completed Trips</p>
          <p className="mt-2 text-3xl font-extrabold text-primary tabular-nums-ui">
            {loading ? '—' : completedCount}
          </p>
        </div>
        <div className="floating-card p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Unread Alerts</p>
          <p className="mt-2 text-3xl font-extrabold text-secondary tabular-nums-ui">
            {unreadCount}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Latest Booking + Quick Actions */}
        <div className="lg:col-span-7 space-y-5">
          <div className="floating-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-primary">Latest Reservation</h2>
              <Link
                to="/my-bookings"
                className="text-xs font-semibold text-secondary hover:underline"
              >
                View all →
              </Link>
            </div>

            {loading ? (
              <div className="h-24 animate-pulse rounded-xl bg-surface-high/70" />
            ) : !latestBooking ? (
              <div className="rounded-xl bg-surface p-5 text-center space-y-3">
                <CalendarCheck size={24} className="mx-auto text-muted" aria-hidden="true" />
                <p className="text-sm font-medium text-primary">No bookings yet.</p>
                <div className="flex flex-wrap justify-center gap-2">
                  <Link
                    to="/vehicles"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-4 text-xs font-semibold text-white"
                  >
                    <Car size={14} aria-hidden="true" /> Browse Vehicles
                  </Link>
                  <Link
                    to="/tours"
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-outline-variant bg-surface-low px-4 text-xs font-semibold text-primary"
                  >
                    <Compass size={14} aria-hidden="true" /> Explore Tours
                  </Link>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-outline-variant bg-surface p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-muted tabular-nums-ui">
                    {latestBooking.booking_code}
                  </span>
                  <div className="flex gap-1.5">
                    <Badge tone="secondary">{latestBooking.status}</Badge>
                    <Badge tone="neutral">{latestBooking.payment_status}</Badge>
                  </div>
                </div>
                <p className="font-bold text-primary">{resolveServiceName(latestBooking)}</p>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                  <span>
                    {formatManilaDate(latestBooking.start_date)}
                    {latestBooking.end_date !== latestBooking.start_date
                      ? ` – ${formatManilaDate(latestBooking.end_date)}`
                      : ''}
                  </span>
                  <span className="text-sm font-extrabold text-primary tabular-nums-ui">
                    {formatPeso(latestBooking.total_centavos)}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="floating-card p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-2xl bg-primary-container text-primary">
                <User size={18} aria-hidden="true" />
              </div>
              <div>
                <p className="text-sm font-bold text-primary">Profile &amp; Driver’s License</p>
                <p className="text-xs text-muted">
                  {profile?.driver_license_no
                    ? `License on file: ${profile.driver_license_no}`
                    : 'Add mobile number & license for faster self-drive checkout.'}
                </p>
              </div>
            </div>
            <Link
              to="/profile"
              className="inline-flex h-10 items-center rounded-full border border-outline-variant bg-surface-low px-4 text-xs font-semibold text-primary hover:bg-surface-high"
            >
              Manage Profile
            </Link>
          </div>
        </div>

        {/* Recent Alerts */}
        <div className="lg:col-span-5">
          <div className="floating-card p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold text-primary">
                <Bell size={16} className="text-secondary" aria-hidden="true" />
                Recent Alerts
              </h2>
              <Link
                to="/notifications"
                className="text-xs font-semibold text-secondary hover:underline"
              >
                All alerts →
              </Link>
            </div>

            {notifications.length === 0 ? (
              <p className="rounded-xl bg-surface p-4 text-xs text-muted">
                Booking confirmations and payment updates will appear here.
              </p>
            ) : (
              <div className="space-y-2.5">
                {notifications.slice(0, 4).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => void markRead(item.id)}
                    className="block w-full rounded-xl border border-outline-variant bg-surface p-3 text-left hover:border-secondary/50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-primary">{item.title}</span>
                      {!item.is_read && (
                        <span className="h-2 w-2 rounded-full bg-secondary" aria-label="Unread" />
                      )}
                    </div>
                    <p className="mt-1 text-xs text-muted line-clamp-2">{item.message}</p>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
