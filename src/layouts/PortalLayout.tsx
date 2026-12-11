import { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Bell,
  CalendarCheck,
  Car,
  ChevronLeft,
  ChevronRight,
  Compass,
  FilePlus2,
  Globe,
  Images,
  LayoutDashboard,
  LogOut,
  MapPin,
  Newspaper,
  Settings,
  User,
  Users,
  Wallet,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useNotifications } from '@/context/NotificationContext';
import { useSiteSettings } from '@/context/SiteSettingsContext';
import { AnimatedOutlet } from '@/components/motion/AnimatedOutlet';
import {
  FloatingMobileNav,
  type MobileNavItem,
} from '@/components/navigation/FloatingMobileNav';
import { NotificationBell } from '@/components/navigation/NotificationBell';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

interface PortalLayoutProps {
  mode: 'client' | 'admin';
}

export function PortalLayout({ mode }: PortalLayoutProps) {
  const { profile, role, signOut } = useAuth();
  const { unreadCount } = useNotifications();
  const { settings } = useSiteSettings();
  const [collapsed, setCollapsed] = useState(true);
  const navigate = useNavigate();

  const navItems = useMemo<MobileNavItem[]>(() => {
    if (mode === 'client') {
      return [
        { to: '/account', label: 'Overview', icon: LayoutDashboard, end: true },
        { to: '/book', label: 'Book', icon: FilePlus2 },
        { to: '/my-bookings', label: 'Bookings', icon: CalendarCheck },
        { to: '/notifications', label: 'Alerts', icon: Bell, badgeCount: unreadCount },
        { to: '/profile', label: 'Profile', icon: User },
        { to: '/', label: 'Site', icon: Globe },
      ];
    }

    const items: MobileNavItem[] = [
      { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
      { to: '/admin/bookings', label: 'Bookings', icon: CalendarCheck },
    ];

    if (role && ['staff', 'admin', 'owner', 'superadmin'].includes(role)) {
      items.push({ to: '/admin/walk-in', label: 'Walk-In', icon: FilePlus2 });
      items.push({ to: '/admin/gallery', label: 'Gallery', icon: Images });
      items.push({ to: '/admin/content', label: 'Spots/Food', icon: MapPin });
      items.push({ to: '/admin/promos-news', label: 'Deals/News', icon: Newspaper });
    }

    if (role && ['admin', 'owner', 'superadmin'].includes(role)) {
      items.push({ to: '/admin/vehicles', label: 'Fleet', icon: Car });
      items.push({ to: '/admin/tours', label: 'Tours', icon: Compass });
      items.push({ to: '/admin/finances', label: 'Finances', icon: Wallet });
    }

    if (role && ['owner', 'superadmin'].includes(role)) {
      items.push({ to: '/admin/users', label: 'Users', icon: Users });
    }

    if (role === 'superadmin') {
      items.push({ to: '/admin/settings', label: 'Settings', icon: Settings });
    }

    return items;
  }, [mode, role, unreadCount]);

  async function handleSignOut() {
    await signOut();
    navigate('/');
  }

  return (
    <div className="min-h-screen flex bg-transparent text-on-surface">
      <a
        href="#portal-main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-tertiary-gold focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-primary"
      >
        Skip to content
      </a>

      {/* Desktop M3 Sticky Navigation Rail (Icons-only by default, expandable) */}
      <aside
        className={cn(
          'hidden lg:flex lg:sticky lg:top-0 lg:h-dvh lg:self-start flex-col shrink-0 border-r border-outline-variant bg-surface-low transition-[width] duration-200',
          collapsed ? 'w-[78px]' : 'w-64'
        )}
      >
        <div
          className={cn(
            'flex h-16 shrink-0 items-center border-b border-outline-variant',
            collapsed ? 'justify-center px-2' : 'px-4'
          )}
        >
          <Link to="/" className="flex min-w-0 items-center gap-2.5" title={settings.business_name}>
            <img
              src="/images/official-logo.jpg"
              alt=""
              width={36}
              height={36}
              className="h-9 w-9 shrink-0 rounded-full object-cover border border-outline-variant"
            />
            {!collapsed && (
              <span className="truncate text-sm font-bold text-primary">
                {settings.business_name}
              </span>
            )}
          </Link>
        </div>

        <nav aria-label="Portal navigation" className="flex-1 space-y-1 overflow-y-auto p-3">
          <button
            type="button"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            title={collapsed ? 'Expand menu' : 'Collapse menu'}
            className={cn(
              'mb-2 flex w-full items-center gap-3 rounded-2xl border border-outline-variant/80 bg-surface px-3 py-2 text-xs font-bold text-muted hover:bg-surface-high hover:text-primary transition-colors',
              collapsed && 'justify-center px-2'
            )}
          >
            {collapsed ? (
              <ChevronRight size={18} strokeWidth={2.2} className="shrink-0" aria-hidden="true" />
            ) : (
              <>
                <ChevronLeft size={18} strokeWidth={2.2} className="shrink-0" aria-hidden="true" />
                <span className="truncate">Collapse Menu</span>
              </>
            )}
          </button>

          {navItems.map(({ to, label, icon: Icon, end, badgeCount }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              title={collapsed ? label : undefined}
              aria-label={label}
              className={({ isActive }) =>
                cn(
                  'relative flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold transition-colors',
                  isActive
                    ? 'bg-primary-container text-on-primary-container shadow-xs'
                    : 'text-muted hover:bg-surface-high hover:text-primary',
                  collapsed && 'justify-center px-2'
                )
              }
            >
              <span className="relative inline-flex shrink-0 items-center justify-center">
                <Icon size={20} strokeWidth={2} className="shrink-0" aria-hidden="true" />
                {collapsed && typeof badgeCount === 'number' && badgeCount > 0 && (
                  <span className="absolute -top-1.5 -right-2 inline-flex min-w-4 h-4 items-center justify-center rounded-full bg-secondary px-1 text-[10px] font-bold text-white">
                    {badgeCount > 9 ? '9+' : badgeCount}
                  </span>
                )}
              </span>
              {!collapsed && <span className="min-w-0 flex-1 truncate">{label}</span>}
              {!collapsed && typeof badgeCount === 'number' && badgeCount > 0 && (
                <Badge tone="secondary">{badgeCount}</Badge>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="shrink-0 border-t border-outline-variant p-3 space-y-1.5">
          <Link
            to="/"
            title={collapsed ? 'Public Website' : undefined}
            aria-label="Public Website"
            className={cn(
              'flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold text-muted hover:bg-surface-high hover:text-primary',
              collapsed && 'justify-center px-2'
            )}
          >
            <Globe size={18} aria-hidden="true" />
            {!collapsed && <span>Public Website</span>}
          </Link>
          <button
            type="button"
            onClick={() => void handleSignOut()}
            title={collapsed ? 'Sign out' : undefined}
            aria-label="Sign out"
            className={cn(
              'flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50',
              collapsed && 'justify-center px-2'
            )}
          >
            <LogOut size={18} aria-hidden="true" />
            {!collapsed && <span>Sign out</span>}
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-outline-variant bg-surface-low/90 px-4 sm:px-6 backdrop-blur-xl">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link to="/" className="lg:hidden shrink-0">
              <img
                src="/images/official-logo.jpg"
                alt={settings.business_name}
                width={36}
                height={36}
                className="h-9 w-9 rounded-full object-cover border border-outline-variant"
              />
            </Link>
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-primary">
                {profile?.full_name || 'Account'}
              </p>
              <div className="flex items-center gap-2">
                <Badge tone="primary">{role || 'client'}</Badge>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <NotificationBell />
            <Link
              to="/"
              className="hidden sm:inline-flex h-10 items-center gap-2 rounded-full border border-outline-variant bg-surface-low px-3.5 text-xs font-semibold text-primary hover:bg-surface-high"
            >
              <Globe size={15} aria-hidden="true" />
              <span>Public Site</span>
            </Link>
          </div>
        </header>

        <main id="portal-main" className="flex-1 p-4 sm:p-6 pb-28 lg:pb-10">
          <div className="mx-auto max-w-6xl">
            <AnimatedOutlet>
              <Outlet />
            </AnimatedOutlet>
          </div>
        </main>
      </div>

      <FloatingMobileNav items={navItems} onSignOut={() => void handleSignOut()} />
    </div>
  );
}
