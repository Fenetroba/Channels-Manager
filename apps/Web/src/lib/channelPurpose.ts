import {
  ChannelPurpose,
  MonetizationType,
  AdvertisingType,
} from '@channel-manager/shared';

// ── Purpose groups ────────────────────────────────────────────────────────────

export interface PurposeMeta {
  value:       ChannelPurpose;
  label:       string;
  description: string;
  emoji:       string;
  color:       string;
}

export const PURPOSE_META: Record<ChannelPurpose, PurposeMeta> = {
  monetization: {
    value:       ChannelPurpose.monetization,
    label:       'Monetization',
    description: 'Your own channel — growing an audience and earning revenue',
    emoji:       '💰',
    color:       '#22c55e',
  },
  advertising: {
    value:       ChannelPurpose.advertising,
    label:       'Advertising',
    description: 'Promoting products, brands, or streamers — not monetized directly',
    emoji:       '📣',
    color:       '#6366f1',
  },
};

// ── Monetization sub-types ────────────────────────────────────────────────────

export interface MonetizationTypeMeta {
  value:  MonetizationType;
  label:  string;
  emoji:  string;
}

export const MONETIZATION_TYPE_META: MonetizationTypeMeta[] = [
  { value: MonetizationType.adsense,     label: 'AdSense / YPP',       emoji: '📺' },
  { value: MonetizationType.membership,  label: 'Memberships',          emoji: '🎖️' },
  { value: MonetizationType.merchandise, label: 'Merchandise',          emoji: '👕' },
  { value: MonetizationType.sponsorship, label: 'Brand sponsorships',   emoji: '🤝' },
  { value: MonetizationType.affiliate,   label: 'Affiliate marketing',  emoji: '🔗' },
  { value: MonetizationType.subscription,label: 'Paid subscription',    emoji: '📧' },
  { value: MonetizationType.other,       label: 'Other',                emoji: '➕' },
];

// ── Advertising sub-types ─────────────────────────────────────────────────────

export interface AdvertisingTypeMeta {
  value:  AdvertisingType;
  label:  string;
  emoji:  string;
}

export const ADVERTISING_TYPE_META: AdvertisingTypeMeta[] = [
  { value: AdvertisingType.clipping,      label: 'Clipping / highlights',      emoji: '✂️' },
  { value: AdvertisingType.ugcAds,        label: 'UGC ads for brands',         emoji: '🎬' },
  { value: AdvertisingType.productPromo,  label: 'Product promotion',          emoji: '📦' },
  { value: AdvertisingType.streamerPromo, label: 'Live streamer promotion',     emoji: '🎮' },
  { value: AdvertisingType.affiliate,     label: 'Affiliate (no own content)',  emoji: '🔗' },
  { value: AdvertisingType.other,         label: 'Other',                       emoji: '➕' },
];

/** Returns the label + emoji for any monetizationType or advertisingType value */
export function getSubTypeMeta(
  purpose: string | undefined,
  subType: string | undefined,
): { label: string; emoji: string } | undefined {
  if (!subType) return undefined;
  if (purpose === ChannelPurpose.monetization) {
    return MONETIZATION_TYPE_META.find((m) => m.value === subType);
  }
  if (purpose === ChannelPurpose.advertising) {
    return ADVERTISING_TYPE_META.find((a) => a.value === subType);
  }
  return undefined;
}
