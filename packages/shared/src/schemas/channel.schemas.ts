import { z } from 'zod';
import { ChannelStatus, Platform, ChannelCategory, ChannelPurpose, MonetizationType, AdvertisingType } from '../enums';

export const CreateChannelSchema = z.object({
  platform:        z.nativeEnum(Platform),
  name:            z.string().min(1).max(100),
  handle:          z.string().max(100).optional(),
  url:             z.string().url().optional(),
  contactEmail:    z.string().email().optional().or(z.literal('')).transform((v) => v === '' ? undefined : v),
  channelCreatedAt: z.string().datetime().optional().or(z.literal('')).transform((v) => v === '' ? undefined : v),
  niche:           z.nativeEnum(ChannelCategory).optional(),
  purpose:         z.nativeEnum(ChannelPurpose).optional(),
  monetizationType:z.nativeEnum(MonetizationType).optional(),
  advertisingType: z.nativeEnum(AdvertisingType).optional(),
  groupId:         z.string().optional(),
  tags:            z.array(z.string()).default([]),
  status:          z.nativeEnum(ChannelStatus).default(ChannelStatus.active),
  postingGoal:     z.object({ perWeek: z.number().int().min(0) }).default({ perWeek: 0 }),
  notes:           z.string().max(2000).optional(),
  noteDueAt:       z.string().datetime().optional().or(z.literal('')).transform((v) => v === '' ? undefined : v),
  noteCompleted:   z.boolean().optional(),
});
export type CreateChannelInput = z.infer<typeof CreateChannelSchema>;

export const UpdateChannelSchema = CreateChannelSchema.partial();
export type UpdateChannelInput = z.infer<typeof UpdateChannelSchema>;

export const ChannelFiltersSchema = z.object({
  platform: z.nativeEnum(Platform).optional(),
  group:    z.string().optional(),
  status:   z.nativeEnum(ChannelStatus).optional(),
  category: z.nativeEnum(ChannelCategory).optional(),
  purpose:  z.nativeEnum(ChannelPurpose).optional(),
  search:   z.string().optional(),
  page:     z.coerce.number().int().min(1).default(1),
  limit:    z.coerce.number().int().min(1).max(100).default(20),
});
export type ChannelFiltersInput = z.infer<typeof ChannelFiltersSchema>;

export const CreateChannelGroupSchema = z.object({
  name: z.string().min(1).max(100),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).default('#6366f1'),
});
export type CreateChannelGroupInput = z.infer<typeof CreateChannelGroupSchema>;

export const UpdateChannelGroupSchema = CreateChannelGroupSchema.partial();
export type UpdateChannelGroupInput = z.infer<typeof UpdateChannelGroupSchema>;
