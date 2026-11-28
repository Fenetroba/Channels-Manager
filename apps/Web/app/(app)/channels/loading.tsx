import { ChannelGridSkeleton } from '@/components/ui/PageSkeleton';
import { Skeleton } from '@/components/ui/skeleton';

export default function ChannelsLoading() {
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <Skeleton className="h-6 w-28" />
          <Skeleton className="h-3 w-20" />
        </div>
        <Skeleton className="h-9 w-32 rounded-md" />
      </div>
      <ChannelGridSkeleton />
    </div>
  );
}
