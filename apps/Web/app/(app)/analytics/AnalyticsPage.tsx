'use client';
'use client';

import { useState } from 'react';
import {
  useGetOverviewQuery,
  useGetChannelStatsQuery,
  useTriggerSyncMutation,
  type ChannelOverviewItem,
} from '@/store/api/analyticsApi';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { RefreshCw, Wifi, WifiOff, AlertTriangle, TrendingUp, MessageSquare, Users, Eye } from 'lucide-react';
import { toast } from 'sonner';

// ── Palette ───────────────────────────────────────────────────────────────────
const P = {
  tan:    '#D7AC8A',
  sand:   '#C89C7A',
  brown:  '#6C533F',
  mid:    '#6F5845',
  border: '#3a2e24',
  card:   '#1e1d1a',
  muted:  '#8a7060',
  white:  '#FFFFFF',
  bg:     '#161715',
} as const;

const RANGE_OPTIONS = [
  { value: '7d',  label: '7 days'  },
  { value: '30d', label: '30 days' },
  { value: '90d', label: '90 days' },
] as const;
type Range = '7d' | '30d' | '90d';

// ── Stat card ─────────────────────────────────────────────────────────────────
function StatCard({
  label,
  value,
  icon,
}: {
  label: string;
  value: string | number;
  icon?: React.ReactNode;
}) {
  return (
    <div
      style={{
        backgroundColor: P.card, border: `1px solid ${P.border}`,
        borderRadius: 12, padding: '20px 20px 16px',
        position: 'relative', overflow: 'hidden',
      }}
    >
      <span style={{
        position: 'absolute', top: 0, left: 0, width: 18, height: 18,
        borderTop: `1.5px solid ${P.tan}50`, borderLeft: `1.5px solid ${P.tan}50`,
        borderTopLeftRadius: 12,
      }} />
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
        {icon && <span style={{ color: P.muted }}>{icon}</span>}
        <p style={{ fontSize: 11, fontWeight: 500, color: P.muted, textTransform: 'uppercase', letterSpacing: '0.08em', margin: 0 }}>
          {label}
        </p>
      </div>
      <p style={{ fontSize: 30, fontWeight: 700, color: P.white, lineHeight: 1, margin: 0 }}>
        {typeof value === 'number' ? value.toLocaleString() : value}
      </p>
    </div>
  );
}

// ── Sync badge ────────────────────────────────────────────────────────────────
function SyncBadge({ status }: { status: string }) {
  const map: Record<string, { color: string; icon: React.ReactNode; label: string }> = {
    idle:    { color: P.muted,   icon: <Wifi size={12} />,        label: 'Idle'          },
    syncing: { color: '#f59e0b', icon: <RefreshCw size={12} className="animate-spin" />, label: 'Syncing' },
    success: { color: '#10b981', icon: <TrendingUp size={12} />,  label: 'Synced'        },
    error:   { color: '#ef4444', icon: <AlertTriangle size={12} />, label: 'Error'       },
  };
  const s = map[status] ?? map['idle']!;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: '2px 8px', borderRadius: 999, fontSize: 11, fontWeight: 600,
      color: s.color, backgroundColor: s.color + '18', border: `1px solid ${s.color}30`,
    }}>
      {s.icon} {s.label}
    </span>
  );
}

// ── Channel avatar ────────────────────────────────────────────────────────────
function ChannelAvatar({ thumbnailUrl, name, size = 36 }: { thumbnailUrl?: string; name: string; size?: number }) {
  if (thumbnailUrl) {
    return (
      <img
        src={thumbnailUrl}
        alt={name}
        width={size}
        height={size}
        style={{ borderRadius: '50%', objectFit: 'cover', flexShrink: 0, border: `1px solid ${P.border}` }}
        onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
      />
    );
  }
  // Fallback initials
  const initials = name.split(' ').map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  return (
    <div style={{
      width: size, height: size, borderRadius: '50%', flexShrink: 0,
      background: '#6366f1', color: 'white',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.33, fontWeight: 700,
    }}>
      {initials}
    </div>
  );
}

