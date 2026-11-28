import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from '../baseQuery';
import type { ApiResponse } from '@channel-manager/shared';

export interface ChannelOverviewItem {
  _id:           string;
  name:          string;
  platform:      string;
  platformName?: string;    // YouTube display name from PlatformAccount
  thumbnailUrl?: string;    // YouTube channel avatar URL
  followers:     number;
  views:         number;
  comments:      number;    // replaces likes (YouTube removed public like counts)
  syncStatus:    string;
  lastSyncAt?:   string;
}

export interface OverviewData {
  totalChannels:     number;
  connectedChannels: number;
  totalFollowers:    number;
  totalViews:        number;
  totalComments:     number;   // replaces totalLikes
  channels:          ChannelOverviewItem[];
}

export interface SnapshotPoint {
  date:      string;
  followers: number;
  views:     number;
  comments:  number;
  shares:    number;
  posts:     number;
}

export interface ChannelStatsData {
  channelId:      string;
  range:          string;
  snapshots:      SnapshotPoint[];
  latest: { followers: number; views: number; comments: number } | null;
  platformName?:  string;
  thumbnailUrl?:  string;
  syncStatus:     string;
  lastSyncAt?:    string;
  lastSyncError?: string;
}

export const analyticsApi = createApi({
  reducerPath: 'analyticsApi',
  baseQuery:   baseQueryWithReauth,
  tagTypes:    ['Analytics', 'AnalyticsChannel'],
  endpoints:   (builder) => ({
    getOverview: builder.query<ApiResponse<OverviewData>, void>({
      query: () => '/analytics/overview',
      providesTags: ['Analytics'],
    }),
    getChannelStats: builder.query<
      ApiResponse<ChannelStatsData>,
      { id: string; range?: string }
    >({
      query: ({ id, range }) => ({
        url:    `/analytics/channels/${id}`,
        params: range ? { range } : undefined,
      }),
      providesTags: (_r, _e, { id }) => [{ type: 'AnalyticsChannel', id }],
    }),
    triggerSync: builder.mutation<ApiResponse<{ message: string }>, string>({
      query: (channelId) => ({
        url:    `/analytics/channels/${channelId}/sync`,
        method: 'POST',
      }),
      invalidatesTags: (_r, _e, id) => [
        'Analytics',
        { type: 'AnalyticsChannel', id },
      ],
    }),
  }),
});

export const {
  useGetOverviewQuery,
  useGetChannelStatsQuery,
  useTriggerSyncMutation,
} = analyticsApi;
