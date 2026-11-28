import { AnalyticsSkeleton } from '@/components/ui/PageSkeleton';
import { Skeleton } from '@/components/ui/skeleton';

export default function AnalyticsLoading() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-3 w-72" />
      </div>
      <AnalyticsSkeleton />
    </div>
  );
}
