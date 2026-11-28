// All shared enums used across api, worker, and web

export const Platform = {
  youtube: 'youtube',
  instagram: 'instagram',
  tiktok: 'tiktok',
  facebook: 'facebook',
  x: 'x',
  other: 'other',
} as const;
export type Platform = (typeof Platform)[keyof typeof Platform];

export const ChannelStatus = {
  active: 'active',
  paused: 'paused',
  archived: 'archived',
} as const;
export type ChannelStatus = (typeof ChannelStatus)[keyof typeof ChannelStatus];

export const TaskStatus = {
  todo: 'todo',
  doing: 'doing',
  done: 'done',
} as const;
export type TaskStatus = (typeof TaskStatus)[keyof typeof TaskStatus];

export const TaskPriority = {
  low: 'low',
  medium: 'medium',
  high: 'high',
  urgent: 'urgent',
} as const;
export type TaskPriority = (typeof TaskPriority)[keyof typeof TaskPriority];

export const ContentStage = {
  idea: 'idea',
  script: 'script',
  filming: 'filming',
  editing: 'editing',
  scheduled: 'scheduled',
  published: 'published',
} as const;
export type ContentStage = (typeof ContentStage)[keyof typeof ContentStage];

export const UserRole = {
  owner: 'owner',
  editor: 'editor',
  viewer: 'viewer',
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const SyncStatus = {
  idle: 'idle',
  syncing: 'syncing',
  success: 'success',
  error: 'error',
} as const;
export type SyncStatus = (typeof SyncStatus)[keyof typeof SyncStatus];

export const NotificationType = {
  reminder: 'reminder',
  digest: 'digest',
  inactivity: 'inactivity',
  analyticsSyncError: 'analyticsSyncError',
  general: 'general',
} as const;
export type NotificationType = (typeof NotificationType)[keyof typeof NotificationType];

export const NotificationChannel = {
  inApp: 'inApp',
  email: 'email',
  telegram: 'telegram',
  push: 'push',
} as const;
export type NotificationChannel = (typeof NotificationChannel)[keyof typeof NotificationChannel];

export const ChannelCategory = {
  gaming:        'gaming',
  music:         'music',
  movies:        'movies',
  tvShows:       'tv-shows',
  history:       'history',
  science:       'science',
  technology:    'technology',
  finance:       'finance',
  health:        'health',
  sports:        'sports',
  travel:        'travel',
  food:          'food',
  fashion:       'fashion',
  beauty:        'beauty',
  education:     'education',
  news:          'news',
  politics:      'politics',
  comedy:        'comedy',
  lifestyle:     'lifestyle',
  animals:       'animals',
  diy:           'diy',
  automotive:    'automotive',
  business:      'business',
  art:           'art',
  other:         'other',
} as const;
export type ChannelCategory = (typeof ChannelCategory)[keyof typeof ChannelCategory];

/** High-level purpose of the channel — what it's built for */
export const ChannelPurpose = {
  monetization: 'monetization',
  advertising:  'advertising',
} as const;
export type ChannelPurpose = (typeof ChannelPurpose)[keyof typeof ChannelPurpose];

/** Sub-type for Monetization channels */
export const MonetizationType = {
  adsense:      'adsense',       // AdSense / YouTube Partner Program
  membership:   'membership',    // channel memberships / Patreon
  merchandise:  'merchandise',   // merch shelf / print-on-demand
  sponsorship:  'sponsorship',   // brand sponsorships on own content
  affiliate:    'affiliate',     // affiliate links in own content
  subscription: 'subscription',  // paid newsletter / platform subscription
  other:        'other',
} as const;
export type MonetizationType = (typeof MonetizationType)[keyof typeof MonetizationType];

/** Sub-type for Advertising / promotional channels */
export const AdvertisingType = {
  clipping:    'clipping',    // re-uploading / clipping streamers
  ugcAds:      'ugc-ads',     // user-generated ad content for brands
  productPromo:'product-promo',// promoting a company's products/services
  streamerPromo:'streamer-promo',// promoting / growing a live streamer
  affiliate:   'affiliate',   // affiliate marketing (not own content)
  other:       'other',
} as const;
export type AdvertisingType = (typeof AdvertisingType)[keyof typeof AdvertisingType];
