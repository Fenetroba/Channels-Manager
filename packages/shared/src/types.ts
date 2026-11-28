// Shared TypeScript types used across api, worker, and web

import type {
  ChannelStatus,
  ContentStage,
  NotificationChannel,
  NotificationType,
  Platform,
  SyncStatus,
  TaskPriority,
  TaskStatus,
  UserRole,
} from './enums';

/** Standard API response envelope */
export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: string;
}

/** Pagination metadata returned on list endpoints */
export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
}

export interface PaginatedResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

/** Token set for platform OAuth */
export interface TokenSet {
  accessToken: string;
  refreshToken?: string;
  expiresAt?: Date;
  scopes?: string[];
}

/** Stats returned by a platform provider */
export interface ChannelStats {
  followers: number;
  views: number;
  likes: number;
  posts: number;
  raw?: Record<string, unknown>;
}

/** Minimal job payloads for type-safe queue usage */
export interface ReminderJobData {
  taskId?: string;
  contentItemId?: string;
  userId: string;
  remindAt: string; // ISO string
}

export interface DigestJobData {
  userId: string;
}

export interface InactivityCheckJobData {
  channelId: string;
  userId: string;
}

export interface AnalyticsSyncJobData {
  channelId: string;
  userId: string;
}

export interface NotificationJobData {
  userId: string;
  channel: NotificationChannel;
  title: string;
  body: string;
  link?: string;
}

export interface RecurringTaskJobData {
  taskId: string;
  userId: string;
}
