import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from '../baseQuery';
import type { ApiResponse, NotificationPrefsInput } from '@channel-manager/shared';

export interface NotificationItem {
  _id: string;
  type: string;
  title: string;
  body: string;
  link?: string;
  read: boolean;
  createdAt: string;
}

export interface NotificationListMeta {
  total: number;
  page: number;
  limit: number;
  unread: number;
}

export interface NotificationPrefs {
  email: boolean;
  telegram: boolean;
  push: boolean;
  inApp: boolean;
  digestTime: string;
}

export const notificationsApi = createApi({
  reducerPath: 'notificationsApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Notification', 'NotificationPrefs'],
  endpoints: (builder) => ({
    listNotifications: builder.query<
      ApiResponse<{ items: NotificationItem[]; meta: NotificationListMeta }>,
      { page?: number; limit?: number }
    >({
      query: (params) => ({ url: '/notifications', params }),
      providesTags: ['Notification'],
    }),
    markRead: builder.mutation<ApiResponse<NotificationItem>, string>({
      query: (id) => ({ url: `/notifications/${id}/read`, method: 'PATCH' }),
      invalidatesTags: ['Notification'],
    }),
    markAllRead: builder.mutation<void, void>({
      query: () => ({ url: '/notifications/read-all', method: 'POST' }),
      invalidatesTags: ['Notification'],
    }),
    getPreferences: builder.query<ApiResponse<NotificationPrefs>, void>({
      query: () => '/notifications/preferences',
      providesTags: ['NotificationPrefs'],
    }),
    updatePreferences: builder.mutation<ApiResponse<NotificationPrefs>, Partial<NotificationPrefsInput>>({
      query: (body) => ({ url: '/notifications/preferences', method: 'PATCH', body }),
      invalidatesTags: ['NotificationPrefs'],
    }),
    linkTelegram: builder.mutation<ApiResponse<{ code: string }>, void>({
      query: () => ({ url: '/notifications/telegram/link', method: 'POST' }),
    }),
  }),
});

export const {
  useListNotificationsQuery,
  useMarkReadMutation,
  useMarkAllReadMutation,
  useGetPreferencesQuery,
  useUpdatePreferencesMutation,
  useLinkTelegramMutation,
} = notificationsApi;