// ── Channel row ───────────────────────────────────────────────────────────────
function ChannelRow({
  channel, selected, onSelect, onSync, syncing,
}: {
  channel:  ChannelOverviewItem;
  selected: boolean;
  onSelect: () => void;
  onSync:   () => void;
  syncing:  boolean;
}) {
  const displayName = channel.platformName ?? channel.name;

  return (
    <div
      onClick={onSelect}
      style={{
        display: 'flex', alignItems: 'center', gap: 10,
        padding: '10px 12px', borderRadius: 10, cursor: 'pointer',
        backgroundColor: selected ? P.brown + '40' : 'transparent',
        border: `1px solid ${selected ? P.tan + '55' : P.border}`,
        transition: 'all 0.15s ease',
      }}
    >
      {/* Avatar */}
      <ChannelAvatar thumbnailUrl={channel.thumbnailUrl} name={displayName} size={36} />

      {/* Name + platform */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <p style={{ fontSize: 13, fontWeight: 600, color: P.white, margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
          {displayName}
        </p>
        <div style={{ display: 'flex', gap: 10, marginTop: 2, fontSize: 11, color: P.muted }}>
          <span style={{ textTransform: 'capitalize' }}>{channel.platform}</span>
          <span><b style={{ color: P.tan }}>{channel.followers.toLocaleString()}</b> subs</span>
          <span><b style={{ color: P.tan }}>{channel.views.toLocaleString()}</b> views</span>
        </div>
      </div>

      {/* Sync badge + button */}
      <SyncBadge status={channel.syncStatus} />
      <button
        onClick={(e) => { e.stopPropagation(); onSync(); }}
        disabled={syncing || channel.syncStatus === 'syncing'}
        title="Sync now"
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          width: 28, height: 28, borderRadius: 6,
          border: `1px solid ${P.border}`,
          backgroundColor: P.brown + '30', color: P.tan, cursor: 'pointer',
          opacity: syncing ? 0.5 : 1, flexShrink: 0,
        }}
      >
        <RefreshCw size={13} className={syncing ? 'animate-spin' : ''} />
      </button>
    </div>
  );
}

// ── Channel detail panel ──────────────────────────────────────────────────────
function ChannelDetailPanel({ channelId }: { channelId: string }) {
  const [range, setRange] = useState<Range>('30d');
  const { data, isLoading } = useGetChannelStatsQuery({ id: channelId, range });
  const stats = data?.data;

  const chartLineStyle = { stroke: P.tan, strokeWidth: 2 };
  const gridStyle      = { stroke: P.border, strokeDasharray: '3 3' };
  const axisStyle      = { fill: P.muted, fontSize: 11 };
  const tooltipStyle   = {
    contentStyle: { backgroundColor: P.card, border: `1px solid ${P.border}`, borderRadius: 8 },
    labelStyle:   { color: P.white },
    itemStyle:    { color: P.sand },
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* Channel header with avatar + name */}
      {(stats?.platformName || stats?.thumbnailUrl) && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 12,
          padding: '14px 16px', borderRadius: 12,
          backgroundColor: P.card, border: `1px solid ${P.border}`,
        }}>
          <ChannelAvatar thumbnailUrl={stats.thumbnailUrl} name={stats.platformName ?? ''} size={48} />
          <div>
            <p style={{ fontSize: 15, fontWeight: 700, color: P.white, margin: 0 }}>
              {stats.platformName}
            </p>
            <p style={{ fontSize: 12, color: P.muted, margin: '2px 0 0' }}>
              YouTube Channel
            </p>
          </div>
        </div>
      )}

      {/* Range selector */}
      <div style={{ display: 'flex', gap: 6 }}>
        {RANGE_OPTIONS.map((o) => (
          <button
            key={o.value}
            onClick={() => setRange(o.value)}
            style={{
              padding: '4px 14px', borderRadius: 999, fontSize: 12, fontWeight: 500,
              cursor: 'pointer',
              border: `1px solid ${range === o.value ? P.tan : P.border}`,
              backgroundColor: range === o.value ? P.brown + '50' : 'transparent',
              color: range === o.value ? P.tan : P.muted,
              transition: 'all 0.15s',
            }}
          >
            {o.label}
          </button>
        ))}
      </div>

      {isLoading && <p style={{ color: P.muted, fontSize: 13 }}>Loading…</p>}

      {!isLoading && (!stats || stats.snapshots.length === 0) && (
        <div style={{
          backgroundColor: P.card, border: `1px dashed ${P.border}`,
          borderRadius: 12, padding: '48px 24px', textAlign: 'center',
        }}>
          <WifiOff size={28} style={{ color: P.muted, margin: '0 auto 12px' }} />
          <p style={{ color: P.white, fontWeight: 600, fontSize: 14, margin: 0 }}>No data yet</p>
          <p style={{ color: P.muted, fontSize: 13, marginTop: 4 }}>
            Trigger a sync to start collecting analytics.
          </p>
        </div>
      )}

      {stats && stats.snapshots.length > 0 && (
        <>
          {/* KPI strip */}
          {stats.latest && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
              <StatCard label="Subscribers"  value={stats.latest.followers} icon={<Users size={13} />} />
              <StatCard label="Total Views"  value={stats.latest.views}    icon={<Eye size={13} />} />
              <StatCard label="Comments"     value={stats.latest.comments} icon={<MessageSquare size={13} />} />
            </div>
          )}

          {/* Subscriber growth */}
          <div style={{ backgroundColor: P.card, border: `1px solid ${P.border}`, borderRadius: 12, padding: 20 }}>
            <p style={{ color: P.white, fontSize: 13, fontWeight: 600, marginBottom: 16 }}>
              Subscriber growth
            </p>
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={stats.snapshots}>
                <CartesianGrid {...gridStyle} />
                <XAxis dataKey="date" tick={axisStyle} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={axisStyle} width={65} />
                <Tooltip {...tooltipStyle} />
                <Line dataKey="followers" name="Subscribers" {...chartLineStyle} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>

          {/* Views + Comments bar chart */}
          <div style={{ backgroundColor: P.card, border: `1px solid ${P.border}`, borderRadius: 12, padding: 20 }}>
            <p style={{ color: P.white, fontSize: 13, fontWeight: 600, marginBottom: 16 }}>
              Views &amp; Comments
            </p>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={stats.snapshots}>
                <CartesianGrid {...gridStyle} />
                <XAxis dataKey="date" tick={axisStyle} tickFormatter={(v) => v.slice(5)} />
                <YAxis tick={axisStyle} width={65} />
                <Tooltip {...tooltipStyle} />
                <Legend wrapperStyle={{ color: P.muted, fontSize: 12 }} />
                <Bar dataKey="views"    name="Views"    fill={P.tan}  radius={[3, 3, 0, 0]} />
                <Bar dataKey="comments" name="Comments" fill={P.sand} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Error banner */}
          {stats.lastSyncError && (
            <div style={{
              backgroundColor: '#ef444415', border: '1px solid #ef444430',
              borderRadius: 10, padding: '12px 16px',
              display: 'flex', alignItems: 'center', gap: 8,
            }}>
              <AlertTriangle size={14} style={{ color: '#ef4444', flexShrink: 0 }} />
              <p style={{ fontSize: 12, color: '#ef4444', margin: 0 }}>
                Last sync error: {stats.lastSyncError}
              </p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ── Main page ─────────────────────────────────────────────────────────────────
export default function AnalyticsPage() {
  const { data: overviewData, isLoading } = useGetOverviewQuery();
  const [triggerSync, { isLoading: isSyncing }] = useTriggerSyncMutation();
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);

  const overview = overviewData?.data;
  const channels = overview?.channels ?? [];

  async function handleSync(channelId: string) {
    try {
      await triggerSync(channelId).unwrap();
      toast.success('Sync queued — data will update shortly');
    } catch {
      toast.error('Failed to queue sync');
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

      {/* Header */}
      <div>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: P.white, margin: 0 }}>Analytics</h2>
        <p style={{ fontSize: 13, color: P.muted, marginTop: 4 }}>
          Connect a YouTube channel to start collecting data.
        </p>
      </div>

      {/* Overview KPIs */}
      {overview && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 14 }}>
          <StatCard label="Total Channels"  value={overview.totalChannels}     />
          <StatCard label="Connected"       value={overview.connectedChannels} />
          <StatCard label="Total Followers" value={overview.totalFollowers}    icon={<Users size={13} />} />
          <StatCard label="Total Views"     value={overview.totalViews}        icon={<Eye size={13} />} />
          <StatCard label="Total Comments"  value={overview.totalComments}     icon={<MessageSquare size={13} />} />
        </div>
      )}

      {isLoading && <p style={{ color: P.muted, fontSize: 13 }}>Loading…</p>}

      {!isLoading && channels.length === 0 && (
        <div style={{
          backgroundColor: P.card, border: `1px dashed ${P.border}`,
          borderRadius: 12, padding: '64px 24px', textAlign: 'center',
        }}>
          <TrendingUp size={32} style={{ color: P.muted, margin: '0 auto 12px' }} />
          <p style={{ color: P.white, fontWeight: 600, fontSize: 15, margin: 0 }}>No channels yet</p>
          <p style={{ color: P.muted, fontSize: 13, marginTop: 6 }}>
            Add channels first, then connect them via OAuth to sync analytics.
          </p>
        </div>
      )}

      {channels.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '340px 1fr', gap: 20, alignItems: 'start' }}>

          {/* Channel list */}
          <div style={{
            backgroundColor: P.card, border: `1px solid ${P.border}`,
            borderRadius: 12, overflow: 'hidden',
          }}>
            <div style={{ padding: '14px 16px', borderBottom: `1px solid ${P.border}`, fontSize: 13, fontWeight: 600, color: P.white }}>
              Channels
            </div>
            <div style={{ padding: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {channels.map((ch) => (
                <ChannelRow
                  key={ch._id}
                  channel={ch}
                  selected={selectedChannelId === ch._id}
                  onSelect={() => setSelectedChannelId(selectedChannelId === ch._id ? null : ch._id)}
                  onSync={() => handleSync(ch._id)}
                  syncing={isSyncing}
                />
              ))}
            </div>
          </div>

          {/* Detail panel */}
          <div>
            {selectedChannelId ? (
              <ChannelDetailPanel channelId={selectedChannelId} />
            ) : (
              <div style={{
                backgroundColor: P.card, border: `1px dashed ${P.border}`,
                borderRadius: 12, padding: '48px 24px', textAlign: 'center',
              }}>
                <p style={{ color: P.muted, fontSize: 13 }}>
                  Select a channel to view its analytics.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
