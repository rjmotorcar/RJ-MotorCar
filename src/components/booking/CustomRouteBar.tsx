import { useNavigate } from 'react-router-dom';
import { ArrowRight, MessageCircle, Route, X } from 'lucide-react';
import { useBookingDraft } from '@/context/BookingDraftContext';
import { useSiteSettings } from '@/context/SiteSettingsContext';

/** Floating custom Bohol route summary bar shown on Spots and Foods pages. */
export function CustomRouteBar() {
  const { customRouteStops, saveDraft, clearRouteStops } = useBookingDraft();
  const { settings } = useSiteSettings();
  const navigate = useNavigate();

  if (customRouteStops.length === 0) return null;

  const stopsSummary = `Custom Bohol Route Stops (${customRouteStops.length}): ${customRouteStops.join(' -> ')}`;
  const waMessage = `Hi ${settings.business_name}! I'd like a private tour quote for my custom route (${customRouteStops.length} stops): ${customRouteStops.join(', ')}.`;

  function handleBookRoute() {
    saveDraft({
      serviceType: 'vehicle',
      rentalMode: 'with_driver',
      notes: stopsSummary,
    });
    navigate('/book');
  }

  return (
    <div className="fixed inset-x-0 bottom-[80px] lg:bottom-6 z-30 pointer-events-none px-3 sm:px-6">
      <div className="pointer-events-auto mx-auto flex max-w-2xl flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-tertiary-gold/60 bg-primary/95 px-3.5 py-2.5 text-white shadow-[0_14px_34px_-8px_rgba(11,31,51,0.55)] backdrop-blur-xl">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-tertiary-gold text-xs font-extrabold text-primary tabular-nums-ui">
            {customRouteStops.length}
          </span>
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-xs font-bold text-white">
              <Route size={13} className="text-tertiary-gold shrink-0" aria-hidden="true" />
              <span>My Custom Bohol Route</span>
            </p>
            <p className="truncate text-[11px] text-white/75 max-w-[200px] sm:max-w-xs">
              {customRouteStops.join(' · ')}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <a
            href={`https://wa.me/${settings.whatsapp_number}?text=${encodeURIComponent(waMessage)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-9 items-center gap-1 rounded-xl border border-white/25 bg-white/10 px-3 text-xs font-semibold text-white hover:bg-white/20 transition-colors"
          >
            <MessageCircle size={13} aria-hidden="true" />
            <span className="hidden sm:inline">WhatsApp</span>
          </a>
          <button
            type="button"
            onClick={handleBookRoute}
            className="floating-control inline-flex h-9 items-center gap-1 rounded-xl bg-secondary px-3 text-xs font-bold text-white hover:bg-secondary/90"
          >
            <span>Book Route</span>
            <ArrowRight size={13} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={clearRouteStops}
            aria-label="Clear custom route"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white/80 hover:bg-white/20 hover:text-white"
          >
            <X size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
