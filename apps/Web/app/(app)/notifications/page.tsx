'use client';
import {
  useListNotificationsQuery,
  useMarkReadMutation,
  useMarkAllReadMutation,
} from '@/store/api/notificationsApi';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Bell, CheckCheck } from 'lucide-react';
import { toast } from 'sonner';

const TYPE_ICON: Record<string, string> = {
  reminder: '⏰',
  digest: '📮',
  inactivity: '😴',
  general: '🔔',
};

export default function NotificationsPage() {
  const { data, isLoading } = useListNotificationsQuery({ limit: 50 });
  const [markRead] = useMarkReadMutation();
  const [markAllRead] = useMarkAllReadMutation();

  const notifications = data?.data?.items ?? [];
  const unread = data?.data?.meta?.unread ?? 0;

  async function handleMarkRead(id: string) {
    try {
      await markRead(id).unwrap();
    } catch {
      toast.error('Failed to mark read');
    }
  }

  async function handleMarkAll() {
    try {
      await markAllRead().unwrap();
      toast.success('All marked read');
    } catch {
      toast.error('Failed');
    }
  }

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-semibold">Notifications</h2>
          {unread > 0 && <Badge>{unread} unread</Badge>}
        </div>
        <Button variant="outline" onClick={handleMarkAll} disabled={unread === 0}>
          <CheckCheck size={16} className="mr-1" /> Mark all read
        </Button>
      </div>

      {isLoading && <p className="text-sm text-muted-foreground">Loading…</p>}

      {!isLoading && notifications.length === 0 && (
        <div className="rounded-lg border border-dashed p-12 text-center">
          <Bell size={32} className="mx-auto text-muted-foreground" />
          <p className="mt-3 text-sm text-muted-foreground">No notifications yet.</p>
        </div>
      )}

      <div className="space-y-2">
        {notifications.map((n) => (
          <div
            key={n._id}
            className={`flex items-start gap-3 rounded-lg border p-4 transition-opacity ${
              n.read ? 'opacity-60' : 'bg-accent/30'
            }`}
          >
            <span className="mt-0.5 text-lg leading-none">
              {TYPE_ICON[n.type] ?? '🔔'}
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium">{n.title}</p>
              <p className="text-sm text-muted-foreground whitespace-pre-line">
                {n.body}
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                {new Date(n.createdAt).toLocaleString()}
              </p>
            </div>
            {!n.read && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => handleMarkRead(n._id)}
              >
                Mark read
              </Button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
