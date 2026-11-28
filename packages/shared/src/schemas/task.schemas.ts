import { z } from 'zod';
import { TaskPriority, TaskStatus } from '../enums';

const RecurrenceSchema = z
  .object({
    rule: z.string().min(1), // RRULE string e.g. "FREQ=WEEKLY;BYDAY=MO"
    until: z.string().datetime().optional(),
  })
  .nullable();

export const CreateTaskSchema = z.object({
  channelId: z.string().optional().nullable(),
  title: z.string().min(1).max(300),
  description: z.string().max(5000).optional(),
  status: z.nativeEnum(TaskStatus).default(TaskStatus.todo),
  priority: z.nativeEnum(TaskPriority).default(TaskPriority.medium),
  dueAt: z.string().datetime().optional().nullable(),
  remindAt: z.array(z.string().datetime()).default([]),
  recurrence: RecurrenceSchema.default(null),
  labels: z.array(z.string()).default([]),
  order: z.number().int().default(0),
});
export type CreateTaskInput = z.infer<typeof CreateTaskSchema>;

export const UpdateTaskSchema = CreateTaskSchema.partial();
export type UpdateTaskInput = z.infer<typeof UpdateTaskSchema>;

export const TaskFiltersSchema = z.object({
  status: z.nativeEnum(TaskStatus).optional(),
  channelId: z.string().optional(),
  due: z.enum(['today', 'week', 'overdue']).optional(),
  priority: z.nativeEnum(TaskPriority).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type TaskFiltersInput = z.infer<typeof TaskFiltersSchema>;

export const ReorderTasksSchema = z.object({
  orderedIds: z.array(z.string()).min(1),
});
export type ReorderTasksInput = z.infer<typeof ReorderTasksSchema>;
