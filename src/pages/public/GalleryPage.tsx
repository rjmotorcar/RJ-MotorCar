import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Images } from 'lucide-react';
import { fetchGallery } from '@/services/catalogService';
import { CoverflowGallery } from '@/components/gallery/CoverflowGallery';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/utils';
import type { GalleryCategory, GalleryItem } from '@/types';

const FILTERS: { value: 'all' | GalleryCategory; label: string }[] = [
  { value: 'all', label: 'All Photos' },
  { value: 'vehicles', label: 'Vehicles' },
  { value: 'destinations', label: 'Destinations' },
  { value: 'island_hopping', label: 'Island Hopping' },
  { value: 'boats', label: 'Boats' },
  { value: 'moments', label: 'Moments' },
];

const CATEGORY_LABELS: Record<string, string> = {
  vehicles: 'Vehicles',
  destinations: 'Destinations',
  island_hopping: 'Island Hopping',
  boats: 'Boats',
  moments: 'Moments',
};

const VALID_KEYS = new Set<string>(FILTERS.map((f) => f.value));

export default function GalleryPage() {
  const shouldReduceMotion = useReducedMotion();
  const [searchParams, setSearchParams] = useSearchParams();
  const requested = searchParams.get('category') || 'all';
  const category = (VALID_KEYS.has(requested) ? requested : 'all') as 'all' | GalleryCategory;

  const [items, setItems] = useState<GalleryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [sliderIndex, setSliderIndex] = useState(0);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const swipeStartX = useRef<number | null>(null);

  useEffect(() => {
    fetchGallery().then((list) => {
      setItems(list);
      setLoading(false);
    });
  }, []);

  const filtered = useMemo(() => {
    if (category === 'all') return items;
    return items.filter((item) => item.category === category);
  }, [items, category]);

  const safeSliderIndex = filtered.length ? Math.min(sliderIndex, filtered.length - 1) : 0;
  const lightboxItem = lightboxIndex != null ? filtered[lightboxIndex] ?? null : null;

  function selectCategory(val: 'all' | GalleryCategory) {
    setSliderIndex(0);
    setLightboxIndex(null);
    if (val === 'all') {
      setSearchParams({}, { replace: true });
    } else {
      setSearchParams({ category: val }, { replace: true });
    }
  }

  useEffect(() => {
    if (!filtered.length) return undefined;
    const handleKeys = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)
      ) {
        return;
      }
      if (lightboxIndex != null) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          setLightboxIndex((i) => (i == null ? null : (i + 1) % filtered.length));
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          setLightboxIndex((i) => (i == null ? null : (i - 1 + filtered.length) % filtered.length));
        }
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        setSliderIndex((i) => (i + 1) % filtered.length);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        setSliderIndex((i) => (i - 1 + filtered.length) % filtered.length);
      }
    };
    document.addEventListener('keydown', handleKeys);
    return () => document.removeEventListener('keydown', handleKeys);
  }, [lightboxIndex, filtered.length]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold text-primary">Gallery</h1>
          <p className="text-sm text-muted">
            Swipe or tap photos to explore our fleet, destinations, and island-hopping boats.
          </p>
        </div>
        <span className="text-xs font-semibold text-muted tabular-nums-ui">
          {filtered.length} {filtered.length === 1 ? 'photo' : 'photos'}
        </span>
      </div>

      {/* Category Filter Pills (Dentaprime-style layoutId pill glide) */}
      <LayoutGroup id="rjm-gallery-categories">
        <div
          role="group"
          aria-label="Gallery categories"
          className="floating-card flex items-center gap-1.5 overflow-x-auto p-2 touch-pan-x floating-nav-scroll sm:flex-wrap sm:p-2.5"
        >
          {FILTERS.map((f) => {
            const isSelected = category === f.value;
            return (
              <button
                key={f.value}
                type="button"
                aria-pressed={isSelected}
                onClick={() => selectCategory(f.value)}
                className={cn(
                  'relative shrink-0 rounded-full px-3.5 py-1.5 text-xs sm:text-sm font-semibold whitespace-nowrap transition-colors',
                  isSelected ? 'text-white' : 'text-primary hover:bg-surface-high'
                )}
              >
                {isSelected && (
                  <motion.span
                    layoutId="gallery-cat-pill"
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 32 }
                    }
                    className="absolute inset-0 rounded-full bg-primary shadow-xs"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5">
                  {isSelected && (
                    <span className="h-1.5 w-1.5 rounded-full bg-tertiary-gold" aria-hidden="true" />
                  )}
                  {f.label}
                </span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      {loading ? (
        <div className="floating-card h-[340px] sm:h-[440px] flex items-center justify-center animate-pulse bg-surface-high/60">
          <span className="text-xs font-semibold text-muted">Loading gallery…</span>
        </div>
      ) : filtered.length === 0 ? (
        <div className="floating-card p-10 text-center">
          <Images size={30} className="mx-auto mb-2 text-muted" aria-hidden="true" />
          <p className="font-semibold text-primary">No gallery photos in this category yet.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Interactive 3D Touch-Swipe Coverflow */}
          <CoverflowGallery
            items={filtered}
            activeIndex={safeSliderIndex}
            onChangeIndex={setSliderIndex}
            onOpenLightbox={setLightboxIndex}
            categoryLabels={CATEGORY_LABELS}
          />

          {/* Quick-Select Thumbnail Strip */}
          <div className="flex gap-2.5 overflow-x-auto pb-2 touch-pan-x">
            {filtered.map((item, idx) => {
              const active = idx === safeSliderIndex;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSliderIndex(idx)}
                  aria-label={`Select ${item.title}`}
                  className={cn(
                    'relative h-16 w-24 shrink-0 overflow-hidden rounded-xl border-2 transition-[border-color,opacity,transform]',
                    active
                      ? 'border-secondary scale-[1.03] opacity-100 shadow-sm'
                      : 'border-outline-variant opacity-70 hover:opacity-100'
                  )}
                >
                  <img
                    src={item.image_url}
                    alt=""
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox with Touch Swipe + Prev/Next */}
      <Modal
        open={Boolean(lightboxItem)}
        onClose={() => setLightboxIndex(null)}
        title={lightboxItem?.title || 'Photo Preview'}
        maxWidthClass="max-w-5xl"
      >
        {lightboxItem && lightboxIndex != null && (
          <div className="space-y-3">
            <div
              onPointerDown={(e) => {
                if ((e.target as HTMLElement).closest('button')) return;
                swipeStartX.current = e.clientX;
              }}
              onPointerUp={(e) => {
                if (swipeStartX.current == null || filtered.length <= 1) return;
                const dx = e.clientX - swipeStartX.current;
                swipeStartX.current = null;
                if (Math.abs(dx) > 40) {
                  setLightboxIndex(
                    dx < 0
                      ? (lightboxIndex + 1) % filtered.length
                      : (lightboxIndex - 1 + filtered.length) % filtered.length
                  );
                }
              }}
              onPointerCancel={() => {
                swipeStartX.current = null;
              }}
              className="relative flex items-center justify-center overflow-hidden rounded-2xl border border-outline-variant bg-surface p-2 sm:p-4 touch-pan-y select-none"
            >
              <img
                src={lightboxItem.image_url}
                alt={lightboxItem.title}
                draggable={false}
                className="max-h-[72dvh] w-auto max-w-full rounded-xl object-contain"
              />
              {filtered.length > 1 && (
                <>
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() =>
                      setLightboxIndex((lightboxIndex - 1 + filtered.length) % filtered.length)
                    }
                    aria-label="Previous photo"
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-white/92 p-2.5 text-primary shadow-lg hover:bg-white"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => setLightboxIndex((lightboxIndex + 1) % filtered.length)}
                    aria-label="Next photo"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-white/92 p-2.5 text-primary shadow-lg hover:bg-white"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted px-1">
              <span>{lightboxItem.caption || CATEGORY_LABELS[lightboxItem.category]}</span>
              {filtered.length > 1 && (
                <span className="font-semibold text-primary tabular-nums-ui">
                  {String(lightboxIndex + 1).padStart(2, '0')} /{' '}
                  {String(filtered.length).padStart(2, '0')}
                </span>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
