import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { fetchAllProfiles } from '@/services/adminService';
import { createStaffBooking } from '@/services/bookingService';
import { fetchTours, fetchVehicles } from '@/services/catalogService';
import { centavosToPesosInput, formatPeso, pesosToCentavos } from '@/lib/currency';
import { diffDaysInclusive, todayManilaISO } from '@/lib/dates';
import { cn } from '@/lib/utils';
import type {
  Booking,
  BookingServiceType,
  BookingSource,
  Profile,
  RentalMode,
  TourPackage,
  Vehicle,
} from '@/types';

const SOURCES: { value: BookingSource; label: string }[] = [
  { value: 'walk_in', label: 'Walk-In' },
  { value: 'call', label: 'Phone Call' },
  { value: 'email', label: 'Email' },
  { value: 'whatsapp', label: 'WhatsApp / Messenger' },
];

export default function AdminWalkInBookingPage() {
  const headingId = useId();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [tours, setTours] = useState<TourPackage[]>([]);
  const [drivers, setDrivers] = useState<Profile[]>([]);

  const [source, setSource] = useState<BookingSource>('walk_in');
  const [serviceType, setServiceType] = useState<BookingServiceType>('vehicle');
  const [vehicleId, setVehicleId] = useState('');
  const [tourId, setTourId] = useState('');
  const [tierId, setTierId] = useState('');
  const [rentalMode, setRentalMode] = useState<RentalMode>('with_driver');
  const [driverId, setDriverId] = useState('');

  const [startDate, setStartDate] = useState(() => todayManilaISO());
  const [endDate, setEndDate] = useState(() => todayManilaISO());
  const [paxCount, setPaxCount] = useState(2);
  const [pickupLocation, setPickupLocation] = useState('');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [totalPesos, setTotalPesos] = useState('');
  const [initialStatus, setInitialStatus] = useState<'confirmed' | 'pending'>('confirmed');
  const [notes, setNotes] = useState('');

  const [requestId, setRequestId] = useState(() => crypto.randomUUID());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedBooking, setSavedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    Promise.all([
      fetchVehicles(true),
      fetchTours(true),
      fetchAllProfiles().catch(() => []),
    ]).then(([vList, tList, pList]) => {
      setVehicles(vList);
      setTours(tList);
      setDrivers(
        pList.filter((p) =>
          p.is_active && ['driver', 'staff', 'admin', 'owner', 'superadmin'].includes(p.role)
        )
      );
      if (vList[0]) setVehicleId(vList[0].id);
      if (tList[0]) {
        setTourId(tList[0].id);
        if (tList[0].tiers?.[0]) setTierId(tList[0].tiers[0].id);
      }
    });
  }, []);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === vehicleId),
    [vehicles, vehicleId]
  );
  const selectedTour = useMemo(
    () => tours.find((t) => t.id === tourId),
    [tours, tourId]
  );
  const selectedTier = useMemo(
    () => selectedTour?.tiers?.find((tr) => tr.id === tierId) ?? selectedTour?.tiers?.[0],
    [selectedTour, tierId]
  );

  const computedCentavos = useMemo(() => {
    if (serviceType === 'vehicle' && selectedVehicle) {
      const days = diffDaysInclusive(startDate, endDate);
      const perDay =
        selectedVehicle.daily_rate_centavos +
        (rentalMode === 'with_driver' ? selectedVehicle.with_driver_surcharge_centavos : 0);
      return days * perDay;
    }
    return selectedTier?.price_centavos ?? 0;
  }, [serviceType, selectedVehicle, startDate, endDate, rentalMode, selectedTier]);

  useEffect(() => {
    if (computedCentavos > 0) {
      setTotalPesos(centavosToPesosInput(computedCentavos));
    }
  }, [computedCentavos]);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const created = await createStaffBooking({
        requestId,
        bookingSource: source,
        serviceType,
        customerName,
        customerPhone,
        customerEmail: customerEmail || undefined,
        vehicleId: serviceType === 'vehicle' ? vehicleId || null : null,
        tourId: serviceType === 'tour' ? tourId || null : null,
        tierId: serviceType === 'tour' ? selectedTier?.id || null : null,
        driverId: driverId || null,
        rentalMode:
          serviceType === 'vehicle'
            ? rentalMode
            : selectedTour?.kind === 'boat'
              ? 'private_boat'
              : 'tour_package',
        startDate,
        endDate: serviceType === 'vehicle' ? endDate : startDate,
        pickupLocation,
        paxCount,
        totalCentavos: totalPesos ? pesosToCentavos(totalPesos) : computedCentavos,
        initialStatus,
        notes,
      });
      setSavedBooking(created);
      setRequestId(crypto.randomUUID());
      setCustomerName('');
      setCustomerPhone('');
      setCustomerEmail('');
      setNotes('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to log booking.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 id={headingId} className="font-display text-2xl sm:text-3xl font-semibold text-primary">
            Log Walk-In, Call or Email Booking
          </h1>
          <p className="text-sm text-muted">
            If the customer’s Google email matches an account, it links automatically.
          </p>
        </div>
        <Link
          to="/admin/bookings"
          className="text-xs font-semibold text-secondary hover:underline"
        >
          Back to Queue →
        </Link>
      </div>

      {savedBooking && (
        <div
          role="status"
          className="floating-card flex flex-wrap items-center justify-between gap-3 border-secondary/50 bg-secondary-container/40 p-4"
        >
          <div className="flex items-center gap-2.5 text-sm font-semibold text-on-secondary-container">
            <CheckCircle2 size={18} aria-hidden="true" />
            <span>
              Logged {savedBooking.booking_code} ({formatPeso(savedBooking.total_centavos)}).
            </span>
          </div>
          <Link to="/admin/bookings" className="text-xs font-bold text-primary underline">
            Open in Queue
          </Link>
        </div>
      )}

      <form onSubmit={handleSubmit} aria-labelledby={headingId} className="floating-card p-6 space-y-5">
        <div>
          <p className="text-xs font-bold text-muted mb-2">Booking Channel *</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {SOURCES.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setSource(s.value)}
                className={cn(
                  'h-10 rounded-xl border text-xs font-bold transition-colors',
                  source === s.value
                    ? 'border-secondary bg-secondary text-white'
                    : 'border-outline-variant bg-surface text-primary'
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {(
            [
              ['vehicle', 'Vehicle Rental'],
              ['tour', 'Tour Package'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setServiceType(val)}
              className={cn(
                'h-10 rounded-xl border text-xs font-bold',
                serviceType === val
                  ? 'border-primary bg-primary text-white'
                  : 'border-outline-variant bg-surface text-primary'
              )}
            >
              {label}
            </button>
          ))}
        </div>

        {serviceType === 'vehicle' ? (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="wi-vehicle" className="block text-xs font-bold text-muted mb-1">
                Vehicle *
              </label>
              <select
                id="wi-vehicle"
                value={vehicleId}
                onChange={(e) => setVehicleId(e.target.value)}
                className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm"
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({formatPeso(v.daily_rate_centavos)}/day)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="wi-mode" className="block text-xs font-bold text-muted mb-1">
                Rental Mode
              </label>
              <select
                id="wi-mode"
                value={rentalMode}
                onChange={(e) => setRentalMode(e.target.value as RentalMode)}
                className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm"
              >
                <option value="with_driver">With Driver</option>
                <option value="self_drive">Self-Drive</option>
              </select>
            </div>
          </div>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="wi-tour" className="block text-xs font-bold text-muted mb-1">
                Tour Package *
              </label>
              <select
                id="wi-tour"
                value={tourId}
                onChange={(e) => {
                  const found = tours.find((t) => t.id === e.target.value);
                  setTourId(e.target.value);
                  setTierId(found?.tiers?.[0]?.id ?? '');
                }}
                className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm"
              >
                {tours.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="wi-tier" className="block text-xs font-bold text-muted mb-1">
                Tier / Pax *
              </label>
              <select
                id="wi-tier"
                value={tierId}
                onChange={(e) => setTierId(e.target.value)}
                className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm"
              >
                {(selectedTour?.tiers ?? []).map((tr) => (
                  <option key={tr.id} value={tr.id}>
                    {tr.label} ({tr.pax_label}) — {formatPeso(tr.price_centavos)}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="wi-cust-name" className="block text-xs font-bold text-muted mb-1">
              Customer Name *
            </label>
            <input
              id="wi-cust-name"
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="wi-cust-phone" className="block text-xs font-bold text-muted mb-1">
              Phone / Contact *
            </label>
            <input
              id="wi-cust-phone"
              type="tel"
              required
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="wi-cust-email" className="block text-xs font-bold text-muted mb-1">
              Google Email (Optional)
            </label>
            <input
              id="wi-cust-email"
              type="email"
              placeholder="Auto-links account…"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="wi-start" className="block text-xs font-bold text-muted mb-1">
              Start Date *
            </label>
            <input
              id="wi-start"
              type="date"
              required
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                if (endDate < e.target.value) setEndDate(e.target.value);
              }}
              className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm"
            />
          </div>
          {serviceType === 'vehicle' && (
            <div>
              <label htmlFor="wi-end" className="block text-xs font-bold text-muted mb-1">
                End Date *
              </label>
              <input
                id="wi-end"
                type="date"
                required
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm"
              />
            </div>
          )}
          <div>
            <label htmlFor="wi-pax" className="block text-xs font-bold text-muted mb-1">
              Passengers
            </label>
            <input
              id="wi-pax"
              type="number"
              min={1}
              value={paxCount}
              onChange={(e) => setPaxCount(Math.max(1, Number(e.target.value)))}
              className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm tabular-nums-ui"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="wi-pickup" className="block text-xs font-bold text-muted mb-1">
              Pick-up Hub / Hotel
            </label>
            <input
              id="wi-pickup"
              type="text"
              value={pickupLocation}
              onChange={(e) => setPickupLocation(e.target.value)}
              className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm"
            />
          </div>
          <div>
            <label htmlFor="wi-driver" className="block text-xs font-bold text-muted mb-1">
              Assign Driver
            </label>
            <select
              id="wi-driver"
              value={driverId}
              onChange={(e) => setDriverId(e.target.value)}
              className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm"
            >
              <option value="">Unassigned</option>
              {drivers.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.full_name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="wi-total" className="block text-xs font-bold text-muted mb-1">
              Agreed Rate (PHP ₱) *
            </label>
            <input
              id="wi-total"
              type="number"
              min={0}
              step="0.01"
              required
              value={totalPesos}
              onChange={(e) => setTotalPesos(e.target.value)}
              className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm font-bold tabular-nums-ui"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="wi-status" className="block text-xs font-bold text-muted mb-1">
              Initial Status
            </label>
            <select
              id="wi-status"
              value={initialStatus}
              onChange={(e) => setInitialStatus(e.target.value as 'confirmed' | 'pending')}
              className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm"
            >
              <option value="confirmed">Confirmed</option>
              <option value="pending">Pending</option>
            </select>
          </div>
          <div>
            <label htmlFor="wi-notes" className="block text-xs font-bold text-muted mb-1">
              Notes
            </label>
            <input
              id="wi-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm"
            />
          </div>
        </div>

        {error && <p className="rounded-xl bg-red-50 p-3 text-xs text-red-800">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="floating-control h-12 rounded-full bg-secondary px-6 text-sm font-semibold text-white disabled:opacity-50"
        >
          {submitting ? 'Saving Booking…' : 'Save Reservation'}
        </button>
      </form>
    </div>
  );
}
