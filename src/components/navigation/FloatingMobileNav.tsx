import { useEffect, useRef } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogOut, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface MobileNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  end?: boolean;
  badgeCount?: number;
}

interface FloatingMobileNavProps {
  items: MobileNavItem[];
  onSignOut?: () => void;
  desktopBreakpoint?: 'md' | 'lg';
}

export function FloatingMobileNav({
  items,
  onSignOut,
  desktopBreakpoint = 'lg',
}: FloatingMobileNavProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const { pathname } = useLocation();

  useEffect(() => {
    const active = scrollerRef.current?.querySelector('[aria-current="page"]');
    active?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
  }, [pathname]);

  return (
    <nav
      aria-label="Mobile navigation"
      className={cn(
        'fixed inset-x-0 z-40 pointer-events-none',
        desktopBreakpoint === 'md' ? 'md:hidden' : 'lg:hidden'
      )}
      style={{
        bottom: 'calc(12px + env(safe-area-inset-bottom, 0px))',
        paddingLeft: 'max(12px, env(safe-area-inset-left, 0px))',
        paddingRight: 'max(12px, env(safe-area-inset-right, 0px))',
      }}
    >
      <div
        ref={scrollerRef}
        className="floating-mobile-nav floating-nav-scroll pointer-events-auto mx-auto flex max-w-xl items-stretch gap-1 overflow-x-auto overscroll-x-contain rounded-full p-1.5"
      >
        {items.map(({ to, label, icon: Icon, end, badgeCount }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              cn(
                'relative flex min-h-14 min-w-[66px] shrink-0 grow basis-16 flex-col items-center justify-center gap-1 rounded-full px-2.5 py-1.5 text-[11px] font-semibold transition-colors select-none',
                isActive ? 'text-white' : 'text-white/75 hover:text-white'
              )
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <motion.span
                    layoutId="mobile-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="absolute inset-0 rounded-full bg-secondary/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_4px_12px_rgba(13,148,136,0.45)]"
                    aria-hidden="true"
                  />
                )}
                <span className="relative z-10 inline-flex items-center justify-center">
                  <Icon size={20} strokeWidth={2} aria-hidden="true" />
                  {typeof badgeCount === 'number' && badgeCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 inline-flex min-w-4 h-4 items-center justify-center rounded-full bg-tertiary-gold px-1 text-[10px] font-bold text-primary">
                      {badgeCount > 9 ? '9+' : badgeCount}
                    </span>
                  )}
                </span>
                <span className="relative z-10 leading-none whitespace-nowrap">{label}</span>
              </>
            )}
          </NavLink>
        ))}

        {onSignOut && (
          <button
            type="button"
            onClick={onSignOut}
            className="relative flex min-h-14 min-w-[66px] shrink-0 flex-col items-center justify-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-semibold text-white/75 hover:text-white transition-colors"
          >
            <LogOut size={20} strokeWidth={2} aria-hidden="true" />
            <span className="leading-none whitespace-nowrap">Sign out</span>
          </button>
        )}
      </div>
    </nav>
  );
}
