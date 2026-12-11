import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Compass, Image as ImageIcon, MapPin, Plus, Search } from 'lucide-react';
import { useBookingDraft } from '@/context/BookingDraftContext';
import { fetchSpots, fetchTours } from '@/services/catalogService';
import { CustomRouteBar } from '@/components/booking/CustomRouteBar';
import { TiltCard3D } from '@/components/motion/TiltCard3D';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import type { Spot, TourPackage } from '@/types';

export default function SpotsPage() {
  const { customRouteStops, toggleRouteStop } = useBookingDraft();
  const [spots, setSpots] = useState<Spot[]>([]);
  const [tours, setTours] = useState<TourPackage[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('all');
  const [search, setSearch] = useState('');

  useEffect(() => {
    Promise.all([fetchSpots(), fetchTours()]).then(([spotList, tourList]) => {
      setSpots(spotList);
      setTours(tourList);
      setLoading(false);
    });
  }, []);

  const toursBySpotId = useMemo(() => {
    const map = new Map<string, TourPackage[]>();
    for (const spot of spots) {
      const spotKey = spot.name.trim().toLowerCase();
      const matched: TourPackage[] = [];
      for (const tour of tours) {
        const hasStop = tour.stops.some((stop) => {
          const stopKey = stop.name.trim().toLowerCase();
          return (
            stopKey === spotKey ||
            spotKey.includes(stopKey) ||
            stopKey.includes(spotKey)
          );
        });
        if (hasStop) matched.push(tour);
      }
      map.set(spot.id, matched);
    }
    return map;
  }, [spots, tours]);

  const categories = useMemo(() => {
    const set = new Set(spots.map((s) => s.category));
    return ['all', ...Array.from(set)];
  }, [spots]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return spots.filter((s) => {
      if (category !== 'all' && s.category !== category) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.municipality.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q)
      );
    });
  }, [spots, category, search]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-primary">Spots to Visit</h1>
          <p className="text-sm text-muted">
            Tap + Add to Route on any Bohol destination to build your custom private itinerary.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search spot or town…"
            aria-label="Search spots"
            className="h-10 w-full rounded-full border border-outline-variant bg-surface-low pl-9 pr-4 text-xs"
          />
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 touch-pan-x floating-nav-scroll sm:flex-wrap sm:overflow-visible sm:pb-0">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={cn(
              'h-8 sm:h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap transition-colors',
              category === c
                ? 'bg-primary text-white shadow-xs'
                : 'border border-outline-variant bg-surface-low text-primary hover:bg-surface-high'
            )}
          >
            {c === 'all' ? `All Spots (${spots.length})` : c}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="floating-card h-72 animate-pulse bg-surface-high/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="floating-card p-8 text-center text-sm text-muted">
          No spots match that filter.
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((spot) => {
            const matchedTours = toursBySpotId.get(spot.id) ?? [];
            return (
              <TiltCard3D key={spot.id} className="flex flex-col overflow-hidden p-4">
                <div className="aspect-16/10 overflow-hidden rounded-xl bg-surface-high mb-3.5 border border-outline-variant/60">
                  {spot.image_url?.trim() ? (
                    <img
                      src={spot.image_url}
                      alt={spot.name}
                      width={640}
                      height={400}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col items-center justify-center gap-1.5 text-xs text-muted">
                      <ImageIcon size={24} className="text-muted/70" aria-hidden="true" />
                      <span>Photo coming soon</span>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 mb-2">
                  <Badge tone="secondary">
                    <MapPin size={11} aria-hidden="true" />
                    {spot.municipality}
                  </Badge>
                  <Badge tone="neutral">{spot.category}</Badge>
                </div>

                <h2 className="text-lg font-bold text-primary">{spot.name}</h2>
                <p className="mt-1 text-sm text-muted line-clamp-2">{spot.summary}</p>

                {matchedTours.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {matchedTours.map((t) => (
                      <Link
                        key={t.id}
                        to={`/tours/${t.slug}`}
                        className="inline-flex items-center gap-1 rounded-full bg-primary-container/70 px-2.5 py-1 text-[11px] font-semibold text-on-primary-container hover:bg-primary-container"
                      >
                        <Compass size={11} aria-hidden="true" />
                        <span>{t.name}</span>
                      </Link>
                    ))}
                  </div>
                )}

                <div className="mt-auto pt-3 flex items-center justify-between gap-2 border-t border-outline-variant/65">
                  <span className="text-xs font-semibold text-muted truncate">
                    {spot.entrance_fee_label || 'Open stop'}
                  </span>
                  {(() => {
                    const added = customRouteStops.includes(spot.name);
                    return (
                      <button
                        type="button"
                        onClick={() => toggleRouteStop(spot.name)}
                        aria-pressed={added}
                        className={cn(
                          'inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-xs font-bold transition-colors',
                          added
                            ? 'bg-primary text-tertiary-gold shadow-xs'
                            : 'border border-outline-variant bg-surface text-primary hover:bg-secondary hover:border-secondary hover:text-white'
                        )}
                      >
                        {added ? (
                          <>
                            <Check size={12} aria-hidden="true" />
                            <span>Added</span>
                          </>
                        ) : (
                          <>
                            <Plus size={12} aria-hidden="true" />
                            <span>Add to Route</span>
                          </>
                        )}
                      </button>
                    );
                  })()}
                </div>
              </TiltCard3D>
            );
          })}
        </div>
      )}

      <CustomRouteBar />
    </div>
  );
}
