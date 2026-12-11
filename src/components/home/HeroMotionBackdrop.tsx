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
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <AnimatePresence mode="sync" initial={false}>
        <motion.img
          key={`${activeScene.url}-${safeIdx}`}
          src={activeScene.url}
          alt=""
          width={1600}
          height={900}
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
          className="absolute inset-0 h-full w-full object-cover object-center will-change-transform"
        />
      </AnimatePresence>

      {/* Directional contrast scrim for crisp readability */}
      <div className="absolute inset-0 bg-gradient-to-b from-primary/88 via-primary/72 to-primary/92 lg:bg-gradient-to-r lg:from-primary/94 lg:via-primary/76 lg:to-primary/30" />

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
