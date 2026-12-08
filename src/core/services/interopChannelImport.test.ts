import { describe, expect, it } from 'vitest';
import { emptyLibrary, newChannel } from '@core/domain/factories.ts';
import type { InteropChannelEntry, InteropChannelGroup, InteropChannelPlan } from '@core/domain/interopChannels/types.ts';
import { buildInteropChannelImportPlan } from './interopChannelImport.ts';

const PROJECT_ID = 'proj-1';
const PORT_HZ = 769_140_625;

function entry(
  partial: Partial<InteropChannelEntry> & Pick<InteropChannelEntry, 'channelId' | 'name'>,
): InteropChannelEntry {
  return {
    rxFrequencyHz: 159_810_000,
    txFrequencyHz: 159_810_000,
    bandwidthKHz: 15,
    mode: null,
    ...partial,
  };
}

function group(groupId: string, entries: InteropChannelEntry[], extra: Partial<InteropChannelGroup> = {}): InteropChannelGroup {
  return {
    groupId,
    label: extra.label ?? groupId,
    band: extra.band ?? 'VHF',
    entries,
  };
}

const PLAN: InteropChannelPlan = {
  planCode: 'zz-test',
  planLabel: 'Exampleland — Test Plan',
  datasetVersion: 'test',
  source: { type: 'regulator', url: 'https://example.org/tb', title: 'Test Bulletin' },
  groups: [
    group(
      'zz-vhf',
      [entry({ channelId: 'ch-16', name: 'VHF I/O 1', rxFrequencyHz: 159_810_000, txFrequencyHz: 159_810_000 })],
      { label: 'VHF interop', band: 'VHF' },
    ),
    group(
      'zz-700a',
      [entry({ channelId: 'ch-23', name: '700 I/O 23', rxFrequencyHz: PORT_HZ, txFrequencyHz: PORT_HZ + 30_000_000, mode: 'p25' })],
      { label: '700 Group A', band: '700 MHz' },
    ),
    group(
      'zz-700b',
      [entry({ channelId: 'ch-24', name: '700 I/O 24', rxFrequencyHz: PORT_HZ, txFrequencyHz: PORT_HZ + 30_000_000, mode: 'p25' })],
      { label: '700 Group B', band: '700 MHz' },
    ),
  ],
};

describe('buildInteropChannelImportPlan', () => {
  it('returns channels to add with name-skips and frequency advisories', () => {
    const library = emptyLibrary();
    library.channels = [
      { ...newChannel(PROJECT_ID, 'VHF I/O 1'), rxFrequency: 430_000_000, txFrequency: 430_000_000 },
      { ...newChannel(PROJECT_ID, 'Other licensee'), rxFrequency: PORT_HZ, txFrequency: PORT_HZ + 30_000_000 },
    ];

    const plan = buildInteropChannelImportPlan(library, PROJECT_ID, PLAN, ['zz-vhf', 'zz-700a']);

    expect(plan.channelsToAdd.map((ch) => ch.name)).toEqual(['700 I/O 23']);
    expect(plan.skipped).toHaveLength(1);
    expect(plan.skipped[0]?.reason).toBe('name');
    expect(plan.advisories).toHaveLength(1);
    expect(plan.advisories[0]?.existingName).toBe('Other licensee');
    expect(plan.zones).toHaveLength(0);
  });

  it('creates one zone per selected group that adds channels', () => {
    const plan = buildInteropChannelImportPlan(emptyLibrary(), PROJECT_ID, PLAN, ['zz-700a', 'zz-700b'], {
      alsoCreateZones: true,
    });

    expect(plan.channelsToAdd).toHaveLength(2);
    expect(plan.zones.map((zone) => zone.name)).toEqual(['700 Group A', '700 Group B']);
    expect(plan.zones[0]?.members).toHaveLength(1);
    const first = plan.zones[0]?.members[0];
    expect(first?.kind).toBe('channel');
    if (first?.kind === 'channel') {
      expect(first.channelId).toBe(plan.channelsToAdd[0]?.id);
    }
  });

  it('does not create a zone for a group whose channels are all skipped', () => {
    const library = emptyLibrary();
    library.channels = [
      { ...newChannel(PROJECT_ID, 'VHF I/O 1'), rxFrequency: 159_810_000, txFrequency: 159_810_000 },
    ];

    const plan = buildInteropChannelImportPlan(library, PROJECT_ID, PLAN, ['zz-vhf'], {
      alsoCreateZones: true,
    });

    expect(plan.channelsToAdd).toHaveLength(0);
    expect(plan.zones).toHaveLength(0);
  });

  it('every generated channel still has forbidTransmit forced, independent of this plan builder', () => {
    const plan = buildInteropChannelImportPlan(emptyLibrary(), PROJECT_ID, PLAN, ['zz-vhf', 'zz-700a', 'zz-700b']);
    for (const channel of plan.channelsToAdd) {
      expect(channel.forbidTransmit).toBe('forbid');
    }
  });
});
