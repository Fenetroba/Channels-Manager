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
  if (d <= 0)  return 'today';
  if (d < 7)   return `${d}d`;
  if (d < 30)  return `${Math.floor(d / 7)}w`;
  if (d < 365) return `${Math.floor(d / 30)}mo`;
  const y = Math.floor(d / 365), m = Math.floor((d % 365) / 30);
  return m ? `${y}y ${m}mo` : `${y}y`;
}

const STATUS_DOT: Record<string, string> = {
  active:   'bg-emerald-400',
  paused:   'bg-amber-400',
  archived: 'bg-zinc-400',
};

const CONNECTABLE = ['youtube'];

interface Props {
  channel: ChannelItem;
  onEdit:  (c: ChannelItem) => void;
  onDelete:(id: string) => void;
}

// ── Dropdown ──────────────────────────────────────────────────────────────────

function DropdownMenu({ channel, onEdit, onDelete, onConnect, connecting }: {
  channel: ChannelItem; onEdit: () => void; onDelete: () => void;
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
        className="flex h-7 w-7 items-center justify-center rounded-lg text-foreground/40 transition-colors hover:bg-foreground/5 hover:text-foreground/70"
      >
        <MoreVertical size={14} />
      </button>

      {open && (
        <div
          className="absolute right-0 top-9 z-50 w-52 overflow-hidden rounded-xl border border-foreground/10 bg-background py-1 shadow-2xl"
          onClick={e => e.stopPropagation()}
        >
          <DropItem icon={<Pencil size={13} />} label="Edit channel"
            onClick={() => { onEdit(); setOpen(false); }} />

          {CONNECTABLE.includes(channel.platform) ? (
            <DropItem
              icon={connecting ? <Loader2 size={13} className="animate-spin" /> : <Link2 size={13} />}
              label={connecting ? 'Connecting…' : `Connect ${pmeta.label}`}
              onClick={() => { onConnect(); setOpen(false); }}
              disabled={connecting}
            />
          ) : (
            <DropItem icon={<Zap size={13} />} label="Analytics coming soon"
              className="text-foreground/40"
              onClick={() => { toast.info(`${pmeta.label} analytics coming soon`); setOpen(false); }} />
          )}

          {channel.contactEmail && (
            <>
              <div className="my-1 h-px bg-foreground/8" />
              <DropItem
                icon={<Mail size={13} />}
                label={channel.contactEmail}
                sublabel="Click to copy"
                extra={<Copy size={10} className="text-foreground/30" />}
                onClick={() => { navigator.clipboard.writeText(channel.contactEmail!); toast.success('Email copied'); setOpen(false); }}
              />
              <DropItem icon={<ExternalLink size={13} />} label="Send email"
                onClick={() => { window.open(`mailto:${channel.contactEmail}`); setOpen(false); }} />
            </>
          )}

          <div className="my-1 h-px bg-foreground/8" />
          <DropItem icon={<Trash2 size={13} />} label="Archive channel"
            className="text-red-500/80"
            onClick={() => { onDelete(); setOpen(false); }} />
        </div>
      )}
    </div>
  );
}

function DropItem({ icon, label, sublabel, extra, onClick, disabled, className }: {
  icon: React.ReactNode; label: string; sublabel?: string;
  extra?: React.ReactNode; onClick: () => void; disabled?: boolean; className?: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'flex w-full items-center gap-2.5 px-3.5 py-2 text-left text-xs text-foreground/80 transition-colors hover:bg-foreground/5 disabled:opacity-40',
        className,
      )}
    >
      <span className="shrink-0 text-foreground/40">{icon}</span>
      <div className="min-w-0 flex-1">
        <span className="block truncate font-medium">{label}</span>
        {sublabel && <span className="mt-0.5 block text-[10px] text-foreground/40">{sublabel}</span>}
      </div>
      {extra}
    </button>
  );
}

