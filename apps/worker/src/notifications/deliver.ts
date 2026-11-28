/**
 * Delivery adapters: in-app (MongoDB), email (Resend REST API), Telegram (Bot API).
 *
 * Every function is idempotent:
 *   - deliverInApp  : skips creation if an identical unread notification already
 *                     exists for the same (userId, refType, refId) pair.
 *   - deliverEmail  : fire-and-forget via Resend; no duplicate-check at this layer
 *                     (the caller — e.g. digestProcessor — is responsible for
 *                     ensuring it only runs once per user per day).
 *   - deliverTelegram: same as email.
 *
 * Secrets are read from `env` only — never hardcoded.
 */
import { Notification, User } from '../models';
import { env } from '../config/env';

// ---------------------------------------------------------------------------
// In-app
// ---------------------------------------------------------------------------

/**
 * Creates a Notification document in MongoDB.
 *
 * Idempotency: if refType + refId are supplied, skip creation when an
 * identical unread notification with those refs already exists.
 * Falls back to title + body dedup when refs are absent.
 */
export async function deliverInApp(
  userId: string,
  title: string,
  body: string,
  link?: string,
  type = 'general',
  refType?: string,
  refId?: string,
): Promise<void> {
  // Build the idempotency filter
  const dupFilter: Record<string, unknown> = { userId, read: false };
  if (refType && refId) {
    dupFilter['refType'] = refType;
    dupFilter['refId'] = refId;
  } else {
    dupFilter['title'] = title;
    dupFilter['body'] = body;
  }

  const existing = await Notification.findOne(dupFilter).lean();
  if (existing) {
    console.log(`[in-app] Skipping duplicate notification for user=${userId} type=${type}`);
    return;
  }

  await Notification.create({ userId, type, title, body, link, refType, refId });
  console.log(`[in-app] Created notification for user=${userId} type=${type}`);
}

// ---------------------------------------------------------------------------
// Email (Resend)
// ---------------------------------------------------------------------------

/**
 * Sends a transactional email via the Resend REST API.
 * Returns false (and logs a warning) rather than throwing when the API key
 * is absent, so the caller can degrade gracefully.
 */
export async function deliverEmail(
  userId: string,
  subject: string,
  html: string,
): Promise<boolean> {
  if (!env.RESEND_API_KEY) {
    console.warn('[email] RESEND_API_KEY not set — skipping email delivery');
    return false;
  }

  const user = await User.findById(userId).select('email').lean();
  if (!user?.email) {
    console.warn(`[email] No email address found for user=${userId}`);
    return false;
  }

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.EMAIL_FROM ?? 'noreply@resend.dev',
        to: user.email,
        subject,
        html,
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      console.error(`[email] Resend API error ${res.status}:`, text);
      return false;
    }

    console.log(`[email] Sent "${subject}" to user=${userId}`);
    return true;
  } catch (err) {
    console.error('[email] Unexpected error:', err);
    return false;
  }
}

// ---------------------------------------------------------------------------
// Telegram
// ---------------------------------------------------------------------------

/**
 * Sends a message via the Telegram Bot API.
 * Returns false when the bot token is absent or the user has no linked chat ID.
 */
export async function deliverTelegram(userId: string, text: string): Promise<boolean> {
  if (!env.TELEGRAM_BOT_TOKEN) {
    console.warn('[telegram] TELEGRAM_BOT_TOKEN not set — skipping Telegram delivery');
    return false;
  }

  const user = await User.findById(userId).select('telegramChatId').lean();
  if (!user?.telegramChatId) {
    console.warn(`[telegram] No Telegram chat ID for user=${userId}`);
    return false;
  }

  try {
    const url = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`;
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: user.telegramChatId,
        text,
        parse_mode: 'HTML',
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      console.error(`[telegram] API error ${res.status}:`, body);
      return false;
    }

    console.log(`[telegram] Sent message to user=${userId}`);
    return true;
  } catch (err) {
    console.error('[telegram] Unexpected error:', err);
    return false;
  }
}
