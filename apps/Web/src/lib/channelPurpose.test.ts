import { describe, it, expect } from 'vitest';
import {
  PURPOSE_META,
  MONETIZATION_TYPE_META,
  ADVERTISING_TYPE_META,
  getSubTypeMeta,
} from './channelPurpose';
import { ChannelPurpose, MonetizationType, AdvertisingType } from '@channel-manager/shared';

describe('channelPurpose metadata', () => {
  it('has entries for both purpose values', () => {
    expect(PURPOSE_META[ChannelPurpose.monetization]).toBeDefined();
    expect(PURPOSE_META[ChannelPurpose.advertising]).toBeDefined();
  });

  it('every purpose meta has emoji, label, description, color', () => {
    for (const p of Object.values(PURPOSE_META)) {
      expect(p.emoji.length).toBeGreaterThan(0);
      expect(p.label.length).toBeGreaterThan(0);
      expect(p.description.length).toBeGreaterThan(0);
      expect(p.color).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });

  it('MONETIZATION_TYPE_META covers all MonetizationType values', () => {
    const enumValues = Object.values(MonetizationType);
    const metaValues = MONETIZATION_TYPE_META.map((m) => m.value);
    for (const val of enumValues) {
      expect(metaValues).toContain(val);
    }
  });

  it('ADVERTISING_TYPE_META covers all AdvertisingType values', () => {
    const enumValues = Object.values(AdvertisingType);
    const metaValues = ADVERTISING_TYPE_META.map((a) => a.value);
    for (const val of enumValues) {
      expect(metaValues).toContain(val);
    }
  });
});

describe('getSubTypeMeta()', () => {
  it('returns correct monetization sub-type', () => {
    const result = getSubTypeMeta('monetization', 'adsense');
    expect(result?.label).toBe('AdSense / YPP');
  });

  it('returns correct advertising sub-type', () => {
    const result = getSubTypeMeta('advertising', 'clipping');
    expect(result?.label).toBe('Clipping / highlights');
  });

  it('returns undefined for unknown sub-type', () => {
    expect(getSubTypeMeta('monetization', 'unknown')).toBeUndefined();
  });

  it('returns undefined when purpose is undefined', () => {
    expect(getSubTypeMeta(undefined, 'adsense')).toBeUndefined();
  });

  it('returns undefined when subType is undefined', () => {
    expect(getSubTypeMeta('monetization', undefined)).toBeUndefined();
  });
});
