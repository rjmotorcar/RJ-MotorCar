import { useEffect, useMemo, useState } from 'react';
import { Check, MapPin, Plus, Search, UtensilsCrossed } from 'lucide-react';
import { useBookingDraft } from '@/context/BookingDraftContext';
import { fetchLocalFoods } from '@/services/catalogService';
import { CustomRouteBar } from '@/components/booking/CustomRouteBar';
import { TiltCard3D } from '@/components/motion/TiltCard3D';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import type { LocalFood } from '@/types';

const DEFAULT_CATEGORIES = [
  'all',
  'Scenic Dining',
  'Local Classics',
  'Cafes & Gelato',
  'Pasalubong',
] as const;

/** Square restaurant photo with graceful fallback if offline or missing URL. */
function FoodPlaceThumb({ src, alt }: { src?: string | null; alt: string }) {
  const [failed, setFailed] = useState(false);

  if (!src?.trim() || failed) {
    return (
      <div className="flex h-24 w-24 sm:h-28 sm:w-28 shrink-0 items-center justify-center rounded-2xl border border-outline-variant/60 bg-surface-high text-muted">
        <UtensilsCrossed size={24} aria-hidden="true" />
      </div>
    );
  }

  return (
    <div className="h-24 w-24 sm:h-28 sm:w-28 shrink-0 overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface-high">
      <img
        src={src}
        alt={alt}
        width={224}
        height={224}
        loading="lazy"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover"
      />
    </div>
  );
}

export default function LocalFoodsPage() {
  const { customRouteStops, toggleRouteStop } = useBookingDraft();
  const [foods, setFoods] = useState<LocalFood[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    fetchLocalFoods().then((list) => {
      setFoods(list);
      setLoading(false);
    });
  }, []);

  const categories = useMemo(() => {
    const present = new Set(foods.map((f) => f.category || 'Local Classics'));
    const ordered: string[] = ['all'];
    for (const cat of DEFAULT_CATEGORIES) {
      if (cat !== 'all' && present.has(cat)) ordered.push(cat);
    }
    for (const cat of present) {
      if (!ordered.includes(cat)) ordered.push(cat);
    }
    return ordered;
  }, [foods]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return foods.filter((f) => {
      const catVal = f.category || 'Local Classics';
      if (categoryFilter !== 'all' && catVal !== categoryFilter) return false;
      if (
        q &&
        !f.food_name.toLowerCase().includes(q) &&
        !f.description.toLowerCase().includes(q) &&
        !f.stop_name.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [foods, categoryFilter, query]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-secondary">
            Bohol Culinary Guide
          </p>
          <h1 className="font-display text-3xl font-semibold text-primary">
            Eat Like a Local in Bohol
          </h1>
          <p className="text-sm text-muted">
            Pair your rental or private tour with Bohol’s best dining spots and pasalubong stops.
          </p>
        </div>

        <label className="relative block w-full sm:w-72">
          <span className="sr-only">Search restaurants or towns</span>
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search place, town, or dish…"
            className="h-11 w-full rounded-full border border-outline-variant bg-surface-low pl-10 pr-4 text-sm text-primary"
          />
        </label>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 touch-pan-x floating-nav-scroll sm:flex-wrap sm:overflow-visible sm:pb-0">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setCategoryFilter(cat)}
            className={cn(
              'h-8 sm:h-9 shrink-0 rounded-full px-3.5 text-xs font-semibold whitespace-nowrap transition-colors',
              categoryFilter === cat
                ? 'bg-primary text-white shadow-xs'
                : 'border border-outline-variant bg-surface-low text-primary hover:bg-surface-high'
            )}
          >
            {cat === 'all' ? 'All' : cat}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="floating-card h-36 animate-pulse bg-surface-high/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="floating-card p-8 text-center">
          <UtensilsCrossed size={28} className="mx-auto mb-2 text-muted" aria-hidden="true" />
          <p className="font-semibold text-primary">No matching food places found.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((item) => {
            const added = customRouteStops.includes(item.food_name);
            return (
              <TiltCard3D
                key={item.id}
                className="min-w-0 w-full overflow-hidden flex items-center gap-3 sm:gap-4 p-3 sm:p-4"
              >
                <FoodPlaceThumb src={item.image_url} alt={item.food_name} />

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1 min-w-0">
                      <Badge tone="tertiary">
                        <MapPin size={10} aria-hidden="true" />
                        {item.stop_name}
                      </Badge>
                      {item.category && <Badge tone="neutral">{item.category}</Badge>}
                    </div>
                    <span className="shrink-0 text-xs font-extrabold text-primary tabular-nums-ui">
                      {item.price_label}
                    </span>
                  </div>

                  <h2 className="font-display text-sm sm:text-base font-semibold leading-snug text-primary line-clamp-2">
                    {item.food_name}
                  </h2>

                  <p className="text-xs text-muted line-clamp-2">
                    <strong className="text-secondary">Must-Try:</strong> {item.description}
                  </p>

                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      onClick={() => toggleRouteStop(item.food_name)}
                      aria-pressed={added}
                      className={cn(
                        'inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors',
                        added
                          ? 'bg-primary text-tertiary-gold shadow-xs'
                          : 'border border-outline-variant bg-surface text-primary hover:bg-secondary hover:border-secondary hover:text-white'
                      )}
                    >
                      {added ? (
                        <>
                          <Check size={12} aria-hidden="true" />
                          <span>Added to Route</span>
                        </>
                      ) : (
                        <>
                          <Plus size={12} aria-hidden="true" />
                          <span>Add Food Stop</span>
                        </>
                      )}
                    </button>
                  </div>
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
