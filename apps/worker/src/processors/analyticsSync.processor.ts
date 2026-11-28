import type { Job } from 'bullmq';
import type { AnalyticsSyncJobData } from '@channel-manager/shared';
import mongoose from 'mongoose';
import { Channel, Notification } from '../models';
import { env } from '../config/env';

// ── Thin models for Phase 3 — not in the shared index.ts yet ─────────────────

const platformAccountSchema = new mongoose.Schema(
  {
    userId:          { type: mongoose.Schema.Types.ObjectId, required: true },
    channelId:       { type: mongoose.Schema.Types.ObjectId, required: true },
    platform:        { type: String },
    platformUserId:  { type: String },
    encryptedTokens: { type: String },
    syncStatus:      { type: String, default: 'idle' },
    lastSyncAt:      { type: Date },
    lastSyncError:   { type: String },
  },
  { timestamps: true, strict: false },
);
const PlatformAccount =
  mongoose.models['PlatformAccount'] ??
  mongoose.model('PlatformAccount', platformAccountSchema);

const snapshotSchema = new mongoose.Schema(
  {
    userId:    { type: mongoose.Schema.Types.ObjectId, required: true },
    channelId: { type: mongoose.Schema.Types.ObjectId, required: true },
    date:      { type: Date, required: true },
    followers: { type: Number, default: 0 },
    views:     { type: Number, default: 0 },
    likes:     { type: Number, default: 0 },
    comments:  { type: Number, default: 0 },
    shares:    { type: Number, default: 0 },
    posts:     { type: Number, default: 0 },
    raw:       { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true, strict: false },
);
snapshotSchema.index({ channelId: 1, date: 1 }, { unique: true });
const AnalyticsSnapshot =
  mongoose.models['AnalyticsSnapshot'] ??
  mongoose.model('AnalyticsSnapshot', snapshotSchema);

// ── Crypto (inline to avoid cross-app import) ─────────────────────────────────

import crypto from 'crypto';

const IV_BYTES  = 12;
const TAG_BYTES = 16;
const KEY_BYTES = 32;

function getKey(): Buffer {
  const raw = Buffer.from(env.TOKEN_ENCRYPTION_KEY, 'base64');
  if (raw.length >= KEY_BYTES) return raw.subarray(0, KEY_BYTES);
  return crypto.createHash('sha256').update(raw).digest();
}

function decryptTokens(ciphertext: string): {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: string;
} {
  const key     = getKey();
  const buf     = Buffer.from(ciphertext, 'base64');
  const iv      = buf.subarray(0, IV_BYTES);
  const tag     = buf.subarray(IV_BYTES, IV_BYTES + TAG_BYTES);
  const data    = buf.subarray(IV_BYTES + TAG_BYTES);
  const dec     = crypto.createDecipheriv('aes-256-gcm', key, iv);
  dec.setAuthTag(tag);
  const plain = dec.update(data).toString('utf8') + dec.final('utf8');
  return JSON.parse(plain);
}

// ── Google token refresh ──────────────────────────────────────────────────────

async function refreshAccessToken(refreshToken: string): Promise<string> {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    throw new Error('Google OAuth env vars not configured');
  }
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method:  'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id:     env.GOOGLE_CLIENT_ID,
      client_secret: env.GOOGLE_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type:    'refresh_token',
    }),
  });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Token refresh failed (${res.status}): ${body}`);
  }
  const data = await res.json() as { access_token: string };
  if (!data.access_token) {
    throw new Error(`Token refresh returned no access_token. Response: ${JSON.stringify(data)}`);
  }
  return data.access_token;
}

// ── YouTube Data API v3 fetch ─────────────────────────────────────────────────

interface YouTubeStats {
  subscriberCount: number;
  viewCount:       number;
  videoCount:      number;
  commentCount:    number;  // summed from recent videos
  platformName:    string;  // channel display name from snippet
  thumbnailUrl:    string;  // channel avatar from snippet
}

async function fetchYouTubeStats(
  platformUserId: string,
  accessToken: string,
): Promise<YouTubeStats> {
  // ── 1. Channel-level stats + snippet (name + thumbnail) ─────────────────
  const channelUrl = `https://www.googleapis.com/youtube/v3/channels?part=statistics,snippet&id=${encodeURIComponent(platformUserId)}`;
  console.log(`[analytics-sync] Fetching YouTube channel stats for ${platformUserId}`);

  const channelRes = await fetch(channelUrl, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!channelRes.ok) {
    const body = await channelRes.text();
    throw new Error(`YouTube channels API error (${channelRes.status}): ${body}`);
  }

  const channelData = await channelRes.json() as {
    items?: {
      snippet: {
        title?: string;
        thumbnails?: { default?: { url?: string }; medium?: { url?: string }; high?: { url?: string } };
      };
      statistics: {
        subscriberCount?: string;
        viewCount?: string;
        videoCount?: string;
      };
    }[];
  };

  if (!channelData.items || channelData.items.length === 0) {
    throw new Error(
      `YouTube API returned 0 items for platformUserId="${platformUserId}". ` +
      `This usually means the ID is wrong or the channel is not accessible with this token.`
    );
  }

  const item         = channelData.items[0]!;
  const channelStats = item.statistics;
  const snippet      = item.snippet;

  const platformName = snippet.title ?? '';
  const thumbnailUrl =
    snippet.thumbnails?.medium?.url ??
    snippet.thumbnails?.high?.url ??
    snippet.thumbnails?.default?.url ?? '';

  console.log(`[analytics-sync] Channel name="${platformName}" thumbnail="${thumbnailUrl}"`);
  console.log(`[analytics-sync] YouTube channel stats:`, channelStats);

  // ── 2. Per-video comment counts — owner token required ───────────────────
  // YouTube removed public like counts in 2021. We collect comments instead.
  let totalComments = 0;

  try {
    const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=id&channelId=${encodeURIComponent(platformUserId)}&type=video&order=date&maxResults=50`;
    console.log(`[analytics-sync] Fetching video list from search API`);
    const videoRes = await fetch(searchUrl, { headers: { Authorization: `Bearer ${accessToken}` } });

    console.log(`[analytics-sync] search.list response status: ${videoRes.status}`);

    if (!videoRes.ok) {
      const errBody = await videoRes.text();
      console.warn(`[analytics-sync] search.list failed (${videoRes.status}): ${errBody}`);
    } else {
      const videoSearch = await videoRes.json() as {
        items?: { id: { videoId: string } }[];
      };
      const videoIds = (videoSearch.items ?? []).map((v) => v.id.videoId).filter(Boolean);
      console.log(`[analytics-sync] Found ${videoIds.length} video IDs`);

      if (videoIds.length > 0) {
        const statsRes = await fetch(
          `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${videoIds.join(',')}`,
          { headers: { Authorization: `Bearer ${accessToken}` } },
        );
        console.log(`[analytics-sync] videos.list response status: ${statsRes.status}`);

        if (!statsRes.ok) {
          const errBody = await statsRes.text();
          console.warn(`[analytics-sync] videos.list failed (${statsRes.status}): ${errBody}`);
        } else {
          const statsData = await statsRes.json() as {
            items?: { id: string; statistics: { commentCount?: string } }[];
          };
          for (const video of statsData.items ?? []) {
            totalComments += parseInt(video.statistics.commentCount ?? '0', 10);
          }
          console.log(`[analytics-sync] Total comments=${totalComments} from ${videoIds.length} videos`);
        }
      }
    }
  } catch (err) {
    console.warn(`[analytics-sync] Could not fetch video-level stats:`, err);
  }

  return {
    subscriberCount: parseInt(channelStats.subscriberCount ?? '0', 10),
    viewCount:       parseInt(channelStats.viewCount       ?? '0', 10),
    videoCount:      parseInt(channelStats.videoCount      ?? '0', 10),
    commentCount:    totalComments,
    platformName,
    thumbnailUrl,
  };
}

// ── Main processor ────────────────────────────────────────────────────────────

export async function analyticsSyncProcessor(job: Job<AnalyticsSyncJobData>): Promise<void> {
  const { channelId, userId } = job.data;
  console.log(`[analytics-sync] Job ${job.id} starting — channel=${channelId}`);

  const account = await PlatformAccount.findOne({
    channelId: new mongoose.Types.ObjectId(channelId),
    userId:    new mongoose.Types.ObjectId(userId),
  }).lean() as {
    _id: mongoose.Types.ObjectId;
    platform: string;
    platformUserId: string;
    encryptedTokens: string;
  } | null;

  if (!account) {
    console.warn(`[analytics-sync] No platform account for channel ${channelId} — skipping`);
    return;
  }

  // Validate platformUserId looks like a real YouTube ID (starts with UC)
  if (account.platform === 'youtube' && !account.platformUserId.startsWith('UC')) {
    const msg = `platformUserId "${account.platformUserId}" is not a valid YouTube channel ID (must start with UC). Reconnect the channel via OAuth.`;
    console.error(`[analytics-sync] ❌ ${msg}`);
    await PlatformAccount.findOneAndUpdate(
      { channelId: new mongoose.Types.ObjectId(channelId) },
      { $set: { syncStatus: 'error', lastSyncError: msg } },
    );
    return; // don't retry — reconnect is required
  }

  // Mark as syncing
  await PlatformAccount.findOneAndUpdate(
    { channelId: new mongoose.Types.ObjectId(channelId) },
    { $set: { syncStatus: 'syncing' } },
  );

  try {
    let tokens = decryptTokens(account.encryptedTokens);

    // Refresh token if expired or missing expiry
    const expired = tokens.expiresAt
      ? new Date(tokens.expiresAt).getTime() < Date.now() + 60_000
      : true;

    if (expired && tokens.refreshToken) {
      console.log(`[analytics-sync] Refreshing access token for channel ${channelId}`);
      tokens.accessToken = await refreshAccessToken(tokens.refreshToken);
    }

    // Only YouTube supported in Phase 3
    if (account.platform !== 'youtube') {
      console.warn(`[analytics-sync] Platform ${account.platform} not yet supported`);
      await PlatformAccount.findOneAndUpdate(
        { channelId: new mongoose.Types.ObjectId(channelId) },
        { $set: { syncStatus: 'idle' } },
      );
      return;
    }

    const stats = await fetchYouTubeStats(account.platformUserId, tokens.accessToken);

    // Upsert today's snapshot — idempotent
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);

    // Delete today's snapshot first so we always write fresh data on manual sync
    await AnalyticsSnapshot.deleteOne({
      channelId: new mongoose.Types.ObjectId(channelId),
      date:      today,
    });

    await AnalyticsSnapshot.findOneAndUpdate(
      {
        channelId: new mongoose.Types.ObjectId(channelId),
        date:      today,
      },
      {
        $set: {
          userId:    new mongoose.Types.ObjectId(userId),
          channelId: new mongoose.Types.ObjectId(channelId),
          date:      today,
          followers: stats.subscriberCount,
          views:     stats.viewCount,
          likes:     0,              // YouTube removed public likes — always 0
          comments:  stats.commentCount,
          posts:     stats.videoCount,
          raw:       stats,
        },
      },
      { upsert: true },
    );

    await PlatformAccount.findOneAndUpdate(
      { channelId: new mongoose.Types.ObjectId(channelId) },
      {
        $set: {
          syncStatus:    'success',
          lastSyncAt:    new Date(),
          lastSyncError: undefined,
          // Store channel display name and avatar for use in the UI
          ...(stats.platformName  && { platformName:  stats.platformName  }),
          ...(stats.thumbnailUrl  && { thumbnailUrl:  stats.thumbnailUrl  }),
        },
      },
    );

    console.log(
      `[analytics-sync] ✅ channel=${channelId} followers=${stats.subscriberCount} views=${stats.viewCount}`,
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`[analytics-sync] ❌ channel=${channelId}:`, message);

    await PlatformAccount.findOneAndUpdate(
      { channelId: new mongoose.Types.ObjectId(channelId) },
      { $set: { syncStatus: 'error', lastSyncError: message } },
    );

    // Send in-app error notification
    await Notification.create({
      userId:  new mongoose.Types.ObjectId(userId),
      type:    'analyticsSyncError',
      title:   'Analytics sync failed',
      body:    `Could not sync channel analytics: ${message}`,
      read:    false,
    }).catch(() => { /* don't throw if notification creation fails */ });

    throw err; // let BullMQ retry
  }
}
