'use client';

import { useState, useRef, useEffect } from 'react';
import {
  MoreVertical, Pencil, Trash2, Link2, Loader2, NotebookPen,
  AlertTriangle, CheckCircle2, Mail, Copy, ExternalLink, Clock,
} from 'lucide-react';
import type { ChannelItem } from '@/store/api/channelsApi';
import { getCategoryMeta } from '@/lib/channelCategories';
import { getPlatformMeta, PlatformIcon } from '@/lib/platformMeta';
import { useStartGoogleOAuthMutation } from '@/store/api/oauthApi';
import { ChannelNoteDialog } from './ChannelNoteDialog';
import { toast } from 'sonner';
import { PURPOSE_META, getSubTypeMeta } from '@/lib/channelPurpose';
import type { ChannelPurpose } from '@channel-manager/shared';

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

/** Returns a human-friendly age string from a channel creation date */
function formatChannelAge(isoDate: string): string {
  const days = Math.floor((Date.now() - new Date(isoDate).getTime()) / 86_400_000);
  if (days < 0)   return '';
  if (days === 0) return 'created today';
  if (days < 7)   return `${days}d old`;
  if (days < 30)  return `${Math.floor(days / 7)}w old`;
  if (days < 365) return `${Math.floor(days / 30)}mo old`;
  const years = Math.floor(days / 365);
  const rem   = Math.floor((days % 365) / 30);
  return rem > 0 ? `${years}y ${rem}mo old` : `${years}y old`;
}

const STATUS_COLOR: Record<string, string> = {
  active:   '#22c55e',
  paused:   '#f59e0b',
  archived: '#94a3b8',
};

const CONNECTABLE = ['youtube'];

interface Props {
  channel: ChannelItem;
  onEdit:  (channel: ChannelItem) => void;
  onDelete:(id: string) => void;
}

// ── Kebab / 3-dot menu ────────────────────────────────────────────────────────
function KebabMenu({
  channel,
  onEdit,
  onDelete,
  onConnect,
  connecting,
}: {
  channel: ChannelItem;
  onEdit: () => void;
  onDelete: () => void;
  onConnect: () => void;
  connecting: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    if (open) document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [open]);

  const pmeta    = getPlatformMeta(channel.platform);
  const canConn  = CONNECTABLE.includes(channel.platform);

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setOpen((v) => !v); }}
        style={{
          width: 28, height: 28, borderRadius: 6, display: 'flex', alignItems: 'center',
          justifyContent: 'center', border: '1px solid transparent',
          background: 'none', cursor: 'pointer', color: 'var(--muted-foreground)',
          transition: 'all 0.15s',
        }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = 'var(--accent)'; (e.currentTarget as HTMLButtonElement).style.borderColor = 'var(--border)'; }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = 'transparent'; (e.currentTarget as HTMLButtonElement).style.borderColor = 'transparent'; }}
      >
        <MoreVertical size={15} />
      </button>

      {open && (
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            position: 'absolute', top: 32, right: 0, zIndex: 50, minWidth: 180,
            backgroundColor: 'var(--card)', borderRadius: 10,
            border: '1px solid var(--border)',
            boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
            overflow: 'hidden',
            animation: 'fadeIn 0.1s ease',
          }}
        >
          <MenuItem icon={<Pencil size={13} />} label="Edit channel" onClick={() => { onEdit(); setOpen(false); }} />

          {canConn && (
            <MenuItem
              icon={connecting ? <Loader2 size={13} className="animate-spin" /> : <Link2 size={13} />}
              label={connecting ? 'Connecting…' : `Connect ${pmeta.label}`}
              color={pmeta.color}
              onClick={() => { onConnect(); setOpen(false); }}
              disabled={connecting}
            />
          )}

          {!canConn && (
            <MenuItem
              icon={<Link2 size={13} />}
              label="Analytics coming soon"
              color="var(--muted-foreground)"
              onClick={() => {
                toast.info(`${pmeta.label} analytics coming soon`);
                setOpen(false);
              }}
            />
          )}

          {channel.contactEmail && (
            <>
              <Divider />
              <MenuItem
                icon={<Mail size={13} />}
                label={channel.contactEmail}
                sublabel="Contact email"
                onClick={() => {
                  navigator.clipboard.writeText(channel.contactEmail!);
                  toast.success('Email copied');
                  setOpen(false);
                }}
                extra={<Copy size={11} style={{ opacity: 0.5 }} />}
              />
              <MenuItem
                icon={<ExternalLink size={13} />}
                label="Send email"
                onClick={() => { window.open(`mailto:${channel.contactEmail}`); setOpen(false); }}
              />
            </>
          )}

          <Divider />
          <MenuItem
            icon={<Trash2 size={13} />}
            label="Archive channel"
            color="#ef4444"
            onClick={() => { onDelete(); setOpen(false); }}
          />
        </div>
      )}
    </div>
  );
}

