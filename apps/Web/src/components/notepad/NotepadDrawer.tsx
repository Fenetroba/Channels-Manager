'use client';

import { useEffect, useRef, useState } from 'react';
import {
  X, Plus, Pin, PinOff, Trash2, Link2, ExternalLink,
  Search, StickyNote, ChevronLeft,
} from 'lucide-react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import {
  closeNotepad, addNote, updateNote, deleteNote,
  togglePin, addLink, removeLink, setActiveNote, hydrateNotes,
  type Note, type NoteColor, type NoteLink,
} from '@/store/slices/notepadSlice';

// ── colour palette ───────────────────────────────────────────────────────────
const COLOR_MAP: Record<NoteColor, { bg: string; border: string; dot: string }> = {
  default: { bg: 'var(--card)',         border: 'var(--border)',   dot: 'var(--muted-foreground)' },
  yellow:  { bg: '#fefce8',             border: '#fde047',         dot: '#eab308' },
  blue:    { bg: '#eff6ff',             border: '#93c5fd',         dot: '#3b82f6' },
  green:   { bg: '#f0fdf4',             border: '#86efac',         dot: '#22c55e' },
  red:     { bg: '#fff1f2',             border: '#fca5a5',         dot: '#ef4444' },
  purple:  { bg: '#faf5ff',             border: '#d8b4fe',         dot: '#a855f7' },
};
const COLORS: NoteColor[] = ['default', 'yellow', 'blue', 'green', 'red', 'purple'];

function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function getFavicon(url: string): string {
  try {
    const { hostname } = new URL(url.startsWith('http') ? url : `https://${url}`);
    return `https://www.google.com/s2/favicons?domain=${hostname}&sz=32`;
  } catch {
    return '';
  }
}

function normaliseUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return trimmed.startsWith('http://') || trimmed.startsWith('https://')
    ? trimmed
    : `https://${trimmed}`;
}

// ── Link adder ───────────────────────────────────────────────────────────────
function LinkAdder({ noteId }: { noteId: string }) {
  const dispatch = useAppDispatch();
  const [url, setUrl]     = useState('');
  const [label, setLabel] = useState('');
  const [open, setOpen]   = useState(false);

  function handleAdd() {
    const normUrl = normaliseUrl(url);
    if (!normUrl) return;
    dispatch(
      addLink({
        noteId,
        link: {
          id: crypto.randomUUID(),
          url: normUrl,
          label: label.trim() || normUrl,
        },
      }),
    );
    setUrl('');
    setLabel('');
    setOpen(false);
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        style={{
          display: 'flex', alignItems: 'center', gap: 4, fontSize: 11,
          color: 'var(--muted-foreground)', background: 'none', border: 'none',
          cursor: 'pointer', padding: '2px 0',
        }}
      >
        <Link2 size={12} /> Add link
      </button>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 4 }}>
      <input
        autoFocus
        placeholder="URL (e.g. https://…)"
        value={url}
        onChange={(e) => setUrl(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
        style={inputStyle}
      />
      <input
        placeholder="Label (optional)"
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleAdd()}
        style={inputStyle}
      />
      <div style={{ display: 'flex', gap: 6 }}>
        <button onClick={handleAdd} style={smallBtnStyle('#6366f1', 'white')}>
          Add
        </button>
        <button onClick={() => { setOpen(false); setUrl(''); setLabel(''); }} style={smallBtnStyle('transparent', 'var(--muted-foreground)', '1px solid var(--border)')}>
          Cancel
        </button>
      </div>
    </div>
  );
}

const inputStyle: React.CSSProperties = {
  fontSize: 12, padding: '4px 8px', borderRadius: 6,
  border: '1px solid var(--border)', background: 'var(--background)',
  color: 'var(--foreground)', outline: 'none', width: '100%',
};

function smallBtnStyle(bg: string, color: string, border = 'none'): React.CSSProperties {
  return {
    fontSize: 11, padding: '3px 10px', borderRadius: 6,
    border, background: bg, color, cursor: 'pointer', fontWeight: 500,
  };
}

