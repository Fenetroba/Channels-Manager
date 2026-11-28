import mongoose from 'mongoose';
import mongoose from 'mongoose';
import { AnalyticsSnapshot } from '../../models/AnalyticsSnapshot.model';
import { PlatformAccount } from '../../models/PlatformAccount.model';
import { Channel } from '../../models/Channel.model';
import { analyticsSyncQueue } from '../../config/queues';
import { AppError } from '../../middleware/errorHandler';

export type RangePreset = '7d' | '30d' | '90d';

function rangeToDays(range?: string): number {
  if (range === '90d') return 90;
  if (range === '30d') return 30;
  return 7;
}

function rangeToDate(range?: string): Date {
  const d = new Date();
  d.setDate(d.getDate() - rangeToDays(range));
  return d;
}

// ── Overview ──────────────────────────────────────────────────────────────────

export interface ChannelOverviewItem {
  _id:          string;
  name:         string;
  platform:     string;
  platformName?: string;   // YouTube display name (from PlatformAccount)
  thumbnailUrl?: string;   // YouTube channel avatar
  followers:    number;
  views:        number;
  comments:     number;    // replaces likes (YouTube removed public like counts)
  syncStatus:   string;
  lastSyncAt?:  Date;
}

export interface OverviewData {
  totalChannels:     number;
  connectedChannels: number;
  totalFollowers:    number;
  totalViews:        number;
  totalComments:     number;   // replaces totalLikes
  channels:          ChannelOverviewItem[];
}

export async function getOverview(userId: string): Promise<OverviewData> {
  const uid = new mongoose.Types.ObjectId(userId);

  const [channels, accounts, latestSnapshots] = await Promise.all([
    Channel.find({ userId: uid, status: { $ne: 'archived' } }).lean(),
    PlatformAccount.find({ userId: uid }).lean(),
    AnalyticsSnapshot.aggregate([
      { $match: { userId: uid } },
      { $sort: { channelId: 1, date: -1 } },
      {
        $group: {
          _id:      '$channelId',
          followers: { $first: '$followers' },
          views:     { $first: '$views' },
          comments:  { $first: '$comments' },
        },
      },
      { $project: { followers: 1, views: 1, comments: 1 } },
    ]).option({ hint: { userId: 1, channelId: 1, date: -1 } }),
  ]);

  const snapshotMap = new Map(latestSnapshots.map((s) => [s._id.toString(), s]));
  const accountMap  = new Map(accounts.map((a) => [a.channelId.toString(), a]));

  let totalFollowers = 0;
  let totalViews     = 0;
  let totalComments  = 0;

  const channelData: ChannelOverviewItem[] = channels.map((c) => {
    const snap    = snapshotMap.get(c._id.toString());
    const account = accountMap.get(c._id.toString());
    totalFollowers += snap?.followers ?? 0;
    totalViews     += snap?.views     ?? 0;
    totalComments  += snap?.comments  ?? 0;
    return {
      _id:          c._id.toString(),
      name:         c.name,
      platform:     c.platform,
      platformName: account?.platformName,
      thumbnailUrl: account?.thumbnailUrl,
      followers:    snap?.followers ?? 0,
      views:        snap?.views     ?? 0,
      comments:     snap?.comments  ?? 0,
      syncStatus:   account?.syncStatus ?? 'idle',
      lastSyncAt:   account?.lastSyncAt,
    };
  });

  return {
    totalChannels:     channels.length,
    connectedChannels: accounts.length,
    totalFollowers,
    totalViews,
    totalComments,
    channels: channelData,
  };
}

// ── Per-channel stats ─────────────────────────────────────────────────────────

export interface SnapshotPoint {
  date:      string;
  followers: number;
  views:     number;
  comments:  number;
  shares:    number;
  posts:     number;
}

