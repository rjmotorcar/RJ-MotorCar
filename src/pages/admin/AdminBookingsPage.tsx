import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck,
  CreditCard,
  ExternalLink,
  MapPin,
  MessageCircle,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSiteSettings } from '@/context/SiteSettingsContext';
import { fetchAllProfiles, getClientDocumentSignedUrl } from '@/services/adminService';
import { fetchBookings, transitionBookingStatus } from '@/services/bookingService';
import { fetchTours, fetchVehicles } from '@/services/catalogService';
import { recordFinancialTransaction } from '@/services/financeService';
import { formatPeso, pesosToCentavos } from '@/lib/currency';
import { formatManilaDate } from '@/lib/dates';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/utils';
import type {
  Booking,
  BookingSource,
  BookingStatus,
  PaymentMethod,
  Profile,
  TourPackage,
  TransactionType,
  Vehicle,
} from '@/types';

const STATUS_OPTS: ('all' | BookingStatus)[] = [
  'all',
  'pending',
  'confirmed',
  'ongoing',
  'completed',
  'cancelled',
  'no_show',
];

const SOURCE_OPTS: ('all' | BookingSource)[] = [
  'all',
  'online',
  'walk_in',
  'call',
  'email',
  'whatsapp',
];

export default function AdminBookingsPage() {
  const { user, role } = useAuth();
  const { settings } = useSiteSettings();
  const isDriver = role === 'driver';
  const canManage = Boolean(role && ['staff', 'admin', 'owner', 'superadmin'].includes(role));

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [tours, setTours] = useState<TourPackage[]>([]);
  const [drivers, setDrivers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState<'all' | BookingStatus>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | BookingSource>('all');
  const [query, setQuery] = useState('');

  const [selected, setSelected] = useState<Booking | null>(null);
  const [selectedProofUrl, setSelectedProofUrl] = useState<string | null>(null);
  const [driverId, setDriverId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [notes, setNotes] = useState('');
  const [busyAction, setBusyAction] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Payment modal
  const [payTarget, setPayTarget] = useState<Booking | null>(null);
  const [txType, setTxType] = useState<TransactionType>('payment');
  const [payMethod, setPayMethod] = useState<PaymentMethod>('cash');
  const [payAmountPesos, setPayAmountPesos] = useState('');
  const [payRef, setPayRef] = useState('');

  async function loadAll() {
    setLoading(true);
    const scope = isDriver && user?.id ? { driverId: user.id } : undefined;
    const [bRes, vList, tList, pList] = await Promise.all([
      fetchBookings(scope),
      fetchVehicles(true),
      fetchTours(true),
      canManage ? fetchAllProfiles().catch(() => []) : Promise.resolve([]),
    ]);
    setBookings(bRes.bookings);
    setVehicles(vList);
    setTours(tList);
    setDrivers(pList.filter((p) => p.is_active && ['driver', 'staff', 'admin', 'owner', 'superadmin'].includes(p.role)));
    setLoading(false);
  }

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [role, user?.id]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bookings.filter((b) => {
      if (statusFilter !== 'all' && b.status !== statusFilter) return false;
      if (sourceFilter !== 'all' && b.booking_source !== sourceFilter) return false;
      if (
        q &&
        !b.booking_code.toLowerCase().includes(q) &&
        !b.customer_name.toLowerCase().includes(q) &&
        !b.customer_phone.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [bookings, statusFilter, sourceFilter, query]);

  function serviceTitle(b: Booking): string {
    if (b.service_type === 'vehicle') {
      return vehicles.find((v) => v.id === b.vehicle_id)?.name ?? 'Vehicle Rental';
    }
    return tours.find((t) => t.id === b.tour_id)?.name ?? 'Tour Package';
  }

  function openManage(b: Booking) {
    setSelected(b);
    setSelectedProofUrl(null);
    setDriverId(b.driver_id || '');
    setVehicleId(b.vehicle_id || '');
    setNotes(b.notes || '');
    setError(null);
    if (b.payment_proof_path) {
      void getClientDocumentSignedUrl(b.payment_proof_path).then(setSelectedProofUrl);
    }
  }

  function buildFollowUpMessage(b: Booking): string {
    const gcash = settings.payment_instructions.gcash_number
      ? `GCash: ${settings.payment_instructions.gcash_number} (${settings.payment_instructions.gcash_name})`
      : '';
    return [
      `Hello ${b.customer_name}! Your ${settings.business_name} booking ${b.booking_code} (${serviceTitle(b)}) on ${formatManilaDate(b.start_date)} is ${b.status.toUpperCase()}.`,
      `Total: ${formatPeso(b.total_centavos)}.`,
      gcash,
    ]
      .filter(Boolean)
      .join(' ');
  }

  function formatWaPhone(rawPhone: string): string {
    const digits = rawPhone.replace(/\D/g, '');
    if (digits.startsWith('09')) return `63${digits.slice(1)}`;
    return digits;
  }

  async function handleTransition(newStatus: BookingStatus) {
    if (!selected) return;
    setBusyAction(true);
    setError(null);
    try {
      await transitionBookingStatus(selected.id, newStatus, {
        driverId: driverId || null,
        vehicleId: vehicleId || null,
        notes,
      });
      setSelected(null);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update booking.');
    } finally {
      setBusyAction(false);
    }
  }

  async function handleRecordPayment(e: FormEvent) {
    e.preventDefault();
    if (!payTarget) return;
    const centavos = pesosToCentavos(payAmountPesos);
    if (centavos <= 0) return;

    setBusyAction(true);
    setError(null);
    try {
      await recordFinancialTransaction({
        bookingId: payTarget.id,
        txType,
        paymentMethod: payMethod,
        amountCentavos: centavos,
        referenceNo: payRef.trim(),
      });
      setPayTarget(null);
      setPayAmountPesos('');
      setPayRef('');
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to record payment.');
    } finally {
      setBusyAction(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-primary">
            {isDriver ? 'Assigned Trips' : 'Bookings Queue'}
          </h1>
          <p className="text-sm text-muted">
            {isDriver
              ? 'View pickup details and update trip progress.'
              : 'Approve requests, assign drivers, and log booking payments.'}
          </p>
        </div>
        {canManage && (
          <Link
            to="/admin/walk-in"
            className="floating-control inline-flex h-10 items-center rounded-full bg-secondary px-5 text-xs font-semibold text-white"
          >
            + Walk-In / Call / Email
          </Link>
        )}
      </div>

      <div className="floating-card p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label className="relative block w-full sm:w-72">
            <span className="sr-only">Search bookings</span>
            <Search
              size={15}
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search code, name, phone…"
              className="h-10 w-full rounded-full border border-outline-variant bg-surface pl-9 pr-4 text-xs text-primary"
            />
          </label>

          <div className="flex flex-wrap gap-1.5">
            {SOURCE_OPTS.map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setSourceFilter(src)}
                className={cn(
                  'h-8 rounded-full px-3 text-xs font-semibold capitalize',
                  sourceFilter === src
                    ? 'bg-secondary text-white'
                    : 'bg-surface border border-outline-variant text-primary'
                )}
              >
                {src === 'all' ? 'All Channels' : src.replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {STATUS_OPTS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={cn(
                'h-8 rounded-full px-3 text-xs font-semibold capitalize',
                statusFilter === st
                  ? 'bg-primary text-white'
                  : 'bg-surface border border-outline-variant text-muted hover:text-primary'
              )}
            >
              {st === 'all' ? 'All Status' : st.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="floating-card h-24 animate-pulse bg-surface-high/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="floating-card p-8 text-center">
          <CalendarCheck size={28} className="mx-auto mb-2 text-muted" aria-hidden="true" />
          <p className="font-semibold text-primary">No bookings match those filters.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => (
            <div
              key={b.id}
              className="floating-card flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-bold text-muted tabular-nums-ui">
                    {b.booking_code}
                  </span>
                  <Badge tone="primary">{b.booking_source.replace('_', ' ')}</Badge>
                  <Badge tone={b.status === 'pending' ? 'tertiary' : 'secondary'}>
                    {b.status.replace('_', ' ')}
                  </Badge>
                  <Badge tone={b.payment_status === 'paid' ? 'success' : 'neutral'}>
                    {b.payment_status}
                  </Badge>
                </div>
                <p className="text-base font-bold text-primary">
                  {b.customer_name} · {serviceTitle(b)}
                </p>
                <p className="text-xs text-muted tabular-nums-ui">
                  {formatManilaDate(b.start_date)}
                  {b.end_date !== b.start_date ? ` – ${formatManilaDate(b.end_date)}` : ''} ·{' '}
                  {b.customer_phone}
                  {b.pickup_location ? ` · ${b.pickup_location}` : ''}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="mr-2 text-base font-extrabold text-primary tabular-nums-ui">
                  {formatPeso(b.total_centavos)}
                </span>
                {canManage && (
                  <button
                    type="button"
                    onClick={() => {
                      setPayTarget(b);
                      setPayAmountPesos(String(Math.round(b.total_centavos) / 100));
                      setError(null);
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-3.5 text-xs font-semibold text-primary hover:bg-surface-high"
                  >
                    <CreditCard size={13} aria-hidden="true" />
                    <span>Payment</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openManage(b)}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-primary px-3.5 text-xs font-semibold text-white"
                >
                  <SlidersHorizontal size={13} aria-hidden="true" />
                  <span>Manage</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Manage Booking Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Manage ${selected?.booking_code || ''}`}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="rounded-xl bg-surface p-3 space-y-1">
              <p className="font-bold text-primary">{selected.customer_name}</p>
              <p className="text-xs text-muted">
                {selected.customer_phone}
                {selected.customer_email ? ` · ${selected.customer_email}` : ''}
              </p>
              <p className="text-xs text-primary font-medium">
                {serviceTitle(selected)} · {selected.pax_count} pax ·{' '}
                {formatPeso(selected.total_centavos)}
              </p>
              {selected.pickup_location && (
                <p className="text-xs text-muted">Pick-up: {selected.pickup_location}</p>
              )}
              {selectedProofUrl && (
                <a
                  href={selectedProofUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 pt-1 text-xs font-semibold text-secondary hover:underline"
                >
                  <span>View Client Payment Proof</span>
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              )}
            </div>

            {/* Tour Itinerary Stops for Driver & Staff */}
            {selected.service_type === 'tour' &&
              (() => {
                const tour = tours.find((t) => t.id === selected.tour_id);
                if (!tour?.stops?.length) return null;
                return (
                  <div className="rounded-xl border border-outline-variant bg-surface p-3 space-y-1.5">
                    <p className="text-xs font-bold text-muted">Tour Itinerary Stops</p>
                    <div className="flex flex-wrap gap-1.5">
                      {tour.stops.map((st) => (
                        <span
                          key={st.name}
                          className="inline-flex items-center gap-1 rounded-full bg-surface-low px-2.5 py-1 text-xs font-medium text-primary border border-outline-variant/60"
                        >
                          <MapPin size={11} className="text-secondary" aria-hidden="true" />
                          {st.name}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })()}

            {canManage && selected.customer_phone && (
              <div className="flex flex-wrap gap-2">
                <a
                  href={`https://wa.me/${formatWaPhone(selected.customer_phone)}?text=${encodeURIComponent(buildFollowUpMessage(selected))}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-9 items-center gap-1.5 rounded-full bg-secondary-container px-3.5 text-xs font-semibold text-on-secondary-container"
                >
                  <MessageCircle size={13} aria-hidden="true" />
                  <span>WhatsApp Update</span>
                </a>
                <a
                  href={`sms:${selected.customer_phone}?body=${encodeURIComponent(buildFollowUpMessage(selected))}`}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-3.5 text-xs font-semibold text-primary"
                >
                  <span>SMS Update</span>
                </a>
              </div>
            )}

            {canManage && (
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="assign-driver" className="block text-xs font-bold text-muted mb-1">
                    Assign Driver / Guide
                  </label>
                  <select
                    id="assign-driver"
                    value={driverId}
                    onChange={(e) => setDriverId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 text-xs text-primary"
                  >
                    <option value="">Unassigned</option>
                    {drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.full_name} ({d.role})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="assign-vehicle" className="block text-xs font-bold text-muted mb-1">
                    Assign Vehicle Unit
                  </label>
                  <select
                    id="assign-vehicle"
                    value={vehicleId}
                    onChange={(e) => setVehicleId(e.target.value)}
                    className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 text-xs text-primary"
                  >
                    <option value="">Keep current / None</option>
                    {vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.name} {v.plate_number ? `(${v.plate_number})` : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="booking-notes-edit" className="block text-xs font-bold text-muted mb-1">
                Internal / Trip Notes
              </label>
              <textarea
                id="booking-notes-edit"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full rounded-xl border border-outline-variant bg-surface p-2.5 text-xs text-primary"
              />
            </div>

            {error && <p className="rounded-xl bg-red-50 p-3 text-xs text-red-800">{error}</p>}

            <div className="flex flex-wrap gap-2 pt-2">
              {canManage && selected.status === 'pending' && (
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => void handleTransition('confirmed')}
                  className="h-10 rounded-full bg-secondary px-4 text-xs font-semibold text-white"
                >
                  Confirm &amp; Assign
                </button>
              )}
              {['pending', 'confirmed'].includes(selected.status) && (
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => void handleTransition('ongoing')}
                  className="h-10 rounded-full bg-primary px-4 text-xs font-semibold text-white"
                >
                  Start Trip (Ongoing)
                </button>
              )}
              {['confirmed', 'ongoing'].includes(selected.status) && (
                <button
                  type="button"
                  disabled={busyAction}
                  onClick={() => void handleTransition('completed')}
                  className="h-10 rounded-full bg-emerald-700 px-4 text-xs font-semibold text-white"
                >
                  Mark Completed
                </button>
              )}
              {canManage && ['pending', 'confirmed'].includes(selected.status) && (
                <>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void handleTransition('no_show')}
                    className="h-10 rounded-full border border-outline-variant px-4 text-xs font-semibold text-primary"
                  >
                    No Show
                  </button>
                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => void handleTransition('cancelled')}
                    className="h-10 rounded-full bg-red-50 px-4 text-xs font-semibold text-red-700"
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Record Payment Modal */}
      <Modal
        open={Boolean(payTarget)}
        onClose={() => setPayTarget(null)}
        title={`Record Payment · ${payTarget?.booking_code || ''}`}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleRecordPayment} className="space-y-4 text-sm">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="tx-type" className="block text-xs font-bold text-muted mb-1">
                Type
              </label>
              <select
                id="tx-type"
                value={txType}
                onChange={(e) => setTxType(e.target.value as TransactionType)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 text-xs"
              >
                <option value="payment">Payment</option>
                <option value="deposit">Security Deposit</option>
                {role && ['admin', 'owner', 'superadmin'].includes(role) && (
                  <option value="refund">Refund</option>
                )}
              </select>
            </div>
            <div>
              <label htmlFor="tx-method" className="block text-xs font-bold text-muted mb-1">
                Method
              </label>
              <select
                id="tx-method"
                value={payMethod}
                onChange={(e) => setPayMethod(e.target.value as PaymentMethod)}
                className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 text-xs"
              >
                <option value="cash">Cash</option>
                <option value="gcash">GCash</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="card">Card</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="tx-amount" className="block text-xs font-bold text-muted mb-1">
              Amount (PHP ₱) *
            </label>
            <input
              id="tx-amount"
              type="number"
              min="1"
              step="0.01"
              required
              value={payAmountPesos}
              onChange={(e) => setPayAmountPesos(e.target.value)}
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm tabular-nums-ui"
            />
          </div>

          <div>
            <label htmlFor="tx-ref" className="block text-xs font-bold text-muted mb-1">
              Reference No.
            </label>
            <input
              id="tx-ref"
              type="text"
              placeholder="GCash / Bank ref…"
              value={payRef}
              onChange={(e) => setPayRef(e.target.value)}
              className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm"
            />
          </div>

          {error && <p className="rounded-xl bg-red-50 p-2.5 text-xs text-red-800">{error}</p>}

          <button
            type="submit"
            disabled={busyAction}
            className="floating-control h-11 w-full rounded-full bg-secondary text-sm font-semibold text-white"
          >
            {busyAction ? 'Saving…' : 'Save Transaction'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