// ── Note editor panel ────────────────────────────────────────────────────────
function NoteEditor({ note, onBack }: { note: Note; onBack: () => void }) {
  const dispatch = useAppDispatch();
  const titleRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    titleRef.current?.focus();
  }, [note.id]);

  const colors = COLOR_MAP[note.color];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Editor toolbar */}
      <div
        style={{
          display: 'flex', alignItems: 'center', gap: 6,
          padding: '8px 12px', borderBottom: '1px solid var(--border)',
          flexShrink: 0,
        }}
      >
        <button onClick={onBack} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12 }}>
          <ChevronLeft size={14} /> All notes
        </button>
        <div style={{ flex: 1 }} />

        {/* colour picker */}
        <div style={{ display: 'flex', gap: 4 }}>
          {COLORS.map((c) => (
            <button
              key={c}
              title={c}
              onClick={() => dispatch(updateNote({ id: note.id, color: c }))}
              style={{
                width: 14, height: 14, borderRadius: '50%',
                background: COLOR_MAP[c].dot,
                border: note.color === c ? '2px solid var(--foreground)' : '2px solid transparent',
                cursor: 'pointer', padding: 0, flexShrink: 0,
              }}
            />
          ))}
        </div>

        <button
          title={note.pinned ? 'Unpin' : 'Pin'}
          onClick={() => dispatch(togglePin(note.id))}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: note.pinned ? '#6366f1' : 'var(--muted-foreground)', display: 'flex' }}
        >
          {note.pinned ? <Pin size={14} /> : <PinOff size={14} />}
        </button>

        <button
          title="Delete note"
          onClick={() => { dispatch(deleteNote(note.id)); onBack(); }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', display: 'flex' }}
        >
          <Trash2 size={14} />
        </button>
      </div>

      {/* Scrollable content */}
      <div
        style={{
          flex: 1, overflowY: 'auto', padding: 16,
          backgroundColor: colors.bg,
          display: 'flex', flexDirection: 'column', gap: 10,
        }}
      >
        {/* Title */}
        <textarea
          ref={titleRef}
          placeholder="Title"
          value={note.title}
          onChange={(e) => dispatch(updateNote({ id: note.id, title: e.target.value }))}
          rows={1}
          style={{
            width: '100%', resize: 'none', border: 'none', outline: 'none',
            background: 'transparent', fontSize: 15, fontWeight: 600,
            color: 'var(--foreground)', lineHeight: 1.4,
            fontFamily: 'inherit', overflow: 'hidden',
          }}
          onInput={(e) => {
            const el = e.currentTarget;
            el.style.height = 'auto';
            el.style.height = `${el.scrollHeight}px`;
          }}
        />

        {/* Body */}
        <textarea
          placeholder="Write anything… ideas, notes, reminders"
          value={note.body}
          onChange={(e) => dispatch(updateNote({ id: note.id, body: e.target.value }))}
          style={{
            width: '100%', resize: 'none', border: 'none', outline: 'none',
            background: 'transparent', fontSize: 13, lineHeight: 1.6,
            color: 'var(--foreground)', fontFamily: 'inherit', minHeight: 120,
            flex: 1,
          }}
        />

        {/* Links section */}
        {note.links.length > 0 && (
          <div
            style={{
              borderRadius: 8, border: `1px solid ${colors.border}`,
              overflow: 'hidden', backgroundColor: 'var(--background)',
            }}
          >
            <div style={{ padding: '6px 10px', fontSize: 11, fontWeight: 600, color: 'var(--muted-foreground)', borderBottom: `1px solid ${colors.border}` }}>
              REFERENCES
            </div>
            {note.links.map((lnk) => (
              <LinkRow
                key={lnk.id}
                link={lnk}
                onRemove={() => dispatch(removeLink({ noteId: note.id, linkId: lnk.id }))}
              />
            ))}
          </div>
        )}

        <LinkAdder noteId={note.id} />

        <p style={{ fontSize: 10, color: 'var(--muted-foreground)', marginTop: 'auto' }}>
          Updated {formatRelative(note.updatedAt)}
        </p>
      </div>
    </div>
  );
}

