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
        <div className="flex flex-wrap gap-2">
          {(['all', 'self_drive', 'with_driver'] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setModeFilter(m)}
              className={cn(
                'h-9 rounded-full border px-3.5 text-xs font-semibold transition-colors',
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

      <div className="flex flex-wrap gap-2">
        {CATEGORIES.map((c) => (
          <button
            key={c.value}
            type="button"
            onClick={() => setCategory(c.value)}
            className={cn(
              'h-10 rounded-full px-4 text-sm font-semibold transition-colors',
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

          {filtered.length >= 5 && filtered.length % 3 === 2 && (
            <div className="floating-card flex flex-col justify-between bg-surface-high/65 p-5 sm:p-6">
              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-container px-2.5 py-1 text-[11px] font-semibold text-on-primary-container">
                  <MapPin size={12} aria-hidden="true" />
                  Custom Pickup &amp; Multi-Day
                </span>
                <h2 className="text-lg font-bold leading-snug text-primary">
                  Need airport transfer or a custom fleet quote?
                </h2>
                <p className="text-xs leading-relaxed text-muted">
                  Ask our Tagbilaran &amp; Calape dispatch team for port pickups, multi-day deals, or group itineraries.
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2 border-t border-outline-variant/70 pt-4">
                <Link
                  to="/book"
                  className="floating-control inline-flex h-10 items-center rounded-full bg-primary px-4 text-xs font-semibold text-white hover:bg-primary/92"
                >
                  Request Booking
                </Link>
                <Link
                  to="/about"
                  className="inline-flex h-10 items-center rounded-full border border-outline-variant bg-surface-low px-4 text-xs font-semibold text-primary hover:bg-surface-high"
                >
                  About &amp; Hubs
                </Link>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
