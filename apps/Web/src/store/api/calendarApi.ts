import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from '../baseQuery';

export interface CalendarEvent {
  id: string;
  type: 'task' | 'content';
  title: string;
  date: string;
  status: string;
  channelId?: string;
  priority?: string;
  stage?: string;
}

export const calendarApi = createApi({
  reducerPath: 'calendarApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Calendar'],
  endpoints: (builder) => ({
    getCalendar: builder.query<CalendarEvent[], { from: string; to: string }>({
      query: (params) => ({ url: '/calendar', params }),
      transformResponse: (response: { success: boolean; data: CalendarEvent[] }) =>
        response.data,
      providesTags: ['Calendar'],
    }),
  }),
});

export const { useGetCalendarQuery } = calendarApi;