// ── Card ──────────────────────────────────────────────────────────────────────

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
  const statusDot = STATUS_DOT[channel.status] ?? STATUS_DOT['active']!;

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
      <div className="group relative flex flex-col overflow-hidden rounded-2xl border border-foreground/8 bg-card shadow-sm transition-all duration-200 hover:shadow-[0_8px_30px_rgba(0,0,0,0.12)] hover:-translate-y-0.5">

        {/* ── Subtle top glow line ── */}
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-foreground/20 to-transparent" />

        {/* ── Header ── */}
        <div className="flex items-start gap-3.5 px-5 pt-5 pb-4">

          {/* Platform icon — clean white circle */}
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-foreground/8 bg-background shadow-sm">
            <PlatformIcon platform={channel.platform} size={20} bg={false} />
          </div>

          {/* Name + handle */}
          <div className="min-w-0 flex-1 pt-0.5">
            <h3 className="truncate text-[14px] font-semibold leading-snug tracking-tight text-foreground">
              {channel.name}
            </h3>
            {channel.handle && (
              <p className="mt-0.5 truncate text-xs text-foreground/50">
                @{channel.handle}
              </p>
            )}
          </div>

          {/* Status dot + menu */}
          <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
            <span
              title={channel.status}
              className={cn('h-2 w-2 rounded-full', statusDot)}
            />
            <DropdownMenu
              channel={channel}
              onEdit={() => onEdit(channel)}
              onDelete={() => { if (confirm('Archive this channel?')) onDelete(channel._id); }}
              onConnect={handleConnect}
              connecting={connecting}
            />
          </div>
        </div>

        {/* ── Taxonomy chips ── */}
        {(pm || category || subType) && (
          <div className="flex flex-wrap gap-1.5 px-5 pb-4">
            {pm && (
              <span className="inline-flex items-center gap-1 rounded-full border border-foreground/10 bg-foreground/4 px-2.5 py-[3px] text-[11px] font-medium text-foreground/70">
                {pm.emoji} {pm.label}
              </span>
            )}
            {subType && (
              <span className="inline-flex items-center gap-1 rounded-full border border-foreground/8 bg-foreground/3 px-2.5 py-[3px] text-[11px] text-foreground/50">
                {subType.emoji} {subType.label}
              </span>
            )}
            {category && (
              <span className="inline-flex items-center gap-1 rounded-full border border-foreground/8 bg-foreground/3 px-2.5 py-[3px] text-[11px] text-foreground/50">
                {category.emoji} {category.label}
              </span>
            )}
          </div>
        )}

        {/* ── Hairline divider ── */}
        <div className="mx-5 h-px bg-foreground/6" />

        {/* ── Stats row ── */}
        <div className="flex items-center justify-between px-5 py-3.5">
          <div className="flex items-center gap-4 text-xs text-foreground/50">
            <span className="flex items-center gap-1.5">
              <TrendingUp size={11} className="text-foreground/30" />
              <span className="font-medium tabular-nums text-foreground/70">{channel.postingGoal.perWeek}</span>
              <span>/ wk</span>
            </span>
            {channel.channelCreatedAt && (
              <span
                className="flex items-center gap-1 rounded-full border border-foreground/10 bg-foreground/4 px-2 py-[2px] text-[10px]"
                title={`Created: ${new Date(channel.channelCreatedAt).toLocaleDateString()}`}
              >
                <Clock size={9} className="text-foreground/30" />
                {formatAge(channel.channelCreatedAt)}
              </span>
            )}
          </div>

          {/* Note button */}
          <button
            type="button"
            title={overdue ? 'Note overdue' : channel.noteCompleted ? 'Note done' : hasNote ? 'View note' : 'Add note'}
            onClick={() => setNoteOpen(true)}
            className="relative flex h-7 w-7 items-center justify-center rounded-lg border border-foreground/10 text-foreground/40 transition-all hover:border-foreground/20 hover:bg-foreground/5 hover:text-foreground/70"
            style={noteColor ? { borderColor: `${noteColor}40`, color: noteColor, backgroundColor: `${noteColor}0c` } : {}}
          >
            {overdue
              ? <AlertTriangle size={12} />
              : channel.noteCompleted ? <CheckCircle2 size={12} />
              : <NotebookPen size={12} />}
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

        {/* ── Contact email ── */}
        {channel.contactEmail && (
          <div className="mx-5 mb-4 flex items-center gap-2 rounded-xl border border-foreground/8 bg-foreground/3 px-3 py-2">
            <Mail size={11} className="shrink-0 text-foreground/40" />
            <a
              href={`mailto:${channel.contactEmail}`}
              className="min-w-0 flex-1 truncate text-[11px] text-foreground/60 no-underline hover:text-foreground/80"
            >
              {channel.contactEmail}
            </a>
            <button
              type="button"
              onClick={() => { navigator.clipboard.writeText(channel.contactEmail!); toast.success('Copied'); }}
              className="shrink-0 text-foreground/30 transition-colors hover:text-foreground/60"
            >
              <Copy size={10} />
            </button>
          </div>
        )}

        {/* ── Tags ── */}
        {channel.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 px-5 pb-4">
            {channel.tags.map(tag => (
              <span
                key={tag}
                className="rounded-full border border-foreground/8 bg-foreground/3 px-2 py-[2px] text-[10px] text-foreground/50"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        {/* ── Note preview ── */}
        {hasNote && (
          <button
            type="button"
            onClick={() => setNoteOpen(true)}
            className="mx-5 mb-4 cursor-pointer rounded-xl border border-foreground/8 bg-foreground/3 px-3.5 py-2.5 text-left transition-colors hover:bg-foreground/6"
          >
            <p className="mb-0.5 text-[10px] font-semibold uppercase tracking-wide text-foreground/40">
              {overdue
                ? `⚠ ${formatDue(channel.noteDueAt!)}`
                : channel.noteCompleted ? '✓ Done'
                : channel.noteDueAt ? `Due ${formatDue(channel.noteDueAt)}`
                : 'Note'}
            </p>
            <p className="truncate text-[11px] leading-relaxed text-foreground/60">
              {channel.notes!.slice(0, 72)}{channel.notes!.length > 72 ? '…' : ''}
            </p>
          </button>
        )}

        {/* ── Overdue banner ── */}
        {overdue && (
          <button
            type="button"
            onClick={() => setNoteOpen(true)}
            className="mx-5 mb-4 flex items-center gap-2 rounded-xl border border-red-500/20 bg-red-500/6 px-3.5 py-2 text-[11px] font-medium text-red-500/80 transition-opacity hover:opacity-80"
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
