import type { ReactNode } from 'react';
import {
  Youtube, Instagram, Facebook, Music2, Twitter, Link2,
} from 'lucide-react';
import type { Platform } from '@channel-manager/shared';

export interface PlatformMeta {
  value:   Platform | string;
  label:   string;
  icon:    ReactNode;
  color:   string;   // brand hex
  emoji:   string;
}

/** Official-ish brand colors for each supported platform */
export const PLATFORM_META: Record<string, PlatformMeta> = {
  youtube: {
    value: 'youtube', label: 'YouTube', emoji: '▶️',
    color: '#8a0909', icon: <Youtube size={14} />,
  },
  instagram: {
    value: 'instagram', label: 'Instagram', emoji: '📸',
    // Instagram gradient — use the mid pink/purple as the solid brand color
    color: '#E1306C', icon: <Instagram size={14} />,
  },
  tiktok: {
    value: 'tiktok', label: 'TikTok', emoji: '🎵',
    // TikTok's logo is black/cyan/pink — use the cyan as the accent
    color: '#020202', icon: <Music2 size={14} />,
  },
  facebook: {
    value: 'facebook', label: 'Facebook', emoji: '👤',
    color: '#1877F2', icon: <Facebook size={14} />,
  },
  x: {
    value: 'x', label: 'X (Twitter)', emoji: '✖️',
    color: '#657786', icon: <Twitter size={14} />,
  },
  other: {
    value: 'other', label: 'Other', emoji: '🔗',
    color: '#6b7280', icon: <Link2 size={14} />,
  },
};

export function getPlatformMeta(platform: string): PlatformMeta {
  return (
    PLATFORM_META[platform] ?? {
      value: platform, label: platform, emoji: '🔗',
      color: '#6b7280', icon: <Link2 size={14} />,
    }
  );
}

/** Renders the platform icon tinted with its brand color */
export function PlatformIcon({
  platform,
  size = 14,
  bg = true,
}: {
  platform: string;
  size?: number;
  bg?: boolean;
}) {
  const meta = getPlatformMeta(platform);

  // Clone the icon element to apply the brand color
  const icon = {
    ...meta.icon,
    props: { ...(meta.icon as { props: Record<string, unknown> }).props, size, color: meta.color },
  } as ReactNode;

  if (!bg) return <>{icon}</>;

  return (
    <span
      title={meta.label}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: size + 12,
        height: size + 12,
        borderRadius: (size + 12) / 2,
        backgroundColor: `white`, // 10% alpha tint
        color: meta.color,
        flexShrink: 0,
      }}
    >
      {icon}
    </span>
  );
}
