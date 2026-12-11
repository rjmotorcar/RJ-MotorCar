import { useEffect, useId, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Check, CheckCircle2, Minus, Plus, Tag, Upload } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { BOHOL_PICKUP_HUBS, useBookingDraft } from '@/context/BookingDraftContext';
import { useNotifications } from '@/context/NotificationContext';
import { createOnlineBooking, fetchVehicleBookedDates } from '@/services/bookingService';
import { useSiteSettings } from '@/context/SiteSettingsContext';
import { fetchDiscounts, fetchTours, fetchVehicles } from '@/services/catalogService';
import { uploadClientDocument } from '@/services/adminService';
import { supabase } from '@/lib/supabase';
import { formatPeso } from '@/lib/currency';
import { diffDaysInclusive, todayManilaISO } from '@/lib/dates';
import { TourTierSelector } from '@/components/booking/TourTierSelector';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import type {
  Booking,
  BookingServiceType,
  Discount,
  RentalMode,
  TourPackage,
  Vehicle,
} from '@/types';

export default function BookServicePage() {
  const { user, profile, refreshProfile } = useAuth();
  const { draft, clearDraft } = useBookingDraft();
  const { refresh: refreshNotifications } = useNotifications();
  const { settings } = useSiteSettings();
  const headingId = useId();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [bookedRanges, setBookedRanges] = useState<{ start_date: string; end_date: string }[]>([]);
  const [tours, setTours] = useState<TourPackage[]>([]);
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  const [serviceType, setServiceType] = useState<BookingServiceType>(
    draft?.serviceType ?? 'vehicle'
  );
  const [vehicleId, setVehicleId] = useState<string>(draft?.vehicleId ?? '');
  const [rentalMode, setRentalMode] = useState<RentalMode>(
    draft?.rentalMode ?? 'self_drive'
  );
  const [tourId, setTourId] = useState<string>(draft?.tourId ?? '');
  const [tierId, setTierId] = useState<string>(draft?.tierId ?? '');
  const [addonQty, setAddonQty] = useState<Record<string, number>>(() => {
    const map: Record<string, number> = {};
    for (const a of draft?.addons ?? []) {
      map[a.addonId] = a.quantity;
    }
    return map;
  });

  const [startDate, setStartDate] = useState<string>(draft?.startDate || todayManilaISO());
  const [endDate, setEndDate] = useState<string>(draft?.endDate || todayManilaISO());
  const [paxCount, setPaxCount] = useState<number>(draft?.paxCount ?? 2);
  const [pickupLocation, setPickupLocation] = useState(draft?.pickupLocation ?? '');
  const [dropoffLocation, setDropoffLocation] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerCountry, setCustomerCountry] = useState('Philippines');
  const [promoCode, setPromoCode] = useState(draft?.promoCode ?? '');
  const [notes, setNotes] = useState(draft?.notes ?? '');
  const [licenseNo, setLicenseNo] = useState('');
  const [licenseFile, setLicenseFile] = useState<File | null>(null);

  const [requestId, setRequestId] = useState<string>(() => crypto.randomUUID());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  useEffect(() => {
    Promise.all([fetchVehicles(), fetchTours(), fetchDiscounts()])
      .then(([vList, tList, dList]) => {
        setVehicles(vList);
        setTours(tList);
        setDiscounts(dList);

        if (!vehicleId && vList[0]) setVehicleId(vList[0].id);
        if (!tourId && tList[0]) {
          setTourId(tList[0].id);
          if (!tierId && tList[0].tiers?.[0]) setTierId(tList[0].tiers[0].id);
        }
      })
      .finally(() => setLoadingCatalog(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!profile) return;
    setCustomerName((prev) => prev || profile.full_name || '');
    setCustomerPhone((prev) => prev || profile.phone || '');
    setLicenseNo((prev) => prev || profile.driver_license_no || '');
  }, [profile]);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === vehicleId) ?? vehicles[0],
    [vehicles, vehicleId]
  );

  const selectedTour = useMemo(
    () => tours.find((t) => t.id === tourId) ?? tours[0],
    [tours, tourId]
  );

  const selectedTier = useMemo(() => {
    const tiers = selectedTour?.tiers ?? [];
    return tiers.find((t) => t.id === tierId) ?? tiers[0];
  }, [selectedTour, tierId]);

  useEffect(() => {
    if (!selectedVehicle) return;
    if (rentalMode === 'self_drive' && !selectedVehicle.supports_self_drive) {
      setRentalMode('with_driver');
    } else if (rentalMode === 'with_driver' && !selectedVehicle.supports_with_driver) {
      setRentalMode('self_drive');
    }
  }, [selectedVehicle, rentalMode]);

  useEffect(() => {
    if (serviceType !== 'vehicle' || !selectedVehicle?.id) {
      setBookedRanges([]);
      return;
    }
    void fetchVehicleBookedDates(selectedVehicle.id).then(setBookedRanges);
  }, [serviceType, selectedVehicle?.id]);

  const hasDateConflict = useMemo(
    () =>
      serviceType === 'vehicle' &&
      bookedRanges.some((r) => startDate <= r.end_date && endDate >= r.start_date),
    [serviceType, bookedRanges, startDate, endDate]
  );

  const days = useMemo(
    () => (serviceType === 'vehicle' ? diffDaysInclusive(startDate, endDate) : 1),
    [serviceType, startDate, endDate]
  );

  const subtotalCentavos = useMemo(() => {
    if (serviceType === 'vehicle') {
      if (!selectedVehicle) return 0;
      const perDay =
        selectedVehicle.daily_rate_centavos +
        (rentalMode === 'with_driver' ? selectedVehicle.with_driver_surcharge_centavos : 0);
      return days * perDay;
    }

    let sum = selectedTier?.price_centavos ?? 0;
    for (const addon of selectedTour?.addons ?? []) {
      const q = addonQty[addon.id] ?? 0;
      if (q > 0) sum += addon.price_centavos * q;
    }
    return sum;
  }, [serviceType, selectedVehicle, rentalMode, days, selectedTier, selectedTour, addonQty]);

  const matchedPromo = useMemo(() => {
    const clean = promoCode.trim().toUpperCase();
    if (!clean) return null;
    return (
      discounts.find(
        (d) =>
          d.code.toUpperCase() === clean &&
          d.is_active &&
          (d.applies_to === 'all' || d.applies_to === serviceType) &&
          subtotalCentavos >= d.min_spend_centavos
      ) ?? null
    );
  }, [promoCode, discounts, serviceType, subtotalCentavos]);

  const discountCentavos = useMemo(() => {
    if (!matchedPromo) return 0;
    if (matchedPromo.discount_type === 'percent') {
      return Math.floor((subtotalCentavos * matchedPromo.discount_value) / 100);
    }
    return Math.min(subtotalCentavos, matchedPromo.discount_value);
  }, [matchedPromo, subtotalCentavos]);

  const estimatedTotal = Math.max(0, subtotalCentavos - discountCentavos);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!user?.id) return;
    setError(null);

    if (serviceType === 'vehicle' && rentalMode === 'self_drive') {
      const hasLicenseOnFile = Boolean(profile?.driver_license_path || licenseFile);
      if (!licenseNo.trim() || !hasLicenseOnFile) {
        setError('Self-drive rentals require a driver’s license number and photo upload.');
        return;
      }
    }

    setSubmitting(true);
    try {
      let nextLicensePath = profile?.driver_license_path ?? null;
      if (licenseFile) {
        nextLicensePath = await uploadClientDocument(user.id, licenseFile);
      }

      if (
        (licenseNo.trim() && licenseNo.trim() !== profile?.driver_license_no) ||
        (nextLicensePath && nextLicensePath !== profile?.driver_license_path) ||
        (customerPhone.trim() && customerPhone.trim() !== profile?.phone)
      ) {
        await supabase
          .from('profiles')
          .update({
            full_name: customerName.trim() || profile?.full_name,
            phone: customerPhone.trim() || profile?.phone,
            driver_license_no: licenseNo.trim() || profile?.driver_license_no,
            driver_license_path: nextLicensePath,
          })
          .eq('id', user.id);
        await refreshProfile();
      }

      const selectedAddonsPayload =
        serviceType === 'tour'
          ? (selectedTour?.addons ?? [])
              .filter((a) => (addonQty[a.id] ?? 0) > 0)
              .map((a) => ({ addon_id: a.id, quantity: addonQty[a.id] ?? 1 }))
          : [];

      const created = await createOnlineBooking({
        requestId,
        serviceType,
        vehicleId: serviceType === 'vehicle' ? selectedVehicle?.id : null,
        tourId: serviceType === 'tour' ? selectedTour?.id : null,
        tierId: serviceType === 'tour' ? selectedTier?.id : null,
        rentalMode:
          serviceType === 'vehicle'
            ? rentalMode
            : selectedTour?.kind === 'boat'
              ? 'private_boat'
              : 'tour_package',
        startDate,
        endDate: serviceType === 'vehicle' ? endDate : startDate,
        pickupLocation: pickupLocation.trim(),
        dropoffLocation: dropoffLocation.trim(),
        paxCount,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerCountry: customerCountry.trim(),
        promoCode: promoCode.trim(),
        addons: selectedAddonsPayload,
        notes: notes.trim(),
      });

      clearDraft();
      setConfirmedBooking(created);
      setRequestId(crypto.randomUUID());
      await refreshNotifications();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit booking.');
    } finally {
      setSubmitting(false);
    }
  }

  if (confirmedBooking) {
    return (
      <div className="mx-auto max-w-xl py-8">
        <div className="floating-card p-6 sm:p-8 text-center space-y-4">
          <div className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-secondary-container text-on-secondary-container">
            <CheckCircle2 size={28} aria-hidden="true" />
          </div>
          <h1 className="font-display text-2xl font-semibold text-primary">
            Booking Request Received
          </h1>
          <p className="text-sm text-muted">
            Reference code{' '}
            <strong className="text-primary tabular-nums-ui">
              {confirmedBooking.booking_code}
            </strong>{' '}
            is pending confirmation.
          </p>
          <div className="rounded-2xl bg-surface p-4 text-left text-sm space-y-1.5 border border-outline-variant">
            <div className="flex justify-between">
              <span className="text-muted">Dates</span>
              <span className="font-semibold text-primary tabular-nums-ui">
                {confirmedBooking.start_date}
                {confirmedBooking.end_date !== confirmedBooking.start_date
                  ? ` to ${confirmedBooking.end_date}`
                  : ''}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Total</span>
              <span className="font-extrabold text-primary tabular-nums-ui">
                {formatPeso(confirmedBooking.total_centavos)}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              to="/my-bookings"
              className="floating-control inline-flex h-11 items-center rounded-full bg-secondary px-6 text-sm font-semibold text-white"
            >
              View My Bookings
            </Link>
            <button
              type="button"
              onClick={() => setConfirmedBooking(null)}
              className="inline-flex h-11 items-center rounded-full border border-outline-variant bg-surface-low px-5 text-sm font-semibold text-primary"
            >
              Book Another
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 id={headingId} className="font-display text-2xl sm:text-3xl font-semibold text-primary">
          Reserve Vehicle or Tour
        </h1>
        <p className="text-sm text-muted">
          Complete your booking details. Notifications arrive automatically on confirmation.
        </p>
      </div>

      {loadingCatalog ? (
        <div className="floating-card h-80 animate-pulse bg-surface-high/60" />
      ) : (
        <form onSubmit={handleSubmit} aria-labelledby={headingId} className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-5">
            {/* Service Type Selector */}
            <fieldset className="floating-card p-5 space-y-4">
              <legend className="text-xs font-bold uppercase tracking-wider text-muted px-1">
                1. Service Selection
              </legend>

              <div className="grid grid-cols-2 gap-3">
                {(
                  [
                    ['vehicle', 'Vehicle Rental'],
                    ['tour', 'Private Tour Package'],
                  ] as const
                ).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setServiceType(val)}
                    aria-pressed={serviceType === val}
                    className={cn(
                      'h-12 rounded-2xl border text-sm font-bold transition-colors',
                      serviceType === val
                        ? 'border-secondary bg-secondary-container text-on-secondary-container'
                        : 'border-outline-variant bg-surface text-primary hover:bg-surface-high'
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {serviceType === 'vehicle' ? (
                <div className="space-y-4">
                  <div>
                    <label htmlFor="book-vehicle" className="block text-xs font-bold text-muted mb-1.5">
                      Vehicle *
                    </label>
                    <select
                      id="book-vehicle"
                      name="vehicleId"
                      value={selectedVehicle?.id ?? ''}
                      onChange={(e) => setVehicleId(e.target.value)}
                      className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm font-semibold text-primary"
                    >
                      {vehicles.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} — {formatPeso(v.daily_rate_centavos)}/day ({v.specs.capacity || `${v.seats} pax`})
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedVehicle && (
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-3">
                        {selectedVehicle.supports_self_drive && (
                          <button
                            type="button"
                            onClick={() => setRentalMode('self_drive')}
                            className={cn(
                              'rounded-xl border p-3 text-left transition-colors',
                              rentalMode === 'self_drive'
                                ? 'border-secondary bg-secondary-container/70 text-on-secondary-container'
                                : 'border-outline-variant bg-surface text-primary'
                            )}
                          >
                            <span className="block text-xs font-bold">Self-Drive</span>
                            <span className="text-xs text-muted tabular-nums-ui">
                              {formatPeso(selectedVehicle.daily_rate_centavos)}/day
                            </span>
                          </button>
                        )}
                        {selectedVehicle.supports_with_driver && (
                          <button
                            type="button"
                            onClick={() => setRentalMode('with_driver')}
                            className={cn(
                              'rounded-xl border p-3 text-left transition-colors',
                              rentalMode === 'with_driver'
                                ? 'border-secondary bg-secondary-container/70 text-on-secondary-container'
                                : 'border-outline-variant bg-surface text-primary'
                            )}
                          >
                            <span className="block text-xs font-bold">With Driver</span>
                            <span className="text-xs text-muted tabular-nums-ui">
                              {formatPeso(
                                selectedVehicle.daily_rate_centavos +
                                  selectedVehicle.with_driver_surcharge_centavos
                              )}
                              /day
                            </span>
                          </button>
                        )}
                      </div>
                      <p className="text-xs text-muted">
                        {rentalMode === 'self_drive'
                          ? `Self-drive: fuel not included · refundable security deposit ${formatPeso(settings.booking_rules.self_drive_deposit_centavos)}.`
                          : 'With driver: includes professional driver-guide · fuel not included.'}
                      </p>
                      {hasDateConflict && (
                        <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-800">
                          Selected dates overlap an existing booking for this vehicle. Pick other dates.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div>
                    <label htmlFor="book-tour" className="block text-xs font-bold text-muted mb-1.5">
                      Tour Package *
                    </label>
                    <select
                      id="book-tour"
                      name="tourId"
                      value={selectedTour?.id ?? ''}
                      onChange={(e) => {
                        const nextTour = tours.find((t) => t.id === e.target.value);
                        setTourId(e.target.value);
                        setTierId(nextTour?.tiers?.[0]?.id ?? '');
                        setAddonQty({});
                      }}
                      className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm font-semibold text-primary"
                    >
                      {tours.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {selectedTour?.tiers && selectedTour.tiers.length > 0 && (
                    <TourTierSelector
                      tiers={selectedTour.tiers}
                      selectedTierId={selectedTier?.id}
                      onSelect={setTierId}
                    />
                  )}

                  {selectedTour?.addons && selectedTour.addons.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <p className="text-xs font-bold text-muted">Optional Add-ons</p>
                      {selectedTour.addons.map((addon) => {
                        const q = addonQty[addon.id] ?? 0;
                        if (!addon.is_quantity) {
                          return (
                            <button
                              key={addon.id}
                              type="button"
                              onClick={() =>
                                setAddonQty((prev) => ({
                                  ...prev,
                                  [addon.id]: prev[addon.id] ? 0 : 1,
                                }))
                              }
                              className={cn(
                                'flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-sm',
                                q > 0
                                  ? 'border-secondary bg-secondary-container/60 text-on-secondary-container'
                                  : 'border-outline-variant bg-surface text-primary'
                              )}
                            >
                              <span className="flex items-center gap-2 font-medium">
                                <span
                                  className={cn(
                                    'inline-flex h-5 w-5 items-center justify-center rounded border',
                                    q > 0 ? 'border-secondary bg-secondary text-white' : 'border-outline bg-white'
                                  )}
                                >
                                  {q > 0 && <Check size={12} />}
                                </span>
                                {addon.label}
                              </span>
                              <span className="font-bold tabular-nums-ui">
                                +{formatPeso(addon.price_centavos)}
                              </span>
                            </button>
                          );
                        }
                        return (
                          <div
                            key={addon.id}
                            className="flex items-center justify-between gap-2 rounded-xl border border-outline-variant bg-surface px-3 py-2"
                          >
                            <div className="text-sm">
                              <p className="font-medium text-primary">{addon.label}</p>
                              <p className="text-xs text-muted tabular-nums-ui">
                                {formatPeso(addon.price_centavos)} each
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setAddonQty((prev) => ({
                                    ...prev,
                                    [addon.id]: Math.max(0, (prev[addon.id] ?? 0) - 1),
                                  }))
                                }
                                aria-label={`Decrease ${addon.label}`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-outline-variant bg-surface-low"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="w-6 text-center text-sm font-bold tabular-nums-ui">
                                {q}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setAddonQty((prev) => ({
                                    ...prev,
                                    [addon.id]: Math.min(addon.max_qty, (prev[addon.id] ?? 0) + 1),
                                  }))
                                }
                                aria-label={`Increase ${addon.label}`}
                                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-outline-variant bg-surface-low"
                              >
                                <Plus size={14} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </fieldset>

            {/* Schedule & Pickup */}
            <fieldset className="floating-card p-5 space-y-4">
              <legend className="text-xs font-bold uppercase tracking-wider text-muted px-1">
                2. Schedule &amp; Pick-up
              </legend>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="start-date" className="block text-xs font-bold text-muted mb-1">
                    {serviceType === 'vehicle' ? 'Pick-up Date *' : 'Tour Date *'}
                  </label>
                  <input
                    id="start-date"
                    name="startDate"
                    type="date"
                    required
                    min={todayManilaISO()}
                    value={startDate}
                    onChange={(e) => {
                      setStartDate(e.target.value);
                      if (endDate < e.target.value) setEndDate(e.target.value);
                    }}
                    className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm text-primary"
                  />
                </div>

                {serviceType === 'vehicle' && (
                  <div>
                    <label htmlFor="end-date" className="block text-xs font-bold text-muted mb-1">
                      Return Date *
                    </label>
                    <input
                      id="end-date"
                      name="endDate"
                      type="date"
                      required
                      min={startDate}
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm text-primary"
                    />
                  </div>
                )}

                <div>
                  <label htmlFor="pax-count" className="block text-xs font-bold text-muted mb-1">
                    Passengers *
                  </label>
                  <input
                    id="pax-count"
                    name="paxCount"
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={paxCount}
                    onChange={(e) => setPaxCount(Math.max(1, Number(e.target.value)))}
                    className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm text-primary tabular-nums-ui"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="pickup-loc" className="block text-xs font-bold text-muted mb-1">
                    Pick-up Location *
                  </label>
                  <input
                    id="pickup-loc"
                    name="pickupLocation"
                    type="text"
                    required
                    placeholder="Tagbilaran Port, Panglao Resort…"
                    value={pickupLocation}
                    onChange={(e) => setPickupLocation(e.target.value)}
                    className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm text-primary"
                  />
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {(settings.home_content.pickup_hubs.length
                      ? settings.home_content.pickup_hubs
                      : BOHOL_PICKUP_HUBS
                    ).map((hub) => (
                      <button
                        key={hub}
                        type="button"
                        onClick={() => setPickupLocation(hub)}
                        className={cn(
                          'rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-colors',
                          pickupLocation === hub
                            ? 'border-secondary bg-secondary-container text-on-secondary-container'
                            : 'border-outline-variant bg-surface-low text-muted hover:text-primary'
                        )}
                      >
                        {hub}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label htmlFor="dropoff-loc" className="block text-xs font-bold text-muted mb-1">
                    Drop-off Location
                  </label>
                  <input
                    id="dropoff-loc"
                    name="dropoffLocation"
                    type="text"
                    placeholder="Same as pick-up or hotel…"
                    value={dropoffLocation}
                    onChange={(e) => setDropoffLocation(e.target.value)}
                    className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm text-primary"
                  />
                </div>
              </div>
            </fieldset>

            {/* Contact & License */}
            <fieldset className="floating-card p-5 space-y-4">
              <legend className="text-xs font-bold uppercase tracking-wider text-muted px-1">
                3. Contact &amp; Driver Info
              </legend>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label htmlFor="cust-name" className="block text-xs font-bold text-muted mb-1">
                    Full Name *
                  </label>
                  <input
                    id="cust-name"
                    name="customerName"
                    type="text"
                    autoComplete="name"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm text-primary"
                  />
                </div>
                <div>
                  <label htmlFor="cust-phone" className="block text-xs font-bold text-muted mb-1">
                    Mobile / WhatsApp *
                  </label>
                  <input
                    id="cust-phone"
                    name="customerPhone"
                    type="tel"
                    autoComplete="tel"
                    required
                    placeholder="09104654622…"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm text-primary"
                  />
                </div>
                <div>
                  <label htmlFor="cust-country" className="block text-xs font-bold text-muted mb-1">
                    City / Country
                  </label>
                  <input
                    id="cust-country"
                    name="customerCountry"
                    type="text"
                    value={customerCountry}
                    onChange={(e) => setCustomerCountry(e.target.value)}
                    className="h-11 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm text-primary"
                  />
                </div>
              </div>

              {serviceType === 'vehicle' && rentalMode === 'self_drive' && (
                <div className="grid gap-3 sm:grid-cols-2 rounded-2xl border border-tertiary-gold/40 bg-tertiary-container/25 p-4">
                  <div>
                    <label htmlFor="lic-no" className="block text-xs font-bold text-primary mb-1">
                      Driver’s License No. *
                    </label>
                    <input
                      id="lic-no"
                      name="licenseNo"
                      type="text"
                      required
                      spellCheck={false}
                      placeholder="N01-23-456789…"
                      value={licenseNo}
                      onChange={(e) => setLicenseNo(e.target.value)}
                      className="h-11 w-full rounded-xl border border-outline-variant bg-surface-low px-3 text-sm text-primary"
                    />
                  </div>
                  <div>
                    <label htmlFor="lic-file" className="block text-xs font-bold text-primary mb-1">
                      License Photo / PDF {profile?.driver_license_path ? '(On file)' : '*'}
                    </label>
                    <label
                      htmlFor="lic-file"
                      className="flex h-11 cursor-pointer items-center gap-2 rounded-xl border border-dashed border-outline bg-surface-low px-3 text-xs font-semibold text-primary hover:border-secondary"
                    >
                      <Upload size={15} className="text-secondary shrink-0" aria-hidden="true" />
                      <span className="truncate">
                        {licenseFile
                          ? licenseFile.name
                          : profile?.driver_license_path
                            ? 'Replace uploaded license'
                            : 'Upload license image'}
                      </span>
                      <input
                        id="lic-file"
                        type="file"
                        accept="image/*,application/pdf"
                        className="sr-only"
                        onChange={(e) => setLicenseFile(e.target.files?.[0] ?? null)}
                      />
                    </label>
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="book-notes" className="block text-xs font-bold text-muted mb-1">
                  Special Requests / Flight or Ferry Arrival
                </label>
                <textarea
                  id="book-notes"
                  name="notes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional arrival time or stop notes…"
                  className="w-full rounded-xl border border-outline-variant bg-surface p-3 text-sm text-primary"
                />
              </div>
            </fieldset>
          </div>

          {/* Summary Sidebar */}
          <div className="lg:col-span-4">
            <div className="floating-card sticky top-24 p-5 space-y-4">
              <h2 className="text-base font-bold text-primary">Summary</h2>

              <div className="space-y-2 text-sm border-b border-outline-variant pb-4">
                <div className="flex justify-between gap-2">
                  <span className="text-muted">Service</span>
                  <span className="font-semibold text-primary text-right">
                    {serviceType === 'vehicle' ? selectedVehicle?.name : selectedTour?.name}
                  </span>
                </div>
                {serviceType === 'vehicle' ? (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted">Duration</span>
                    <span className="font-semibold text-primary tabular-nums-ui">
                      {days} {days === 1 ? 'day' : 'days'} ({rentalMode.replace('_', ' ')})
                    </span>
                  </div>
                ) : (
                  <div className="flex justify-between gap-2">
                    <span className="text-muted">Tier</span>
                    <span className="font-semibold text-primary">
                      {selectedTier?.label} ({selectedTier?.pax_label})
                    </span>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <label htmlFor="promo-code" className="flex items-center gap-1.5 text-xs font-bold text-muted">
                  <Tag size={13} aria-hidden="true" /> Promo Code
                </label>
                <input
                  id="promo-code"
                  name="promoCode"
                  type="text"
                  spellCheck={false}
                  placeholder="BOHOL10…"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  className="h-10 w-full rounded-xl border border-outline-variant bg-surface px-3 text-sm font-semibold uppercase text-primary"
                />
                {matchedPromo && (
                  <Badge tone="secondary">
                    Applied: {matchedPromo.code} (-{formatPeso(discountCentavos)})
                  </Badge>
                )}
              </div>

              <div className="space-y-1.5 border-t border-outline-variant pt-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted">Subtotal</span>
                  <span className="font-semibold text-primary tabular-nums-ui">
                    {formatPeso(subtotalCentavos)}
                  </span>
                </div>
                {discountCentavos > 0 && (
                  <div className="flex justify-between text-secondary">
                    <span>Discount</span>
                    <span className="font-semibold tabular-nums-ui">
                      -{formatPeso(discountCentavos)}
                    </span>
                  </div>
                )}
                <div className="flex items-baseline justify-between pt-1">
                  <span className="font-bold text-primary">Estimated Total</span>
                  <span className="text-2xl font-extrabold text-primary tabular-nums-ui">
                    {formatPeso(estimatedTotal)}
                  </span>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  aria-live="polite"
                  className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-800"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="floating-control h-12 w-full rounded-full bg-secondary text-sm font-bold text-white hover:bg-secondary/92 disabled:opacity-50"
              >
                {submitting ? 'Submitting Booking…' : 'Confirm Booking Request'}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
