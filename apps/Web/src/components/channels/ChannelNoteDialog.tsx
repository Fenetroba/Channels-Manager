'use client';

import { useEffect, useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { StickyNote, Loader2, Save, Calendar, CheckCircle2, Circle, AlertTriangle } from 'lucide-react';
import { toast } from 'sonner';
import { useUpdateChannelMutation, type ChannelItem } from '@/store/api/channelsApi';

interface Props {
  channel: ChannelItem | null;
  open: boolean;
  onClose: () => void;
}

function isOverdue(dueAt?: string, completed?: boolean): boolean {
  if (!dueAt || completed) return false;
  return new Date(dueAt).getTime() < Date.now();
}

function daysOverdue(dueAt: string): number {
  return Math.floor((Date.now() - new Date(dueAt).getTime()) / 86_400_000);
}

/** Convert ISO string → value usable by <input type="date"> */
function isoToDateInput(iso?: string): string {
  if (!iso) return '';
  return new Date(iso).toISOString().slice(0, 10);
}

export function ChannelNoteDialog({ channel, open, onClose }: Props) {
  const [updateChannel, { isLoading: saving }] = useUpdateChannelMutation();
  const [text, setText]           = useState('');
  const [dueAt, setDueAt]         = useState('');
  const [completed, setCompleted] = useState(false);

  // Load the current note when the dialog opens
  useEffect(() => {
    if (open && channel) {
      setText(channel.notes ?? '');
      setDueAt(isoToDateInput(channel.noteDueAt));
      setCompleted(channel.noteCompleted ?? false);
    }
  }, [open, channel]);

  // Warn immediately if this note is already overdue when opening
  useEffect(() => {
    if (open && isOverdue(channel?.noteDueAt, channel?.noteCompleted)) {
      toast.warning(`Note for "${channel?.name}" is overdue!`, {
        description: `${daysOverdue(channel!.noteDueAt!)} day(s) past due — please finish it.`,
        duration: 6000,
        icon: <AlertTriangle size={16} style={{ color: '#ef4444' }} />,
      });
    }
  }, [open, channel]);

  async function handleSave() {
    if (!channel) return;
    try {
      const body: Record<string, unknown> = {
        notes: text,
        noteCompleted: completed,
      };
      // Only send noteDueAt if the user picked a date, otherwise clear it
      if (dueAt) {
        // Set to end of the selected day so the due date feels inclusive
        body['noteDueAt'] = new Date(`${dueAt}T23:59:59`).toISOString();
      } else {
        body['noteDueAt'] = undefined;
      }

      await updateChannel({ id: channel._id, body }).unwrap();
      toast.success('Note saved');
      onClose();
    } catch {
      toast.error('Failed to save note');
    }
  }

  const remaining = 2000 - text.length;
  const overdue    = isOverdue(dueAt ? new Date(`${dueAt}T23:59:59`).toISOString() : undefined, completed);
  const dueToday  = !overdue && dueAt === new Date().toISOString().slice(0, 10);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <StickyNote size={15} style={{ color: '#6366f1' }} />
            Channel note
          </DialogTitle>
          <p className="text-xs text-muted-foreground -mt-1">
            {channel?.name} — keep problems, fixes, income info, or anything
            worth remembering here. Set a due date to get reminded.
          </p>
        </DialogHeader>

        <div className="space-y-1">
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value.slice(0, 2000))}
            placeholder={'Example:\n• Fixed OAuth redirect on Nov 25\n• Income: ~$120/mo from AdSense\n• Best posting time: 18:00'}
            rows={8}
            className="resize-none"
            autoFocus
          />
          <span
            className="text-xs block text-right"
            style={{ color: remaining < 100 ? '#ef4444' : 'var(--muted-foreground)' }}
          >
            {remaining} characters left
          </span>
        </div>

        {/* Due date + completed row */}
        <div className="flex items-center gap-4">
          <div className="flex-1 space-y-1">
            <Label htmlFor="note-due" className="flex items-center gap-1.5 text-xs">
              <Calendar size={12} /> Due date (optional)
            </Label>
            <input
              id="note-due"
              type="date"
              value={dueAt}
              min={undefined}
              onChange={(e) => setDueAt(e.target.value)}
              style={{
                height: 34, borderRadius: 6, fontSize: 13,
                border: `1px solid ${overdue ? '#ef4444' : 'var(--border)'}`,
                backgroundColor: 'var(--background)', color: 'var(--foreground)',
                padding: '0 10px', outline: 'none', width: '100%',
              }}
            />
          </div>

          {/* Completed toggle */}
          <button
            type="button"
            onClick={() => setCompleted((v) => !v)}
            className="flex items-center gap-2 mt-5"
            style={{
              background: 'none', border: 'none', cursor: 'pointer',
              color: completed ? '#22c55e' : 'var(--muted-foreground)',
              fontSize: 13, fontWeight: completed ? 600 : 400,
            }}
          >
            {completed
              ? <CheckCircle2 size={18} />
              : <Circle size={18} />
            }
            {completed ? 'Completed' : 'Mark done'}
          </button>
        </div>

        {/* Overdue / due-today alert */}
        {overdue && (
          <div
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '8px 12px', borderRadius: 8,
              backgroundColor: 'rgba(239,68,68,0.1)',
              border: '1px solid rgba(239,68,68,0.3)',
              color: '#ef4444', fontSize: 12, fontWeight: 500,
            }}
          >
            <AlertTriangle size={14} />
            This note is overdue by {daysOverdue(new Date(`${dueAt}T23:59:59`).toISOString())} day(s)!
            Mark it done or update the due date.
          </div>
        )}
        {dueToday && !completed && (
          <div
            style={{
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '8px 12px', borderRadius: 8,
              backgroundColor: 'rgba(245,158,11,0.1)',
              border: '1px solid rgba(245,158,11,0.3)',
              color: '#f59e0b', fontSize: 12, fontWeight: 500,
            }}
          >
            <Calendar size={14} />
            This note is due today — don't forget it!
          </div>
        )}

        <div className="flex items-center justify-end gap-2 pt-1">
          <Button variant="outline" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving
              ? <><Loader2 size={13} className="mr-1 animate-spin" /> Saving…</>
              : <><Save size={13} className="mr-1" /> Save note</>
            }
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
