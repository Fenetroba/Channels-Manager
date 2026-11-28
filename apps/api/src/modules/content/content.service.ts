import type {
  ContentFiltersInput,
  CreateContentInput,
  UpdateContentInput,
} from '@channel-manager/shared';
import { AppError } from '../../middleware/errorHandler';
import { ContentItem } from '../../models/ContentItem.model';
import { Channel } from '../../models/Channel.model';
import { reminderQueue } from '../../config/queues';

export async function listContent(userId: string, filters: ContentFiltersInput) {
  const query: Record<string, unknown> = { userId };
  if (filters.stage) query['stage'] = filters.stage;
  if (filters.channelId) query['channelId'] = filters.channelId;
  if (filters.from || filters.to) {
    const range: Record<string, Date> = {};
    if (filters.from) range['$gte'] = new Date(filters.from);
    if (filters.to) range['$lte'] = new Date(filters.to);
    query['scheduledAt'] = range;
  }
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    ContentItem.find(query).sort({ order: 1, createdAt: -1 }).skip(skip).limit(limit).lean(),
    ContentItem.countDocuments(query),
  ]);
  return { items, meta: { total, page, limit } };
}

export async function createContent(userId: string, input: CreateContentInput) {
  // Verify channel belongs to user
  const channel = await Channel.findOne({ _id: input.channelId, userId });
  if (!channel) throw new AppError(404, 'Channel not found');

  const item = await ContentItem.create({
    userId,
    ...input,
    scheduledAt: input.scheduledAt ? new Date(input.scheduledAt) : undefined,
  });

  // If scheduled, enqueue a reminder
  if (item.scheduledAt) {
    const delay = item.scheduledAt.getTime() - Date.now() - 30 * 60 * 1000; // 30 min before
    if (delay > 0) {
      await reminderQueue.add(
        'content-reminder',
        { contentItemId: item._id.toString(), userId, remindAt: item.scheduledAt.toISOString() },
        { delay, attempts: 3, backoff: { type: 'exponential', delay: 5000 } },
      );
    }
  }
  return item;
}

export async function updateContent(userId: string, id: string, input: UpdateContentInput) {
  const update: Record<string, unknown> = { ...input };
  if (input.scheduledAt !== undefined) {
    update['scheduledAt'] = input.scheduledAt ? new Date(input.scheduledAt) : null;
  }
  const item = await ContentItem.findOneAndUpdate(
    { _id: id, userId },
    { $set: update },
    { new: true },
  );
  if (!item) throw new AppError(404, 'Content item not found');
  return item;
}

export async function updateContentStage(userId: string, id: string, stage: string) {
  const item = await ContentItem.findOneAndUpdate(
    { _id: id, userId },
    { $set: { stage } },
    { new: true },
  );
  if (!item) throw new AppError(404, 'Content item not found');

  // If moved to published, update channel's lastPostedAt
  if (stage === 'published') {
    await Channel.findOneAndUpdate({ _id: item.channelId, userId }, { $set: { lastPostedAt: new Date() } });
  }
  return item;
}

export async function scheduleContent(userId: string, id: string, scheduledAt: string) {
  const date = new Date(scheduledAt);
  const item = await ContentItem.findOneAndUpdate(
    { _id: id, userId },
    { $set: { scheduledAt: date, stage: 'scheduled' } },
    { new: true },
  );
  if (!item) throw new AppError(404, 'Content item not found');

  // Queue reminder 30 min before
  const delay = date.getTime() - Date.now() - 30 * 60 * 1000;
  if (delay > 0) {
    await reminderQueue.add(
      'content-reminder',
      { contentItemId: id, userId, remindAt: scheduledAt },
      { delay, attempts: 3, backoff: { type: 'exponential', delay: 5000 } },
    );
  }
  return item;
}

export async function deleteContent(userId: string, id: string): Promise<void> {
  const result = await ContentItem.deleteOne({ _id: id, userId });
  if (result.deletedCount === 0) throw new AppError(404, 'Content item not found');
}
