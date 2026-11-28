'use client';
'use client';

import { useGetMeQuery } from '@/store/api/authApi';
import { useListTasksQuery, type TaskItem } from '@/store/api/tasksApi';
import { useListChannelsQuery } from '@/store/api/channelsApi';
import { useListNotificationsQuery } from '@/store/api/notificationsApi';
import { Badge } from '@/components/ui/badge';
import { AlertTriangle, Bell, Calendar, CheckSquare, Tv2 } from 'lucide-react';
import Link from 'next/link';
import { StatCardsSkeleton } from '@/components/ui/PageSkeleton';

const P = {
  bg:     '#161715',
  brown:  '#6C533F',
  mid:    '#6F5845',
  border: '#3a2e24',
  sand:   '#C89C7A',
  tan:    '#D7AC8A',
  white:  '#FFFFFF',
  card:   '#1e1d1a',
  muted:  '#8a7060',
} as const;

// ── Stat card ─────────────────────────────────────────────────────────────────

interface StatCardProps {
  label: string;
  value: string | number;
  sub: string;
  icon: React.ReactNode;
  accent?: string;
  glow?: boolean;
}

function StatCard({ label, value, sub, icon, accent = P.tan, glow = false }: StatCardProps) {
  return (
    <div
      style={{
        backgroundColor: P.card,
        border: `1px solid ${P.border}`,
        borderRadius: 12,
        padding: '20px 20px 16px',
        position: 'relative',
        overflow: 'hidden',
        boxShadow: glow ? `0 0 24px ${accent}22` : 'none',
      }}
    >
      {/* Top-left corner bracket accent */}
      <span
        style={{
          position: 'absolute', top: 0, left: 0,
          width: 20, height: 20,
          borderTop: `1.5px solid ${accent}50`,
          borderLeft: `1.5px solid ${accent}50`,
          borderTopLeftRadius: 12,
        }}
      />
      {/* Scanlines */}
      <div
        style={{
          position: 'absolute', inset: 0, pointerEvents: 'none', borderRadius: 12,
          backgroundImage:
            'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(215,172,138,0.012) 2px, rgba(215,172,138,0.012) 4px)',
        }}
      />

      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
        <span style={{ fontSize: 12, fontWeight: 500, color: P.muted, textTransform: 'uppercase', letterSpacing: '0.07em' }}>
          {label}
        </span>
        <span style={{ color: accent, opacity: 0.8 }}>{icon}</span>
      </div>

      <p style={{ fontSize: 32, fontWeight: 700, color: P.white, lineHeight: 1, marginBottom: 4 }}>
        {value}
      </p>
      <p style={{ fontSize: 12, color: P.muted }}>{sub}</p>
    </div>
  );
}

// ── Section card ──────────────────────────────────────────────────────────────

