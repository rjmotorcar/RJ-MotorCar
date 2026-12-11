import { useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { useNotifications } from '@/context/NotificationContext';
import { formatManilaDateTime } from '@/lib/dates';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/utils';

export default function NotificationsPage() {
  const { notifications, unreadCount, loading, markRead, markAllRead } = useNotifications();
  const [onlyUnread, setOnlyUnread] = useState(false);

  const visible = onlyUnread ? notifications.filter((n) => !n.is_read) : notifications;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-primary">
            Notifications
          </h1>
          <p className="text-sm text-muted">
            Real-time updates when bookings are availed, confirmed, or updated.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setOnlyUnread((v) => !v)}
            className={cn(
              'h-10 rounded-full px-4 text-xs font-semibold transition-colors',
              onlyUnread
                ? 'bg-primary text-white'
                : 'border border-outline-variant bg-surface-low text-primary hover:bg-surface-high'
            )}
          >
            Unread ({unreadCount})
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void markAllRead()}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-secondary px-4 text-xs font-semibold text-white"
            >
              <CheckCheck size={14} aria-hidden="true" />
              <span>Mark all read</span>
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((n) => (
            <div key={n} className="floating-card h-20 animate-pulse bg-surface-high/60" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <div className="floating-card p-8 text-center space-y-2">
          <Bell size={28} className="mx-auto text-muted" aria-hidden="true" />
          <p className="font-semibold text-primary">
            {onlyUnread ? 'No unread notifications.' : 'No notifications yet.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {visible.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                if (!item.is_read) void markRead(item.id);
              }}
              className={cn(
                'floating-card flex w-full items-start justify-between gap-4 p-4 text-left transition-colors',
                !item.is_read && 'border-secondary/50 bg-secondary-container/20'
              )}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-primary">{item.title}</span>
                  <Badge tone={item.is_read ? 'neutral' : 'secondary'}>
                    {item.kind.replace('_', ' ')}
                  </Badge>
                </div>
                <p className="text-sm text-muted">{item.message}</p>
                <p className="text-[11px] text-muted tabular-nums-ui">
                  {formatManilaDateTime(item.created_at)}
                </p>
              </div>
              {!item.is_read && (
                <span
                  className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-secondary"
                  aria-label="Unread"
                />
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
