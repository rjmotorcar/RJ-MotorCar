import { useMemo } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  Car,
  Compass,
  Home,
  Images,
  Info,
  LayoutDashboard,
  LogIn,
  MapPin,
  Tag,
  UtensilsCrossed,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSiteSettings } from '@/context/SiteSettingsContext';
import { AnimatedOutlet } from '@/components/motion/AnimatedOutlet';
import {
  FloatingMobileNav,
  type MobileNavItem,
} from '@/components/navigation/FloatingMobileNav';
import { NotificationBell } from '@/components/navigation/NotificationBell';
import { cn } from '@/lib/utils';

export function PublicLayout() {
  const { user, role } = useAuth();
  const { settings } = useSiteSettings();
  const sec = settings.public_sections;

  const navLinks = useMemo(() => {
    const items: { to: string; label: string; icon: typeof Home; end?: boolean }[] = [
      { to: '/', label: 'Home', icon: Home, end: true },
    ];
    if (sec.vehicles) items.push({ to: '/vehicles', label: 'Vehicles', icon: Car });
    if (sec.tours) items.push({ to: '/tours', label: 'Tours', icon: Compass });
    if (sec.gallery) items.push({ to: '/gallery', label: 'Gallery', icon: Images });
    if (sec.spots) items.push({ to: '/spots', label: 'Spots', icon: MapPin });
    if (sec.foods) items.push({ to: '/foods', label: 'Foods', icon: UtensilsCrossed });
    if (sec.deals || sec.news) items.push({ to: '/deals', label: 'Deals', icon: Tag });
    items.push({ to: '/about', label: 'About Us', icon: Info });
    return items;
  }, [sec]);

  const portalPath =
    role && role !== 'client' ? '/admin' : user ? '/account' : '/login';
  const portalLabel =
    role && role !== 'client' ? 'Operations' : user ? 'My Account' : 'Sign In';

  const mobileNavItems = useMemo<MobileNavItem[]>(() => {
    const base: MobileNavItem[] = navLinks.map((item) => ({
      to: item.to,
      label: item.label,
      icon: item.icon,
      end: item.end,
    }));
    base.push({
      to: portalPath,
      label: user ? 'Account' : 'Sign In',
      icon: user ? LayoutDashboard : LogIn,
    });
    return base;
  }, [navLinks, portalPath, user]);

  return (
    <div className="min-h-screen flex flex-col overflow-x-clip bg-transparent text-on-surface">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-tertiary-gold focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-primary focus:shadow-lg"
      >
        Skip to content
      </a>

      <header className="public-header-surface sticky top-0 z-30">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2.5 px-3.5 sm:gap-4 sm:px-6">
          <Link
            to="/"
            className="flex min-w-0 items-center gap-2.5 sm:gap-3 rounded-xl py-1 focus-visible:outline-tertiary-gold"
          >
            <img
              src="/images/official-logo.jpg"
              alt=""
              width={40}
              height={40}
              className="h-9 w-9 sm:h-10 sm:w-10 shrink-0 rounded-full object-cover border border-white/30 shadow-sm"
            />
            <div className="min-w-0">
              <p className="truncate text-sm sm:text-base font-bold leading-tight text-white">
                {settings.business_name}
              </p>
              <p className="truncate text-[11px] font-medium text-white/75">
                {settings.tagline}
              </p>
            </div>
          </Link>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'rounded-full px-3.5 py-2 text-sm font-semibold transition-colors whitespace-nowrap focus-visible:outline-tertiary-gold',
                    isActive
                      ? 'bg-secondary text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_4px_12px_rgba(13,148,136,0.4)]'
                      : 'text-white/80 hover:bg-white/12 hover:text-white'
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className={cn('flex shrink-0 items-center gap-2', !user && 'hidden lg:flex')}>
            {user && (
              <NotificationBell className="border-white/25 bg-white/12 text-white hover:border-white/45 hover:bg-white/20" />
            )}
            <Link
              to={portalPath}
              className="floating-control hidden lg:inline-flex h-10 items-center gap-2 rounded-full border border-white/20 bg-secondary px-4 text-sm font-semibold text-white hover:bg-secondary/90 whitespace-nowrap focus-visible:outline-tertiary-gold"
            >
              {user ? (
                <LayoutDashboard size={16} aria-hidden="true" />
              ) : (
                <LogIn size={16} aria-hidden="true" />
              )}
              <span>{portalLabel}</span>
            </Link>
          </div>
        </div>
      </header>

      <main id="main-content" className="flex-1 pb-16 lg:pb-12">
        <AnimatedOutlet>
          <Outlet />
        </AnimatedOutlet>
      </main>

      <footer className="border-t border-outline-variant bg-surface-low pb-28 pt-10 lg:pb-10">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 sm:grid-cols-2 lg:grid-cols-4 sm:px-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <img
                src="/images/official-logo.jpg"
                alt=""
                width={36}
                height={36}
                className="h-9 w-9 rounded-full object-cover border border-outline-variant"
              />
              <span className="font-bold text-primary">{settings.business_name}</span>
            </div>
            <p className="text-xs text-muted">{settings.address}</p>
          </div>

          <div className="space-y-1.5 text-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Explore</p>
            <div className="flex flex-wrap gap-x-4 gap-y-1.5">
              {navLinks.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className="text-primary hover:text-secondary transition-colors"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </div>

          <div className="space-y-1.5 text-sm">
            <p className="text-xs font-bold uppercase tracking-wider text-muted">Bookings</p>
            <p className="font-semibold text-primary tabular-nums-ui">
              <a href={`tel:${settings.primary_phone}`} className="hover:text-secondary">
                {settings.primary_phone}
              </a>
              {' · '}
              <a href={`tel:${settings.secondary_phone}`} className="hover:text-secondary">
                {settings.secondary_phone}
              </a>
            </p>
            <p className="text-xs text-muted truncate">
              <a href={`mailto:${settings.contact_email}`} className="hover:text-secondary">
                {settings.contact_email}
              </a>
            </p>
          </div>

          <div className="flex flex-col items-start gap-2 sm:items-end justify-between">
            <div className="flex flex-wrap gap-3 text-xs font-semibold text-primary">
              {settings.facebook_url && (
                <a
                  href={settings.facebook_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-secondary transition-colors"
                >
                  Facebook
                </a>
              )}
              {settings.about_info.instagram_url && (
                <a
                  href={settings.about_info.instagram_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-secondary transition-colors"
                >
                  Instagram
                </a>
              )}
              {settings.about_info.tiktok_url && (
                <a
                  href={settings.about_info.tiktok_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-secondary transition-colors"
                >
                  TikTok
                </a>
              )}
            </div>
            <p className="text-xs font-medium text-muted">
              Tubigon · Calape · Tagbilaran · Panglao
            </p>
            <p className="text-xs text-muted">
              &copy; {new Date().getFullYear()} {settings.business_name}
            </p>
          </div>
        </div>
      </footer>

      <FloatingMobileNav items={mobileNavItems} />
    </div>
  );
}
