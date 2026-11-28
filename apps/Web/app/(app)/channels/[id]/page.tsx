import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Channel — Channel Manager' };

export default async function ChannelDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <div className="space-y-6">
      <h2 className="text-xl font-semibold">Channel detail</h2>
      <p className="text-sm text-muted-foreground">
        Detail view for <code>{id}</code> coming in Phase 1.
      </p>
    </div>
  );
}
