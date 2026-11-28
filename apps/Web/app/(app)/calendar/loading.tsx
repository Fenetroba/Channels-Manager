import { CalendarSkeleton } from '@/components/ui/PageSkeleton';
import { Skeleton } from '@/components/ui/skeleton';

export default function CalendarLoading() {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-3 w-64" />
      </div>
      <CalendarSkeleton />
    </div>
  );
}
