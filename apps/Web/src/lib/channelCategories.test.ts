import { describe, it, expect } from 'vitest';
import { CATEGORY_META, getCategoryMeta } from './channelCategories';
import { ChannelCategory } from '@channel-manager/shared';

describe('channelCategories', () => {
  it('has an entry for every ChannelCategory value', () => {
    const enumValues = Object.values(ChannelCategory);
    const metaValues = CATEGORY_META.map((c) => c.value);
    for (const val of enumValues) {
      expect(metaValues).toContain(val);
    }
  });

  it('every entry has a non-empty emoji, label and color', () => {
    for (const cat of CATEGORY_META) {
      expect(cat.emoji.length).toBeGreaterThan(0);
      expect(cat.label.length).toBeGreaterThan(0);
      expect(cat.color).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });

  it('getCategoryMeta returns the correct entry', () => {
    const result = getCategoryMeta('gaming');
    expect(result?.value).toBe('gaming');
    expect(result?.label).toBe('Gaming');
  });

  it('getCategoryMeta returns undefined for unknown values', () => {
    expect(getCategoryMeta('nonexistent')).toBeUndefined();
    expect(getCategoryMeta(undefined)).toBeUndefined();
  });
});
