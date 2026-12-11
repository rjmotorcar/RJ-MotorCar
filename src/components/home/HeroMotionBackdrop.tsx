import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

export interface HeroScene {
  url: string;
  label: string;
}

interface HeroMotionBackdropProps {
  scenes: HeroScene[];
  activeIndex: number;
}

export function HeroMotionBackdrop({ scenes, activeIndex }: HeroMotionBackdropProps) {
  const shouldReduceMotion = useReducedMotion();
  const safeIdx = scenes.length ? activeIndex % scenes.length : 0;
  const activeScene = scenes[safeIdx];

  if (!activeScene) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full overflow-hidden"
    >
      <AnimatePresence mode="sync" initial={false}>
        <motion.img
          key={`${activeScene.url}-${safeIdx}`}
          src={activeScene.url}
          alt=""
          fetchPriority={safeIdx === 0 ? 'high' : 'auto'}
          initial={
            shouldReduceMotion
              ? { opacity: 0 }
              : {
                  opacity: 0,
                  scale: 1.04,
                  x: safeIdx % 2 === 0 ? '-1.5%' : '1.5%',
                }
          }
          animate={
            shouldReduceMotion
              ? { opacity: 1 }
              : {
                  opacity: 1,
                  scale: 1.14,
                  x: safeIdx % 2 === 0 ? '1.5%' : '-1.5%',
                }
          }
          exit={{ opacity: 0 }}
          transition={
            shouldReduceMotion
              ? { duration: 0.4 }
              : {
                  opacity: { duration: 1.25, ease: 'easeInOut' },
                  scale: { duration: 7.5, ease: 'linear' },
                  x: { duration: 7.5, ease: 'linear' },
                }
          }
          style={{ width: '100%', height: '100%' }}
          className="absolute inset-0 h-full w-full min-h-full min-w-full object-cover object-center will-change-transform"
        />
      </AnimatePresence>

      {/* Directional contrast scrim for crisp readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-primary/85 via-primary/58 to-primary/88 md:bg-gradient-to-r md:from-primary/90 md:via-primary/68 md:to-primary/32" />

      {/* Subtle moving coastal light shimmer */}
      {!shouldReduceMotion && (
        <motion.div
          animate={{
            opacity: [0.22, 0.42, 0.22],
            scale: [1, 1.08, 1],
          }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-secondary/35 blur-3xl"
        />
      )}
    </div>
  );
}
