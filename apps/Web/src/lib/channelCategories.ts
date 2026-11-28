import { ChannelCategory } from '@channel-manager/shared';

export interface CategoryMeta {
  value: ChannelCategory;
  label: string;
  emoji: string;
  color: string; // tailwind-compatible hex
}

export const CATEGORY_META: CategoryMeta[] = [
  { value: ChannelCategory.gaming,     label: 'Gaming',      emoji: '🎮', color: '#6366f1' },
  { value: ChannelCategory.music,      label: 'Music',       emoji: '🎵', color: '#ec4899' },
  { value: ChannelCategory.movies,     label: 'Movies',      emoji: '🎬', color: '#f59e0b' },
  { value: ChannelCategory.tvShows,    label: 'TV Shows',    emoji: '📺', color: '#8b5cf6' },
  { value: ChannelCategory.history,    label: 'History',     emoji: '🏛️', color: '#78716c' },
  { value: ChannelCategory.science,    label: 'Science',     emoji: '🔬', color: '#06b6d4' },
  { value: ChannelCategory.technology, label: 'Technology',  emoji: '💻', color: '#3b82f6' },
  { value: ChannelCategory.finance,    label: 'Finance',     emoji: '💰', color: '#22c55e' },
  { value: ChannelCategory.health,     label: 'Health',      emoji: '🏃', color: '#10b981' },
  { value: ChannelCategory.sports,     label: 'Sports',      emoji: '⚽', color: '#f97316' },
  { value: ChannelCategory.travel,     label: 'Travel',      emoji: '✈️', color: '#14b8a6' },
  { value: ChannelCategory.food,       label: 'Food',        emoji: '🍕', color: '#ef4444' },
  { value: ChannelCategory.fashion,    label: 'Fashion',     emoji: '👗', color: '#f43f5e' },
  { value: ChannelCategory.beauty,     label: 'Beauty',      emoji: '💄', color: '#e879f9' },
  { value: ChannelCategory.education,  label: 'Education',   emoji: '📚', color: '#0ea5e9' },
  { value: ChannelCategory.news,       label: 'News',        emoji: '📰', color: '#64748b' },
  { value: ChannelCategory.politics,   label: 'Politics',    emoji: '🏛️', color: '#475569' },
  { value: ChannelCategory.comedy,     label: 'Comedy',      emoji: '😂', color: '#facc15' },
  { value: ChannelCategory.lifestyle,  label: 'Lifestyle',   emoji: '🌿', color: '#84cc16' },
  { value: ChannelCategory.animals,    label: 'Animals',     emoji: '🐾', color: '#fb923c' },
  { value: ChannelCategory.diy,        label: 'DIY',         emoji: '🔨', color: '#a78bfa' },
  { value: ChannelCategory.automotive, label: 'Automotive',  emoji: '🚗', color: '#94a3b8' },
  { value: ChannelCategory.business,   label: 'Business',    emoji: '📈', color: '#2563eb' },
  { value: ChannelCategory.art,        label: 'Art',         emoji: '🎨', color: '#c084fc' },
  { value: ChannelCategory.other,      label: 'Other',       emoji: '📌', color: '#6b7280' },
];

export function getCategoryMeta(value: string | undefined): CategoryMeta | undefined {
  return CATEGORY_META.find((c) => c.value === value);
}
