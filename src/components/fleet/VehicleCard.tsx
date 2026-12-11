import { Link } from 'react-router-dom';
import { Users } from 'lucide-react';
import { formatPeso } from '@/lib/currency';
import { TiltCard3D } from '@/components/motion/TiltCard3D';
import type { Vehicle, VehicleCategory } from '@/types';

const CATEGORY_LABELS: Record<VehicleCategory, string> = {
  sedan: 'Sedan',
  mpv: 'MPV / SUV',
  suv: 'SUV',
  van: 'Van',
  motorbike: 'Motorbike',
};

interface VehicleCardProps {
  vehicle: Vehicle;
  headingLevel?: 'h2' | 'h3';
  ctaMode?: 'button' | 'link';
}

export function VehicleCard({
  vehicle,
  headingLevel = 'h2',
  ctaMode = 'button',
}: VehicleCardProps) {
  const Heading = headingLevel;
  const specDetail = vehicle.specs.aircon || vehicle.specs.helmet;
  const capacityLabel = vehicle.specs.capacity || `${vehicle.seats} seats`;
  const driverLabel =
    vehicle.with_driver_surcharge_centavos > 0
      ? `With driver (+${formatPeso(vehicle.with_driver_surcharge_centavos)}/day)`
      : 'With driver';

  const mediaContent = (
    <div className="relative aspect-16/10 overflow-hidden bg-surface-high border-b border-outline-variant/65">
      <img
        src={vehicle.image_url}
        alt={vehicle.name}
        width={640}
        height={400}
        loading="lazy"
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
      />
      <span className="absolute left-3 top-3 rounded-full border border-outline-variant/80 bg-surface-low/92 px-2.5 py-1 text-[11px] font-semibold leading-none text-primary shadow-xs backdrop-blur-md">
        {CATEGORY_LABELS[vehicle.category] || vehicle.category}
      </span>
      {vehicle.specs.model_badge && (
        <span className="absolute right-3 top-3 rounded-full bg-primary/88 px-2.5 py-1 text-[10px] font-bold leading-none text-tertiary-gold shadow-xs backdrop-blur-md">
          {vehicle.specs.model_badge}
        </span>
      )}
    </div>
  );

  const cardInner = (
    <TiltCard3D className="group flex h-full flex-col overflow-hidden p-0">
      {ctaMode === 'button' ? (
        <Link to={`/vehicles/${vehicle.slug}`} className="block focus-visible:outline-secondary">
          {mediaContent}
        </Link>
      ) : (
        mediaContent
      )}

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <Heading className="text-lg font-bold leading-snug text-primary">
          {ctaMode === 'button' ? (
            <Link
              to={`/vehicles/${vehicle.slug}`}
              className="hover:text-secondary transition-colors focus-visible:outline-secondary"
            >
              {vehicle.name}
            </Link>
          ) : (
            vehicle.name
          )}
        </Heading>

        {vehicle.specs.best_for && (
          <p className="mt-1 text-[11px] font-semibold text-secondary">
            {vehicle.specs.best_for}
          </p>
        )}

        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
          <span className="inline-flex items-center gap-1 font-medium text-primary/85">
            <Users size={13} className="text-secondary shrink-0" aria-hidden="true" />
            {capacityLabel}
          </span>
          <span aria-hidden="true">·</span>
          <span>{vehicle.transmission === 'automatic' ? 'Automatic' : 'Manual'}</span>
          {specDetail && (
            <>
              <span aria-hidden="true">·</span>
              <span>{specDetail}</span>
            </>
          )}
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px] font-medium">
          {vehicle.supports_self_drive && (
            <span className="rounded-md bg-surface-high px-2 py-1 text-primary">Self-drive</span>
          )}
          {vehicle.supports_with_driver && (
            <span className="rounded-md bg-tertiary-container/60 px-2 py-1 text-on-tertiary-container tabular-nums-ui">
              {driverLabel}
            </span>
          )}
        </div>

        <div className="mt-auto pt-4">
          <div className="flex items-end justify-between gap-3 border-t border-outline-variant/70 pt-3.5">
            <div>
              <p className="text-[11px] font-medium text-muted">
                {vehicle.supports_self_drive && vehicle.supports_with_driver ? 'From' : 'Daily rate'}
              </p>
              <p className="text-xl font-extrabold leading-tight text-primary tabular-nums-ui">
                {formatPeso(vehicle.daily_rate_centavos)}
                <span className="text-xs font-medium text-muted"> / day</span>
              </p>
            </div>

            {ctaMode === 'button' ? (
              <Link
                to={`/vehicles/${vehicle.slug}`}
                className="floating-control inline-flex h-10 shrink-0 items-center rounded-full bg-secondary px-4 text-xs font-semibold text-white hover:bg-secondary/92"
              >
                Select &amp; Rent
              </Link>
            ) : (
              <span className="text-xs font-semibold text-secondary group-hover:underline">
                Details →
              </span>
            )}
          </div>
        </div>
      </div>
    </TiltCard3D>
  );

  if (ctaMode === 'link') {
    return (
      <Link to={`/vehicles/${vehicle.slug}`} className="block h-full">
        {cardInner}
      </Link>
    );
  }

  return cardInner;
}
