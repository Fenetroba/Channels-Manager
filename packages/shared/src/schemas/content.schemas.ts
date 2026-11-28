import { z } from 'zod';
import { ContentStage } from '../enums';

const AssetSchema = z.object({
  type: z.enum(['image', 'video', 'document', 'link']),
  url: z.string().url(),
});

export const CreateContentSchema = z.object({
  channelId: z.string(),
  title: z.string().min(1).max(300),
  stage: z.nativeEnum(ContentStage).default(ContentStage.idea),
  scheduledAt: z.string().datetime().optional().nullable(),
  caption: z.string().max(5000).optional(),
  hashtags: z.array(z.string()).default([]),
  assets: z.array(AssetSchema).default([]),
  checklist: z.array(z.string()).default([]),
  order: z.number().int().default(0),
});
export type CreateContentInput = z.infer<typeof CreateContentSchema>;

export const UpdateContentSchema = CreateContentSchema.partial();
export type UpdateContentInput = z.infer<typeof UpdateContentSchema>;

export const UpdateContentStageSchema = z.object({
  stage: z.nativeEnum(ContentStage),
});
export type UpdateContentStageInput = z.infer<typeof UpdateContentStageSchema>;

export const ScheduleContentSchema = z.object({
  scheduledAt: z.string().datetime(),
});
export type ScheduleContentInput = z.infer<typeof ScheduleContentSchema>;

export const ContentFiltersSchema = z.object({
  stage: z.nativeEnum(ContentStage).optional(),
  channelId: z.string().optional(),
  from: z.string().datetime().optional(),
  to: z.string().datetime().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type ContentFiltersInput = z.infer<typeof ContentFiltersSchema>;
