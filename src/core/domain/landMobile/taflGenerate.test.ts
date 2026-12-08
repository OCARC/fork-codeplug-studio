import { describe, expect, it } from 'vitest';
import { generateChannelFromTafl, generateChannelsFromTafl } from './taflGenerate.ts';
import type { TaflChannelInput } from './types.ts';

function listing(overrides: Partial<TaflChannelInput> = {}): TaflChannelInput {
  return {
    licensee: 'Kelowna RCMP',
    category: 'publicSafety',
    rxFrequencyHz: 155_745_000,
    location: { lat: 49.888, lon: -119.496 },
    ...overrides,
  };
}

describe('TAFL transmit guarantee', () => {
  it('forbids transmit on every generated channel, for every category', () => {
    const categories: TaflChannelInput['category'][] = [
      'publicSafety', 'transitRail', 'utilities', 'marinePorts', 'schools', 'government', 'businessOther',
    ];
    const channels = generateChannelsFromTafl('proj-1', categories.map((category) => listing({ category })));
    expect(channels.length).toBe(categories.length);
    for (const channel of channels) {
      expect(channel.forbidTransmit, channel.name).toBe('forbid');
      expect(channel.txFrequency).toBeNull();
      expect(channel.rxFrequency).not.toBeNull();
    }
  });
});

describe('generateChannelFromTafl', () => {
  it('maps the RX frequency, location and a default FM profile', () => {
    const channel = generateChannelFromTafl('proj-1', listing());
    expect(channel.name).toBe('Kelowna RCMP');
    expect(channel.rxFrequency).toBe(155_745_000);
    expect(channel.txFrequency).toBeNull();
    expect(channel.location).toEqual({ lat: 49.888, lon: -119.496 });
    expect(channel.useLocation).toBe(true);
    expect(channel.primaryMode).toBe('fm');
    expect(channel.modeProfiles).toHaveLength(1);
    expect(channel.modeProfiles[0]?.mode).toBe('fm');
  });

  it('uses the listing bandwidth when given, 25 kHz otherwise', () => {
    const narrow = generateChannelFromTafl('proj-1', listing({ bandwidthKHz: 12.5 }));
    expect(narrow.modeProfiles[0]).toMatchObject({ bandwidthKHz: 12.5 });
    const wide = generateChannelFromTafl('proj-1', listing({ bandwidthKHz: undefined }));
    expect(wide.modeProfiles[0]).toMatchObject({ bandwidthKHz: 25 });
  });

  it('names an unnamed licensee rather than leaving the channel blank', () => {
    const channel = generateChannelFromTafl('proj-1', listing({ licensee: '' }));
    expect(channel.name).toBe('TAFL licensee');
  });

  it('notes the category in the comment, for a user to see why a channel is there', () => {
    const channel = generateChannelFromTafl('proj-1', listing({ category: 'transitRail' }));
    expect(channel.comment).toContain('Transit/rail');
  });
});
