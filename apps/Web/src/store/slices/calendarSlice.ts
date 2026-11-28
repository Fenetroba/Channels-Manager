import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

type CalendarView = 'month' | 'week' | 'day' | 'agenda';

interface CalendarState {
  view: CalendarView;
  rangeStart: string; // ISO date string
  rangeEnd: string;
}

const now = new Date();
const initialState: CalendarState = {
  view: 'month',
  rangeStart: new Date(now.getFullYear(), now.getMonth(), 1).toISOString(),
  rangeEnd: new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString(),
};

export const calendarSlice = createSlice({
  name: 'calendar',
  initialState,
  reducers: {
    setView(state, action: PayloadAction<CalendarView>) {
      state.view = action.payload;
    },
    setRange(
      state,
      action: PayloadAction<{ rangeStart: string; rangeEnd: string }>,
    ) {
      state.rangeStart = action.payload.rangeStart;
      state.rangeEnd = action.payload.rangeEnd;
    },
  },
});

export const { setView, setRange } = calendarSlice.actions;