function LinkRow({ link, onRemove }: { link: NoteLink; onRemove: () => void }) {
  const favicon = getFavicon(link.url);
  return (
    <div
      style={{
        display: 'flex', alignItems: 'center', gap: 8,
        padding: '6px 10px', borderBottom: '1px solid var(--border)',
      }}
    >
      {favicon && (
        <img src={favicon} alt="" width={14} height={14} style={{ borderRadius: 2, flexShrink: 0 }} />
      )}
      <span style={{ flex: 1, fontSize: 12, color: 'var(--foreground)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
        {link.label}
      </span>
      <a href={link.url} target="_blank" rel="noreferrer" style={{ color: 'var(--muted-foreground)', display: 'flex' }}>
        <ExternalLink size={12} />
      </a>
      <button
        onClick={onRemove}
        style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', display: 'flex', padding: 0 }}
      >
        <X size={12} />
      </button>
    </div>
  );
}

// ── Notes list panel ─────────────────────────────────────────────────────────
function NotesList({
  notes,
  onSelect,
  onNew,
}: {
  notes: Note[];
  onSelect: (id: string) => void;
  onNew: () => void;
}) {
  const dispatch  = useAppDispatch();
  const [q, setQ] = useState('');

  const filtered = notes.filter((n) =>
    q === '' ||
    n.title.toLowerCase().includes(q.toLowerCase()) ||
    n.body.toLowerCase().includes(q.toLowerCase()),
  );

  const pinned   = filtered.filter((n) => n.pinned);
  const unpinned = filtered.filter((n) => !n.pinned);

  function NoteCard({ note }: { note: Note }) {
    const colors = COLOR_MAP[note.color];
    const preview = note.body.replace(/\n+/g, ' ').slice(0, 80);

    return (
      <div
        onClick={() => onSelect(note.id)}
        style={{
          borderRadius: 10, padding: '10px 12px', cursor: 'pointer',
          border: `1px solid ${colors.border}`,
          backgroundColor: colors.bg,
          transition: 'opacity 0.15s',
          position: 'relative',
        }}
        onMouseEnter={(e) => (e.currentTarget.style.opacity = '0.85')}
        onMouseLeave={(e) => (e.currentTarget.style.opacity = '1')}
      >
        {note.pinned && (
          <Pin size={10} style={{ position: 'absolute', top: 8, right: 8, color: '#6366f1' }} />
        )}
        <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--foreground)', marginBottom: 2, paddingRight: 14, lineHeight: 1.3 }}>
          {note.title || <span style={{ color: 'var(--muted-foreground)', fontStyle: 'italic', fontWeight: 400 }}>Untitled</span>}
        </p>
        {preview && (
          <p style={{ fontSize: 11, color: 'var(--muted-foreground)', lineHeight: 1.4 }}>
            {preview}{note.body.length > 80 ? '…' : ''}
          </p>
        )}
        <div style={{ display: 'flex', gap: 8, marginTop: 6, alignItems: 'center' }}>
          <span style={{ fontSize: 10, color: 'var(--muted-foreground)' }}>{formatRelative(note.updatedAt)}</span>
          {note.links.length > 0 && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 2, fontSize: 10, color: 'var(--muted-foreground)' }}>
              <Link2 size={10} /> {note.links.length}
            </span>
          )}
        </div>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Search + new */}
      <div style={{ padding: '10px 12px', borderBottom: '1px solid var(--border)', display: 'flex', gap: 6, flexShrink: 0 }}>
        <div style={{ flex: 1, position: 'relative' }}>
          <Search size={12} style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', color: 'var(--muted-foreground)' }} />
          <input
            placeholder="Search notes…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            style={{ ...inputStyle, paddingLeft: 24, width: '100%', boxSizing: 'border-box' }}
          />
        </div>
        <button
          onClick={onNew}
          title="New note"
          style={{
            width: 30, height: 30, borderRadius: 8, flexShrink: 0,
            background: '#6366f1', color: 'white', border: 'none',
            cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <Plus size={15} />
        </button>
      </div>

      {/* List */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {filtered.length === 0 && (
          <div style={{ textAlign: 'center', color: 'var(--muted-foreground)', fontSize: 12, paddingTop: 40 }}>
            {q ? 'No notes match your search.' : (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                <StickyNote size={28} style={{ opacity: 0.3 }} />
                <p>No notes yet.</p>
                <button onClick={onNew} style={smallBtnStyle('#6366f1', 'white')}>Create your first note</button>
              </div>
            )}
          </div>
        )}

        {pinned.length > 0 && (
          <>
            <p style={{ fontSize: 10, fontWeight: 600, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: 1 }}>Pinned</p>
            {pinned.map((n) => <NoteCard key={n.id} note={n} />)}
            {unpinned.length > 0 && (
              <p style={{ fontSize: 10, fontWeight: 600, color: 'var(--muted-foreground)', textTransform: 'uppercase', letterSpacing: 1, marginTop: 4 }}>Notes</p>
            )}
          </>
        )}
        {unpinned.map((n) => <NoteCard key={n.id} note={n} />)}
      </div>
    </div>
  );
}

// ── Root drawer ──────────────────────────────────────────────────────────────
export function NotepadDrawer() {
  const dispatch  = useAppDispatch();
  const { open, notes, activeNoteId } = useAppSelector((s) => s.notepad);
  const hydrated = useRef(false);

  // Hydrate from localStorage once on client
  useEffect(() => {
    if (!hydrated.current) {
      hydrated.current = true;
      dispatch(hydrateNotes());
    }
  }, [dispatch]);

  // Close on Escape
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') dispatch(closeNotepad());
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, dispatch]);

  const activeNote = notes.find((n) => n.id === activeNoteId) ?? null;

  function handleNew() {
    dispatch(addNote());
  }

  return (
    <>
      {/* Backdrop */}
      {open && (
        <div
          onClick={() => dispatch(closeNotepad())}
          style={{
            position: 'fixed', inset: 0, zIndex: 49,
            backgroundColor: 'rgba(0,0,0,0.25)',
            backdropFilter: 'blur(1px)',
            animation: 'fadeIn 0.15s ease',
          }}
        />
      )}

      {/* Panel */}
      <div
        style={{
          position: 'fixed', top: 0, right: 0, bottom: 0,
          width: 360, zIndex: 50,
          backgroundColor: 'var(--card)',
          borderLeft: '1px solid var(--border)',
          boxShadow: open ? '-8px 0 32px rgba(0,0,0,0.12)' : 'none',
          transform: open ? 'translateX(0)' : 'translateX(100%)',
          transition: 'transform 0.25s cubic-bezier(0.4,0,0.2,1)',
          display: 'flex', flexDirection: 'column',
          overflow: 'hidden',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            height: 48, flexShrink: 0,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '0 14px',
            borderBottom: '1px solid var(--border)',
            backgroundColor: 'var(--card)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <StickyNote size={15} style={{ color: '#6366f1' }} />
            <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--foreground)' }}>Notepad</span>
            {notes.length > 0 && (
              <span style={{ fontSize: 10, background: '#6366f1', color: 'white', borderRadius: 10, padding: '1px 6px', fontWeight: 600 }}>
                {notes.length}
              </span>
            )}
          </div>
          <button
            onClick={() => dispatch(closeNotepad())}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted-foreground)', display: 'flex' }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div style={{ flex: 1, overflow: 'hidden' }}>
          {activeNote ? (
            <NoteEditor
              note={activeNote}
              onBack={() => dispatch(setActiveNote(null))}
            />
          ) : (
            <NotesList
              notes={notes}
              onSelect={(id) => dispatch(setActiveNote(id))}
              onNew={handleNew}
            />
          )}
        </div>
      </div>

      <style>{`
        @keyframes fadeIn { from { opacity: 0 } to { opacity: 1 } }
      `}</style>
    </>
  );
}
