import { Link } from 'react-router-dom';
import { Bell } from 'lucide-react';
import { useNotifications } from '@/context/NotificationContext';
import { cn } from '@/lib/utils';

export function NotificationBell({ className }: { className?: string }) {
  const { unreadCount } = useNotifications();

  return (
    <Link
      to="/notifications"
      aria-label={unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'}
      className={cn(
        'floating-control relative inline-flex h-11 w-11 items-center justify-center rounded-full border border-outline-variant bg-surface-low text-primary hover:border-secondary',
        className
      )}
    >
      <Bell size={20} strokeWidth={2} aria-hidden="true" />
      {unreadCount > 0 && (
        <span className="absolute -top-1 -right-1 inline-flex min-w-5 h-5 items-center justify-center rounded-full bg-secondary px-1 text-[11px] font-bold text-white tabular-nums-ui shadow-sm">
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </Link>
  );
}
