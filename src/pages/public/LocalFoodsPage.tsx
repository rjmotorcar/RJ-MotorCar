import { useEffect, useMemo, useState } from 'react';
import { Search, UtensilsCrossed } from 'lucide-react';
import { fetchLocalFoods } from '@/services/catalogService';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';
import type { LocalFood } from '@/types';

export default function LocalFoodsPage() {
  const [foods, setFoods] = useState<LocalFood[]>([]);
  const [loading, setLoading] = useState(true);
  const [stopFilter, setStopFilter] = useState('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    fetchLocalFoods().then((list) => {
      setFoods(list);
      setLoading(false);
    });
  }, []);

  const stops = useMemo(() => {
    const set = new Set(foods.map((f) => f.stop_name));
    return ['all', ...Array.from(set)];
  }, [foods]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return foods.filter((f) => {
      if (stopFilter !== 'all' && f.stop_name !== stopFilter) return false;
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
  }, [foods, stopFilter, query]);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-primary">Local Foods Guide</h1>
          <p className="text-sm text-muted">
            What to eat and estimated prices near each Bohol tour stop.
          </p>
        </div>

        <label className="relative block w-full sm:w-72">
          <span className="sr-only">Search foods</span>
          <Search
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dish or stop…"
            className="h-11 w-full rounded-full border border-outline-variant bg-surface-low pl-10 pr-4 text-sm text-primary"
          />
        </label>
      </div>

      <div className="flex flex-wrap gap-2">
        {stops.map((stop) => (
          <button
            key={stop}
            type="button"
            onClick={() => setStopFilter(stop)}
            className={cn(
              'h-9 rounded-full px-3.5 text-xs font-semibold transition-colors',
              stopFilter === stop
                ? 'bg-primary text-white'
                : 'border border-outline-variant bg-surface-low text-primary hover:bg-surface-high'
            )}
          >
            {stop === 'all' ? 'All Stops' : stop}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="floating-card h-64 animate-pulse bg-surface-high/60" />
      ) : filtered.length === 0 ? (
        <div className="floating-card p-8 text-center">
          <UtensilsCrossed size={28} className="mx-auto mb-2 text-muted" aria-hidden="true" />
          <p className="font-semibold text-primary">No matching food items found.</p>
        </div>
      ) : (
        <div className="floating-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <caption className="sr-only">Local Bohol foods and estimated prices</caption>
              <thead>
                <tr className="border-b border-outline-variant bg-surface-high text-xs font-bold uppercase tracking-wider text-muted">
                  <th className="px-4 py-3">Stop</th>
                  <th className="px-4 py-3">Food / Drink</th>
                  <th className="px-4 py-3">Notes</th>
                  <th className="px-4 py-3 text-right">Estimated Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/70 text-sm">
                {filtered.map((item) => (
                  <tr key={item.id} className="hover:bg-surface/70">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge tone="neutral">{item.stop_name}</Badge>
                    </td>
                    <td className="px-4 py-3 font-bold text-primary">{item.food_name}</td>
                    <td className="px-4 py-3 text-muted">{item.description}</td>
                    <td className="px-4 py-3 text-right font-semibold text-primary whitespace-nowrap tabular-nums-ui">
                      {item.price_label}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
