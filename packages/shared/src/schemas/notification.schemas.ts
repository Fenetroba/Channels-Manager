import { z } from 'zod';
import { NotificationChannel } from '../enums';

export const NotificationPrefsSchema = z.object({
  email: z.boolean().default(true),
  telegram: z.boolean().default(false),
  push: z.boolean().default(false),
  inApp: z.boolean().default(true),
  digestTime: z.string().regex(/^\d{2}:\d{2}$/).default('08:00'), // HH:MM
});
export type NotificationPrefsInput = z.infer<typeof NotificationPrefsSchema>;

export const SendNotificationPayloadSchema = z.object({
  type: z.string(),
  title: z.string(),
  body: z.string(),
  link: z.string().optional(),
  refType: z.string().optional(),
  refId: z.string().optional(),
});
export type SendNotificationPayload = z.infer<typeof SendNotificationPayloadSchema>;

export const NotificationFiltersSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type NotificationFiltersInput = z.infer<typeof NotificationFiltersSchema>;
