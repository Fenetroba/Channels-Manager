import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from '../baseQuery';
import type {
  ApiResponse,
  ContentFiltersInput,
  CreateContentInput,
  PaginatedResponse,
  ScheduleContentInput,
  UpdateContentInput,
  UpdateContentStageInput,
} from '@channel-manager/shared';

export interface ContentItem {
  _id: string;
  channelId: string;
  title: string;
  stage: string;
  scheduledAt?: string;
  caption?: string;
  hashtags: string[];
  checklist: string[];
  createdAt: string;
  updatedAt: string;
}

export const contentApi = createApi({
  reducerPath: 'contentApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Content'],
  endpoints: (builder) => ({
    listContent: builder.query<ApiResponse<PaginatedResponse<ContentItem>>, Partial<ContentFiltersInput>>({
      query: (params) => ({ url: '/content', params }),
      providesTags: ['Content'],
    }),
    createContent: builder.mutation<ApiResponse<ContentItem>, CreateContentInput>({
      query: (body) => ({ url: '/content', method: 'POST', body }),
      invalidatesTags: ['Content'],
    }),
    updateContent: builder.mutation<ApiResponse<ContentItem>, { id: string; body: UpdateContentInput }>({
      query: ({ id, body }) => ({ url: `/content/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Content'],
    }),
    updateContentStage: builder.mutation<ApiResponse<ContentItem>, { id: string; body: UpdateContentStageInput }>({
      query: ({ id, body }) => ({ url: `/content/${id}/stage`, method: 'PATCH', body }),
      invalidatesTags: ['Content'],
    }),
    scheduleContent: builder.mutation<ApiResponse<ContentItem>, { id: string; body: ScheduleContentInput }>({
      query: ({ id, body }) => ({ url: `/content/${id}/schedule`, method: 'PATCH', body }),
      invalidatesTags: ['Content'],
    }),
    deleteContent: builder.mutation<void, string>({
      query: (id) => ({ url: `/content/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Content'],
    }),
  }),
});

export const {
  useListContentQuery,
  useCreateContentMutation,
  useUpdateContentMutation,
  useUpdateContentStageMutation,
  useScheduleContentMutation,
  useDeleteContentMutation,
} = contentApi;
