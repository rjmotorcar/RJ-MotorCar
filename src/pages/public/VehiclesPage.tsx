import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Car, MapPin } from 'lucide-react';
import { fetchVehicles } from '@/services/catalogService';
import { VehicleCard } from '@/components/fleet/VehicleCard';
import { cn } from '@/lib/utils';
import type { Vehicle, VehicleCategory } from '@/types';

const CATEGORIES: { value: 'all' | VehicleCategory; label: string }[] = [
  { value: 'all', label: 'All Fleet' },
  { value: 'sedan', label: 'Sedan' },
  { value: 'mpv', label: 'MPV / SUV' },
  { value: 'van', label: 'Van' },
  { value: 'motorbike', label: 'Motorbike' },
];

export default function VehiclesPage() {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState<'all' | VehicleCategory>('all');
  const [modeFilter, setModeFilter] = useState<'all' | 'self_drive' | 'with_driver'>('all');

  useEffect(() => {
    fetchVehicles().then((list) => {
      setVehicles(list);
      setLoading(false);
    });
  }, []);

  const filtered = useMemo(() => {
    return vehicles.filter((v) => {
      if (category !== 'all' && v.category !== category) return false;
      if (modeFilter === 'self_drive' && !v.supports_self_drive) return false;
      if (modeFilter === 'with_driver' && !v.supports_with_driver) return false;
      return true;
    });
  }, [vehicles, category, modeFilter]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-primary">
            Vehicles for Rent
          </h1>
          <p className="text-sm text-muted">
            Self-drive cars, vans with driver, and motorbikes across Bohol · fuel not included.
          </p>
        </div>
        <div className="min-w-0 w-full sm:w-auto flex items-center gap-1.5 overflow-x-auto pb-1 touch-pan-x floating-nav-scroll sm:flex-wrap sm:overflow-visible sm:pb-0">
          {(['all', 'self_drive', 'with_driver'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModeFilter(m)}
              className={cn(
                'h-8 sm:h-9 shrink-0 rounded-full border px-3.5 text-xs font-semibold whitespace-nowrap transition-colors',
                modeFilter === m
                  ? 'border-secondary bg-secondary text-white'
                  : 'border-outline-variant bg-surface-low text-primary hover:bg-surface-high'
              )}
            >
              {m === 'all' ? 'All Modes' : m === 'self_drive' ? 'Self-Drive' : 'With Driver'}
            </button>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 touch-pan-x floating-nav-scroll sm:flex-wrap sm:overflow-visible sm:pb-0">
        {CATEGORIES.map((c) => (
          <button
            key={c.value}
            type="button"
            onClick={() => setCategory(c.value)}
            className={cn(
              'h-8 sm:h-9 shrink-0 rounded-full px-3.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors',
              category === c.value
                ? 'bg-primary text-white shadow-xs'
                : 'bg-surface-low border border-outline-variant text-primary hover:bg-surface-high'
            )}
          >
            {c.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="floating-card h-80 animate-pulse bg-surface-high/60" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="floating-card p-8 text-center">
          <Car size={28} className="mx-auto mb-2 text-muted" aria-hidden="true" />
          <p className="font-semibold text-primary">No vehicles match those filters.</p>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((v) => (
            <VehicleCard key={v.id} vehicle={v} headingLevel="h2" ctaMode="button" />
          ))}
        </div>
      )}

      <div className="relative overflow-hidden rounded-[22px] border border-primary/20 bg-primary p-5 sm:p-6 text-white shadow-[var(--shadow-card)] flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-semibold text-tertiary-gold">
            <MapPin size={12} aria-hidden="true" />
            Custom Pickup &amp; Multi-Day
          </span>
          <h2 className="font-display text-xl font-semibold text-white">
            Need Airport Transfer or Multi-Day Rates?
          </h2>
          <p className="text-xs text-white/80">
            Ask our Tagbilaran &amp; Calape dispatch team for Panglao Airport transfers, seaport pickups, or multi-day rentals.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/book"
            className="floating-control inline-flex h-10 items-center rounded-full bg-secondary px-4 text-xs font-semibold text-white hover:bg-secondary/92"
          >
            Request Quote
          </Link>
          <Link
            to="/about"
            className="inline-flex h-10 items-center rounded-full border border-white/25 bg-white/10 px-4 text-xs font-semibold text-white hover:bg-white/20"
          >
            Our Hubs
          </Link>
        </div>
      </div>
    </div>
  );
}
