import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { BookingDraft } from '@/types';

const DRAFT_KEY = 'rj_motocar_booking_draft';
const ROUTE_KEY = 'rj_motocar_custom_route';

export const BOHOL_PICKUP_HUBS = [
  'Panglao Airport',
  'Tagbilaran Seaport',
  'Panglao Resort',
  'Tagbilaran City',
  'Calape Hub',
] as const;

interface BookingDraftContextValue {
  draft: BookingDraft | null;
  saveDraft: (next: BookingDraft) => void;
  clearDraft: () => void;
  customRouteStops: string[];
  toggleRouteStop: (stopName: string) => void;
  clearRouteStops: () => void;
}

const BookingDraftContext = createContext<BookingDraftContextValue | null>(null);

function readStoredDraft(): BookingDraft | null {
  try {
    const raw = sessionStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as BookingDraft) : null;
  } catch {
    return null;
  }
}

function readStoredRoute(): string[] {
  try {
    const raw = sessionStorage.getItem(ROUTE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed)
      ? parsed.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

/** Provides booking draft persistence and custom Bohol route builder state across pages. */
export function BookingDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<BookingDraft | null>(() => readStoredDraft());
  const [customRouteStops, setCustomRouteStops] = useState<string[]>(() => readStoredRoute());

  const saveDraft = useCallback((next: BookingDraft) => {
    setDraft(next);
    try {
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors in restricted browsing modes
    }
  }, []);

  const clearDraft = useCallback(() => {
    setDraft(null);
    try {
      sessionStorage.removeItem(DRAFT_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const toggleRouteStop = useCallback((stopName: string) => {
    const clean = stopName.trim();
    if (!clean) return;
    setCustomRouteStops((prev) => {
      const next = prev.includes(clean)
        ? prev.filter((item) => item !== clean)
        : [...prev, clean];
      try {
        sessionStorage.setItem(ROUTE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors
      }
      return next;
    });
  }, []);

  const clearRouteStops = useCallback(() => {
    setCustomRouteStops([]);
    try {
      sessionStorage.removeItem(ROUTE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const value = useMemo<BookingDraftContextValue>(
    () => ({
      draft,
      saveDraft,
      clearDraft,
      customRouteStops,
      toggleRouteStop,
      clearRouteStops,
    }),
    [draft, saveDraft, clearDraft, customRouteStops, toggleRouteStop, clearRouteStops]
  );

  return (
    <BookingDraftContext.Provider value={value}>
      {children}
    </BookingDraftContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useBookingDraft() {
  const ctx = useContext(BookingDraftContext);
  if (!ctx) throw new Error('useBookingDraft must be used inside BookingDraftProvider');
  return ctx;
}