export interface ChannelStatsData {
  channelId:     string;
  range:         string;
  snapshots:     SnapshotPoint[];
  latest: { followers: number; views: number; comments: number } | null;
  platformName?:  string;
  thumbnailUrl?:  string;
  syncStatus:     string;
  lastSyncAt?:    Date;
  lastSyncError?: string;
}

export async function getChannelStats(
  userId: string,
  channelId: string,
  range?: string,
): Promise<ChannelStatsData> {
  const uid = new mongoose.Types.ObjectId(userId);
  const cid = new mongoose.Types.ObjectId(channelId);

  const channel = await Channel.findOne({ _id: cid, userId: uid }).lean();
  if (!channel) throw new AppError(404, 'Channel not found');

  const since = rangeToDate(range);

  const [snapshots, account] = await Promise.all([
    AnalyticsSnapshot.find({ channelId: cid, date: { $gte: since } })
      .sort({ date: 1 })
      .lean(),
    PlatformAccount.findOne({ channelId: cid }).lean(),
  ]);

  const latest = snapshots.at(-1) ?? null;

  return {
    channelId,
    range:        range ?? '7d',
    platformName: account?.platformName,
    thumbnailUrl: account?.thumbnailUrl,
    snapshots: snapshots.map((s) => ({
      date:      s.date.toISOString().slice(0, 10),
      followers: s.followers,
      views:     s.views,
      comments:  s.comments,
      shares:    s.shares,
      posts:     s.posts,
    })),
    latest: latest
      ? { followers: latest.followers, views: latest.views, comments: latest.comments }
      : null,
    syncStatus:    account?.syncStatus    ?? 'idle',
    lastSyncAt:    account?.lastSyncAt,
    lastSyncError: account?.lastSyncError,
  };
}

// ── Trigger manual sync ───────────────────────────────────────────────────────

export async function triggerSync(userId: string, channelId: string): Promise<void> {
  const uid = new mongoose.Types.ObjectId(userId);

  const channel = await Channel.findOne({ _id: channelId, userId: uid }).lean();
  if (!channel) throw new AppError(404, 'Channel not found');

  const account = await PlatformAccount.findOne({ channelId, userId: uid }).lean();
  if (!account) throw new AppError(404, 'No connected platform account for this channel');

  await PlatformAccount.findOneAndUpdate(
    { channelId, userId: uid },
    { $set: { syncStatus: 'idle' } },
  );

  await analyticsSyncQueue.add(
    'sync',
    { channelId, userId },
    {
      attempts: 3,
      backoff: { type: 'exponential', delay: 5000 },
      jobId: `sync:${channelId}`,
      removeOnComplete: true,
      removeOnFail: false,
    },
  );
}

// ── Debug ─────────────────────────────────────────────────────────────────────

export async function debugAccount(userId: string, channelId: string) {
  const uid = new mongoose.Types.ObjectId(userId);
  const cid = new mongoose.Types.ObjectId(channelId);

  const account = await PlatformAccount.findOne({ channelId: cid, userId: uid }).lean();
  if (!account) throw new AppError(404, 'No connected platform account');

  const snapshotCount  = await AnalyticsSnapshot.countDocuments({ channelId: cid });
  const latestSnapshot = await AnalyticsSnapshot.findOne({ channelId: cid })
    .sort({ date: -1 })
    .lean();

  return {
    platform:        account.platform,
    platformUserId:  account.platformUserId,
    platformName:    account.platformName,
    thumbnailUrl:    account.thumbnailUrl,
    syncStatus:      account.syncStatus,
    lastSyncAt:      account.lastSyncAt,
    lastSyncError:   account.lastSyncError,
    hasEncryptedTokens: !!account.encryptedTokens,
    snapshotCount,
    latestSnapshot: latestSnapshot
      ? {
          date:      latestSnapshot.date,
          followers: latestSnapshot.followers,
          views:     latestSnapshot.views,
          comments:  latestSnapshot.comments,
          posts:     latestSnapshot.posts,
        }
      : null,
  };
}