function SectionCard({ title, badge, children }: { title: string; badge?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div
      style={{
        backgroundColor: P.card,
        border: `1px solid ${P.border}`,
        borderRadius: 12,
        overflow: 'hidden',
      }}
    >
      <div
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '16px 20px',
          borderBottom: `1px solid ${P.border}`,
        }}
      >
        <span style={{ fontSize: 14, fontWeight: 600, color: P.white }}>{title}</span>
        {badge}
      </div>
      <div style={{ padding: '16px 20px' }}>{children}</div>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const { data: me } = useGetMeQuery();
  const { data: tasksData,    isLoading: loadingTasks    } = useListTasksQuery({ limit: 100 });
  const { data: channelsData, isLoading: loadingChannels } = useListChannelsQuery({ limit: 100 });
  const { data: notifsData,   isLoading: loadingNotifs   } = useListNotificationsQuery({ limit: 5 });

  const isLoading = loadingTasks || loadingChannels || loadingNotifs;

  const tasks: TaskItem[] = tasksData?.data?.items ?? [];
  const channels = channelsData?.data?.items ?? [];
  const notifications = notifsData?.data?.items ?? [];
  const unread = notifsData?.data?.meta?.unread ?? 0;

  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endToday   = new Date(startToday.getTime() + 86400000 - 1);

  const dueToday      = tasks.filter((t) => t.dueAt && t.status !== 'done' && new Date(t.dueAt) >= startToday && new Date(t.dueAt) <= endToday);
  const overdue       = tasks.filter((t) => t.dueAt && t.status !== 'done' && new Date(t.dueAt) < startToday);
  const inProgress    = tasks.filter((t) => t.status === 'doing');
  const activeChannels = channels.filter((c) => c.status === 'active');
  const upcoming      = tasks.filter((t) => t.dueAt && new Date(t.dueAt) > now).slice(0, 5);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="space-y-1">
          <div className="h-7 w-56 animate-pulse rounded-md bg-muted" />
          <div className="h-4 w-72 animate-pulse rounded-md bg-muted" />
        </div>
        <StatCardsSkeleton />
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

      {/* Welcome */}
      <div>
        <h2 style={{ fontSize: 22, fontWeight: 700, color: P.white, margin: 0 }}>
          {me?.data ? `Welcome back, ${me.data.name}` : 'Dashboard'}
        </h2>
        <p style={{ fontSize: 13, color: P.muted, marginTop: 4 }}>
          Here&apos;s what needs your attention today.
        </p>
      </div>

      {/* Stat cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16 }}>
        <StatCard
          label="Due Today"
          value={dueToday.length}
          sub="tasks due today"
          icon={<Calendar size={16} />}
          accent={P.tan}
        />
        <StatCard
          label="Overdue"
          value={overdue.length}
          sub="need attention"
          icon={<AlertTriangle size={16} />}
          accent="#c0392b"
          glow={overdue.length > 0}
        />
        <StatCard
          label="In Progress"
          value={inProgress.length}
          sub="tasks in doing"
          icon={<CheckSquare size={16} />}
          accent={P.sand}
        />
        <StatCard
          label="Active Channels"
          value={activeChannels.length}
          sub={`of ${channels.length} total`}
          icon={<Tv2 size={16} />}
          accent={P.tan}
        />
      </div>

      {/* Bottom row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

        {/* Notifications */}
        <SectionCard
          title="Recent Notifications"
          badge={
            unread > 0 ? (
              <span
                style={{
                  fontSize: 11, fontWeight: 600, color: P.bg,
                  backgroundColor: P.tan, borderRadius: 999, padding: '2px 8px',
                }}
              >
                {unread} new
              </span>
            ) : null
          }
        >
          {notifications.length === 0 && (
            <p style={{ fontSize: 13, color: P.muted }}>No notifications yet.</p>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {notifications.map((n) => (
              <div
                key={n._id}
                style={{
                  borderRadius: 8,
                  padding: '10px 12px',
                  border: `1px solid ${P.border}`,
                  backgroundColor: n.read ? 'transparent' : P.brown + '20',
                  opacity: n.read ? 0.6 : 1,
                }}
              >
                <p style={{ fontSize: 13, fontWeight: 500, color: P.white, margin: 0 }}>{n.title}</p>
                <p style={{ fontSize: 12, color: P.muted, margin: '2px 0 0', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                  {n.body}
                </p>
              </div>
            ))}
          </div>
          <Link
            href="/notifications"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 13, color: P.tan, textDecoration: 'none', marginTop: 10 }}
          >
            <Bell size={13} /> View all
          </Link>
        </SectionCard>

        {/* Upcoming tasks */}
        <SectionCard title="Upcoming Tasks">
          {upcoming.length === 0 && (
            <p style={{ fontSize: 13, color: P.muted }}>
              No upcoming tasks.{' '}
              <Link href="/tasks" style={{ color: P.tan }}>Add one</Link>
            </p>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {upcoming.map((t) => (
              <div
                key={t._id}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '10px 12px', borderRadius: 8,
                  border: `1px solid ${P.border}`,
                  backgroundColor: P.brown + '15',
                }}
              >
                <span style={{ fontSize: 13, fontWeight: 500, color: P.white, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                  {t.title}
                </span>
                {t.dueAt && (
                  <span style={{ fontSize: 11, color: P.sand + '99', flexShrink: 0, marginLeft: 8 }}>
                    {new Date(t.dueAt).toLocaleDateString()}
                  </span>
                )}
              </div>
            ))}
          </div>
          <Link
            href="/tasks"
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 13, color: P.tan, textDecoration: 'none', marginTop: 10 }}
          >
            <CheckSquare size={13} /> Go to task board
          </Link>
        </SectionCard>
      </div>
    </div>
  );
}
