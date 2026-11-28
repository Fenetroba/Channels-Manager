import { NotificationsSkeleton } from '@/components/ui/PageSkeleton';
import { Skeleton } from '@/components/ui/skeleton';

export default function NotificationsLoading() {
  return (
    <div className="space-y-5">
      <div className="space-y-1">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="h-3 w-56" />
      </div>
      <NotificationsSkeleton />
    </div>
  );
}
