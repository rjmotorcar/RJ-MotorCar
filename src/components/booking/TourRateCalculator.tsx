import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Minus, Plus, Sparkles } from 'lucide-react';
import { useBookingDraft } from '@/context/BookingDraftContext';
import { formatPeso } from '@/lib/currency';
import { cn } from '@/lib/utils';
import type { TourAddon, TourPackage, TourTier } from '@/types';

interface TourRateCalculatorProps {
  tour: TourPackage;
  compact?: boolean;
}

export function TourRateCalculator({ tour, compact = false }: TourRateCalculatorProps) {
  const tiers = useMemo(() => tour.tiers ?? [], [tour.tiers]);
  const addons = useMemo(() => tour.addons ?? [], [tour.addons]);
  const [selectedTierId, setSelectedTierId] = useState<string>(tiers[0]?.id ?? '');
  const [addonQty, setAddonQty] = useState<Record<string, number>>({});
  const { saveDraft } = useBookingDraft();
  const navigate = useNavigate();

  const selectedTier: TourTier | undefined =
    tiers.find((t) => t.id === selectedTierId) ?? tiers[0];

  const groupedAddons = useMemo(() => {
    const map = new Map<string, TourAddon[]>();
    for (const addon of addons) {
      const list = map.get(addon.group_label) ?? [];
      list.push(addon);
      map.set(addon.group_label, list);
    }
    return Array.from(map.entries());
  }, [addons]);

  const totalCentavos = useMemo(() => {
    let sum = selectedTier?.price_centavos ?? 0;
    for (const addon of addons) {
      const q = addonQty[addon.id] ?? 0;
      if (q > 0) sum += addon.price_centavos * q;
    }
    return sum;
  }, [selectedTier, addons, addonQty]);

  function toggleBoolAddon(addon: TourAddon) {
    setAddonQty((prev) => ({
      ...prev,
      [addon.id]: prev[addon.id] ? 0 : 1,
    }));
  }

  function stepQty(addon: TourAddon, delta: number) {
    setAddonQty((prev) => {
      const current = prev[addon.id] ?? 0;
      const next = Math.max(0, Math.min(addon.max_qty, current + delta));
      return { ...prev, [addon.id]: next };
    });
  }

  function handleAvailPackage() {
    const selectedAddons = addons
      .filter((a) => (addonQty[a.id] ?? 0) > 0)
      .map((a) => ({
        addonId: a.id,
        label: a.label,
        quantity: addonQty[a.id] ?? 1,
        unitPriceCentavos: a.price_centavos,
      }));

    saveDraft({
      serviceType: 'tour',
      tourId: tour.id,
      tierId: selectedTier?.id,
      rentalMode: tour.kind === 'boat' ? 'private_boat' : 'tour_package',
      addons: selectedAddons,
    });
    navigate('/book');
  }

  return (
    <div className="rounded-2xl border border-outline-variant bg-surface p-4 space-y-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-muted mb-2">
          {tour.kind === 'boat' ? 'Select Group Size' : 'Select Vehicle Tier'}
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {tiers.map((tier) => {
            const active = tier.id === selectedTier?.id;
            return (
              <button
                key={tier.id}
                type="button"
                onClick={() => setSelectedTierId(tier.id)}
                aria-pressed={active}
                className={cn(
                  'flex flex-col items-start rounded-xl border p-3 text-left transition-colors min-h-14',
                  active
                    ? 'border-secondary bg-secondary-container/70 text-on-secondary-container shadow-xs'
                    : 'border-outline-variant bg-surface-low text-primary hover:border-secondary/50'
                )}
              >
                <span className="text-xs font-bold">{tier.label}</span>
                <span className="text-xs text-muted">{tier.pax_label}</span>
                <span className="mt-1 text-sm font-extrabold tabular-nums-ui text-primary">
                  {formatPeso(tier.price_centavos)}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {groupedAddons.length > 0 && (
        <details open={!compact} className="rounded-xl border border-outline-variant bg-surface-low p-3">
          <summary className="cursor-pointer text-xs font-bold uppercase tracking-wider text-primary select-none">
            Optional Add-ons ({addons.length})
          </summary>
          <div className="mt-3 space-y-3">
            {groupedAddons.map(([groupLabel, items]) => (
              <div key={groupLabel} className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                  {groupLabel}
                </p>
                {items.map((addon) => {
                  const q = addonQty[addon.id] ?? 0;
                  if (!addon.is_quantity) {
                    return (
                      <button
                        key={addon.id}
                        type="button"
                        onClick={() => toggleBoolAddon(addon)}
                        aria-pressed={q > 0}
                        className={cn(
                          'flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors',
                          q > 0
                            ? 'border-secondary bg-secondary-container/60 text-on-secondary-container'
                            : 'border-outline-variant bg-surface hover:border-secondary/50'
                        )}
                      >
                        <span className="flex items-center gap-2 font-medium min-w-0">
                          <span
                            className={cn(
                              'inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-md border',
                              q > 0
                                ? 'border-secondary bg-secondary text-white'
                                : 'border-outline bg-white'
                            )}
                          >
                            {q > 0 && <Check size={13} />}
                          </span>
                          <span className="truncate">{addon.label}</span>
                        </span>
                        <span className="shrink-0 font-bold tabular-nums-ui">
                          +{formatPeso(addon.price_centavos)}
                        </span>
                      </button>
                    );
                  }

                  return (
                    <div
                      key={addon.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-outline-variant bg-surface px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-primary">{addon.label}</p>
                        <p className="text-xs text-muted tabular-nums-ui">
                          {formatPeso(addon.price_centavos)} each
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => stepQty(addon, -1)}
                          aria-label={`Decrease ${addon.label}`}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant bg-surface-low text-primary hover:bg-surface-high"
                        >
                          <Minus size={15} />
                        </button>
                        <span className="w-6 text-center text-sm font-bold tabular-nums-ui">
                          {q}
                        </span>
                        <button
                          type="button"
                          onClick={() => stepQty(addon, 1)}
                          aria-label={`Increase ${addon.label}`}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-outline-variant bg-surface-low text-primary hover:bg-surface-high"
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </details>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant pt-3">
        <div>
          <p className="text-xs font-medium text-muted">Estimated Total</p>
          <p className="text-2xl font-extrabold text-primary tabular-nums-ui">
            {formatPeso(totalCentavos)}
          </p>
        </div>
        <button
          type="button"
          onClick={handleAvailPackage}
          className="floating-control inline-flex h-11 items-center gap-2 rounded-full bg-secondary px-5 text-sm font-semibold text-white hover:bg-secondary/92"
        >
          <Sparkles size={16} aria-hidden="true" />
          <span>Avail Package</span>
        </button>
      </div>
    </div>
  );
}
