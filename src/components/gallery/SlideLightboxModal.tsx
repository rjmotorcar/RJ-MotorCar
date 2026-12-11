import { useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import type { CoverflowSlide } from '@/components/gallery/CoverflowGallery';

interface SlideLightboxModalProps {
  slides: CoverflowSlide[];
  activeIndex: number | null;
  fallbackTitle: string;
  onChangeIndex: (index: number | null) => void;
}

export function SlideLightboxModal({
  slides,
  activeIndex,
  fallbackTitle,
  onChangeIndex,
}: SlideLightboxModalProps) {
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const activeSlide = activeIndex != null ? slides[activeIndex] ?? null : null;

  useEffect(() => {
    if (activeIndex == null || slides.length <= 1) return undefined;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        onChangeIndex((activeIndex + 1) % slides.length);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        onChangeIndex((activeIndex - 1 + slides.length) % slides.length);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [activeIndex, slides.length, onChangeIndex]);

  return (
    <Modal
      open={Boolean(activeSlide)}
      onClose={() => onChangeIndex(null)}
      title={activeSlide?.title || fallbackTitle}
      maxWidthClass="max-w-4xl"
    >
      {activeSlide && (
        <div className="space-y-3">
          <div
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest('button')) return;
              swipeStartRef.current = { x: e.clientX, y: e.clientY };
            }}
            onPointerUp={(e) => {
              const start = swipeStartRef.current;
              swipeStartRef.current = null;
              if (!start || slides.length <= 1) return;
              const dx = e.clientX - start.x;
              const dy = e.clientY - start.y;
              if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
                onChangeIndex(
                  activeIndex == null
                    ? 0
                    : dx < 0
                      ? (activeIndex + 1) % slides.length
                      : (activeIndex - 1 + slides.length) % slides.length
                );
              }
            }}
            onPointerCancel={() => {
              swipeStartRef.current = null;
            }}
            className="relative overflow-hidden rounded-2xl bg-surface-high touch-pan-y select-none"
          >
            <img
              src={activeSlide.image_url}
              alt={activeSlide.title}
              draggable={false}
              className="max-h-[70vh] w-full object-contain"
            />
            {slides.length > 1 && (
              <>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() =>
                    onChangeIndex(
                      activeIndex == null ? 0 : (activeIndex - 1 + slides.length) % slides.length
                    )
                  }
                  aria-label="Previous photo"
                  className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/92 p-2 text-primary shadow-md hover:bg-white"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <button
                  type="button"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={() =>
                    onChangeIndex(
                      activeIndex == null ? 0 : (activeIndex + 1) % slides.length
                    )
                  }
                  aria-label="Next photo"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/92 p-2 text-primary shadow-md hover:bg-white"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
            <span>{activeSlide.caption || fallbackTitle}</span>
            <span className="font-semibold tabular-nums-ui">
              {(activeIndex ?? 0) + 1} / {slides.length}
            </span>
          </div>
        </div>
      )}
    </Modal>
  );
}
