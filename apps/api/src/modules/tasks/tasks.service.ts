import type {
  CreateTaskInput,
  TaskFiltersInput,
  UpdateTaskInput,
} from '@channel-manager/shared';
import { AppError } from '../../middleware/errorHandler';
import { Task } from '../../models/Task.model';

export async function listTasks(userId: string, filters: TaskFiltersInput) {
  const query: Record<string, unknown> = { userId };

  if (filters.status) query['status'] = filters.status;
  if (filters.channelId) query['channelId'] = filters.channelId;
  if (filters.priority) query['priority'] = filters.priority;

  if (filters.due) {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfDay = new Date(startOfDay.getTime() + 86400000 - 1);
    if (filters.due === 'today') {
      query['dueAt'] = { $gte: startOfDay, $lte: endOfDay };
    } else if (filters.due === 'week') {
      const endOfWeek = new Date(startOfDay.getTime() + 7 * 86400000);
      query['dueAt'] = { $gte: startOfDay, $lte: endOfWeek };
    } else if (filters.due === 'overdue') {
      query['dueAt'] = { $lt: startOfDay };
      query['status'] = { $ne: 'done' };
    }
  }

  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Task.find(query).sort({ order: 1, createdAt: -1 }).skip(skip).limit(limit).lean(),
    Task.countDocuments(query),
  ]);

  return { items, meta: { total, page, limit } };
}

export async function createTask(userId: string, input: CreateTaskInput) {
  const taskData = {
    userId,
    ...input,
    dueAt: input.dueAt ? new Date(input.dueAt) : undefined,
    remindAt: input.remindAt?.map((d) => new Date(d)) ?? [],
    recurrence: input.recurrence
      ? {
          rule: input.recurrence.rule,
          until: input.recurrence.until ? new Date(input.recurrence.until) : undefined,
        }
      : null,
  };
  return Task.create(taskData);
}

export async function updateTask(userId: string, taskId: string, input: UpdateTaskInput) {
  const update: Record<string, unknown> = { ...input };
  if (input.dueAt !== undefined) update['dueAt'] = input.dueAt ? new Date(input.dueAt) : null;
  if (input.remindAt) update['remindAt'] = input.remindAt.map((d) => new Date(d));

  const task = await Task.findOneAndUpdate(
    { _id: taskId, userId },
    { $set: update },
    { new: true },
  );
  if (!task) throw new AppError(404, 'Task not found');
  return task;
}

export async function reorderTasks(userId: string, orderedIds: string[]): Promise<void> {
  const ops = orderedIds.map((id, index) => ({
    updateOne: {
      filter: { _id: id, userId },
      update: { $set: { order: index } },
    },
  }));
  await Task.bulkWrite(ops);
}

export async function deleteTask(userId: string, taskId: string): Promise<void> {
  const result = await Task.deleteOne({ _id: taskId, userId });
  if (result.deletedCount === 0) throw new AppError(404, 'Task not found');
}

export async function completeTask(userId: string, taskId: string) {
  const task = await Task.findOneAndUpdate(
    { _id: taskId, userId },
    { $set: { status: 'done', completedAt: new Date() } },
    { new: true },
  );
  if (!task) throw new AppError(404, 'Task not found');
  return task;
}