function MenuItem({
  icon, label, sublabel, color, onClick, disabled, extra,
}: {
  icon: React.ReactNode;
  label: string;
  sublabel?: string;
  color?: string;
  onClick: () => void;
  disabled?: boolean;
  extra?: React.ReactNode;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={{
        width: '100%', display: 'flex', alignItems: 'center', gap: 9,
        padding: '8px 12px', background: 'none', border: 'none',
        cursor: disabled ? 'not-allowed' : 'pointer', textAlign: 'left',
        color: color ?? 'var(--foreground)', opacity: disabled ? 0.5 : 1,
        fontSize: 12, fontWeight: 400, transition: 'background 0.1s',
      }}
      onMouseEnter={(e) => { if (!disabled) (e.currentTarget as HTMLButtonElement).style.backgroundColor = 'var(--accent)'; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLButtonElement).style.backgroundColor = 'transparent'; }}
    >
      <span style={{ flexShrink: 0, opacity: 0.8 }}>{icon}</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{label}</span>
        {sublabel && <span style={{ display: 'block', fontSize: 10, color: 'var(--muted-foreground)', marginTop: 1 }}>{sublabel}</span>}
      </div>
      {extra && <span style={{ flexShrink: 0 }}>{extra}</span>}
    </button>
  );
}

function Divider() {
  return <div style={{ height: 1, backgroundColor: 'var(--border)', margin: '3px 0' }} />;
}

