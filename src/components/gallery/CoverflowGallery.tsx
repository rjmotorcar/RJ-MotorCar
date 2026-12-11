import { useCallback, useEffect, useRef, useState } from 'react';
import {
  animate,
  AnimatePresence,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from 'framer-motion';
import { ChevronLeft, ChevronRight, Expand } from 'lucide-react';

export interface CoverflowSlide {
  id: string;
  title: string;
  category: string;
  image_url: string;
  caption?: string | null;
}

const DEFAULT_RATIO = 4 / 3;
const MIN_RATIO = 0.55;
const MAX_RATIO = 2.1;
const DRAG_THRESHOLD_PX = 8;

interface CoverflowGalleryProps {
  items: CoverflowSlide[];
  activeIndex: number;
  onChangeIndex: (index: number) => void;
  onOpenLightbox: (index: number) => void;
  categoryLabels?: Record<string, string>;
  compact?: boolean;
  enableGlobalKeyboard?: boolean;
}

function fitAspectDimensions(ratio: number | undefined, stageWidth: number, stageHeight: number) {
  const safeRatio = Math.min(MAX_RATIO, Math.max(MIN_RATIO, ratio || DEFAULT_RATIO));
  const isCompact = stageWidth < 640;
  const maxW = Math.max(200, Math.round(stageWidth * (isCompact ? 0.74 : 0.56)));
  const maxH = Math.max(210, Math.round(stageHeight * (isCompact ? 0.78 : 0.82)));

  let width = maxH * safeRatio;
  let height = maxH;
  if (width > maxW) {
    width = maxW;
    height = maxW / safeRatio;
  }

  return { width: Math.round(width), height: Math.round(height) };
}

function getCardPose(d: number, stageWidth: number) {
  const ad = Math.abs(d);
  const sign = d === 0 ? 0 : Math.sign(d);
  const isCompact = stageWidth < 640;
  const spacing = isCompact ? Math.min(138, stageWidth * 0.25) : Math.min(232, stageWidth * 0.225);
  const depth = isCompact ? 115 : 175;
  const maxAngle = isCompact ? 26 : 32;

  const near = Math.min(ad, 1);
  const tail = Math.max(0, ad - 1);
  const x = sign * (spacing * near + tail * spacing * 0.58);
  const z = -depth * (near + tail * 0.92);
  const rotateY = -sign * Math.min(ad, 1.35) * maxAngle;
  const scale = Math.max(0.54, 1 - near * 0.16 - tail * 0.12);
  const opacity = ad > 2.55 ? 0 : ad <= 1.2 ? 1 - ad * 0.08 : Math.max(0, 0.9 - (ad - 1.2) * 0.65);
  const dim = Math.min(0.42, ad * 0.16);
  const zIndex = Math.max(0, Math.round(100 - ad * 20));

  return { x, z, rotateY, scale, opacity, dim, zIndex, visible: ad <= 2.65 };
}

export function CoverflowGallery({
  items,
  activeIndex,
  onChangeIndex,
  onOpenLightbox,
  categoryLabels = {},
  compact = false,
  enableGlobalKeyboard = false,
}: CoverflowGalleryProps) {
  const shouldReduceMotion = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dimRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const animRef = useRef<ReturnType<typeof animate> | null>(null);
  const wheelLockRef = useRef(0);
  const dragRef = useRef({
    active: false,
    pointerId: -1,
    startX: 0,
    startY: 0,
    startProgress: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    moved: false,
  });
  const touchRef = useRef<{
    active: boolean;
    startX: number;
    startY: number;
    startProgress: number;
    lastX: number;
    lastTime: number;
    velocity: number;
    moved: boolean;
    lockedAxis: 'x' | 'y' | null;
  }>({
    active: false,
    startX: 0,
    startY: 0,
    startProgress: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    moved: false,
    lockedAxis: null,
  });

  const [stageSize, setStageSize] = useState({ width: 920, height: 420 });
  const [ratios, setRatios] = useState<Record<string, number>>({});
  const [isDragging, setIsDragging] = useState(false);

  const progress = useMotionValue(activeIndex);
  const stageWidthRef = useRef(stageSize.width);

  useEffect(() => {
    stageWidthRef.current = stageSize.width;
  }, [stageSize.width]);

  const renderDeck = useCallback(
    (p: number) => {
      const sw = stageWidthRef.current;
      items.forEach((_, idx) => {
        const card = cardRefs.current[idx];
        if (!card) return;
        const pose = getCardPose(idx - p, sw);
        card.style.transform = `translate3d(${pose.x.toFixed(1)}px, 0, ${pose.z.toFixed(1)}px) rotateY(${pose.rotateY.toFixed(2)}deg) scale(${pose.scale.toFixed(4)})`;
        card.style.opacity = pose.opacity.toFixed(3);
        card.style.zIndex = String(pose.zIndex);
        card.style.pointerEvents = pose.visible && pose.opacity > 0.05 ? 'auto' : 'none';
        card.style.visibility = pose.visible ? 'visible' : 'hidden';

        const dimLayer = dimRefs.current[idx];
        if (dimLayer) {
          dimLayer.style.opacity = pose.dim.toFixed(3);
        }
      });
    },
    [items]
  );

  useMotionValueEvent(progress, 'change', renderDeck);

  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      if (!rect.width) return;
      const width = Math.round(rect.width);
      const height = compact
        ? width < 480
          ? 248
          : width < 640
            ? 288
            : 340
        : width < 640
          ? 300
          : width < 1024
            ? 390
            : 440;
      setStageSize({ width, height });
    };
    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [compact]);

  useEffect(() => {
    animRef.current?.stop();
    if (shouldReduceMotion) {
      progress.set(activeIndex);
      renderDeck(activeIndex);
      return undefined;
    }
    animRef.current = animate(progress, activeIndex, {
      type: 'spring',
      stiffness: 260,
      damping: 29,
      mass: 0.9,
    });
    return () => animRef.current?.stop();
  }, [activeIndex, progress, renderDeck, shouldReduceMotion]);

  useEffect(() => {
    renderDeck(progress.get());
  }, [items, stageSize, ratios, renderDeck, progress]);

  const clampIndex = useCallback(
    (idx: number) => Math.max(0, Math.min(items.length - 1, idx)),
    [items.length]
  );

  const stepBy = useCallback(
    (delta: number) => {
      if (items.length <= 1) return;
      onChangeIndex((activeIndex + delta + items.length) % items.length);
    },
    [activeIndex, items.length, onChangeIndex]
  );

  useEffect(() => {
    if (!enableGlobalKeyboard || items.length <= 1) return undefined;
    const onDocKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLElement &&
        ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)
      ) {
        return;
      }
      if (document.querySelector('[role="dialog"]')) return;
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepBy(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepBy(-1);
      }
    };
    document.addEventListener('keydown', onDocKeyDown);
    return () => document.removeEventListener('keydown', onDocKeyDown);
  }, [enableGlobalKeyboard, items.length, stepBy]);

  function snapToSwipeEnd(dx: number, velocity: number) {
    const dragScale = stageSize.width < 640 ? 145 : 220;
    const projected = progress.get() - (velocity * 110) / dragScale;
    let nextIndex = clampIndex(Math.round(projected));
    if (nextIndex === activeIndex && Math.abs(dx) >= 32) {
      nextIndex = clampIndex(activeIndex + (dx < 0 ? 1 : -1));
    }
    if (nextIndex === activeIndex) {
      if (shouldReduceMotion) {
        progress.set(activeIndex);
      } else {
        animRef.current = animate(progress, activeIndex, {
          type: 'spring',
          stiffness: 280,
          damping: 30,
        });
      }
    } else {
      onChangeIndex(nextIndex);
    }
  }

  function handleImageLoad(id: string, e: React.SyntheticEvent<HTMLImageElement>) {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (!naturalWidth || !naturalHeight) return;
    const nextRatio = naturalWidth / naturalHeight;
    setRatios((prev) =>
      prev[id] && Math.abs(prev[id] - nextRatio) < 0.01 ? prev : { ...prev, [id]: nextRatio }
    );
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.pointerType === 'touch') return;
    if (items.length <= 1 || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if ((e.target as HTMLElement).closest('[data-nav-arrow="true"]')) return;
    animRef.current?.stop();
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startProgress: progress.get(),
      lastX: e.clientX,
      lastTime: performance.now(),
      velocity: 0,
      moved: false,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (!drag.moved) {
      if (Math.abs(dy) > DRAG_THRESHOLD_PX && Math.abs(dy) > Math.abs(dx)) {
        drag.active = false;
        return;
      }
      if (Math.abs(dx) < DRAG_THRESHOLD_PX || Math.abs(dx) < Math.abs(dy)) return;
      drag.moved = true;
      setIsDragging(true);
      try {
        e.currentTarget.setPointerCapture?.(e.pointerId);
      } catch {
        // Synthetic or touch environments may disallow capture mid-gesture.
      }
    }

    const now = performance.now();
    const dt = Math.max(8, now - drag.lastTime);
    const stepDelta = e.clientX - drag.lastX;
    drag.velocity = stepDelta / dt;
    drag.lastX = e.clientX;
    drag.lastTime = now;

    const dragScale = stageSize.width < 640 ? 145 : 220;
    const raw = drag.startProgress - dx / dragScale;
    const max = Math.max(0, items.length - 1);
    const bounded =
      raw < 0 ? raw * 0.28 : raw > max ? max + (raw - max) * 0.28 : raw;
    progress.set(bounded);
  }

  function finishDrag(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    drag.active = false;
    setIsDragging(false);
    try {
      if (e.currentTarget.hasPointerCapture?.(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Safe no-op if pointer capture was not active.
    }

    if (!drag.moved) return;
    snapToSwipeEnd(e.clientX - drag.startX, drag.velocity);
  }

  function handleTouchStart(e: React.TouchEvent<HTMLDivElement>) {
    if (items.length <= 1 || e.touches.length !== 1) return;
    if ((e.target as HTMLElement).closest('[data-nav-arrow="true"]')) return;
    const t = e.touches[0];
    dragRef.current.moved = false;
    touchRef.current = {
      active: true,
      startX: t.clientX,
      startY: t.clientY,
      startProgress: progress.get(),
      lastX: t.clientX,
      lastTime: performance.now(),
      velocity: 0,
      moved: false,
      lockedAxis: null,
    };
  }

  function handleTouchMove(e: React.TouchEvent<HTMLDivElement>) {
    const touch = touchRef.current;
    if (!touch.active || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - touch.startX;
    const dy = t.clientY - touch.startY;

    if (!touch.lockedAxis) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        touch.lockedAxis = 'y';
        touch.active = false;
        return;
      }
      touch.lockedAxis = 'x';
      touch.moved = true;
      dragRef.current.moved = true;
      animRef.current?.stop();
      setIsDragging(true);
    }

    if (touch.lockedAxis !== 'x') return;

    const now = performance.now();
    const dt = Math.max(8, now - touch.lastTime);
    touch.velocity = (t.clientX - touch.lastX) / dt;
    touch.lastX = t.clientX;
    touch.lastTime = now;

    const dragScale = stageSize.width < 640 ? 145 : 220;
    const raw = touch.startProgress - dx / dragScale;
    const max = Math.max(0, items.length - 1);
    const bounded =
      raw < 0 ? raw * 0.28 : raw > max ? max + (raw - max) * 0.28 : raw;
    progress.set(bounded);
  }

  function handleTouchEnd() {
    const touch = touchRef.current;
    if (!touch.active && !touch.moved) return;
    touch.active = false;
    setIsDragging(false);
    if (!touch.moved || touch.lockedAxis !== 'x') return;
    snapToSwipeEnd(touch.lastX - touch.startX, touch.velocity);
  }

  function handleWheel(e: React.WheelEvent<HTMLDivElement>) {
    if (items.length <= 1) return;
    const dominantX = Math.abs(e.deltaX) > Math.abs(e.deltaY);
    if (!dominantX && !e.shiftKey) return;
    const delta = dominantX ? e.deltaX : e.deltaY;
    if (Math.abs(delta) < 12) return;
    e.preventDefault();
    const now = performance.now();
    if (now - wheelLockRef.current < 260) return;
    wheelLockRef.current = now;
    stepBy(delta > 0 ? 1 : -1);
  }

  function handleStageKeyDown(e: React.KeyboardEvent<HTMLElement>) {
    if (!items.length) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepBy(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepBy(-1);
    } else if (e.key === 'Home') {
      e.preventDefault();
      onChangeIndex(0);
    } else if (e.key === 'End') {
      e.preventDefault();
      onChangeIndex(items.length - 1);
    }
  }

  const currentItem = items[activeIndex] || items[0];
  const currentCategory = currentItem
    ? categoryLabels[currentItem.category] || currentItem.category.replace('_', ' ')
    : 'Gallery';

  return (
    <section
      aria-label="Interactive 3D photo gallery"
      aria-roledescription="carousel"
      onKeyDown={handleStageKeyDown}
      className="floating-card relative overflow-hidden bg-surface-low"
    >
      {/* 3D Perspective Stage Wrapper */}
      <div className="relative">
        <div
          ref={stageRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
          onWheel={handleWheel}
          style={{ height: `${stageSize.height}px`, perspective: '1800px' }}
          className={`relative w-full overflow-hidden select-none touch-pan-y ${
            isDragging ? 'cursor-grabbing' : items.length > 1 ? 'cursor-grab' : ''
          }`}
        >
        {/* Subtle coastal stage atmosphere */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 62% 72% at 50% 48%, rgba(13, 148, 136, 0.14), rgba(246, 248, 250, 0) 75%)',
          }}
        />

        {/* Slide Deck */}
        <div className="relative h-full w-full" style={{ transformStyle: 'preserve-3d' }}>
          {items.map((item, idx) => {
            const isHero = idx === activeIndex;
            const { width, height } = fitAspectDimensions(
              ratios[item.id],
              stageSize.width,
              stageSize.height
            );
            const orderBadge = String(idx + 1).padStart(2, '0');
            const shouldEager = Math.abs(idx - activeIndex) <= 2;

            return (
              <div
                key={item.id}
                ref={(el) => {
                  cardRefs.current[idx] = el;
                }}
                style={{
                  position: 'absolute',
                  left: '50%',
                  top: '50%',
                  width: `${width}px`,
                  height: `${height}px`,
                  marginLeft: `${-Math.round(width / 2)}px`,
                  marginTop: `${-Math.round(height / 2)}px`,
                  transformStyle: 'preserve-3d',
                  willChange: 'transform, opacity',
                }}
              >
                <button
                  type="button"
                  tabIndex={isHero ? 0 : -1}
                  onClick={() => {
                    if (dragRef.current.moved) return;
                    if (isHero) onOpenLightbox(idx);
                    else onChangeIndex(idx);
                  }}
                  aria-label={
                    isHero
                      ? `Open full view of ${item.title}`
                      : `Focus ${item.title}`
                  }
                  className={`group relative block h-full w-full overflow-hidden rounded-2xl border bg-surface-high transition-[border-color,box-shadow] duration-300 ${
                    isHero
                      ? 'border-secondary/60 shadow-[0_28px_56px_-14px_rgba(15,41,66,0.34)] cursor-zoom-in'
                      : 'border-outline-variant shadow-[0_16px_34px_-14px_rgba(15,41,66,0.18)] cursor-pointer'
                  }`}
                >
                  <img
                    src={item.image_url}
                    alt={item.title}
                    loading={shouldEager ? 'eager' : 'lazy'}
                    draggable={false}
                    onLoad={(e) => handleImageLoad(item.id, e)}
                    className="block h-full w-full select-none object-cover pointer-events-none"
                  />

                  <span
                    aria-hidden="true"
                    className={`absolute top-2.5 left-2.5 rounded-md border px-2 py-0.5 text-[10px] font-bold tabular-nums-ui backdrop-blur-sm ${
                      isHero
                        ? 'border-tertiary-gold bg-primary text-white'
                        : 'border-white/60 bg-white/85 text-primary'
                    }`}
                  >
                    {orderBadge}
                  </span>

                  {isHero && (
                    <span
                      aria-hidden="true"
                      className="absolute top-2.5 right-2.5 rounded-lg border border-outline-variant bg-white/90 p-1.5 text-primary opacity-0 shadow-xs transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
                    >
                      <Expand className="h-3.5 w-3.5" strokeWidth={1.8} />
                    </span>
                  )}

                  <span
                    ref={(el) => {
                      dimRefs.current[idx] = el;
                    }}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-primary/25"
                    style={{ opacity: 0 }}
                  />
                </button>
              </div>
            );
          })}
        </div>

        </div>

        {items.length > 1 && (
          <>
            <button
              type="button"
              data-nav-arrow="true"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => stepBy(-1)}
              aria-label="Previous photo"
              className="flex items-center justify-center absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-30 h-9 w-9 sm:h-11 sm:w-11 rounded-full border border-outline-variant bg-white/92 text-primary shadow-md backdrop-blur-md transition-[background-color,transform] hover:bg-white active:scale-95"
            >
              <ChevronLeft className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
            <button
              type="button"
              data-nav-arrow="true"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={() => stepBy(1)}
              aria-label="Next photo"
              className="flex items-center justify-center absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-30 h-9 w-9 sm:h-11 sm:w-11 rounded-full border border-outline-variant bg-white/92 text-primary shadow-md backdrop-blur-md transition-[background-color,transform] hover:bg-white active:scale-95"
            >
              <ChevronRight className="h-4 w-4 sm:h-5 sm:w-5" />
            </button>
          </>
        )}
      </div>

      {/* Compact Stage Footer */}
      <div className="flex flex-col justify-between gap-3 border-t border-outline-variant bg-surface-low/95 px-4 py-3.5 sm:flex-row sm:items-center sm:px-6">
        <div className="min-w-0 flex-1" aria-live="polite">
          <AnimatePresence mode="wait" initial={false}>
            {currentItem && (
              <motion.div
                key={currentItem.id}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={shouldReduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
                transition={{ duration: shouldReduceMotion ? 0 : 0.18, ease: 'easeOut' }}
                className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5"
              >
                <span className="shrink-0 text-[11px] font-bold uppercase tracking-wider text-secondary">
                  {currentCategory}
                </span>
                <span className="max-w-xs truncate text-sm font-bold text-primary">
                  {currentItem.title}
                </span>
                {currentItem.caption && (
                  <span className="max-w-md truncate text-xs text-muted">
                    {currentItem.caption}
                  </span>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
          {items.length > 1 && (
            <div className="flex flex-wrap items-center gap-0.5" role="tablist" aria-label="Select photo">
              {items.map((item, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-label={`Photo ${idx + 1}: ${item.title}`}
                    onClick={() => onChangeIndex(idx)}
                    className="inline-flex min-h-8 items-center justify-center rounded-full px-1 py-2"
                  >
                    <span
                      className={`block h-1.5 rounded-full transition-[width,background-color] duration-200 ${
                        isSelected ? 'w-6 bg-secondary' : 'w-1.5 bg-outline hover:bg-muted'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          )}

          <div className="flex items-center gap-1.5">
            {items.length > 1 && stageSize.width < 480 && (
              <>
                <button
                  type="button"
                  onClick={() => stepBy(-1)}
                  aria-label="Previous photo"
                  className="inline-flex min-h-9 items-center justify-center rounded-lg bg-surface-high px-2.5 py-1 text-primary"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => stepBy(1)}
                  aria-label="Next photo"
                  className="inline-flex min-h-9 items-center justify-center rounded-lg bg-surface-high px-2.5 py-1 text-primary"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => onOpenLightbox(activeIndex)}
              aria-label="Expand photo"
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-surface-high px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-primary-container transition-colors"
            >
              <Expand className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="tabular-nums-ui">
                {String(activeIndex + 1).padStart(2, '0')} / {String(items.length).padStart(2, '0')}
              </span>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
