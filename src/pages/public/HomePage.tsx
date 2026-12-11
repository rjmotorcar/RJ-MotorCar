import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Camera,
  Car,
  ChevronLeft,
  ChevronRight,
  Compass,
  Copy,
  Heart,
  MapPin,
  MessageCircle,
  Plane,
  Route,
  ShieldCheck,
  Sparkles,
  Star,
  Tag,
  Users,
  UtensilsCrossed,
  Zap,
} from 'lucide-react';
import { BOHOL_PICKUP_HUBS, useBookingDraft } from '@/context/BookingDraftContext';
import { useSiteSettings } from '@/context/SiteSettingsContext';
import {
  fetchDiscounts,
  fetchNews,
  fetchSpots,
  fetchTours,
  fetchVehicles,
} from '@/services/catalogService';
import { formatPeso } from '@/lib/currency';
import { todayManilaISO } from '@/lib/dates';
import { HeroMotionBackdrop, type HeroScene } from '@/components/home/HeroMotionBackdrop';
import { TiltCard3D } from '@/components/motion/TiltCard3D';
import { VehicleCard } from '@/components/fleet/VehicleCard';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import type { Discount, NewsUpdate, Spot, TourPackage, Vehicle } from '@/types';

interface TrackScrollButtonsProps {
  onPrev: () => void;
  onNext: () => void;
  labelPrefix: string;
}

/** Prevent hyphenated Self-Drive from splitting across lines in hero headlines. */
function renderHeroHeadline(title: string) {
  const token = 'Self-Drive';
  const idx = title.indexOf(token);
  if (idx === -1) return title;
  return (
    <>
      {title.slice(0, idx)}
      <span className="whitespace-nowrap">{token}</span>
      {title.slice(idx + token.length)}
    </>
  );
}

/** Left and right controls for horizontal swipeable carousels. */
function TrackScrollButtons({ onPrev, onNext, labelPrefix }: TrackScrollButtonsProps) {
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={onPrev}
        aria-label={`Scroll ${labelPrefix} left`}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-outline-variant bg-surface-low text-primary shadow-xs hover:bg-surface-high"
      >
        <ChevronLeft size={17} />
      </button>
      <button
        type="button"
        onClick={onNext}
        aria-label={`Scroll ${labelPrefix} right`}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-outline-variant bg-surface-low text-primary shadow-xs hover:bg-surface-high"
      >
        <ChevronRight size={17} />
      </button>
    </div>
  );
}

