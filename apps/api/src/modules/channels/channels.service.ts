import type {
  ChannelFiltersInput,
  CreateChannelGroupInput,
  CreateChannelInput,
  UpdateChannelGroupInput,
  UpdateChannelInput,
} from '@channel-manager/shared';
import { AppError } from '../../middleware/errorHandler';
import { Channel } from '../../models/Channel.model';
import { ChannelGroup } from '../../models/ChannelGroup.model';

// ── Channel Groups ────────────────────────────────────────────────────────────

export async function listGroups(userId: string) {
  return ChannelGroup.find({ userId }).sort({ name: 1 }).lean();
}

export async function createGroup(userId: string, input: CreateChannelGroupInput) {
  return ChannelGroup.create({ userId, ...input });
}

export async function updateGroup(
  userId: string,
  groupId: string,
  input: UpdateChannelGroupInput,
) {
  const group = await ChannelGroup.findOneAndUpdate(
    { _id: groupId, userId },
    { $set: input },
    { new: true },
  );
  if (!group) throw new AppError(404, 'Channel group not found');
  return group;
}

export async function deleteGroup(userId: string, groupId: string): Promise<void> {
  const result = await ChannelGroup.deleteOne({ _id: groupId, userId });
  if (result.deletedCount === 0) throw new AppError(404, 'Channel group not found');
  // Unset groupId on channels that belonged to this group
  await Channel.updateMany({ userId, groupId }, { $unset: { groupId: '' } });
}

// ── Channels ──────────────────────────────────────────────────────────────────

export async function listChannels(userId: string, filters: ChannelFiltersInput) {
  const query: Record<string, unknown> = { userId };

  if (filters.platform) query['platform'] = filters.platform;
  if (filters.status)   query['status']   = filters.status;
  if (filters.group)    query['groupId']  = filters.group;
  if (filters.category) query['niche']    = filters.category;
  if (filters.purpose)  query['purpose']  = filters.purpose;
  if (filters.search) {
    query['$or'] = [
      { name: { $regex: filters.search, $options: 'i' } },
      { handle: { $regex: filters.search, $options: 'i' } },
    ];
  }

  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    Channel.find(query).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Channel.countDocuments(query),
  ]);

  return { items, meta: { total, page, limit } };
}

export async function createChannel(userId: string, input: CreateChannelInput) {
  // Verify groupId belongs to this user if provided
  if (input.groupId) {
    const group = await ChannelGroup.findOne({ _id: input.groupId, userId });
    if (!group) throw new AppError(404, 'Channel group not found');
  }
  return Channel.create({ userId, ...input });
}

export async function getChannel(userId: string, channelId: string) {
  const channel = await Channel.findOne({ _id: channelId, userId }).lean();
  if (!channel) throw new AppError(404, 'Channel not found');
  return channel;
}

export async function updateChannel(
  userId: string,
  channelId: string,
  input: UpdateChannelInput,
) {
  if (input.groupId) {
    const group = await ChannelGroup.findOne({ _id: input.groupId, userId });
    if (!group) throw new AppError(404, 'Channel group not found');
  }
  const channel = await Channel.findOneAndUpdate(
    { _id: channelId, userId },
    { $set: input },
    { new: true },
  );
  if (!channel) throw new AppError(404, 'Channel not found');
  return channel;
}

export async function deleteChannel(userId: string, channelId: string): Promise<void> {
  // Soft-delete: set status to archived
  const channel = await Channel.findOneAndUpdate(
    { _id: channelId, userId },
    { $set: { status: 'archived' } },
    { new: true },
  );
  if (!channel) throw new AppError(404, 'Channel not found');
}
