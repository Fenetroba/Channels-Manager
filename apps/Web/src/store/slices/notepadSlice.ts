import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface NoteLink {
  id: string;
  url: string;
  label: string;
}

export type NoteColor = 'default' | 'yellow' | 'blue' | 'green' | 'red' | 'purple';

export interface Note {
  id: string;
  title: string;
  body: string;
  links: NoteLink[];
  color: NoteColor;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
}

interface NotepadState {
  open: boolean;
  notes: Note[];
  activeNoteId: string | null;
}

function loadFromStorage(): Note[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem('notepad_notes');
    return raw ? (JSON.parse(raw) as Note[]) : [];
  } catch {
    return [];
  }
}

const initialState: NotepadState = {
  open: false,
  notes: [],
  activeNoteId: null,
};

export const notepadSlice = createSlice({
  name: 'notepad',
  initialState,
  reducers: {
    hydrateNotes(state) {
      state.notes = loadFromStorage();
    },
    openNotepad(state) {
      state.open = true;
    },
    closeNotepad(state) {
      state.open = false;
    },
    toggleNotepad(state) {
      state.open = !state.open;
    },
    setActiveNote(state, action: PayloadAction<string | null>) {
      state.activeNoteId = action.payload;
    },
    addNote(state) {
      const now = new Date().toISOString();
      const note: Note = {
        id: crypto.randomUUID(),
        title: '',
        body: '',
        links: [],
        color: 'default',
        pinned: false,
        createdAt: now,
        updatedAt: now,
      };
      state.notes.unshift(note);
      state.activeNoteId = note.id;
    },
    updateNote(
      state,
      action: PayloadAction<Partial<Omit<Note, 'id' | 'createdAt'>> & { id: string }>,
    ) {
      const { id, ...changes } = action.payload;
      const note = state.notes.find((n) => n.id === id);
      if (!note) return;
      Object.assign(note, changes, { updatedAt: new Date().toISOString() });
    },
    deleteNote(state, action: PayloadAction<string>) {
      state.notes = state.notes.filter((n) => n.id !== action.payload);
      if (state.activeNoteId === action.payload) {
        state.activeNoteId = state.notes[0]?.id ?? null;
      }
    },
    togglePin(state, action: PayloadAction<string>) {
      const note = state.notes.find((n) => n.id === action.payload);
      if (!note) return;
      note.pinned = !note.pinned;
      note.updatedAt = new Date().toISOString();
      // keep pinned notes sorted to top
      state.notes.sort((a, b) => Number(b.pinned) - Number(a.pinned));
    },
    addLink(state, action: PayloadAction<{ noteId: string; link: NoteLink }>) {
      const note = state.notes.find((n) => n.id === action.payload.noteId);
      if (!note) return;
      note.links.push(action.payload.link);
      note.updatedAt = new Date().toISOString();
    },
    removeLink(state, action: PayloadAction<{ noteId: string; linkId: string }>) {
      const note = state.notes.find((n) => n.id === action.payload.noteId);
      if (!note) return;
      note.links = note.links.filter((l) => l.id !== action.payload.linkId);
      note.updatedAt = new Date().toISOString();
    },
  },
});

export const {
  hydrateNotes,
  openNotepad,
  closeNotepad,
  toggleNotepad,
  setActiveNote,
  addNote,
  updateNote,
  deleteNote,
  togglePin,
  addLink,
  removeLink,
} = notepadSlice.actions;
