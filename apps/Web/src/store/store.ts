import { configureStore, type Middleware } from '@reduxjs/toolkit';
import { authApi } from './api/authApi';
import { channelsApi } from './api/channelsApi';
import { tasksApi } from './api/tasksApi';
import { contentApi } from './api/contentApi';
import { notificationsApi } from './api/notificationsApi';
import { analyticsApi } from './api/analyticsApi';
import { calendarApi } from './api/calendarApi';
import { oauthApi } from './api/oauthApi';
import { authSlice } from './slices/authSlice';
import { uiSlice } from './slices/uiSlice';
import { filtersSlice } from './slices/filtersSlice';
import { calendarSlice } from './slices/calendarSlice';
import { notepadSlice } from './slices/notepadSlice';

/** Persist notepad notes to localStorage after any notepad action. */
const notepadPersistMiddleware: Middleware = (store) => (next) => (action) => {
  const result = next(action);
  if (typeof action === 'object' && action !== null && 'type' in action) {
    const type = (action as { type: string }).type;
    if (type.startsWith('notepad/') && type !== 'notepad/hydrateNotes') {
      const notes = (store.getState() as RootState).notepad.notes;
      try {
        localStorage.setItem('notepad_notes', JSON.stringify(notes));
      } catch {
        // quota exceeded or SSR — silently ignore
      }
    }
  }
  return result;
};

export const store = configureStore({
  reducer: {
    [authApi.reducerPath]: authApi.reducer,
    [channelsApi.reducerPath]: channelsApi.reducer,
    [tasksApi.reducerPath]: tasksApi.reducer,
    [contentApi.reducerPath]: contentApi.reducer,
    [notificationsApi.reducerPath]: notificationsApi.reducer,
    [analyticsApi.reducerPath]: analyticsApi.reducer,
    [calendarApi.reducerPath]:       calendarApi.reducer,
    [oauthApi.reducerPath]:          oauthApi.reducer,
    auth: authSlice.reducer,
    ui: uiSlice.reducer,
    filters: filtersSlice.reducer,
    calendar: calendarSlice.reducer,
    notepad: notepadSlice.reducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      authApi.middleware,
      channelsApi.middleware,
      tasksApi.middleware,
      contentApi.middleware,
      notificationsApi.middleware,
      analyticsApi.middleware,
      calendarApi.middleware,
      oauthApi.middleware,
      notepadPersistMiddleware,
    ),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