export default function HomePage() {
  const { settings } = useSiteSettings();
  const { saveDraft } = useBookingDraft();
  const navigate = useNavigate();
  const sec = settings.public_sections;

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [tours, setTours] = useState<TourPackage[]>([]);
  const [spots, setSpots] = useState<Spot[]>([]);
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [news, setNews] = useState<NewsUpdate[]>([]);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [heroMode, setHeroMode] = useState<'vehicle' | 'tour'>('vehicle');
  const [heroVehicleId, setHeroVehicleId] = useState('');
  const [heroTourSlug, setHeroTourSlug] = useState('');
  const [heroDate, setHeroDate] = useState(() => todayManilaISO());
  const pickupHubs = useMemo(
    () =>
      settings.home_content.pickup_hubs.length
        ? settings.home_content.pickup_hubs
        : [...BOHOL_PICKUP_HUBS],
    [settings.home_content.pickup_hubs]
  );
  const [heroPickup, setHeroPickup] = useState<string>(pickupHubs[0] || BOHOL_PICKUP_HUBS[0]);
  const [heroSceneIndex, setHeroSceneIndex] = useState(0);
  const [activeVibe, setActiveVibe] = useState<'couples' | 'family' | 'thrill' | 'chill'>('couples');
  const vehiclesTrackRef = useRef<HTMLDivElement>(null);
  const toursTrackRef = useRef<HTMLDivElement>(null);
  const spotsTrackRef = useRef<HTMLDivElement>(null);

  const heroScenes = useMemo<HeroScene[]>(() => {
    const base: HeroScene[] = [
      { url: '/images/hero/bohol-coastal-road.jpg', label: 'Bohol Coastal Drive' },
      { url: '/images/hero/bohol-hills-hd.jpg', label: 'Chocolate Hills · Carmen' },
      { url: '/images/hero/balicasag-sanctuary-hd.jpg', label: 'Balicasag Reef · Panglao' },
      { url: '/images/hero/chocolate-hills-aerial.jpg', label: 'Sunset Hills · Bohol' },
    ];
    const customUrl = settings.hero_image_url?.trim();
    if (
      customUrl &&
      customUrl !== '/images/gallery/anda-white-beach.jpg' &&
      !base.some((s) => s.url === customUrl)
    ) {
      return [{ url: customUrl, label: 'Featured Bohol' }, ...base];
    }
    return base;
  }, [settings.hero_image_url]);

  useEffect(() => {
    if (heroScenes.length <= 1) return undefined;
    const timer = window.setInterval(() => {
      setHeroSceneIndex((i) => (i + 1) % heroScenes.length);
    }, 6500);
    return () => window.clearInterval(timer);
  }, [heroScenes.length]);

  function scrollTrackBy(el: HTMLDivElement | null, dir: -1 | 1) {
    if (!el) return;
    const step = Math.max(280, Math.round(el.clientWidth * 0.85));
    el.scrollBy({ left: dir * step, behavior: 'smooth' });
  }

  useEffect(() => {
    Promise.all([
      fetchVehicles(),
      fetchTours(),
      fetchSpots(),
      fetchDiscounts(),
      fetchNews(),
    ]).then(([v, t, sp, d, n]) => {
      setVehicles(v);
      setTours(t);
      setSpots(sp);
      setDiscounts(d.slice(0, 2));
      setNews(n.slice(0, 2));
    });
  }, []);

  const spotsWithPhotos = useMemo(
    () => spots.filter((s) => Boolean(s.image_url?.trim())),
    [spots]
  );

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === heroVehicleId) ?? vehicles[0],
    [vehicles, heroVehicleId]
  );

  const selectedTour = useMemo(
    () => tours.find((t) => t.slug === heroTourSlug) ?? tours[0],
    [tours, heroTourSlug]
  );

  const minBikeRate = useMemo(() => {
    const bikes = vehicles.filter((v) => v.category === 'motorbike');
    return bikes.length ? Math.min(...bikes.map((b) => b.daily_rate_centavos)) : 50000;
  }, [vehicles]);

  const minCarRate = useMemo(() => {
    const cars = vehicles.filter((v) => v.category !== 'motorbike');
    return cars.length ? Math.min(...cars.map((c) => c.daily_rate_centavos)) : 150000;
  }, [vehicles]);

  const minTourRate = useMemo(() => {
    const rates = tours.flatMap((t) => (t.tiers ?? []).map((tr) => tr.price_centavos));
    return rates.length ? Math.min(...rates) : 220000;
  }, [tours]);

  const effectiveHeroMode =
    !sec.vehicles && sec.tours
      ? 'tour'
      : !sec.tours && sec.vehicles
        ? 'vehicle'
        : heroMode;

  function handleHeroSubmit(e: FormEvent) {
    e.preventDefault();
    if (effectiveHeroMode === 'vehicle') {
      if (!selectedVehicle) {
        navigate('/vehicles');
        return;
      }
      saveDraft({
        serviceType: 'vehicle',
        vehicleId: selectedVehicle.id,
        rentalMode: selectedVehicle.supports_self_drive ? 'self_drive' : 'with_driver',
        startDate: heroDate,
        endDate: heroDate,
        paxCount: selectedVehicle.seats,
        pickupLocation: heroPickup,
      });
      navigate('/book');
      return;
    }

    if (selectedTour) {
      navigate(`/tours/${selectedTour.slug}`);
    } else {
      navigate('/tours');
    }
  }

  const vibeRecommendation = useMemo(() => {
    const findVehicle = (slug: string) => vehicles.find((v) => v.slug === slug);
    const findTour = (slug: string) => tours.find((t) => t.slug === slug);

    if (activeVibe === 'couples') {
      const tour = findTour('bohol-countryside-tour') ?? tours[0];
      const car = findVehicle('toyota-vios') ?? vehicles[0];
      return {
        badge: 'Couples & Solo',
        title: tour ? `${car ? `${car.name} · ` : ''}${tour.name}` : car?.name || 'Private Countryside Drive',
        summary:
          tour?.blurb ||
          'Private cold-AC sedan with local driver-guide & photo stops across Chocolate Hills and Loboc.',
        priceCentavos: tour?.tiers?.[0]?.price_centavos ?? car?.daily_rate_centavos ?? minTourRate,
        priceUnit: tour ? 'tour rate' : 'per day',
        imageUrl: tour?.hero_image_url || car?.image_url || '/images/6.jpg.webp',
        to: tour ? `/tours/${tour.slug}` : car ? `/vehicles/${car.slug}` : '/tours',
      };
    }

    if (activeVibe === 'family') {
      const mpv = findVehicle('toyota-veloz') ?? findVehicle('nissan-urvan-nv350-premium-high-roof') ?? vehicles[1] ?? vehicles[0];
      return {
        badge: 'Family & Barkada',
        title: mpv ? `${mpv.name} (Self-Drive or Driver)` : 'Spacious MPV / 15-Seater Van',
        summary:
          'Spacious multi-row AC cabin with ample luggage room for Panglao Airport arrivals and group tours.',
        priceCentavos: mpv?.daily_rate_centavos ?? minCarRate,
        priceUnit: 'per day',
        imageUrl: mpv?.image_url || '/images/gallery/anda-white-beach.jpg',
        to: mpv ? `/vehicles/${mpv.slug}` : '/vehicles',
      };
    }

    if (activeVibe === 'thrill') {
      const tour = findTour('danao-adventure-park');
      const bike = findVehicle('honda-adv160') ?? vehicles.find((v) => v.category === 'motorbike');
      return {
        badge: 'Thrill Seekers',
        title: tour ? `${bike ? `${bike.name} / ` : ''}${tour.name}` : bike?.name || 'Adventure Rides & Danao Park',
        summary:
          tour?.blurb ||
          'Ride an adventure scooter through Carmen hills or book private transport to The Plunge & Giant Swing.',
        priceCentavos: bike?.daily_rate_centavos ?? tour?.tiers?.[0]?.price_centavos ?? minBikeRate,
        priceUnit: bike ? 'per day' : 'tour rate',
        imageUrl: tour?.hero_image_url || bike?.image_url || '/images/7.jpg.png',
        to: tour ? `/tours/${tour.slug}` : bike ? `/vehicles/${bike.slug}` : '/tours',
      };
    }

    const boatTour = findTour('bohol-island-hopping') ?? findTour('anda-candijay-tour') ?? tours[0];
    return {
      badge: 'Chill Island',
      title: boatTour?.name || 'Bohol Island Hopping',
      summary:
        boatTour?.blurb ||
        'Sunrise dolphin watching, Balicasag sea turtle sanctuary, and Virgin Island sandbar on a private boat.',
      priceCentavos: boatTour?.tiers?.[0]?.price_centavos ?? minTourRate,
      priceUnit: 'private boat',
      imageUrl: boatTour?.hero_image_url || '/images/gallery/hopping-aerial-beach.jpg',
      to: boatTour ? `/tours/${boatTour.slug}` : '/tours',
    };
  }, [activeVibe, vehicles, tours, minBikeRate, minCarRate, minTourRate]);

  function copyPromo(code: string) {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1800);
  }

  const activeHeroScene = heroScenes[heroSceneIndex % heroScenes.length];

  return (
    <div className="space-y-10 sm:space-y-12 lg:space-y-14">
      {/* Scenic Full-Viewport Living Motion Hero + Quick Booking Bar */}
      <section className="hero-viewport relative flex w-full overflow-hidden border-b border-primary/20 bg-primary shadow-[0_24px_60px_-20px_rgba(15,41,66,0.45)]">
        <HeroMotionBackdrop scenes={heroScenes} activeIndex={heroSceneIndex} />

        <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-col justify-evenly gap-5 px-4 py-5 sm:px-6 md:grid md:grid-cols-12 md:items-center md:gap-8 md:py-16 lg:gap-12 lg:py-14">
          {/* Left Copy + Trust Strip */}
          <div className="min-w-0 md:col-span-6 lg:col-span-7 space-y-3.5 sm:space-y-5 lg:space-y-6">
            {settings.home_content.trust_badge && (
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-3 py-1 lg:px-3.5 lg:py-1.5 text-[11px] lg:text-xs font-semibold text-tertiary-gold backdrop-blur-sm">
                  <Star
                    size={13}
                    className="fill-tertiary-gold text-tertiary-gold"
                    aria-hidden="true"
                  />
                  <span>{settings.home_content.trust_badge}</span>
                </span>
              </div>
            )}

            <h1 className="font-display text-[1.75rem] font-semibold leading-[1.08] tracking-tight text-white sm:text-4xl md:text-[2.45rem] lg:text-[3.5rem] xl:text-[4.1rem] lg:leading-[1.06]">
              {renderHeroHeadline(settings.hero_title)}
            </h1>

            {/* 3-Icon Compact Trust Strip */}
            <div className="grid grid-cols-3 gap-2 lg:gap-3.5 pt-0.5 lg:pt-1 max-w-xl lg:max-w-2xl">
              <div className="rounded-2xl border border-white/15 bg-white/10 px-2 py-2 sm:px-3 sm:py-3 lg:px-4 lg:py-4 text-center backdrop-blur-sm">
                <Plane
                  className="mx-auto mb-1 lg:mb-1.5 h-4 w-4 lg:h-5 lg:w-5 text-tertiary-gold"
                  aria-hidden="true"
                />
                <p className="text-[10px] sm:text-[11px] lg:text-xs font-bold leading-tight text-white">
                  Airport &amp; Port Delivery
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-2 py-2 sm:px-3 sm:py-3 lg:px-4 lg:py-4 text-center backdrop-blur-sm">
                <Camera
                  className="mx-auto mb-1 lg:mb-1.5 h-4 w-4 lg:h-5 lg:w-5 text-tertiary-gold"
                  aria-hidden="true"
                />
                <p className="text-[10px] sm:text-[11px] lg:text-xs font-bold leading-tight text-white">
                  Driver-Photographers
                </p>
              </div>
              <div className="rounded-2xl border border-white/15 bg-white/10 px-2 py-2 sm:px-3 sm:py-3 lg:px-4 lg:py-4 text-center backdrop-blur-sm">
                <ShieldCheck
                  className="mx-auto mb-1 lg:mb-1.5 h-4 w-4 lg:h-5 lg:w-5 text-tertiary-gold"
                  aria-hidden="true"
                />
                <p className="text-[10px] sm:text-[11px] lg:text-xs font-bold leading-tight text-white">
                  Well-Maintained Fleet
                </p>
              </div>
            </div>
          </div>

          {/* Right Quick-Reserve Bar + Scene Indicator */}
          <div className="min-w-0 md:col-span-6 lg:col-span-5 space-y-2.5 lg:space-y-3">
            <div className="flex items-center justify-between gap-2 text-[11px] lg:text-xs font-semibold text-white/90">
              <span className="truncate rounded-full border border-white/20 bg-primary/60 px-2.5 py-1 lg:px-3 lg:py-1.5 backdrop-blur-md">
                {activeHeroScene?.label}
              </span>
              <div className="flex items-center gap-1 rounded-full border border-white/20 bg-primary/60 px-2 py-1 lg:px-2.5 lg:py-1.5 backdrop-blur-md">
                {heroScenes.map((scene, idx) => {
                  const active = idx === heroSceneIndex % heroScenes.length;
                  return (
                    <button
                      key={scene.url}
                      type="button"
                      onClick={() => setHeroSceneIndex(idx)}
                      aria-label={`Show ${scene.label} background`}
                      className="p-0.5"
                    >
                      <span
                        className={cn(
                          'block h-1.5 rounded-full transition-all duration-300',
                          active ? 'w-5 bg-tertiary-gold' : 'w-1.5 bg-white/45 hover:bg-white/80'
                        )}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Interactive Quick-Reserve / Rate Check Bar */}
            <form
              onSubmit={handleHeroSubmit}
              className="rounded-2xl lg:rounded-3xl border border-white/60 bg-white/95 p-3 sm:p-4 lg:p-6 text-primary shadow-xl backdrop-blur-xl space-y-2.5 sm:space-y-3 lg:space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex shrink-0 rounded-full bg-surface-high p-0.5 sm:p-1">
                  {sec.vehicles && (
                    <button
                      type="button"
                      onClick={() => setHeroMode('vehicle')}
                      className={cn(
                        'inline-flex h-7 sm:h-8 lg:h-9 items-center gap-1.5 rounded-full px-2.5 sm:px-3 lg:px-4 text-[11px] sm:text-xs lg:text-sm font-bold whitespace-nowrap transition-colors',
                        effectiveHeroMode === 'vehicle'
                          ? 'bg-primary text-white shadow-xs'
                          : 'text-muted hover:text-primary'
                      )}
                    >
                      <Car size={13} aria-hidden="true" />
                      <span>Rent a Ride</span>
                    </button>
                  )}
                  {sec.tours && (
                    <button
                      type="button"
                      onClick={() => setHeroMode('tour')}
                      className={cn(
                        'inline-flex h-7 sm:h-8 lg:h-9 items-center gap-1.5 rounded-full px-2.5 sm:px-3 lg:px-4 text-[11px] sm:text-xs lg:text-sm font-bold whitespace-nowrap transition-colors',
                        effectiveHeroMode === 'tour'
                          ? 'bg-primary text-white shadow-xs'
                          : 'text-muted hover:text-primary'
                      )}
                    >
                      <Compass size={13} aria-hidden="true" />
                      <span>Book a Tour</span>
                    </button>
                  )}
                </div>
                <span className="truncate text-[10px] sm:text-[11px] lg:text-xs font-semibold text-muted whitespace-nowrap">
                  Fuel not included
                </span>
              </div>

              <div className="grid gap-2 lg:gap-2.5 grid-cols-2 items-stretch">
                {effectiveHeroMode === 'vehicle' ? (
                  <div className="col-span-2">
                    <label htmlFor="hero-vehicle-select" className="sr-only">
                      Select vehicle
                    </label>
                    <select
                      id="hero-vehicle-select"
                      value={selectedVehicle?.id || ''}
                      onChange={(e) => setHeroVehicleId(e.target.value)}
                      className="h-10 sm:h-11 lg:h-12 w-full rounded-xl border border-outline-variant bg-surface px-3 text-xs sm:text-sm font-semibold text-primary"
                    >
                      {vehicles.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} — {formatPeso(v.daily_rate_centavos)}/day
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="col-span-2">
                    <label htmlFor="hero-tour-select" className="sr-only">
                      Select tour package
                    </label>
                    <select
                      id="hero-tour-select"
                      value={selectedTour?.slug || ''}
                      onChange={(e) => setHeroTourSlug(e.target.value)}
                      className="h-10 sm:h-11 lg:h-12 w-full rounded-xl border border-outline-variant bg-surface px-3 text-xs sm:text-sm font-semibold text-primary"
                    >
                      {tours.map((t) => (
                        <option key={t.id} value={t.slug}>
                          {t.name} ({t.stops.length} stops)
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="relative">
                  <label htmlFor="hero-date" className="sr-only">
                    Pickup or travel date
                  </label>
                  <Calendar
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-secondary"
                    aria-hidden="true"
                  />
                  <input
                    id="hero-date"
                    type="date"
                    min={todayManilaISO()}
                    value={heroDate}
                    onChange={(e) => setHeroDate(e.target.value)}
                    className="h-10 sm:h-11 lg:h-12 w-full rounded-xl border border-outline-variant bg-surface pl-8 pr-2 text-xs lg:text-sm font-semibold text-primary tabular-nums-ui"
                  />
                </div>

                <div className="relative">
                  <label htmlFor="hero-pickup" className="sr-only">
                    Pickup hub
                  </label>
                  <MapPin
                    size={14}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-secondary"
                    aria-hidden="true"
                  />
                  <select
                    id="hero-pickup"
                    value={heroPickup}
                    onChange={(e) => setHeroPickup(e.target.value)}
                    className="h-10 sm:h-11 lg:h-12 w-full rounded-xl border border-outline-variant bg-surface pl-8 pr-2 text-xs lg:text-sm font-semibold text-primary"
                  >
                    {pickupHubs.map((hub) => (
                      <option key={hub} value={hub}>
                        {hub}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="submit"
                  className="floating-control col-span-2 inline-flex h-10 sm:h-11 lg:h-12 items-center justify-between rounded-xl bg-secondary px-4 text-xs sm:text-sm lg:text-base font-semibold text-white hover:bg-secondary/92"
                >
                  <span>
                    {effectiveHeroMode === 'vehicle'
                      ? 'Reserve Selected Vehicle'
                      : 'Check Tour Rates & Stops'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-2.5 py-0.5 text-xs lg:text-sm font-bold tabular-nums-ui">
                    {effectiveHeroMode === 'vehicle'
                      ? `${formatPeso(selectedVehicle?.daily_rate_centavos ?? minCarRate)}/day`
                      : `From ${formatPeso(selectedTour?.tiers?.[0]?.price_centavos ?? minTourRate)}`}
                    <ArrowRight size={15} aria-hidden="true" />
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </section>

      {/* Active Promos Strip */}
      {sec.deals && discounts.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="grid gap-4 md:grid-cols-2">
            {discounts.map((d) => (
              <div
                key={d.id}
                className="floating-card flex flex-wrap items-center justify-between gap-4 border-tertiary-gold/45 bg-tertiary-container/40 px-5 py-4"
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                    <Tag size={15} className="text-tertiary" aria-hidden="true" />
                    <span className="text-xs font-bold uppercase tracking-wider text-on-tertiary-container">
                      Active Deal
                    </span>
                  </div>
                  <p className="font-bold text-primary">{d.title}</p>
                  {d.description && <p className="text-xs text-muted">{d.description}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => copyPromo(d.code)}
                  className="floating-control inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-tertiary/30 bg-surface-low px-4 text-xs font-bold text-primary hover:border-secondary"
                >
                  <Copy size={14} aria-hidden="true" />
                  <span>{copiedCode === d.code ? 'Copied' : d.code}</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 1-Tap Trip Matcher + Driver-Guide Spotlight + Explore Bohol */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-6">
        <div className="grid gap-6 lg:grid-cols-12 items-stretch">
          {/* Interactive "Find Your Bohol Vibe" Matcher */}
          <div className="min-w-0 lg:col-span-7 floating-card p-5 sm:p-6 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-secondary">
                  1-Tap Trip Matcher
                </p>
                <h2 className="font-display text-2xl font-semibold text-primary">
                  Find Your Bohol Vibe
                </h2>
              </div>

              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 touch-pan-x floating-nav-scroll sm:flex-wrap sm:overflow-visible sm:pb-0">
                {(
                  [
                    { key: 'couples', label: 'Couples / Solo', icon: Heart },
                    { key: 'family', label: 'Family & Barkada', icon: Users },
                    { key: 'thrill', label: 'Thrill Seekers', icon: Zap },
                    { key: 'chill', label: 'Chill Island', icon: Compass },
                  ] as const
                ).map(({ key, label, icon: Icon }) => {
                  const selected = activeVibe === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveVibe(key)}
                      aria-pressed={selected}
                      className={cn(
                        'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap transition-colors',
                        selected
                          ? 'bg-primary text-white shadow-xs'
                          : 'border border-outline-variant bg-surface text-primary hover:bg-surface-high'
                      )}
                    >
                      <Icon size={13} aria-hidden="true" />
                      <span>{label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 rounded-2xl border border-outline-variant/80 bg-surface p-3.5">
              <div className="aspect-16/10 sm:aspect-square sm:h-24 sm:w-28 shrink-0 overflow-hidden rounded-xl bg-surface-high">
                <img
                  src={vibeRecommendation.imageUrl}
                  alt={vibeRecommendation.title}
                  width={240}
                  height={180}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <span className="inline-block rounded-full bg-secondary-container px-2.5 py-0.5 text-[10px] font-bold text-on-secondary-container">
                  {vibeRecommendation.badge}
                </span>
                <h3 className="text-base font-bold text-primary truncate">
                  {vibeRecommendation.title}
                </h3>
                <p className="text-xs text-muted line-clamp-2">{vibeRecommendation.summary}</p>
                <div className="pt-1 flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-extrabold text-primary tabular-nums-ui">
                    From {formatPeso(vibeRecommendation.priceCentavos)}{' '}
                    <span className="text-[11px] font-medium text-muted">
                      / {vibeRecommendation.priceUnit}
                    </span>
                  </p>
                  <Link
                    to={vibeRecommendation.to}
                    className="floating-control inline-flex h-8 items-center gap-1 rounded-full bg-secondary px-3.5 text-xs font-semibold text-white hover:bg-secondary/92"
                  >
                    <span>Explore</span>
                    <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>

          {/* Driver-Guide & Photographer Spotlight */}
          <div className="min-w-0 lg:col-span-5 relative overflow-hidden rounded-[22px] border border-primary/20 bg-primary p-6 text-white shadow-[var(--shadow-card)] flex flex-col justify-between gap-4">
            <div
              className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-secondary/25 blur-2xl"
              aria-hidden="true"
            />
            <div className="relative z-10 space-y-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-tertiary-gold/40 bg-tertiary-gold/15 px-3 py-1 text-[11px] font-bold text-tertiary-gold">
                <Camera size={13} aria-hidden="true" />
                {settings.home_content.spotlight_badge}
              </span>
              <h2 className="font-display text-2xl font-semibold leading-snug text-white">
                {settings.home_content.spotlight_title}
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-white/80">
                {settings.home_content.spotlight_description}
              </p>
            </div>
            <div className="relative z-10 flex flex-wrap items-center gap-2 pt-1">
              {sec.tours && (
                <Link
                  to="/tours"
                  className="floating-control inline-flex h-9 items-center gap-1.5 rounded-full bg-secondary px-4 text-xs font-semibold text-white hover:bg-secondary/92"
                >
                  <span>Explore {tours.length || 8} Private Tours</span>
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              )}
              <Link
                to="/about"
                className="inline-flex h-9 items-center rounded-full border border-white/25 bg-white/10 px-4 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
              >
                Our Hubs
              </Link>
            </div>
          </div>
        </div>

        {/* Quick Explore Bohol Strip */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {sec.vehicles && (
            <Link
              to="/vehicles"
              className="floating-card floating-card-interactive flex items-center gap-3 p-3.5"
            >
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary-container text-secondary">
                <Car size={19} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-primary">Rental Fleet</p>
                <p className="truncate text-xs text-muted tabular-nums-ui">
                  {vehicles.length} units from {formatPeso(minBikeRate)}
                </p>
              </div>
            </Link>
          )}
          {sec.tours && (
            <Link
              to="/tours"
              className="floating-card floating-card-interactive flex items-center gap-3 p-3.5"
            >
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-container text-primary">
                <Compass size={19} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-primary">Private Tours</p>
                <p className="truncate text-xs text-muted">{tours.length} curated packages</p>
              </div>
            </Link>
          )}
          {sec.spots && (
            <Link
              to="/spots"
              className="floating-card floating-card-interactive flex items-center gap-3 p-3.5"
            >
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-tertiary-container/60 text-tertiary">
                <Route size={19} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-primary">Route Builder</p>
                <p className="truncate text-xs text-muted">{spots.length} Bohol stops</p>
              </div>
            </Link>
          )}
          {sec.foods && (
            <Link
              to="/foods"
              className="floating-card floating-card-interactive flex items-center gap-3 p-3.5"
            >
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-high text-primary">
                <UtensilsCrossed size={19} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-primary">Local Food Guide</p>
                <p className="truncate text-xs text-muted">Must-try eats &amp; cafes</p>
              </div>
            </Link>
          )}
        </div>
      </section>

      {/* Rental Fleet Horizontal Carousel */}
      {sec.vehicles && vehicles.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-primary sm:text-3xl">
                Rental Fleet
              </h2>
              <p className="text-sm text-muted">
                All {vehicles.length} cars, vans, and motorbikes ready across Bohol · fuel not included.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {vehicles.length > 1 && (
                <TrackScrollButtons
                  onPrev={() => scrollTrackBy(vehiclesTrackRef.current, -1)}
                  onNext={() => scrollTrackBy(vehiclesTrackRef.current, 1)}
                  labelPrefix="rental fleet"
                />
              )}
              <Link
                to="/vehicles"
                className="inline-flex items-center gap-1.5 pl-1 text-sm font-semibold text-secondary hover:underline whitespace-nowrap"
              >
                <span>View all</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div
            ref={vehiclesTrackRef}
            className="flex gap-5 overflow-x-auto pb-2 snap-x snap-mandatory touch-pan-x floating-nav-scroll"
          >
            {vehicles.map((v) => (
              <div
                key={v.id}
                className="w-[84%] shrink-0 snap-start sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]"
              >
                <VehicleCard vehicle={v} headingLevel="h3" ctaMode="link" />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* All Tour Packages Horizontal Carousel */}
      {sec.tours && tours.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-primary sm:text-3xl">
                Bohol Tour Packages
              </h2>
              <p className="text-sm text-muted">
                All {tours.length} private tours with driver-guide and pick-up · fuel not included.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {tours.length > 1 && (
                <TrackScrollButtons
                  onPrev={() => scrollTrackBy(toursTrackRef.current, -1)}
                  onNext={() => scrollTrackBy(toursTrackRef.current, 1)}
                  labelPrefix="tours"
                />
              )}
              <Link
                to="/tours"
                className="inline-flex items-center gap-1.5 pl-1 text-sm font-semibold text-secondary hover:underline whitespace-nowrap"
              >
                <span>Compare rates</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div
            ref={toursTrackRef}
            className="flex gap-5 overflow-x-auto pb-2 snap-x snap-mandatory touch-pan-x floating-nav-scroll"
          >
            {tours.map((t) => {
              const minPrice = t.tiers?.[0]?.price_centavos ?? 0;
              return (
                <Link
                  key={t.id}
                  to={`/tours/${t.slug}`}
                  className="block w-[84%] shrink-0 snap-start sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]"
                >
                  <TiltCard3D className="h-full overflow-hidden p-4 flex flex-col">
                    <div className="aspect-16/10 overflow-hidden rounded-xl bg-surface-high mb-3.5">
                      <img
                        src={t.hero_image_url}
                        alt={t.name}
                        width={640}
                        height={400}
                        loading="lazy"
                        className="h-full w-full object-cover"
                      />
                    </div>
                    <div className="flex items-center gap-2 mb-2">
                      <Badge tone="secondary">
                        <Sparkles size={12} aria-hidden="true" />
                        {t.kind === 'boat' ? 'Private Boat' : 'Private Tour'}
                      </Badge>
                      <Badge tone="neutral">{t.stops.length} stops</Badge>
                    </div>
                    <h3 className="text-lg font-bold text-primary">{t.name}</h3>
                    <p className="mt-1 line-clamp-2 text-sm text-muted">{t.blurb}</p>
                    <div className="mt-auto pt-3 flex items-baseline justify-between border-t border-outline-variant/70">
                      <span className="text-sm font-bold text-primary tabular-nums-ui">
                        From {formatPeso(minPrice)}
                      </span>
                      <span className="text-xs font-semibold text-secondary">Calculate →</span>
                    </div>
                  </TiltCard3D>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Places to Visit Horizontal Carousel */}
      {sec.spots && spotsWithPhotos.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-primary sm:text-3xl">
                Places to Visit
              </h2>
              <p className="text-sm text-muted">Top Bohol stops you can pair with any rental.</p>
            </div>
            <div className="flex items-center gap-2">
              {spotsWithPhotos.length > 1 && (
                <TrackScrollButtons
                  onPrev={() => scrollTrackBy(spotsTrackRef.current, -1)}
                  onNext={() => scrollTrackBy(spotsTrackRef.current, 1)}
                  labelPrefix="places to visit"
                />
              )}
              <Link
                to="/spots"
                className="inline-flex items-center gap-1.5 pl-1 text-sm font-semibold text-secondary hover:underline whitespace-nowrap"
              >
                <span>All spots</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div
            ref={spotsTrackRef}
            className="flex gap-5 overflow-x-auto pb-2 snap-x snap-mandatory touch-pan-x floating-nav-scroll"
          >
            {spotsWithPhotos.map((s) => (
              <Link
                key={s.id}
                to="/spots"
                className="block w-[84%] shrink-0 snap-start sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-3.75rem)/4)]"
              >
                <TiltCard3D className="h-full overflow-hidden p-3 flex flex-col">
                  <div className="aspect-4/3 overflow-hidden rounded-xl bg-surface-high mb-2.5">
                    <img
                      src={s.image_url}
                      alt={s.name}
                      width={480}
                      height={360}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <p className="text-xs font-semibold text-secondary">{s.municipality}</p>
                  <h3 className="text-sm font-bold text-primary truncate">{s.name}</h3>
                </TiltCard3D>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Traveler Reviews Carousel */}
      {settings.home_content.reviews.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6 space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-display text-2xl font-semibold text-primary sm:text-3xl">
                Traveler Reviews
              </h2>
              <p className="text-sm text-muted">Feedback from self-drive and private tour guests across Bohol.</p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-tertiary-gold/40 bg-tertiary-container/50 px-3 py-1 text-xs font-bold text-on-tertiary-container tabular-nums-ui">
              <Star size={13} className="fill-tertiary-gold text-tertiary-gold" aria-hidden="true" />
              4.9 / 5 Average
            </span>
          </div>

          <div className="flex gap-5 overflow-x-auto pb-2 snap-x snap-mandatory touch-pan-x floating-nav-scroll">
            {settings.home_content.reviews.map((rev, idx) => (
              <div
                key={`${rev.author}-${idx}`}
                className="floating-card w-[84%] shrink-0 snap-start sm:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)] p-5 flex flex-col justify-between gap-3"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="inline-flex items-center gap-0.5 text-tertiary-gold">
                      {Array.from({ length: Math.max(1, Math.min(5, rev.rating || 5)) }).map((_, sIdx) => (
                        <Star key={sIdx} size={13} className="fill-tertiary-gold" aria-hidden="true" />
                      ))}
                    </div>
                    <span className="truncate font-semibold text-secondary">{rev.trip_label}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-primary/90">“{rev.quote}”</p>
                </div>
                <p className="border-t border-outline-variant/65 pt-2.5 text-xs font-bold text-primary">
                  {rev.author}
                  {rev.origin ? <span className="font-medium text-muted"> · {rev.origin}</span> : null}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Highlight Video */}
      {sec.video && settings.video_embed_url && (
        <section className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="floating-card grid gap-6 overflow-hidden p-5 sm:p-8 lg:grid-cols-12 items-center">
            <div className="lg:col-span-5 space-y-3">
              <Badge tone="primary">Bohol Highlights</Badge>
              <h2 className="font-display text-2xl font-semibold text-primary">
                Countryside &amp; Island Preview
              </h2>
              <p className="text-sm text-muted">
                Preview Chocolate Hills, Loboc River, and coastal routes before reserving your dates.
              </p>
              {sec.news && news[0] && (
                <Link
                  to="/deals"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-secondary hover:underline"
                >
                  <span>Latest: {news[0].title}</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              )}
            </div>
            <div className="lg:col-span-7">
              <div className="aspect-video overflow-hidden rounded-2xl border border-outline-variant bg-primary">
                <iframe
                  src={settings.video_embed_url}
                  title="Bohol Countryside Tour preview"
                  loading="lazy"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Ready to Book CTA Band */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="floating-card flex flex-wrap items-center justify-between gap-6 bg-primary p-6 sm:p-8 text-white">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="font-display text-2xl font-semibold text-white">
              Ready to reserve your ride or tour?
            </h2>
            <p className="text-sm text-white/80">
              Book online with Google Sign-In, or message us directly on WhatsApp and phone.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              to="/book"
              className="floating-control inline-flex h-11 items-center gap-2 rounded-full bg-secondary px-5 text-sm font-semibold text-white"
            >
              <span>Book Online</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
            <a
              href={`https://wa.me/${settings.whatsapp_number}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 text-sm font-semibold text-white hover:bg-white/20"
            >
              <MessageCircle size={16} aria-hidden="true" />
              <span>WhatsApp</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}
