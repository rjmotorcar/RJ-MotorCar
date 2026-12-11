import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, Car, FilePlus2, Bell, Wallet } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/context/NotificationContext';
import { fetchBookings } from '@/services/bookingService';
import { fetchVehicles } from '@/services/catalogService';
import { formatPeso } from '@/lib/currency';
import { formatManilaDate, todayManilaISO } from '@/lib/dates';
import { Badge } from '@/components/ui/Badge';
import type { Booking, Vehicle } from '@/types';

export default function AdminDashboardPage() {
  const { user, role } = useAuth();
  const { notifications, unreadCount } = useNotifications();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const scope = role === 'driver' && user?.id ? { driverId: user.id } : undefined;
    Promise.all([fetchBookings(scope), fetchVehicles(true)])
      .then(([bRes, vList]) => {
        setBookings(bRes.bookings);
        setVehicles(vList);
      })
      .finally(() => setLoading(false));
  }, [role, user?.id]);

  const today = todayManilaISO();
  const pendingCount = bookings.filter((b) => b.status === 'pending').length;
  const activeToday = bookings.filter(
    (b) =>
      ['confirmed', 'ongoing'].includes(b.status) &&
      b.start_date <= today &&
      b.end_date >= today
  );
  const availableVehicles = vehicles.filter((v) => v.status === 'available').length;
  const canWalkIn = role && ['staff', 'admin', 'owner', 'superadmin'].includes(role);
  const canFinances = role && ['admin', 'owner', 'superadmin'].includes(role);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-primary">
            Operations Overview
          </h1>
          <p className="text-sm text-muted">
            Live reservations, fleet readiness, and daily dispatch.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canWalkIn && (
            <Link
              to="/admin/walk-in"
              className="floating-control inline-flex h-11 items-center gap-2 rounded-full bg-secondary px-5 text-sm font-semibold text-white"
            >
              <FilePlus2 size={16} aria-hidden="true" />
              <span>New Walk-In / Call</span>
            </Link>
          )}
          {canFinances && (
            <Link
              to="/admin/finances"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-outline-variant bg-surface-low px-4 text-sm font-semibold text-primary hover:bg-surface-high"
            >
              <Wallet size={16} aria-hidden="true" />
              <span>Finances</span>
            </Link>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="floating-card p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Pending Approval</p>
          <p className="mt-2 text-3xl font-extrabold text-tertiary tabular-nums-ui">
            {loading ? '—' : pendingCount}
          </p>
        </div>
        <div className="floating-card p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Active Today</p>
          <p className="mt-2 text-3xl font-extrabold text-secondary tabular-nums-ui">
            {loading ? '—' : activeToday.length}
          </p>
        </div>
        <div className="floating-card p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Fleet Ready</p>
          <p className="mt-2 text-3xl font-extrabold text-primary tabular-nums-ui">
            {loading ? '—' : `${availableVehicles}/${vehicles.length}`}
          </p>
        </div>
        <div className="floating-card p-5">
          <p className="text-xs font-bold uppercase tracking-wider text-muted">Unread Alerts</p>
          <p className="mt-2 text-3xl font-extrabold text-primary tabular-nums-ui">
            {unreadCount}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 floating-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-primary">
              <CalendarCheck size={17} className="text-secondary" aria-hidden="true" />
              Recent Reservations
            </h2>
            <Link
              to="/admin/bookings"
              className="text-xs font-semibold text-secondary hover:underline"
            >
              Manage all →
            </Link>
          </div>

          {loading ? (
            <div className="h-36 animate-pulse rounded-xl bg-surface-high/60" />
          ) : bookings.length === 0 ? (
            <p className="rounded-xl bg-surface p-4 text-sm text-muted">No bookings yet.</p>
          ) : (
            <div className="space-y-2.5">
              {bookings.slice(0, 6).map((b) => (
                <div
                  key={b.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-outline-variant bg-surface p-3.5"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-xs font-bold text-muted tabular-nums-ui">
                        {b.booking_code}
                      </span>
                      <Badge tone="primary">{b.booking_source.replace('_', ' ')}</Badge>
                      <Badge tone={b.status === 'pending' ? 'tertiary' : 'secondary'}>
                        {b.status}
                      </Badge>
                    </div>
                    <p className="mt-1 truncate text-sm font-bold text-primary">
                      {b.customer_name}
                    </p>
                    <p className="text-xs text-muted tabular-nums-ui">
                      {formatManilaDate(b.start_date)} · {b.customer_phone}
                    </p>
                  </div>
                  <span className="text-sm font-extrabold text-primary tabular-nums-ui">
                    {formatPeso(b.total_centavos)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="floating-card p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold text-primary">
                <Bell size={16} className="text-secondary" aria-hidden="true" />
                Live Alerts
              </h2>
              <Link
                to="/notifications"
                className="text-xs font-semibold text-secondary hover:underline"
              >
                Open feed →
              </Link>
            </div>
            {notifications.length === 0 ? (
              <p className="text-xs text-muted">No alerts yet.</p>
            ) : (
              <div className="space-y-2">
                {notifications.slice(0, 4).map((n) => (
                  <div key={n.id} className="rounded-xl bg-surface p-3 border border-outline-variant">
                    <p className="text-xs font-bold text-primary">{n.title}</p>
                    <p className="text-xs text-muted line-clamp-2">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="floating-card p-5 space-y-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-primary">
              <Car size={16} className="text-secondary" aria-hidden="true" />
              Fleet Status
            </h2>
            <div className="space-y-1.5 text-xs">
              {vehicles.map((v) => (
                <div key={v.id} className="flex items-center justify-between py-1 border-b border-outline-variant/50 last:border-0">
                  <span className="font-semibold text-primary truncate">{v.name}</span>
                  <Badge tone={v.status === 'available' ? 'success' : 'danger'}>
                    {v.status}
                  </Badge>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
