import { describe, expect, it } from 'vitest';
import { generateChannelsFromGroups } from './generate.ts';
import { ca } from './data/ca.ts';
import { caBcAppendices } from './data/caBcAppendices.ts';
import type { InteropChannelPlan } from './types.ts';

const PLANS: readonly InteropChannelPlan[] = [ca, caBcAppendices];

describe('interop-channel transmit guarantee', () => {
  it('forbids transmit on every generated channel from every registered plan', () => {
    for (const plan of PLANS) {
      const groupIds = plan.groups.map((group) => group.groupId);
      const channels = generateChannelsFromGroups('proj-1', plan, groupIds);
      expect(channels.length).toBeGreaterThan(0);
      for (const channel of channels) {
        expect(channel.forbidTransmit, `${plan.planCode} ${channel.name}`).toBe('forbid');
        expect(channel.rxFrequency).not.toBeNull();
        expect(channel.modeProfiles).toHaveLength(1);
        expect(channel.primaryMode).toBe(channel.modeProfiles[0]?.mode);
      }
    }
  });

  it('entries with no stated mode fall back to FM without claiming a confirmed mode', () => {
    const channels = generateChannelsFromGroups('proj-1', ca, ['ca-tb8-vhf']);
    for (const channel of channels) {
      expect(channel.primaryMode).toBe('fm');
      expect(channel.modeProfiles[0]?.mode).toBe('fm');
    }
  });

  it('the 700 MHz group is generated as P25, per TB-8\'s own explicit text', () => {
    const channels = generateChannelsFromGroups('proj-1', ca, ['ca-tb8-700']);
    expect(channels.length).toBeGreaterThan(0);
    for (const channel of channels) {
      expect(channel.primaryMode).toBe('p25');
      expect(channel.modeProfiles[0]?.mode).toBe('p25');
    }
  });

  it('BC RR/B1 entries (no emission designator in the source) fall back to FM', () => {
    const channels = generateChannelsFromGroups('proj-1', caBcAppendices, ['ca-bc-rr', 'ca-bc-b1']);
    expect(channels.length).toBeGreaterThan(0);
    for (const channel of channels) {
      expect(channel.primaryMode).toBe('fm');
    }
  });

  it('BC I2/B9 entries are generated as FM, per their own stated F3E emission designator', () => {
    const channels = generateChannelsFromGroups('proj-1', caBcAppendices, ['ca-bc-i2', 'ca-bc-b9']);
    expect(channels.length).toBeGreaterThan(0);
    for (const channel of channels) {
      expect(channel.primaryMode).toBe('fm');
      expect(channel.modeProfiles[0]?.mode).toBe('fm');
    }
  });
});
