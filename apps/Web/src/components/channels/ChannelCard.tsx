'use client';

import { useState, useRef, useEffect } from 'react';
import {
  MoreVertical, Pencil, Trash2, Link2, Loader2, NotebookPen,
  AlertTriangle, CheckCircle2, Mail, Copy, ExternalLink, Clock,
  Zap, TrendingUp,
} from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { ChannelItem } from '@/store/api/channelsApi';
import { getCategoryMeta } from '@/lib/channelCategories';
import { getPlatformMeta, PlatformIcon } from '@/lib/platformMeta';
import { useStartGoogleOAuthMutation } from '@/store/api/oauthApi';
import { ChannelNoteDialog } from './ChannelNoteDialog';
import { toast } from 'sonner';
import { PURPOSE_META, getSubTypeMeta } from '@/lib/channelPurpose';
import type { ChannelPurpose } from '@channel-manager/shared';
import { cn } from '@/lib/utils';

// ── helpers ───────────────────────────────────────────────────────────────────

function isOverdue(dueAt?: string, completed?: boolean): boolean {
  if (!dueAt || completed) return false;
  return new Date(dueAt).getTime() < Date.now();
}

function formatDue(dueAt: string): string {
  const diff = Math.floor((new Date(dueAt).getTime() - Date.now()) / 86_400_000);
  if (diff < 0)  return `${Math.abs(diff)}d overdue`;
  if (diff === 0) return 'due today';
  if (diff === 1) return 'due tomorrow';
  return `due ${new Date(dueAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
}

function formatChannelAge(isoDate: string): string {
  const days = Math.floor((Date.now() - new Date(isoDate).getTime()) / 86_400_000);
  if (days < 0)   return '';
  if (days === 0) return 'Today';
  if (days < 7)   return `${days}d old`;
  if (days < 30)  return `${Math.floor(days / 7)}w old`;
  if (days < 365) return `${Math.floor(days / 30)}mo old`;
  const years = Math.floor(days / 365);
  const rem   = Math.floor((days % 365) / 30);
  return rem > 0 ? `${years}y ${rem}mo` : `${years}y old`;
}

const STATUS: Record<string, { color: string; label: string }> = {
  active:   { color: '#22c55e', label: 'Active'   },
  paused:   { color: '#f59e0b', label: 'Paused'   },
  archived: { color: '#94a3b8', label: 'Archived' },
};

const CONNECTABLE = ['youtube'];

interface Props {
  channel: ChannelItem;
  onEdit:  (channel: ChannelItem) => void;
  onDelete:(id: string) => void;
}

// ── Kebab menu ────────────────────────────────────────────────────────────────
function KebabMenu({ channel, onEdit, onDelete, onConnect, connecting }: {
  channel: ChannelItem; onEdit: () => void; onDelete: () => void;
  onConnect: () => void; connecting: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pmeta   = getPlatformMeta(channel.platform);
  const canConn = CONNECTABLE.includes(channel.platform);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setOpen(v => !v); }}
        className="flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
      >
        <MoreVertical size={14} />
      </button>

      {open && (
        <div
          className="absolute right-0 top-8 z-50 min-w-[176px] overflow-hidden rounded-xl border bg-popover shadow-xl"
          onClick={e => e.stopPropagation()}
          style={{ animation: 'fadeIn 0.1s ease' }}
        >
          <MenuRow icon={<Pencil size={13} />} label="Edit channel"
            onClick={() => { onEdit(); setOpen(false); }} />

          {canConn ? (
            <MenuRow
              icon={connecting ? <Loader2 size={13} className="animate-spin" /> : <Link2 size={13} />}
              label={connecting ? 'Connecting…' : `Connect ${pmeta.label}`}
              style={{ color: pmeta.color }}
              onClick={() => { onConnect(); setOpen(false); }}
              disabled={connecting}
            />
          ) : (
            <MenuRow icon={<Zap size={13} />} label="Analytics coming soon"
              className="text-muted-foreground"
              onClick={() => { toast.info(`${pmeta.label} analytics coming soon`); setOpen(false); }} />
          )}

          {channel.contactEmail && (
            <>
              <div className="my-1 h-px bg-border" />
              <MenuRow
                icon={<Mail size={13} />}
                label={channel.contactEmail}
                sublabel="Copy email"
                extra={<Copy size={10} className="opacity-40" />}
                onClick={() => { navigator.clipboard.writeText(channel.contactEmail!); toast.success('Email copied'); setOpen(false); }}
              />
              <MenuRow icon={<ExternalLink size={13} />} label="Send email"
                onClick={() => { window.open(`mailto:${channel.contactEmail}`); setOpen(false); }} />
            </>
          )}

          <div className="my-1 h-px bg-border" />
          <MenuRow icon={<Trash2 size={13} />} label="Archive channel"
            className="text-destructive"
            onClick={() => { onDelete(); setOpen(false); }} />
        </div>
      )}
    </div>
  );
}

function MenuRow({ icon, label, sublabel, extra, onClick, disabled, className, style }: {
  icon: React.ReactNode; label: string; sublabel?: string;
  extra?: React.ReactNode; onClick: () => void; disabled?: boolean;
  className?: string; style?: React.CSSProperties;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={style}
      className={cn(
        'flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs transition-colors hover:bg-accent disabled:opacity-50',
        className,
      )}
    >
      <span className="shrink-0 opacity-70">{icon}</span>
      <div className="min-w-0 flex-1">
        <span className="block truncate font-medium">{label}</span>
        {sublabel && <span className="block text-[10px] text-muted-foreground">{sublabel}</span>}
      </div>
      {extra}
    </button>
  );
}

// ── Main card ─────────────────────────────────────────────────────────────────
export function ChannelCard({ channel, onEdit, onDelete }: Props) {
  const category = getCategoryMeta(channel.niche);
  const pmeta    = getPlatformMeta(channel.platform);
  const [startOAuth, { isLoading: connecting }] = useStartGoogleOAuthMutation();
  const [noteOpen, setNoteOpen] = useState(false);

  const hasNote  = !!channel.notes?.trim();
  const overdue  = isOverdue(channel.noteDueAt, channel.noteCompleted);
  const noteColor = overdue ? '#ef4444' : channel.noteCompleted ? '#22c55e' : hasNote ? '#6366f1' : undefined;

  const pm      = channel.purpose ? PURPOSE_META[channel.purpose as ChannelPurpose] : null;
  const subType = channel.purpose ? getSubTypeMeta(
    channel.purpose,
    channel.purpose === 'monetization' ? channel.monetizationType : channel.advertisingType,
  ) : null;

  const statusInfo = STATUS[channel.status] ?? STATUS['active']!;

  async function handleConnect() {
    try {
      const res = await startOAuth(channel._id).unwrap();
      if (res.data?.authUrl) window.location.href = res.data.authUrl;
      else toast.error('No auth URL returned');
    } catch (err: unknown) {
      toast.error((err as { data?: { error?: string } })?.data?.error ?? 'Failed to start OAuth');
    }
  }

  return (
    <>
      <Card className="group relative overflow-hidden transition-all duration-200 hover:shadow-lg hover:-translate-y-0.5">
        {/* Platform color top stripe */}
        <div
          className="absolute inset-x-0 top-0 h-0.5"
          style={{ background: `linear-gradient(90deg, ${pmeta.color}, ${pmeta.color}66)` }}
        />

        <CardContent className="p-0">
          {/* ── Header ────────────────────────────────────── */}
          <div className="flex items-start gap-3 px-4 pt-4 pb-3">
            {/* Platform avatar */}
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
              style={{ backgroundColor: `${pmeta.color}18`, border: `1.5px solid ${pmeta.color}30` }}
            >
              <PlatformIcon platform={channel.platform} size={18} bg={false} />
            </div>

            {/* Name + handle */}
            <div className="min-w-0 flex-1 pt-0.5">
              <h3 className="truncate text-sm font-semibold leading-tight text-foreground">
                {channel.name}
              </h3>
              {channel.handle && (
                <p className="mt-0.5 truncate text-xs text-muted-foreground">
                  @{channel.handle}
                </p>
              )}
            </div>

            {/* Status + menu */}
            <div className="flex shrink-0 items-center gap-2">
              <div
                className="flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                style={{
                  color: statusInfo.color,
                  backgroundColor: `${statusInfo.color}18`,
                  border: `1px solid ${statusInfo.color}30`,
                }}
              >
                <span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: statusInfo.color }}
                />
                {statusInfo.label}
              </div>
              <KebabMenu
                channel={channel}
                onEdit={() => onEdit(channel)}
                onDelete={() => { if (confirm('Archive this channel?')) onDelete(channel._id); }}
                onConnect={handleConnect}
                connecting={connecting}
              />
            </div>
          </div>

          {/* ── Badges row ────────────────────────────────── */}
          {(pm || category) && (
            <div className="flex flex-wrap gap-1.5 px-4 pb-3">
              {pm && (
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                  style={{ color: pm.color, backgroundColor: `${pm.color}18`, border: `1px solid ${pm.color}30` }}
                >
                  {pm.emoji} {pm.label}
                </span>
              )}
              {subType && (
                <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] text-muted-foreground">
                  {subType.emoji} {subType.label}
                </span>
              )}
              {category && (
                <span
                  className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                  style={{ color: category.color, backgroundColor: `${category.color}15`, border: `1px solid ${category.color}30` }}
                >
                  {category.emoji} {category.label}
                </span>
              )}
            </div>
          )}

          {/* ── Divider ───────────────────────────────────── */}
          <div className="mx-4 h-px bg-border" />

          {/* ── Meta row ──────────────────────────────────── */}
          <div className="flex items-center justify-between px-4 py-3">
            <div className="flex items-center gap-3">
              {/* Posting goal */}
              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                <TrendingUp size={11} />
                <span>{channel.postingGoal.perWeek}× / wk</span>
              </div>

              {/* Channel age */}
              {channel.channelCreatedAt && (
                <div
                  className="flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] text-muted-foreground"
                  title={`Created: ${new Date(channel.channelCreatedAt).toLocaleDateString()}`}
                >
                  <Clock size={9} />
                  {formatChannelAge(channel.channelCreatedAt)}
                </div>
              )}
            </div>

            {/* Note button */}
            <button
              type="button"
              title={overdue ? 'Note overdue' : channel.noteCompleted ? 'Note done' : hasNote ? 'View note' : 'Add note'}
              onClick={() => setNoteOpen(true)}
              className="relative flex h-7 w-7 items-center justify-center rounded-lg transition-all"
              style={{
                border: `1px solid ${noteColor ?? 'var(--border)'}`,
                backgroundColor: noteColor ? `${noteColor}12` : 'transparent',
                color: noteColor ?? 'var(--muted-foreground)',
              }}
            >
              {overdue
                ? <AlertTriangle size={12} />
                : channel.noteCompleted ? <CheckCircle2 size={12} />
                : <NotebookPen size={12} />}
              {overdue && (
                <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-red-500"
                  style={{ animation: 'pulse 1.5s infinite', border: '1px solid var(--card)' }} />
              )}
              {!overdue && hasNote && !channel.noteCompleted && (
                <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-indigo-500"
                  style={{ border: '1px solid var(--card)' }} />
              )}
            </button>
          </div>

          {/* ── Contact email ──────────────────────────────── */}
          {channel.contactEmail && (
            <div className="mx-4 mb-3 flex items-center gap-2 rounded-lg border bg-accent px-2.5 py-1.5">
              <Mail size={11} className="shrink-0 text-indigo-400" />
              <a
                href={`mailto:${channel.contactEmail}`}
                className="min-w-0 flex-1 truncate text-[11px] text-foreground no-underline hover:underline"
              >
                {channel.contactEmail}
              </a>
              <button
                type="button"
                onClick={() => { navigator.clipboard.writeText(channel.contactEmail!); toast.success('Email copied'); }}
                className="shrink-0 text-muted-foreground hover:text-foreground"
              >
                <Copy size={11} />
              </button>
            </div>
          )}

          {/* ── Tags ──────────────────────────────────────── */}
          {channel.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 px-4 pb-3">
              {channel.tags.map(tag => (
                <Badge key={tag} variant="secondary" className="rounded-full px-2 py-0 text-[10px]">
                  {tag}
                </Badge>
              ))}
            </div>
          )}

          {/* ── Note preview ──────────────────────────────── */}
          {hasNote && (
            <div
              onClick={() => setNoteOpen(true)}
              className="mx-4 mb-3 cursor-pointer rounded-lg p-2.5"
              style={{
                backgroundColor: overdue ? 'rgba(239,68,68,0.06)'
                  : channel.noteCompleted ? 'rgba(34,197,94,0.06)'
                  : 'var(--accent)',
                border: `1px solid ${overdue ? 'rgba(239,68,68,0.2)'
                  : channel.noteCompleted ? 'rgba(34,197,94,0.2)'
                  : 'var(--border)'}`,
              }}
            >
              <span
                className="text-[10px] font-semibold"
                style={{ color: overdue ? '#ef4444' : channel.noteCompleted ? '#22c55e' : '#6366f1' }}
              >
                {overdue
                  ? `⚠ ${formatDue(channel.noteDueAt!)}`
                  : channel.noteCompleted ? '✓ Done'
                  : channel.noteDueAt ? `📅 ${formatDue(channel.noteDueAt)}`
                  : '📝 Note'}
              </span>
              <p className="mt-0.5 truncate text-[11px] text-muted-foreground">
                {channel.notes!.slice(0, 60)}{channel.notes!.length > 60 ? '…' : ''}
              </p>
            </div>
          )}

          {/* ── Overdue banner ────────────────────────────── */}
          {overdue && (
            <div
              onClick={() => setNoteOpen(true)}
              className="mx-4 mb-3 flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-medium text-red-400"
              style={{ backgroundColor: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)' }}
            >
              <AlertTriangle size={11} /> Note overdue — tap to resolve
            </div>
          )}
        </CardContent>
      </Card>

      <ChannelNoteDialog channel={channel} open={noteOpen} onClose={() => setNoteOpen(false)} />
    </>
  );
}
