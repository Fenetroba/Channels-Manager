'use client';

import { useState, useRef, useEffect } from 'react';
import {
  MoreVertical, Pencil, Trash2, Link2, Loader2, NotebookPen,
  AlertTriangle, CheckCircle2, Mail, Copy, ExternalLink,
  Clock, TrendingUp, Zap,
} from 'lucide-react';
import type { ChannelItem } from '@/store/api/channelsApi';
import { getCategoryMeta } from '@/lib/channelCategories';
import { getPlatformMeta, PlatformIcon } from '@/lib/platformMeta';
import { useStartGoogleOAuthMutation } from '@/store/api/oauthApi';
import { ChannelNoteDialog } from './ChannelNoteDialog';
import { toast } from 'sonner';
import { PURPOSE_META, getSubTypeMeta } from '@/lib/channelPurpose';
import type { ChannelPurpose } from '@channel-manager/shared';
import { cn } from '@/lib/utils';

// ── utilities ─────────────────────────────────────────────────────────────────

function isOverdue(dueAt?: string, completed?: boolean) {
  if (!dueAt || completed) return false;
  return new Date(dueAt).getTime() < Date.now();
}

function formatDue(dueAt: string) {
  const diff = Math.floor((new Date(dueAt).getTime() - Date.now()) / 86_400_000);
  if (diff < 0)   return `${Math.abs(diff)}d overdue`;
  if (diff === 0) return 'due today';
  if (diff === 1) return 'due tomorrow';
  return `due ${new Date(dueAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;
}

function formatAge(iso: string) {
  const d = Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000);
  if (d <= 0)    return 'today';
  if (d < 7)     return `${d}d`;
  if (d < 30)    return `${Math.floor(d / 7)}w`;
  if (d < 365)   return `${Math.floor(d / 30)}mo`;
  const y = Math.floor(d / 365), m = Math.floor((d % 365) / 30);
  return m ? `${y}y ${m}mo` : `${y}y`;
}

const STATUS_STYLES: Record<string, { dot: string; pill: string; text: string }> = {
  active:   { dot: 'bg-emerald-500', pill: 'bg-emerald-500/10 text-emerald-500 ring-emerald-500/20', text: 'Active'   },
  paused:   { dot: 'bg-amber-400',   pill: 'bg-amber-400/10   text-amber-400   ring-amber-400/20',   text: 'Paused'   },
  archived: { dot: 'bg-slate-400',   pill: 'bg-slate-400/10   text-slate-400   ring-slate-400/20',   text: 'Archived' },
};

const CONNECTABLE = ['youtube'];

interface Props {
  channel: ChannelItem;
  onEdit:  (c: ChannelItem) => void;
  onDelete:(id: string) => void;
}

// ── Dropdown menu ─────────────────────────────────────────────────────────────

function DropdownMenu({ channel, onEdit, onDelete, onConnect, connecting }: {
  channel: ChannelItem;
  onEdit: () => void; onDelete: () => void;
  onConnect: () => void; connecting: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const pmeta = getPlatformMeta(channel.platform);

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    if (open) document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, [open]);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={e => { e.stopPropagation(); setOpen(v => !v); }}
        className="flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus:outline-none"
      >
        <MoreVertical size={15} />
      </button>

      {open && (
        <div
          className="absolute right-0 top-9 z-50 w-52 overflow-hidden rounded-xl border border-border bg-popover py-1 shadow-2xl"
          onClick={e => e.stopPropagation()}
          style={{ animation: 'fadeIn 0.12s ease' }}
        >
          <DropItem icon={<Pencil size={13} />} label="Edit channel"
            onClick={() => { onEdit(); setOpen(false); }} />

          {CONNECTABLE.includes(channel.platform) ? (
            <DropItem
              icon={connecting ? <Loader2 size={13} className="animate-spin" /> : <Link2 size={13} />}
              label={connecting ? 'Connecting…' : `Connect ${pmeta.label}`}
              className="font-medium"
              style={{ color: pmeta.color }}
              onClick={() => { onConnect(); setOpen(false); }}
              disabled={connecting}
            />
          ) : (
            <DropItem icon={<Zap size={13} />} label="Analytics coming soon"
              className="text-muted-foreground/70"
              onClick={() => { toast.info(`${pmeta.label} analytics coming soon`); setOpen(false); }} />
          )}

          {channel.contactEmail && (
            <>
              <div className="my-1 h-px bg-border" />
              <DropItem
                icon={<Mail size={13} />}
                label={channel.contactEmail}
                sublabel="Click to copy"
                extra={<Copy size={10} className="text-muted-foreground" />}
                onClick={() => { navigator.clipboard.writeText(channel.contactEmail!); toast.success('Email copied'); setOpen(false); }}
              />
              <DropItem icon={<ExternalLink size={13} />} label="Send email"
                onClick={() => { window.open(`mailto:${channel.contactEmail}`); setOpen(false); }} />
            </>
          )}

          <div className="my-1 h-px bg-border" />
          <DropItem icon={<Trash2 size={13} />} label="Archive channel"
            className="text-destructive focus:text-destructive"
            onClick={() => { onDelete(); setOpen(false); }} />
        </div>
      )}
    </div>
  );
}

function DropItem({ icon, label, sublabel, extra, onClick, disabled, className, style }: {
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
        'flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-foreground transition-colors hover:bg-accent disabled:opacity-50',
        className,
      )}
    >
      <span className="shrink-0 opacity-60">{icon}</span>
      <div className="min-w-0 flex-1">
        <span className="block truncate">{label}</span>
        {sublabel && <span className="mt-0.5 block text-[10px] text-muted-foreground">{sublabel}</span>}
      </div>
      {extra}
    </button>
  );
}

// ── Channel Card ──────────────────────────────────────────────────────────────

export function ChannelCard({ channel, onEdit, onDelete }: Props) {
  const pmeta    = getPlatformMeta(channel.platform);
  const category = getCategoryMeta(channel.niche);
  const pm       = channel.purpose ? PURPOSE_META[channel.purpose as ChannelPurpose] : null;
  const subType  = channel.purpose ? getSubTypeMeta(
    channel.purpose,
    channel.purpose === 'monetization' ? channel.monetizationType : channel.advertisingType,
  ) : null;

  const [startOAuth, { isLoading: connecting }] = useStartGoogleOAuthMutation();
  const [noteOpen, setNoteOpen] = useState(false);

  const hasNote   = !!channel.notes?.trim();
  const overdue   = isOverdue(channel.noteDueAt, channel.noteCompleted);
  const noteColor = overdue ? '#ef4444' : channel.noteCompleted ? '#22c55e' : hasNote ? '#6366f1' : undefined;
  const statusStyle = STATUS_STYLES[channel.status] ?? STATUS_STYLES['active']!;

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
      {/* ── Card shell ──────────────────────────────────────────────────── */}
      <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-border/80">

        {/* Platform color accent line */}
        <div className="absolute inset-x-0 top-0 h-[2px] rounded-t-2xl"
          style={{ background: `linear-gradient(to right, ${pmeta.color}, ${pmeta.color}44)` }} />

        {/* ── Header ──────────────────────────────────────────────────── */}
        <div className="flex items-start gap-3 px-4 pt-5 pb-4">

          {/* Platform logo bubble */}
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl"
            style={{
              background: `radial-gradient(circle at 30% 30%, ${pmeta.color}28, ${pmeta.color}0c)`,
              border: `1px solid ${pmeta.color}30`,
              boxShadow: `0 2px 8px ${pmeta.color}18`,
            }}
          >
            <PlatformIcon platform={channel.platform} size={20} bg={false} />
          </div>

          {/* Channel name + handle */}
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-[14px] font-semibold leading-snug tracking-tight text-foreground">
              {channel.name}
            </h3>
            {channel.handle && (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">
                @{channel.handle}
              </p>
            )}
          </div>

          {/* Status pill + menu */}
          <div className="flex shrink-0 items-center gap-1.5">
            <span className={cn('flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ring-1', statusStyle.pill)}>
              <span className={cn('h-1.5 w-1.5 rounded-full', statusStyle.dot)} />
              {statusStyle.text}
            </span>
            <DropdownMenu
              channel={channel}
              onEdit={() => onEdit(channel)}
              onDelete={() => { if (confirm('Archive this channel?')) onDelete(channel._id); }}
              onConnect={handleConnect}
              connecting={connecting}
            />
          </div>
        </div>

        {/* ── Taxonomy badges ─────────────────────────────────────────── */}
        {(pm || category) && (
          <div className="flex flex-wrap items-center gap-1.5 px-4 pb-3">
            {pm && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] text-[11px] font-semibold ring-1"
                style={{ color: pm.color, backgroundColor: `${pm.color}14`, ringColor: `${pm.color}25` }}
              >
                {pm.emoji} {pm.label}
              </span>
            )}
            {subType && (
              <span className="inline-flex items-center gap-1 rounded-full border border-border px-2.5 py-[3px] text-[11px] text-muted-foreground">
                {subType.emoji} {subType.label}
              </span>
            )}
            {category && (
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-[3px] text-[11px] font-medium ring-1"
                style={{ color: category.color, backgroundColor: `${category.color}14`, ringColor: `${category.color}25` }}
              >
                {category.emoji} {category.label}
              </span>
            )}
          </div>
        )}

        {/* ── Divider ─────────────────────────────────────────────────── */}
        <div className="mx-4 h-px bg-border/60" />

        {/* ── Stats row ───────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-4 py-3">
          <div className="flex items-center gap-4">

            {/* Posting goal */}
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <TrendingUp size={12} className="text-primary/60" />
              <span className="font-medium tabular-nums">{channel.postingGoal.perWeek}</span>
              <span className="text-muted-foreground/60">/ wk</span>
            </div>

            {/* Channel age */}
            {channel.channelCreatedAt && (
              <div
                className="flex items-center gap-1 rounded-full border border-border/60 bg-muted/40 px-2 py-[2px] text-[10px] text-muted-foreground"
                title={`Created: ${new Date(channel.channelCreatedAt).toLocaleDateString()}`}
              >
                <Clock size={9} />
                {formatAge(channel.channelCreatedAt)}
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
              border: `1px solid ${noteColor ? `${noteColor}50` : 'var(--border)'}`,
              backgroundColor: noteColor ? `${noteColor}10` : 'transparent',
              color: noteColor ?? 'var(--muted-foreground)',
            }}
          >
            {overdue
              ? <AlertTriangle size={12} />
              : channel.noteCompleted ? <CheckCircle2 size={12} />
              : <NotebookPen size={12} />}

            {/* Dot indicators */}
            {overdue && (
              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-red-500"
                style={{ border: '1.5px solid var(--card)', animation: 'pulse 2s infinite' }} />
            )}
            {!overdue && hasNote && !channel.noteCompleted && (
              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-indigo-500"
                style={{ border: '1.5px solid var(--card)' }} />
            )}
          </button>
        </div>

        {/* ── Contact email ────────────────────────────────────────────── */}
        {channel.contactEmail && (
          <div className="mx-4 mb-3 flex items-center gap-2 rounded-lg border border-border/60 bg-muted/30 px-3 py-1.5">
            <Mail size={11} className="shrink-0 text-indigo-400" />
            <a
              href={`mailto:${channel.contactEmail}`}
              className="min-w-0 flex-1 truncate text-[11px] text-foreground/80 no-underline hover:text-foreground"
            >
              {channel.contactEmail}
            </a>
            <button
              type="button"
              onClick={() => { navigator.clipboard.writeText(channel.contactEmail!); toast.success('Copied'); }}
              className="shrink-0 text-muted-foreground transition-colors hover:text-foreground"
            >
              <Copy size={10} />
            </button>
          </div>
        )}

        {/* ── Tags ─────────────────────────────────────────────────────── */}
        {channel.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 px-4 pb-3">
            {channel.tags.map(tag => (
              <span
                key={tag}
                className="rounded-full border border-border/60 bg-muted/40 px-2 py-[2px] text-[10px] text-muted-foreground"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* ── Note preview ──────────────────────────────────────────────── */}
        {hasNote && (
          <button
            type="button"
            onClick={() => setNoteOpen(true)}
            className="mx-4 mb-3 w-auto cursor-pointer rounded-xl px-3 py-2 text-left transition-colors hover:opacity-90"
            style={{
              backgroundColor: overdue ? 'rgba(239,68,68,0.06)'
                : channel.noteCompleted ? 'rgba(34,197,94,0.06)'
                : 'var(--muted)',
              border: `1px solid ${
                overdue ? 'rgba(239,68,68,0.18)'
                : channel.noteCompleted ? 'rgba(34,197,94,0.18)'
                : 'var(--border)'
              }`,
            }}
          >
            <div className="mb-0.5 flex items-center gap-1.5">
              <span
                className="text-[10px] font-semibold"
                style={{ color: overdue ? '#ef4444' : channel.noteCompleted ? '#22c55e' : '#818cf8' }}
              >
                {overdue
                  ? `⚠ ${formatDue(channel.noteDueAt!)}`
                  : channel.noteCompleted ? '✓ Completed'
                  : channel.noteDueAt ? `📅 ${formatDue(channel.noteDueAt)}`
                  : '📝'}
              </span>
            </div>
            <p className="truncate text-[11px] leading-relaxed text-muted-foreground">
              {channel.notes!.slice(0, 72)}{channel.notes!.length > 72 ? '…' : ''}
            </p>
          </button>
        )}

        {/* ── Overdue alert ─────────────────────────────────────────────── */}
        {overdue && (
          <button
            type="button"
            onClick={() => setNoteOpen(true)}
            className="mx-4 mb-3 flex items-center gap-2 rounded-xl px-3 py-2 text-[11px] font-medium text-red-400 transition-opacity hover:opacity-80"
            style={{ background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.18)' }}
          >
            <AlertTriangle size={11} />
            Note overdue — tap to resolve
          </button>
        )}

      </div>

      <ChannelNoteDialog channel={channel} open={noteOpen} onClose={() => setNoteOpen(false)} />
    </>
  );
}
