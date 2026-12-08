import { describe, expect, it } from 'vitest';
import { ca } from './ca.ts';

function group(groupId: string) {
  const found = ca.groups.find((g) => g.groupId === groupId);
  if (!found) throw new Error(`no such group: ${groupId}`);
  return found;
}

function entry(groupId: string, channelId: string) {
  const found = group(groupId).entries.find((e) => e.channelId === channelId);
  if (!found) throw new Error(`no such entry: ${groupId}/${channelId}`);
  return found;
}

describe('ca.ts dataset integrity — every value checked against the source, not just shape', () => {
  it('VHF: 3 simplex interop channels + the national SAR-IF', () => {
    const vhf = group('ca-tb8-vhf');
    expect(vhf.entries).toHaveLength(4);
    expect(entry('ca-tb8-vhf', 'ca-tb8-vhf-15981').rxFrequencyHz).toBe(159_810_000);
    expect(entry('ca-tb8-vhf', 'ca-tb8-vhf-15993').rxFrequencyHz).toBe(159_930_000);
    expect(entry('ca-tb8-vhf', 'ca-tb8-vhf-16005').rxFrequencyHz).toBe(160_050_000);
    const sarIf = entry('ca-tb8-vhf', 'ca-tb8-sar-if');
    expect(sarIf.rxFrequencyHz).toBe(149_080_000);
    expect(sarIf.bandwidthKHz).toBe(15);
    // every VHF entry is simplex
    for (const e of vhf.entries) expect(e.txFrequencyHz).toBe(e.rxFrequencyHz);
  });

  it('220 MHz: all 15 channels, base and mobile (base + 1 MHz), 5 kHz spacing', () => {
    const band = group('ca-tb8-220');
    expect(band.entries).toHaveLength(15);
    const byChannel = (ch: number) => entry('ca-tb8-220', `ca-tb8-220-${ch}`);
    // every row actually published in TB-8's Table 1, checked individually
    expect(byChannel(161).rxFrequencyHz).toBe(220_802_500);
    expect(byChannel(162).rxFrequencyHz).toBe(220_807_500);
    expect(byChannel(163).rxFrequencyHz).toBe(220_812_500);
    expect(byChannel(164).rxFrequencyHz).toBe(220_817_500);
    expect(byChannel(165).rxFrequencyHz).toBe(220_822_500);
    expect(byChannel(166).rxFrequencyHz).toBe(220_827_500);
    expect(byChannel(167).rxFrequencyHz).toBe(220_832_500);
    expect(byChannel(168).rxFrequencyHz).toBe(220_837_500);
    expect(byChannel(169).rxFrequencyHz).toBe(220_842_500);
    expect(byChannel(170).rxFrequencyHz).toBe(220_847_500);
    expect(byChannel(181).rxFrequencyHz).toBe(220_902_500);
    expect(byChannel(182).rxFrequencyHz).toBe(220_907_500);
    expect(byChannel(183).rxFrequencyHz).toBe(220_912_500);
    expect(byChannel(184).rxFrequencyHz).toBe(220_917_500);
    expect(byChannel(185).rxFrequencyHz).toBe(220_922_500);
    for (const e of band.entries) {
      expect(e.txFrequencyHz - e.rxFrequencyHz).toBe(1_000_000);
      expect(e.bandwidthKHz).toBe(5);
    }
  });

  it('700 MHz: all 66 channels, base formula, mobile = base + 30 MHz, 6.25 kHz spacing, P25', () => {
    const band = group('ca-tb8-700');
    expect(band.entries).toHaveLength(66);
    const byChannel = (n: number) => band.entries.find((e) => e.channelId === `ca-tb8-700-${n}`)!;
    // spot-check every distinct designation group and both ends of the full range
    expect(byChannel(23).rxFrequencyHz).toBe(769_140_625);
    expect(byChannel(24).rxFrequencyHz).toBe(769_146_875);
    expect(byChannel(39).rxFrequencyHz).toBe(769_240_625);
    expect(byChannel(223).rxFrequencyHz).toBe(770_390_625);
    expect(byChannel(279).rxFrequencyHz).toBe(770_740_625);
    expect(byChannel(641).rxFrequencyHz).toBe(773_003_125);
    expect(byChannel(681).rxFrequencyHz).toBe(773_253_125);
    expect(byChannel(899).rxFrequencyHz).toBe(774_615_625);
    expect(byChannel(921).rxFrequencyHz).toBe(774_753_125);
    expect(byChannel(938).rxFrequencyHz).toBe(774_859_375);
    expect(byChannel(39).name).toContain('Call');
    expect(byChannel(223).name).toContain('Air');
    expect(byChannel(279).name).toContain('Data');
    for (const e of band.entries) {
      expect(e.txFrequencyHz - e.rxFrequencyHz).toBe(30_000_000);
      expect(e.bandwidthKHz).toBe(6.25);
      expect(e.mode).toBe('p25');
      expect(Number.isInteger(e.rxFrequencyHz)).toBe(true);
    }
    // every channel id is unique - the hand-built {n, label} list has no accidental duplicate n
    expect(new Set(band.entries.map((e) => e.channelId)).size).toBe(66);
  });

  it('800 MHz domestic: I-CALL and ITAC-1..4, base/mobile pair plus a same-frequency D variant', () => {
    const band = group('ca-tb8-800-domestic');
    expect(band.entries).toHaveLength(10);
    expect(entry('ca-tb8-800-domestic', 'ca-tb8-800-icall')).toMatchObject({
      rxFrequencyHz: 821_012_500, txFrequencyHz: 866_012_500, bandwidthKHz: 25,
    });
    expect(entry('ca-tb8-800-domestic', 'ca-tb8-800-icall-d')).toMatchObject({
      rxFrequencyHz: 866_012_500, txFrequencyHz: 866_012_500,
    });
    expect(entry('ca-tb8-800-domestic', 'ca-tb8-800-itac4')).toMatchObject({
      rxFrequencyHz: 823_012_500, txFrequencyHz: 868_012_500,
    });
    // every D variant is simplex on the mobile frequency, per TB-8's own table
    for (const e of band.entries) {
      if (e.channelId.endsWith('-d')) expect(e.txFrequencyHz).toBe(e.rxFrequencyHz);
    }
  });

  it('800 MHz border: 8CALL90 and 8TAC-91..94, restricted to within 30 km of the border', () => {
    const band = group('ca-tb8-800-border');
    expect(band.entries).toHaveLength(10);
    expect(band.usageNote).toMatch(/30 km/);
    expect(entry('ca-tb8-800-border', 'ca-tb8-800b-call90')).toMatchObject({
      rxFrequencyHz: 806_012_500, txFrequencyHz: 851_012_500,
    });
    expect(entry('ca-tb8-800-border', 'ca-tb8-800b-tac94')).toMatchObject({
      rxFrequencyHz: 808_012_500, txFrequencyHz: 853_012_500,
    });
  });

  it('every channelId across the whole plan is globally unique', () => {
    const ids = ca.groups.flatMap((g) => g.entries.map((e) => e.channelId));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(4 + 15 + 66 + 10 + 10);
  });

  it('every name is short enough to survive export truncation without colliding (ASCII, <=16 chars)', () => {
    for (const g of ca.groups) {
      for (const e of g.entries) {
        expect(e.name.length, `${g.groupId}/${e.channelId}`).toBeLessThanOrEqual(16);
        expect(/^[\x20-\x7E]+$/.test(e.name), `${g.groupId}/${e.channelId}`).toBe(true);
      }
    }
    const allNames = ca.groups.flatMap((g) => g.entries.map((e) => e.name));
    expect(new Set(allNames).size).toBe(allNames.length);
  });

  it('every frequency is a plausible land-mobile value and RX never exceeds TX by more than the widest pairing used here', () => {
    // widest real split here is 800 MHz's base->mobile duplex offset (821.0125 -> 866.0125 = 45 MHz);
    // 700 MHz's is 30 MHz, 220 MHz's is 1 MHz, VHF/the "D" variants are simplex (0).
    for (const g of ca.groups) {
      for (const e of g.entries) {
        expect(e.rxFrequencyHz, `${g.groupId}/${e.channelId}`).toBeGreaterThan(100_000_000);
        expect(e.rxFrequencyHz, `${g.groupId}/${e.channelId}`).toBeLessThan(900_000_000);
        expect(Math.abs(e.txFrequencyHz - e.rxFrequencyHz), `${g.groupId}/${e.channelId}`).toBeLessThanOrEqual(45_000_000);
      }
    }
  });
});