// ── Main card ─────────────────────────────────────────────────────────────────
export function ChannelCard({ channel, onEdit, onDelete }: Props) {
  const category    = getCategoryMeta(channel.niche);
  const pmeta       = getPlatformMeta(channel.platform);
  const [startOAuth, { isLoading: connecting }] = useStartGoogleOAuthMutation();
  const [noteOpen, setNoteOpen] = useState(false);

  const hasNote  = !!channel.notes?.trim();
  const overdue  = isOverdue(channel.noteDueAt, channel.noteCompleted);
  const dueToday = !overdue && channel.noteDueAt &&
    new Date(channel.noteDueAt).toISOString().slice(0, 10) === new Date().toISOString().slice(0, 10) &&
    !channel.noteCompleted;

  const noteColor = overdue ? '#ef4444' : channel.noteCompleted ? '#22c55e' : hasNote ? '#6366f1' : undefined;

  // Purpose metadata
  const pm      = channel.purpose ? PURPOSE_META[channel.purpose as ChannelPurpose] : null;
  const subType = channel.purpose ? getSubTypeMeta(
    channel.purpose,
    channel.purpose === 'monetization' ? channel.monetizationType : channel.advertisingType,
  ) : null;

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
      <div
        style={{
          borderRadius: 14, border: '1px solid var(--border)',
          backgroundColor: 'var(--card)',
          display: 'flex', flexDirection: 'column',
          overflow: 'hidden', transition: 'box-shadow 0.15s',
        }}
        onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.boxShadow = '0 4px 20px rgba(0,0,0,0.08)'; }}
        onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.boxShadow = 'none'; }}
      >
        {/* ── Top band with platform color accent ── */}
        <div style={{ height: 3, backgroundColor:'var(--muted-foreground)', opacity: 0.7 }} />

        {/* ── Header ── */}
        <div style={{ padding: '12px 14px 0', display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          {/* Platform icon bubble */}
          <div style={{
            width: 36, height: 36, borderRadius: 10, flexShrink: 0,
            backgroundColor: "#ffffff", border: `1px solid ${pmeta.color}30`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>
            <PlatformIcon platform={channel.platform} size={16} bg={false} />
          </div>

          {/* Name + handle */}
          <div style={{ flex: 1, minWidth: 0, paddingTop: 1 }}>
            <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--foreground)', margin: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {channel.name}
            </p>
            {channel.handle && (
              <p style={{ fontSize: 11, color: 'var(--muted-foreground)', margin: '1px 0 0' }}>
                @{channel.handle}
              </p>
            )}
          </div>

          {/* Status dot + 3-dot menu */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
            <span
              title={channel.status}
              style={{
                width: 8, height: 8, borderRadius: '50%',
                backgroundColor: STATUS_COLOR[channel.status] ?? '#94a3b8',
                flexShrink: 0, marginTop: 2,
              }}
            />
            <KebabMenu
              channel={channel}
              onEdit={() => onEdit(channel)}
              onDelete={() => {
                if (confirm('Archive this channel?')) onDelete(channel._id);
              }}
              onConnect={handleConnect}
              connecting={connecting}
            />
          </div>
        </div>

        {/* ── Body ── */}
        <div style={{ padding: '10px 14px 14px', display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>

          {/* Purpose + sub-type */}
          {pm && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11,
                fontWeight: 600, padding: '2px 8px', borderRadius: 20,
                color: pm.color, backgroundColor: `black`, border: `1px solid ${pm.color}35`,
              }}>
                {pm.emoji} {pm.label}
              </span>
              {subType && (
                <span style={{
                  display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11,
                  fontWeight: 500, padding: '2px 8px', borderRadius: 20,
                  color: 'var(--muted-foreground)', backgroundColor: 'var(--accent)',
                  border: '1px solid var(--border)',
                }}>
                  {subType.emoji} {subType.label}
                </span>
              )}
            </div>
          )}


          {/* Category */}
          {category && (
            <div>
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 11,
                fontWeight: 500, padding: '2px 8px', borderRadius: 20,
                color: category.color, backgroundColor: `${category.color}15`,
                border: `1px solid ${category.color}35`,
              }}>
                {category.emoji} {category.label}
              </span>
            </div>
          )}

          {/* Contact email */}
          {channel.contactEmail && (
            <div style={{
              display: 'flex', alignItems: 'center', gap: 6, padding: '5px 8px',
              borderRadius: 7, backgroundColor: 'var(--accent)', border: '1px solid var(--border)',
            }}>
              <Mail size={11} style={{ color: '#6366f1', flexShrink: 0 }} />
              <a
                href={`mailto:${channel.contactEmail}`}
                style={{
                  fontSize: 11, color: 'var(--foreground)', flex: 1,
                  overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                  textDecoration: 'none',
                }}
              >
                {channel.contactEmail}
              </a>
              <button
                type="button"
                onClick={() => { navigator.clipboard.writeText(channel.contactEmail!); toast.success('Email copied'); }}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)', display: 'flex', padding: 0 }}
              >
                <Copy size={11} />
              </button>
            </div>
          )}

          {/* Tags */}
          {channel.tags.length > 0 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
              {channel.tags.map((tag) => (
                <span key={tag} style={{
                  fontSize: 10, padding: '2px 7px', borderRadius: 20,
                  backgroundColor: 'var(--accent)', border: '1px solid var(--border)',
                  color: 'var(--muted-foreground)',
                }}>
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Footer row: goal + age + note button */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 'auto', paddingTop: 4, gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
              <span style={{ fontSize: 11, color: 'var(--muted-foreground)', whiteSpace: 'nowrap' }}>
                🎯 {channel.postingGoal.perWeek}× / week
              </span>
              {channel.channelCreatedAt && (
                <span
                  title={`Channel created: ${new Date(channel.channelCreatedAt).toLocaleDateString()}`}
                  style={{
                    display: 'inline-flex', alignItems: 'center', gap: 3,
                    fontSize: 10, fontWeight: 500,
                    color: 'var(--muted-foreground)',
                    backgroundColor: 'var(--accent)',
                    border: '1px solid var(--border)',
                    padding: '1px 6px', borderRadius: 20,
                    whiteSpace: 'nowrap',
                  }}
                >
                  <Clock size={9} />
                  {formatChannelAge(channel.channelCreatedAt)}
                </span>
              )}
            </div>

            <button
              type="button"
              title={overdue ? 'Note overdue' : channel.noteCompleted ? 'Note done' : hasNote ? 'View note' : 'Add note'}
              onClick={() => setNoteOpen(true)}
              style={{
                position: 'relative', width: 26, height: 26, borderRadius: 6, flexShrink: 0,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: `1px solid ${noteColor ?? 'var(--border)'}`,
                backgroundColor: noteColor ? `${noteColor}12` : 'transparent',
                color: noteColor ?? 'var(--muted-foreground)',
                cursor: 'pointer', transition: 'all 0.15s',
              }}
            >
              {overdue ? <AlertTriangle size={12} />
                : channel.noteCompleted ? <CheckCircle2 size={12} />
                : <NotebookPen size={12} />}
              {overdue && (
                <span style={{
                  position: 'absolute', top: -3, right: -3, width: 7, height: 7,
                  borderRadius: '50%', backgroundColor: '#ef4444', border: '1px solid var(--card)',
                  animation: 'pulse 1.5s infinite',
                }} />
              )}
              {!overdue && hasNote && !channel.noteCompleted && (
                <span style={{
                  position: 'absolute', top: -3, right: -3, width: 7, height: 7,
                  borderRadius: '50%', backgroundColor: '#6366f1', border: '1px solid var(--card)',
                }} />
              )}
            </button>
          </div>

          {/* Note preview */}
          {hasNote && (
            <div
              onClick={() => setNoteOpen(true)}
              style={{
                cursor: 'pointer', padding: '5px 8px', borderRadius: 7,
                backgroundColor: overdue ? 'rgba(239,68,68,0.06)' : channel.noteCompleted ? 'rgba(34,197,94,0.06)' : 'var(--accent)',
                border: `1px solid ${overdue ? 'rgba(239,68,68,0.25)' : channel.noteCompleted ? 'rgba(34,197,94,0.25)' : 'var(--border)'}`,
              }}
            >
              <span style={{ fontSize: 10, fontWeight: 600, color: overdue ? '#ef4444' : channel.noteCompleted ? '#22c55e' : '#6366f1' }}>
                {overdue ? `⚠ ${formatDue(channel.noteDueAt!)}` : channel.noteCompleted ? '✓ Done' : channel.noteDueAt ? `📅 ${formatDue(channel.noteDueAt)}` : '📝 Note'}
              </span>
              <p style={{ fontSize: 11, color: 'var(--muted-foreground)', margin: '2px 0 0', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {channel.notes!.slice(0, 55)}{channel.notes!.length > 55 ? '…' : ''}
              </p>
            </div>
          )}

          {overdue && (
            <div
              onClick={() => setNoteOpen(true)}
              style={{
                display: 'flex', alignItems: 'center', gap: 5, padding: '5px 8px',
                borderRadius: 7, cursor: 'pointer',
                backgroundColor: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)',
                color: '#ef4444', fontSize: 11, fontWeight: 500,
              }}
            >
              <AlertTriangle size={11} /> Note overdue — tap to resolve
            </div>
          )}
        </div>
      </div>

      <ChannelNoteDialog channel={channel} open={noteOpen} onClose={() => setNoteOpen(false)} />
    </>
  );
}
