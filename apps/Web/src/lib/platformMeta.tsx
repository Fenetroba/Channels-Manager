import {
  Youtube, Instagram, Facebook, Music2, Twitter, Link2,
  type LucideProps,
} from 'lucide-react';
import type { Platform } from '@channel-manager/shared';

export interface PlatformMeta {
  value:  Platform | string;
  label:  string;
  /** Lucide icon component — rendered with size + color props */
  Icon:   React.FC<LucideProps>;
  color:  string;
  emoji:  string;
}

export const PLATFORM_META: Record<string, PlatformMeta> = {
  youtube:   { value: 'youtube',   label: 'YouTube',      emoji: '▶️',  color: '#FF0000', Icon: Youtube   },
  instagram: { value: 'instagram', label: 'Instagram',    emoji: '📸',  color: '#E1306C', Icon: Instagram },
  tiktok:    { value: 'tiktok',    label: 'TikTok',       emoji: '🎵',  color: '#25F4EE', Icon: Music2    },
  facebook:  { value: 'facebook',  label: 'Facebook',     emoji: '👤',  color: '#1877F2', Icon: Facebook  },
  x:         { value: 'x',         label: 'X (Twitter)',  emoji: '✖️',  color: '#657786', Icon: Twitter   },
  other:     { value: 'other',     label: 'Other',        emoji: '🔗',  color: '#6b7280', Icon: Link2     },
};

export function getPlatformMeta(platform: string): PlatformMeta {
  return (
    PLATFORM_META[platform] ?? {
      value: platform, label: platform, emoji: '🔗',
      color: '#6b7280', Icon: Link2,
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
  const meta       = getPlatformMeta(platform);
  const { Icon }   = meta;

  if (!bg) {
    return <Icon size={size} color={meta.color} />;
  }

  return (
    <span
      title={meta.label}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        width:  size + 12,
        height: size + 12,
        borderRadius: (size + 12) / 2,
        backgroundColor: `${meta.color}1A`,
        color: meta.color,
        flexShrink: 0,
      }}
    >
      <Icon size={size} color={meta.color} />
    </span>
  );
}
