import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarCheck, ExternalLink, FileText, Printer, Upload, XCircle } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/context/NotificationContext';
import { useSiteSettings } from '@/context/SiteSettingsContext';
import { getClientDocumentSignedUrl, uploadClientDocument } from '@/services/adminService';
import {
  fetchBookings,
  submitBookingPaymentProof,
  transitionBookingStatus,
} from '@/services/bookingService';
import { fetchTours, fetchVehicles } from '@/services/catalogService';
import { formatPeso } from '@/lib/currency';
import { formatManilaDate } from '@/lib/dates';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/utils';
import type { Booking, BookingItem, BookingStatus, TourPackage, Vehicle } from '@/types';

const STATUS_FILTERS: ('all' | BookingStatus)[] = [
  'all',
  'pending',
  'confirmed',
  'ongoing',
  'completed',
  'cancelled',
];

function statusTone(status: BookingStatus) {
  switch (status) {
    case 'confirmed':
    case 'completed':
      return 'success' as const;
    case 'ongoing':
      return 'secondary' as const;
    case 'pending':
      return 'tertiary' as const;
    case 'cancelled':
    case 'no_show':
      return 'danger' as const;
  }
}

export default function MyBookingsPage() {
  const { user } = useAuth();
  const { refresh: refreshNotifications } = useNotifications();
  const { settings } = useSiteSettings();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [itemsByBooking, setItemsByBooking] = useState<Map<string, BookingItem[]>>(new Map());
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [tours, setTours] = useState<TourPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | BookingStatus>('all');
  const [selected, setSelected] = useState<Booking | null>(null);
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [uploadingProof, setUploadingProof] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [busyCancel, setBusyCancel] = useState(false);

  async function loadAll() {
    if (!user?.id) return;
    setLoading(true);
    const [bRes, vList, tList] = await Promise.all([
      fetchBookings({ clientId: user.id }),
      fetchVehicles(),
      fetchTours(),
    ]);
    setBookings(bRes.bookings);
    setItemsByBooking(bRes.itemsByBooking);
    setVehicles(vList);
    setTours(tList);
    setLoading(false);
  }

  useEffect(() => {
    void loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const filtered = useMemo(() => {
    if (filter === 'all') return bookings;
    return bookings.filter((b) => b.status === filter);
  }, [bookings, filter]);

  function serviceLabel(b: Booking): string {
    if (b.service_type === 'vehicle') {
      return vehicles.find((v) => v.id === b.vehicle_id)?.name ?? 'Vehicle Rental';
    }
    const tour = tours.find((t) => t.id === b.tour_id);
    const tier = tour?.tiers?.find((tr) => tr.id === b.tier_id);
    return tour ? `${tour.name}${tier ? ` (${tier.label})` : ''}` : 'Tour Package';
  }

  async function openVoucher(b: Booking) {
    setSelected(b);
    setProofUrl(null);
    if (b.payment_proof_path) {
      const signed = await getClientDocumentSignedUrl(b.payment_proof_path);
      setProofUrl(signed);
    }
  }

  async function handleProofUpload(file: File) {
    if (!selected || !user?.id) return;
    setUploadingProof(true);
    try {
      const path = await uploadClientDocument(user.id, file);
      const updated = await submitBookingPaymentProof(selected.id, path);
      setSelected(updated);
      const signed = await getClientDocumentSignedUrl(path);
      setProofUrl(signed);
      await loadAll();
      await refreshNotifications();
    } finally {
      setUploadingProof(false);
    }
  }

  async function confirmCancel() {
    if (!cancelTarget) return;
    setBusyCancel(true);
    try {
      await transitionBookingStatus(cancelTarget.id, 'cancelled');
      setCancelTarget(null);
      setSelected(null);
      await loadAll();
      await refreshNotifications();
    } finally {
      setBusyCancel(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-primary">
            My Bookings
          </h1>
          <p className="text-sm text-muted">Track reservation statuses, vouchers, and payments.</p>
        </div>
        <Link
          to="/book"
          className="floating-control inline-flex h-10 items-center rounded-full bg-secondary px-5 text-xs font-semibold text-white"
        >
          New Reservation
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setFilter(st)}
            className={cn(
              'h-9 rounded-full px-3.5 text-xs font-semibold capitalize transition-colors',
              filter === st
                ? 'bg-primary text-white'
                : 'border border-outline-variant bg-surface-low text-primary hover:bg-surface-high'
            )}
          >
            {st === 'all' ? 'All' : st.replace('_', ' ')}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="floating-card h-28 animate-pulse bg-surface-high/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="floating-card p-8 text-center space-y-3">
          <CalendarCheck size={28} className="mx-auto text-muted" aria-hidden="true" />
          <p className="font-semibold text-primary">No bookings found.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((b) => (
            <div
              key={b.id}
              className="floating-card flex flex-wrap items-center justify-between gap-4 p-5"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-muted tabular-nums-ui">
                    {b.booking_code}
                  </span>
                  <Badge tone={statusTone(b.status)}>{b.status.replace('_', ' ')}</Badge>
                  <Badge tone="neutral">{b.payment_status}</Badge>
                </div>
                <h2 className="text-base font-bold text-primary">{serviceLabel(b)}</h2>
                <p className="text-xs text-muted tabular-nums-ui">
                  {formatManilaDate(b.start_date)}
                  {b.end_date !== b.start_date ? ` – ${formatManilaDate(b.end_date)}` : ''}
                  {b.pickup_location ? ` · ${b.pickup_location}` : ''}
                </p>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-lg font-extrabold text-primary tabular-nums-ui">
                  {formatPeso(b.total_centavos)}
                </span>
                <button
                  type="button"
                  onClick={() => void openVoucher(b)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-4 text-xs font-semibold text-primary hover:bg-surface-high"
                >
                  <FileText size={14} aria-hidden="true" />
                  <span>Voucher</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Digital Voucher Modal */}
      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Booking Voucher · ${selected?.booking_code || ''}`}
      >
        {selected && (
          <div className="space-y-4 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant pb-3">
              <div>
                <p className="font-bold text-primary text-base">{serviceLabel(selected)}</p>
                <p className="text-xs text-muted">
                  Mode: {selected.rental_mode.replace('_', ' ')} · {selected.pax_count} pax
                </p>
              </div>
              <div className="flex gap-1.5">
                <Badge tone={statusTone(selected.status)}>{selected.status}</Badge>
                <Badge tone="neutral">{selected.payment_status}</Badge>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="font-bold text-muted">Dates</dt>
                <dd className="font-semibold text-primary tabular-nums-ui">
                  {formatManilaDate(selected.start_date)}
                  {selected.end_date !== selected.start_date
                    ? ` – ${formatManilaDate(selected.end_date)}`
                    : ''}
                </dd>
              </div>
              <div>
                <dt className="font-bold text-muted">Pick-up</dt>
                <dd className="font-semibold text-primary">{selected.pickup_location || '—'}</dd>
              </div>
            </dl>

            {(itemsByBooking.get(selected.id)?.length ?? 0) > 0 && (
              <div className="rounded-xl bg-surface p-3 space-y-1.5">
                <p className="text-xs font-bold text-muted">Selected Add-ons</p>
                {itemsByBooking.get(selected.id)?.map((item) => (
                  <div key={item.id} className="flex justify-between text-xs">
                    <span>
                      {item.label} &times; {item.quantity}
                    </span>
                    <span className="font-semibold tabular-nums-ui">
                      {formatPeso(item.line_total_centavos)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-xl bg-surface p-3 space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-muted">Subtotal</span>
                <span className="tabular-nums-ui">{formatPeso(selected.subtotal_centavos)}</span>
              </div>
              {selected.discount_centavos > 0 && (
                <div className="flex justify-between text-xs text-secondary">
                  <span>Promo ({selected.promo_code})</span>
                  <span className="tabular-nums-ui">-{formatPeso(selected.discount_centavos)}</span>
                </div>
              )}
              <div className="flex justify-between pt-1 border-t border-outline-variant font-bold text-primary">
                <span>Total</span>
                <span className="tabular-nums-ui text-base">
                  {formatPeso(selected.total_centavos)}
                </span>
              </div>
            </div>

            {['pending', 'confirmed'].includes(selected.status) &&
              ['unpaid', 'partial'].includes(selected.payment_status) && (
                <div className="rounded-2xl border border-secondary/35 bg-secondary-container/25 p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-primary">Payment Instructions</span>
                    <Badge tone="tertiary">
                      {settings.booking_rules.default_deposit_percent}% downpayment
                    </Badge>
                  </div>
                  {settings.payment_instructions.gcash_number && (
                    <p className="text-primary tabular-nums-ui">
                      <strong>GCash:</strong> {settings.payment_instructions.gcash_number} (
                      {settings.payment_instructions.gcash_name})
                    </p>
                  )}
                  {settings.payment_instructions.bank_account_no && (
                    <p className="text-primary tabular-nums-ui">
                      <strong>{settings.payment_instructions.bank_name || 'Bank'}:</strong>{' '}
                      {settings.payment_instructions.bank_account_no} (
                      {settings.payment_instructions.bank_account_name})
                    </p>
                  )}
                  {settings.payment_instructions.notes && (
                    <p className="text-muted">{settings.payment_instructions.notes}</p>
                  )}
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-secondary px-4 font-semibold text-white">
                      <Upload size={13} aria-hidden="true" />
                      <span>
                        {uploadingProof
                          ? 'Uploading…'
                          : selected.payment_proof_path
                            ? 'Replace Payment Proof'
                            : 'Upload Payment Proof'}
                      </span>
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        className="sr-only"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) void handleProofUpload(f);
                        }}
                      />
                    </label>
                    {proofUrl && (
                      <a
                        href={proofUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-secondary hover:underline"
                      >
                        <span>View uploaded proof</span>
                        <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              )}

            <div className="flex flex-wrap justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-outline-variant bg-surface-low px-4 text-xs font-semibold text-primary hover:bg-surface-high"
              >
                <Printer size={14} aria-hidden="true" />
                <span>Print Voucher</span>
              </button>

              {['pending', 'confirmed'].includes(selected.status) && (
                <button
                  type="button"
                  onClick={() => setCancelTarget(selected)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-full bg-red-50 px-4 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  <XCircle size={14} aria-hidden="true" />
                  <span>Cancel Booking</span>
                </button>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Cancel Confirmation Modal */}
      <Modal
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        title="Cancel Booking"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4 text-sm">
          <p className="text-muted">
            Cancel reservation{' '}
            <strong className="text-primary">{cancelTarget?.booking_code}</strong>? This frees your
            reserved schedule immediately.
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCancelTarget(null)}
              className="h-10 rounded-full border border-outline-variant px-4 text-xs font-semibold text-primary"
            >
              Keep Booking
            </button>
            <button
              type="button"
              disabled={busyCancel}
              onClick={() => void confirmCancel()}
              className="h-10 rounded-full bg-red-700 px-5 text-xs font-semibold text-white disabled:opacity-50"
            >
              {busyCancel ? 'Cancelling…' : 'Confirm Cancel'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
