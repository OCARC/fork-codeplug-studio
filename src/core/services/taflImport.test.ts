import { describe, expect, it } from 'vitest';
import { emptyLibrary, newChannel } from '@core/domain/factories.ts';
import { buildTaflImportPlan } from './taflImport.ts';
import type { TaflChannelInput } from '@core/domain/landMobile/types.ts';

function listing(overrides: Partial<TaflChannelInput> = {}): TaflChannelInput {
  return {
    licensee: 'Kelowna RCMP',
    category: 'publicSafety',
    rxFrequencyHz: 155_745_000,
    location: { lat: 49.888, lon: -119.496 },
    ...overrides,
  };
}

describe('buildTaflImportPlan', () => {
  it('generates receive-only channels for every listing with none skipped', () => {
    const library = emptyLibrary();
    const plan = buildTaflImportPlan(library, 'p1', [listing(), listing({ licensee: 'BC Ambulance', rxFrequencyHz: 155_340_000 })]);
    expect(plan.channelsToAdd).toHaveLength(2);
    expect(plan.skipped).toHaveLength(0);
    expect(plan.zone).toBeUndefined();
    for (const channel of plan.channelsToAdd) {
      expect(channel.forbidTransmit).toBe('forbid');
    }
  });

  it('skips a listing already in the library by RX Hz', () => {
    const library = emptyLibrary();
    library.channels.push({
      ...newChannel('p1', 'Existing'),
      rxFrequency: 155_745_000,
      modeProfiles: [{ mode: 'fm', squelch: null, rxTone: 'none', txTone: 'none', bandwidthKHz: 25 }],
    });
    const plan = buildTaflImportPlan(library, 'p1', [listing()]);
    expect(plan.channelsToAdd).toHaveLength(0);
    expect(plan.skipped).toEqual([{ channel: expect.objectContaining({ name: 'Kelowna RCMP' }), reason: 'rx_hz' }]);
  });

  it('creates a zone with the default name when asked, only over the channels actually added', () => {
    const library = emptyLibrary();
    const plan = buildTaflImportPlan(library, 'p1', [listing()], { alsoCreateZone: true });
    expect(plan.zone).toBeDefined();
    expect(plan.zone?.name).toBe('TAFL public safety');
    expect(plan.zone?.members).toHaveLength(1);
  });

  it('uses a custom zone name when given', () => {
    const library = emptyLibrary();
    const plan = buildTaflImportPlan(library, 'p1', [listing()], { alsoCreateZone: true, zoneName: 'Okanagan scanning' });
    expect(plan.zone?.name).toBe('Okanagan scanning');
  });

  it('creates no zone when nothing was added', () => {
    const library = emptyLibrary();
    library.channels.push({
      ...newChannel('p1', 'Existing'),
      rxFrequency: 155_745_000,
      modeProfiles: [{ mode: 'fm', squelch: null, rxTone: 'none', txTone: 'none', bandwidthKHz: 25 }],
    });
    const plan = buildTaflImportPlan(library, 'p1', [listing()], { alsoCreateZone: true });
    expect(plan.zone).toBeUndefined();
  });
});
