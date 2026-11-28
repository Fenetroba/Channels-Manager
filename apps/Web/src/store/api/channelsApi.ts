import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from '../baseQuery';
import type {
  ApiResponse,
  ChannelFiltersInput,
  CreateChannelGroupInput,
  CreateChannelInput,
  PaginatedResponse,
  UpdateChannelGroupInput,
  UpdateChannelInput,
} from '@channel-manager/shared';

export interface ChannelItem {
  _id: string;
  name: string;
  platform: string;
  handle?: string;
  url?: string;
  contactEmail?: string;
  channelCreatedAt?: string;
  niche?: string;
  purpose?: string;
  monetizationType?: string;
  advertisingType?: string;
  tags: string[];
  status: string;
  postingGoal: { perWeek: number };
  notes?: string;
  noteDueAt?: string;
  noteCompleted?: boolean;
  groupId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChannelGroupItem {
  _id: string;
  name: string;
  color: string;
}

export const channelsApi = createApi({
  reducerPath: 'channelsApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Channel', 'ChannelGroup'],
  endpoints: (builder) => ({
    listChannels: builder.query<ApiResponse<PaginatedResponse<ChannelItem>>, Partial<ChannelFiltersInput>>({
      query: (params) => ({ url: '/channels', params }),
      providesTags: ['Channel'],
    }),
    getChannel: builder.query<ApiResponse<ChannelItem>, string>({
      query: (id) => `/channels/${id}`,
      providesTags: (_r, _e, id) => [{ type: 'Channel', id }],
    }),
    createChannel: builder.mutation<ApiResponse<ChannelItem>, CreateChannelInput>({
      query: (body) => ({ url: '/channels', method: 'POST', body }),
      invalidatesTags: ['Channel'],
    }),
    updateChannel: builder.mutation<ApiResponse<ChannelItem>, { id: string; body: UpdateChannelInput }>({
      query: ({ id, body }) => ({ url: `/channels/${id}`, method: 'PATCH', body }),
      invalidatesTags: (_r, _e, { id }) => [{ type: 'Channel', id }, 'Channel'],
    }),
    deleteChannel: builder.mutation<void, string>({
      query: (id) => ({ url: `/channels/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Channel'],
    }),
    listGroups: builder.query<ApiResponse<ChannelGroupItem[]>, void>({
      query: () => '/channel-groups',
      providesTags: ['ChannelGroup'],
    }),
    createGroup: builder.mutation<ApiResponse<ChannelGroupItem>, CreateChannelGroupInput>({
      query: (body) => ({ url: '/channel-groups', method: 'POST', body }),
      invalidatesTags: ['ChannelGroup'],
    }),
    updateGroup: builder.mutation<ApiResponse<ChannelGroupItem>, { id: string; body: UpdateChannelGroupInput }>({
      query: ({ id, body }) => ({ url: `/channel-groups/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['ChannelGroup'],
    }),
    deleteGroup: builder.mutation<void, string>({
      query: (id) => ({ url: `/channel-groups/${id}`, method: 'DELETE' }),
      invalidatesTags: ['ChannelGroup'],
    }),
  }),
});

export const {
  useListChannelsQuery,
  useGetChannelQuery,
  useCreateChannelMutation,
  useUpdateChannelMutation,
  useDeleteChannelMutation,
  useListGroupsQuery,
  useCreateGroupMutation,
  useUpdateGroupMutation,
  useDeleteGroupMutation,
} = channelsApi;
