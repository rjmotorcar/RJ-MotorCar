import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { fetchVehicles } from '@/services/catalogService';
import { fetchVehicleBookedDates } from '@/services/bookingService';
import { useBookingDraft } from '@/context/BookingDraftContext';
import { useSiteSettings } from '@/context/SiteSettingsContext';
import { formatPeso } from '@/lib/currency';
import { diffDaysInclusive, formatManilaDate, todayManilaISO } from '@/lib/dates';
import { Badge } from '@/components/ui/Badge';
import { CoverflowGallery, type CoverflowSlide } from '@/components/gallery/CoverflowGallery';
import { SlideLightboxModal } from '@/components/gallery/SlideLightboxModal';
import { cn } from '@/lib/utils';
import type { RentalMode, Vehicle } from '@/types';

export default function VehicleDetailPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { saveDraft } = useBookingDraft();
  const { settings } = useSiteSettings();

  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [bookedRanges, setBookedRanges] = useState<{ start_date: string; end_date: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [rentalMode, setRentalMode] = useState<RentalMode>('self_drive');
  const [startDate, setStartDate] = useState<string>(() => todayManilaISO());
  const [endDate, setEndDate] = useState<string>(() => todayManilaISO());
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  useEffect(() => {
    fetchVehicles().then((list) => {
      const found = list.find((v) => v.slug === slug) ?? null;
      setVehicle(found);
      if (found) {
        setPhotoIndex(0);
        setLightboxIndex(null);
        setRentalMode(found.supports_self_drive ? 'self_drive' : 'with_driver');
        void fetchVehicleBookedDates(found.id).then(setBookedRanges);
      }
      setLoading(false);
    });
  }, [slug]);

  const slides = useMemo<CoverflowSlide[]>(() => {
    if (!vehicle) return [];
    const urls = vehicle.gallery_urls?.length ? vehicle.gallery_urls : [vehicle.image_url];
    return urls.map((url, idx) => ({
      id: `vehicle-${vehicle.id}-${idx}`,
      title: vehicle.name,
      category: 'fleet',
      image_url: url,
      caption: `Photo ${idx + 1} · ${vehicle.specs.capacity || `${vehicle.seats} seats`}`,
    }));
  }, [vehicle]);

  const safePhotoIndex = slides.length ? Math.min(photoIndex, slides.length - 1) : 0;

  const days = useMemo(() => diffDaysInclusive(startDate, endDate), [startDate, endDate]);

  const hasDateConflict = useMemo(
    () =>
      bookedRanges.some(
        (r) => startDate <= r.end_date && endDate >= r.start_date
      ),
    [bookedRanges, startDate, endDate]
  );

  const estimatedTotal = useMemo(() => {
    if (!vehicle) return 0;
    const perDay =
      vehicle.daily_rate_centavos +
      (rentalMode === 'with_driver' ? vehicle.with_driver_surcharge_centavos : 0);
    return days * perDay;
  }, [vehicle, rentalMode, days]);

  function handleRent() {
    if (!vehicle) return;
    saveDraft({
      serviceType: 'vehicle',
      vehicleId: vehicle.id,
      rentalMode,
      startDate,
      endDate,
      paxCount: vehicle.seats,
    });
    navigate('/book');
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="floating-card h-96 animate-pulse bg-surface-high/60" />
      </div>
    );
  }

  if (!vehicle) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-primary">Vehicle not found</h1>
        <Link
          to="/vehicles"
          className="inline-flex h-11 items-center gap-2 rounded-full bg-secondary px-5 text-sm font-semibold text-white"
        >
          <ArrowLeft size={16} /> Back to Vehicles
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8 sm:px-6 space-y-5 sm:space-y-6">
      <Link
        to="/vehicles"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-primary"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        <span>All Vehicles</span>
      </Link>

      <div className="grid gap-6 lg:gap-8 lg:grid-cols-12 items-start">
        <div className="min-w-0 lg:col-span-7 space-y-4">
          <CoverflowGallery
            items={slides}
            activeIndex={safePhotoIndex}
            onChangeIndex={setPhotoIndex}
            onOpenLightbox={(idx) => setLightboxIndex(idx)}
            categoryLabels={{ fleet: vehicle.category.toUpperCase() }}
            compact
            enableGlobalKeyboard
          />
        </div>

        <div className="min-w-0 lg:col-span-5">
          <div className="floating-card p-6 space-y-5">
            <div>
              <div className="flex flex-wrap gap-2 mb-2">
                <Badge tone="primary">{vehicle.category.toUpperCase()}</Badge>
                <Badge tone="neutral">
                  <Users size={12} aria-hidden="true" />
                  {vehicle.specs.capacity || `${vehicle.seats} seats`}
                </Badge>
                <Badge tone={vehicle.status === 'available' ? 'success' : 'danger'}>
                  {vehicle.status}
                </Badge>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-primary">
                {vehicle.name}
              </h1>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {Object.entries(vehicle.specs).map(([k, val]) => (
                <div key={k} className="rounded-xl bg-surface p-3 border border-outline-variant/70">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                    {k.replace(/_/g, ' ')}
                  </p>
                  <p className="text-sm font-semibold text-primary">{val}</p>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-bold uppercase tracking-wider text-muted">Rental Mode</p>
              <div className="grid grid-cols-2 gap-2">
                {vehicle.supports_self_drive && (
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
                      {formatPeso(vehicle.daily_rate_centavos)}/day
                    </span>
                  </button>
                )}
                {vehicle.supports_with_driver && (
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
                      {formatPeso(vehicle.daily_rate_centavos + vehicle.with_driver_surcharge_centavos)}/day
                    </span>
                  </button>
                )}
              </div>
              {rentalMode === 'self_drive' ? (
                <p className="flex items-center gap-1.5 text-xs text-muted">
                  <ShieldAlert size={14} className="text-tertiary shrink-0" aria-hidden="true" />
                  Self-drive: fuel not included · valid license required · deposit{' '}
                  {formatPeso(settings.booking_rules.self_drive_deposit_centavos)}.
                </p>
              ) : (
                <p className="text-xs text-muted">
                  With driver: includes professional driver-guide · fuel not included.
                </p>
              )}
            </div>

            {hasDateConflict && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-3 py-2.5 text-xs font-medium text-red-800"
              >
                Those dates overlap an existing reservation ({bookedRanges.map((r) => `${formatManilaDate(r.start_date)}–${formatManilaDate(r.end_date)}`).slice(0, 2).join(', ')}). Pick other dates.
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="flex items-center gap-1 text-xs font-semibold text-muted">
                  <Calendar size={13} aria-hidden="true" /> Pick-up Date
                </span>
                <input
                  type="date"
                  value={startDate}
                  min={todayManilaISO()}
                  onChange={(e) => {
                    const next = e.target.value;
                    setStartDate(next);
                    if (endDate < next) setEndDate(next);
                  }}
                  className="w-full rounded-xl border border-outline-variant bg-surface px-3 py-2 text-sm font-medium text-primary"
                />
              </label>
              <label className="block space-y-1">
                <span className="flex items-center gap-1 text-xs font-semibold text-muted">
                  <Calendar size={13} aria-hidden="true" /> Return Date
                </span>
                <input
                  type="date"
                  value={endDate}
                  min={startDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full rounded-xl border border-outline-variant bg-surface px-3 py-2 text-sm font-medium text-primary"
                />
              </label>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-outline-variant pt-4">
              <div>
                <p className="text-xs font-medium text-muted">
                  Estimated Total ({days} {days === 1 ? 'day' : 'days'})
                </p>
                <p className="text-2xl font-extrabold text-primary tabular-nums-ui">
                  {formatPeso(estimatedTotal)}
                </p>
              </div>
              <button
                type="button"
                disabled={vehicle.status !== 'available'}
                onClick={handleRent}
                className="floating-control inline-flex h-12 items-center gap-2 rounded-full bg-secondary px-6 text-sm font-semibold text-white hover:bg-secondary/92 disabled:opacity-50"
              >
                <CheckCircle2 size={17} aria-hidden="true" />
                <span>Rent Vehicle</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <SlideLightboxModal
        slides={slides}
        activeIndex={lightboxIndex}
        fallbackTitle={vehicle.name}
        onChangeIndex={setLightboxIndex}
      />
    </div>
  );
}
