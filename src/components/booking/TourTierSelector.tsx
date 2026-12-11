import { formatPeso } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { TourTier } from '@/types';

interface TourTierSelectorProps {
  tiers: TourTier[];
  selectedTierId?: string;
  onSelect: (tierId: string) => void;
}

/** Single-row vehicle/group tier selector optimized for mobile and desktop viewports. */
export function TourTierSelector({ tiers, selectedTierId, onSelect }: TourTierSelectorProps) {
  const isScrollableStrip = tiers.length > 3;

  return (
    <div
      className={cn(
        isScrollableStrip
          ? 'flex gap-1.5 overflow-x-auto pb-1 snap-x snap-mandatory touch-pan-x floating-nav-scroll sm:grid sm:grid-cols-3 sm:gap-2 sm:overflow-visible sm:pb-0'
          : tiers.length === 2
            ? 'grid grid-cols-2 gap-1.5 sm:gap-2'
            : 'grid grid-cols-3 gap-1.5 sm:gap-2'
      )}
    >
      {tiers.map((tier) => {
        const active = tier.id === selectedTierId;
        return (
          <button
            key={tier.id}
            type="button"
            onClick={() => onSelect(tier.id)}
            aria-pressed={active}
            className={cn(
              'min-w-0 flex flex-col items-start justify-between rounded-xl border p-2 sm:p-3 text-left transition-colors min-h-[60px] sm:min-h-14',
              isScrollableStrip && 'min-w-[104px] shrink-0 snap-start sm:min-w-0',
              active
                ? 'border-secondary bg-secondary-container/70 text-on-secondary-container shadow-xs'
                : 'border-outline-variant bg-surface-low text-primary hover:border-secondary/50'
            )}
          >
            <span className="w-full truncate text-[11px] sm:text-xs font-bold leading-tight">
              {tier.label}
            </span>
            <span className="mt-0.5 w-full truncate text-[10px] sm:text-xs leading-tight text-muted">
              {tier.pax_label}
            </span>
            <span className="mt-1.5 text-[13px] sm:text-sm font-extrabold leading-none tabular-nums-ui text-primary">
              {formatPeso(tier.price_centavos)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
