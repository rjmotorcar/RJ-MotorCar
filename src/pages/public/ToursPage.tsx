import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Compass, MapPin } from 'lucide-react';
import { fetchTours } from '@/services/catalogService';
import { buildTourSlides, TOUR_SLIDE_LABELS } from '@/lib/tourSlides';
import { TourRateCalculator } from '@/components/booking/TourRateCalculator';
import { CoverflowGallery, type CoverflowSlide } from '@/components/gallery/CoverflowGallery';
import { SlideLightboxModal } from '@/components/gallery/SlideLightboxModal';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import type { TourKind, TourPackage } from '@/types';

export default function ToursPage() {
  const [tours, setTours] = useState<TourPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [kindFilter, setKindFilter] = useState<'all' | TourKind>('all');
  const [slideIndexByTour, setSlideIndexByTour] = useState<Record<string, number>>({});
  const [lightboxState, setLightboxState] = useState<{
    tourName: string;
    slides: CoverflowSlide[];
    index: number | null;
  } | null>(null);

  useEffect(() => {
    fetchTours().then((list) => {
      setTours(list);
      setLoading(false);
    });
  }, []);

  const filtered = useMemo(() => {
    if (kindFilter === 'all') return tours;
    return tours.filter((t) => t.kind === kindFilter);
  }, [tours, kindFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-primary">
            Tours &amp; Packages
          </h1>
          <p className="text-sm text-muted">
            Swipe tour &amp; spot previews, pick a vehicle tier, and avail online (fuel not included).
          </p>
        </div>

        <div className="min-w-0 w-full sm:w-auto flex items-center gap-1.5 overflow-x-auto pb-1 touch-pan-x floating-nav-scroll sm:flex-wrap sm:overflow-visible sm:pb-0">
          {(
            [
              ['all', 'All Tours'],
              ['vehicle', 'Land Tours'],
              ['boat', 'Island Hopping'],
              ['mixed', 'Specialty'],
            ] as const
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setKindFilter(val)}
              className={cn(
                'h-8 sm:h-9 shrink-0 rounded-full px-3.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors',
                kindFilter === val
                  ? 'bg-primary text-white'
                  : 'border border-outline-variant bg-surface-low text-primary hover:bg-surface-high'
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="space-y-6">
          {[1, 2].map((n) => (
            <div key={n} className="floating-card h-72 animate-pulse bg-surface-high/60" />
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {filtered.map((tour) => {
            const { slides, stopSlideIndex } = buildTourSlides(tour);
            const activeIdx = Math.min(
              slideIndexByTour[tour.id] ?? 0,
              Math.max(0, slides.length - 1)
            );

            return (
              <article key={tour.id} className="floating-card overflow-hidden p-4 sm:p-6">
                <div className="grid gap-6 lg:grid-cols-12 items-start">
                  <div className="min-w-0 lg:col-span-5 space-y-3">
                    <CoverflowGallery
                      items={slides}
                      activeIndex={activeIdx}
                      onChangeIndex={(nextIdx) =>
                        setSlideIndexByTour((prev) => ({ ...prev, [tour.id]: nextIdx }))
                      }
                      onOpenLightbox={(idx) =>
                        setLightboxState({ tourName: tour.name, slides, index: idx })
                      }
                      categoryLabels={TOUR_SLIDE_LABELS}
                      compact
                    />

                    <div className="flex flex-wrap gap-1.5">
                      {tour.inclusions.map((inc) => (
                        <Badge key={inc} tone="secondary">
                          {inc}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="min-w-0 lg:col-span-7 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <Compass size={15} className="text-secondary" aria-hidden="true" />
                          <span className="text-xs font-bold uppercase tracking-wider text-muted">
                            {tour.kind === 'boat' ? 'Private Boat Package' : 'Private Land Tour'}
                          </span>
                          {tour.duration_label && (
                            <Badge tone="neutral">{tour.duration_label}</Badge>
                          )}
                          {tour.badge_label && (
                            <Badge tone="tertiary">{tour.badge_label}</Badge>
                          )}
                        </div>
                        <h2 className="font-display text-2xl font-semibold text-primary">
                          {tour.name}
                        </h2>
                        <p className="mt-1 text-sm text-muted">{tour.blurb}</p>
                      </div>
                      <Link
                        to={`/tours/${tour.slug}`}
                        className="inline-flex h-10 shrink-0 items-center rounded-full border border-outline-variant bg-surface-low px-4 text-xs font-semibold text-primary hover:bg-surface-high"
                      >
                        Full Details &amp; Flyer
                      </Link>
                    </div>

                    {tour.stops.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {tour.stops.map((s) => {
                          const targetIdx = stopSlideIndex.get(s.name);
                          const isActiveStop = targetIdx != null && targetIdx === activeIdx;
                          if (targetIdx != null) {
                            return (
                              <button
                                key={s.name}
                                type="button"
                                onClick={() =>
                                  setSlideIndexByTour((prev) => ({ ...prev, [tour.id]: targetIdx }))
                                }
                                className={cn(
                                  'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors',
                                  isActiveStop
                                    ? 'bg-secondary text-white shadow-xs'
                                    : 'bg-surface-high text-primary hover:bg-secondary-container'
                                )}
                              >
                                <MapPin
                                  size={11}
                                  className={isActiveStop ? 'text-white' : 'text-secondary'}
                                  aria-hidden="true"
                                />
                                {s.name}
                              </button>
                            );
                          }

                          return (
                            <span
                              key={s.name}
                              className="inline-flex items-center gap-1 rounded-full bg-surface-high px-2.5 py-1 text-xs font-medium text-primary"
                            >
                              <MapPin size={11} className="text-secondary" aria-hidden="true" />
                              {s.name}
                            </span>
                          );
                        })}
                      </div>
                    )}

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

                    <TourRateCalculator tour={tour} compact />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <SlideLightboxModal
        slides={lightboxState?.slides ?? []}
        activeIndex={lightboxState?.index ?? null}
        fallbackTitle={lightboxState?.tourName || 'Tour Preview'}
        onChangeIndex={(nextIdx) =>
          setLightboxState((prev) => (prev ? { ...prev, index: nextIdx } : null))
        }
      />
    </div>
  );
}
