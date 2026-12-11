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

interface BookingDraftContextValue {
  draft: BookingDraft | null;
  saveDraft: (next: BookingDraft) => void;
  clearDraft: () => void;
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

export function BookingDraftProvider({ children }: { children: ReactNode }) {
  const [draft, setDraft] = useState<BookingDraft | null>(() => readStoredDraft());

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

  const value = useMemo<BookingDraftContextValue>(
    () => ({ draft, saveDraft, clearDraft }),
    [draft, saveDraft, clearDraft]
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
