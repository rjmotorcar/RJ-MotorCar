import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Check,
  Expand,
  Image as ImageIcon,
  MapPin,
} from 'lucide-react';
import { fetchTours } from '@/services/catalogService';
import { buildTourSlides, TOUR_SLIDE_LABELS } from '@/lib/tourSlides';
import { TourRateCalculator } from '@/components/booking/TourRateCalculator';
import { CoverflowGallery, type CoverflowSlide } from '@/components/gallery/CoverflowGallery';
import { SlideLightboxModal } from '@/components/gallery/SlideLightboxModal';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import type { TourPackage } from '@/types';

export default function TourDetailPage() {
  const { slug } = useParams();
  const [tour, setTour] = useState<TourPackage | null>(null);
  const [loading, setLoading] = useState(true);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [flyerOpen, setFlyerOpen] = useState(false);
  const sliderContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchTours().then((list) => {
      const found = list.find((t) => t.slug === slug) ?? null;
      setTour(found);
      setPhotoIndex(0);
      setLightboxIndex(null);
      setLoading(false);
    });
  }, [slug]);

  const { slides, stopSlideIndex } = useMemo(() => {
    if (!tour) {
      return { slides: [] as CoverflowSlide[], stopSlideIndex: new Map<string, number>() };
    }
    return buildTourSlides(tour);
  }, [tour]);

  const safePhotoIndex = slides.length ? Math.min(photoIndex, slides.length - 1) : 0;

  function focusStopSlide(idx: number) {
    setPhotoIndex(idx);
    sliderContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="floating-card h-96 animate-pulse bg-surface-high/60" />
      </div>
    );
  }

  if (!tour) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-primary">Tour not found</h1>
        <Link
          to="/tours"
          className="inline-flex h-11 items-center gap-2 rounded-full bg-secondary px-5 text-sm font-semibold text-white"
        >
          <ArrowLeft size={16} /> Back to Tours
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8 sm:px-6 space-y-5 sm:space-y-6">
      <Link
        to="/tours"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-primary"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        <span>All Tours</span>
      </Link>

      <div className="grid gap-6 lg:gap-8 lg:grid-cols-12 items-start">
        <div className="min-w-0 lg:col-span-6 space-y-5">
          <div ref={sliderContainerRef}>
            <CoverflowGallery
              items={slides}
              activeIndex={safePhotoIndex}
              onChangeIndex={setPhotoIndex}
              onOpenLightbox={(idx) => setLightboxIndex(idx)}
              categoryLabels={TOUR_SLIDE_LABELS}
              compact
              enableGlobalKeyboard
            />
          </div>

          <div className="floating-card p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-primary">Itinerary Stops</h2>
                <p className="text-xs text-muted">Tap a stop photo to preview the site</p>
              </div>
              {tour.poster_url && (
                <button
                  type="button"
                  onClick={() => setFlyerOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-outline-variant bg-surface px-3 py-1.5 text-xs font-semibold text-primary hover:bg-surface-high"
                >
                  <ImageIcon size={14} aria-hidden="true" />
                  <span>View Flyer</span>
                </button>
              )}
            </div>

            <ol className="relative space-y-3 border-l-2 border-tertiary-gold/60 pl-4 sm:pl-5">
              {tour.stops.map((stop, idx) => {
                const slideIdx = stopSlideIndex.get(stop.name);
                const isSelectedSlide = slideIdx != null && slideIdx === safePhotoIndex;
                return (
                  <li
                    key={`${stop.name}-${idx}`}
                    className="relative flex items-center justify-between gap-3 rounded-xl p-1.5 transition-colors hover:bg-surface-high/60"
                  >
                    <span
                      className="absolute -left-[23px] sm:-left-[27px] h-3 w-3 rounded-full border-2 border-white bg-secondary shadow-xs"
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          if (slideIdx != null) focusStopSlide(slideIdx);
                        }}
                        disabled={slideIdx == null}
                        className="flex items-center gap-1.5 text-left text-sm font-semibold text-primary disabled:cursor-default hover:text-secondary disabled:hover:text-primary"
                      >
                        <MapPin size={14} className="text-secondary shrink-0" aria-hidden="true" />
                        <span className="truncate">{stop.name}</span>
                      </button>
                      <div className="flex flex-wrap items-center gap-2 pl-5">
                        {stop.fee_label && <Badge tone="neutral">{stop.fee_label}</Badge>}
                        {stop.note && <span className="text-xs text-muted">{stop.note}</span>}
                      </div>
                    </div>

                    {stop.image_url && slideIdx != null && (
                      <button
                        type="button"
                        onClick={() => {
                          setPhotoIndex(slideIdx);
                          setLightboxIndex(slideIdx);
                        }}
                        aria-label={`Preview photo for ${stop.name}`}
                        className={`group relative h-12 w-16 sm:h-14 sm:w-20 shrink-0 overflow-hidden rounded-xl border-2 bg-surface-high shadow-xs transition ${
                          isSelectedSlide ? 'border-secondary' : 'border-outline-variant hover:border-secondary'
                        }`}
                      >
                        <img
                          src={stop.image_url}
                          alt={stop.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                        <span className="absolute bottom-1 right-1 rounded bg-primary/80 p-0.5 text-white opacity-90 group-hover:opacity-100">
                          <Expand size={10} aria-hidden="true" />
                        </span>
                      </button>
                    )}
                  </li>
                );
              })}
            </ol>
            <p className="text-xs text-muted">
              Note: Fuel, entrance, and environmental fees are not included unless listed in inclusions.
            </p>
          </div>
        </div>

        <div className="min-w-0 lg:col-span-6 space-y-4">
          <div className="floating-card p-5 sm:p-6 space-y-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <Badge tone="secondary">
                  {tour.kind === 'boat' ? 'Private Boat Package' : 'Private Transport Tour'}
                </Badge>
                {tour.duration_label && <Badge tone="neutral">{tour.duration_label}</Badge>}
                {tour.badge_label && <Badge tone="tertiary">{tour.badge_label}</Badge>}
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-primary">
                {tour.name}
              </h1>
              <p className="mt-1.5 text-sm text-muted">{tour.blurb}</p>
            </div>

            <div className="flex flex-wrap gap-2">
              {tour.inclusions.map((inc) => (
                <span
                  key={inc}
                  className="inline-flex items-center gap-1 rounded-full bg-secondary-container px-3 py-1 text-xs font-semibold text-on-secondary-container"
                >
                  <Check size={12} aria-hidden="true" />
                  {inc}
                </span>
              ))}
            </div>

            <details className="rounded-2xl border border-outline-variant bg-surface px-3.5 py-2.5 text-xs">
              <summary className="cursor-pointer font-bold text-primary select-none">
                What’s Included / Excluded
              </summary>
              <div className="mt-2 space-y-1 text-muted leading-relaxed">
                <p>
                  <strong className="text-secondary">Included:</strong>{' '}
                  {tour.inclusions.join(', ')}
                </p>
                <p>
                  <strong className="text-tertiary">Excluded:</strong>{' '}
                  {tour.exclusions_note ||
                    (tour.kind === 'boat'
                      ? 'Island meals and optional gear/activity fees unless selected below.'
                      : 'Fuel, entrance & environmental fees, and meals (paid directly at stops).')}
                </p>
              </div>
            </details>

            <TourRateCalculator tour={tour} />
          </div>
        </div>
      </div>

      <SlideLightboxModal
        slides={slides}
        activeIndex={lightboxIndex}
        fallbackTitle={tour.name}
        onChangeIndex={setLightboxIndex}
      />

      {tour.poster_url && (
        <Modal
          open={flyerOpen}
          onClose={() => setFlyerOpen(false)}
          title={`${tour.name} Flyer`}
          maxWidthClass="max-w-3xl"
        >
          <img
            src={tour.poster_url}
            alt={`${tour.name} promotional flyer`}
            className="w-full rounded-xl object-contain"
          />
        </Modal>
      )}
    </div>
  );
}
