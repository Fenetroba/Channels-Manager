import { createApi } from '@reduxjs/toolkit/query/react';
import { baseQueryWithReauth } from '../baseQuery';
import type {
  ApiResponse,
  CreateTaskInput,
  PaginatedResponse,
  ReorderTasksInput,
  TaskFiltersInput,
  UpdateTaskInput,
} from '@channel-manager/shared';

export interface TaskItem {
  _id: string;
  channelId?: string;
  title: string;
  description?: string;
  status: string;
  priority: string;
  dueAt?: string;
  labels: string[];
  order: number;
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export const tasksApi = createApi({
  reducerPath: 'tasksApi',
  baseQuery: baseQueryWithReauth,
  tagTypes: ['Task'],
  endpoints: (builder) => ({
    listTasks: builder.query<
      ApiResponse<PaginatedResponse<TaskItem>>,
      Partial<TaskFiltersInput>
    >({
      query: (params) => ({ url: '/tasks', params }),
      providesTags: ['Task'],
    }),
    createTask: builder.mutation<ApiResponse<TaskItem>, CreateTaskInput>({
      query: (body) => ({ url: '/tasks', method: 'POST', body }),
      invalidatesTags: ['Task'],
    }),
    updateTask: builder.mutation<ApiResponse<TaskItem>, { id: string; body: UpdateTaskInput }>({
      query: ({ id, body }) => ({ url: `/tasks/${id}`, method: 'PATCH', body }),
      invalidatesTags: ['Task'],
    }),
    deleteTask: builder.mutation<void, string>({
      query: (id) => ({ url: `/tasks/${id}`, method: 'DELETE' }),
      invalidatesTags: ['Task'],
    }),
    completeTask: builder.mutation<ApiResponse<TaskItem>, string>({
      query: (id) => ({ url: `/tasks/${id}/complete`, method: 'POST' }),
      invalidatesTags: ['Task'],
    }),
    reorderTasks: builder.mutation<void, ReorderTasksInput>({
      query: (body) => ({ url: '/tasks/reorder', method: 'PATCH', body }),
      invalidatesTags: ['Task'],
    }),
  }),
});

export const {
  useListTasksQuery,
  useCreateTaskMutation,
  useUpdateTaskMutation,
  useDeleteTaskMutation,
  useCompleteTaskMutation,
  useReorderTasksMutation,
} = tasksApi;
