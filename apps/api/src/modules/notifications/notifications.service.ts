import type { NotificationFiltersInput, NotificationPrefsInput, SendNotificationPayload } from '@channel-manager/shared';
import { TELEGRAM_CODE_TTL_SECONDS } from '@channel-manager/shared';
import { AppError } from '../../middleware/errorHandler';
import { Notification } from '../../models/Notification.model';
import { User } from '../../models/User.model';
import { redisClient } from '../../config/redis';
import crypto from 'crypto';

export async function listNotifications(userId: string, filters: NotificationFiltersInput) {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;
  const skip = (page - 1) * limit;
  const [items, total, unread] = await Promise.all([
    Notification.find({ userId }).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Notification.countDocuments({ userId }),
    Notification.countDocuments({ userId, read: false }),
  ]);
  return { items, meta: { total, page, limit, unread } };
}

export async function markRead(userId: string, id: string) {
  const n = await Notification.findOneAndUpdate(
    { _id: id, userId },
    { $set: { read: true } },
    { new: true },
  );
  if (!n) throw new AppError(404, 'Notification not found');
  return n;
}

export async function markAllRead(userId: string): Promise<void> {
  await Notification.updateMany({ userId, read: false }, { $set: { read: true } });
}

export async function getPreferences(userId: string) {
  const user = await User.findById(userId).select('notificationPrefs');
  if (!user) throw new AppError(404, 'User not found');
  return user.notificationPrefs;
}

export async function updatePreferences(userId: string, prefs: Partial<NotificationPrefsInput>) {
  const update: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(prefs)) {
    update[`notificationPrefs.${k}`] = v;
  }
  const user = await User.findByIdAndUpdate(userId, { $set: update }, { new: true }).select('notificationPrefs');
  if (!user) throw new AppError(404, 'User not found');
  return user.notificationPrefs;
}

export async function generateTelegramCode(userId: string): Promise<{ code: string }> {
  const code = crypto.randomBytes(4).toString('hex').toUpperCase(); // 8-char hex code
  await redisClient.setex(`telegram:link:${code}`, TELEGRAM_CODE_TTL_SECONDS, userId);
  return { code };
}

/** Core in-app notification creation. Called by worker processors. */
export async function send(userId: string, payload: SendNotificationPayload): Promise<void> {
  await Notification.create({
    userId,
    type: payload.type,
    title: payload.title,
    body: payload.body,
    link: payload.link,
    refType: payload.refType,
    refId: payload.refId,
  });
}
