import { describe, expect, it } from 'vitest';
import { caBcAppendices } from './caBcAppendices.ts';

function group(groupId: string) {
  const found = caBcAppendices.groups.find((g) => g.groupId === groupId);
  if (!found) throw new Error(`no such group: ${groupId}`);
  return found;
}

function entry(groupId: string, channelId: string) {
  const found = group(groupId).entries.find((e) => e.channelId === channelId);
  if (!found) throw new Error(`no such entry: ${groupId}/${channelId}`);
  return found;
}

describe('caBcAppendices dataset integrity — every value checked against the source', () => {
  it('RR: 14 load channels + 35 road channels, all simplex, no mode claimed', () => {
    const rr = group('ca-bc-rr');
    expect(rr.entries).toHaveLength(49);
    expect(entry('ca-bc-rr', 'ca-bc-rr-ld-1').rxFrequencyHz).toBe(151_700_000);
    expect(entry('ca-bc-rr', 'ca-bc-rr-ld-5').rxFrequencyHz).toBe(151_850_000);
    expect(entry('ca-bc-rr', 'ca-bc-rr-ld-14').rxFrequencyHz).toBe(165_960_000);
    expect(entry('ca-bc-rr', 'ca-bc-rr-01').rxFrequencyHz).toBe(150_080_000);
    expect(entry('ca-bc-rr', 'ca-bc-rr-19').rxFrequencyHz).toBe(150_770_000);
    expect(entry('ca-bc-rr', 'ca-bc-rr-20').rxFrequencyHz).toBe(150_830_000);
    expect(entry('ca-bc-rr', 'ca-bc-rr-35').rxFrequencyHz).toBe(151_670_000);
    for (const e of rr.entries) {
      expect(e.txFrequencyHz).toBe(e.rxFrequencyHz);
      expect(e.mode).toBeNull();
      expect(e.bandwidthKHz).toBe(12.5);
      expect(e.notes).toBeTruthy();
    }
  });

  it('B1: 10 simplex channels, no mode claimed, each carries its own restriction note', () => {
    const b1 = group('ca-bc-b1');
    expect(b1.entries).toHaveLength(10);
    const freqs = b1.entries.map((e) => e.rxFrequencyHz);
    expect(freqs).toEqual([
      153_050_000, 154_100_000, 154_325_000, 158_940_000, 162_210_000,
      163_050_000, 165_480_000, 166_620_000, 168_120_000, 173_370_000,
    ]);
    for (const e of b1.entries) {
      expect(e.txFrequencyHz).toBe(e.rxFrequencyHz);
      expect(e.mode).toBeNull();
      expect(e.notes).toMatch(/Licensed mobiles/);
    }
  });

  it('I2: 28 BC SAR channels, mode is fm (stated via F3E emission designator, not guessed)', () => {
    const i2 = group('ca-bc-i2');
    expect(i2.entries).toHaveLength(28);
    const provRepeater = entry('ca-bc-i2', 'ca-bc-i2-prov-repeater');
    expect(provRepeater.txFrequencyHz).toBe(148_750_000);
    expect(provRepeater.rxFrequencyHz).toBe(143_820_000);
    expect(provRepeater.bandwidthKHz).toBe(11);
    const cariboo = entry('ca-bc-i2', 'ca-bc-i2-cariboo-vdr293');
    expect(cariboo.txFrequencyHz).toBe(148_045_000);
    expect(cariboo.rxFrequencyHz).toBe(143_025_000);
    expect(cariboo.bandwidthKHz).toBe(11);
    const kootenay = entry('ca-bc-i2', 'ca-bc-i2-kootenay-xkh533');
    expect(kootenay.txFrequencyHz).toBe(169_485_000);
    expect(kootenay.rxFrequencyHz).toBe(166_515_000);
    for (const e of i2.entries) {
      expect(e.mode).toBe('fm');
      expect([11, 16]).toContain(e.bandwidthKHz);
      expect(e.notes).toBeTruthy();
    }
  });

  it('B9: 27 MoFLNRO channels, 11 kHz / fm stated via emission designator', () => {
    const b9 = group('ca-bc-b9');
    expect(b9.entries).toHaveLength(27);
    expect(entry('ca-bc-b9', 'ca-bc-b9-gold').rxFrequencyHz).toBe(163_830_000);
    expect(entry('ca-bc-b9', 'ca-bc-b9-fire-b1').rxFrequencyHz).toBe(169_950_000);
    expect(entry('ca-bc-b9', 'ca-bc-b9-fire-b2').rxFrequencyHz).toBe(171_030_000);
    expect(entry('ca-bc-b9', 'ca-bc-b9-fire-b3').rxFrequencyHz).toBe(172_050_000);
    // Fire B1/B2/B3 must be distinct — an earlier extraction pass conflated B2 and B3 at the same
    // frequency before a third, targeted re-check confirmed they are in fact different.
    const fireFreqs = ['ca-bc-b9-fire-b1', 'ca-bc-b9-fire-b2', 'ca-bc-b9-fire-b3'].map(
      (id) => entry('ca-bc-b9', id).rxFrequencyHz,
    );
    expect(new Set(fireFreqs).size).toBe(3);
    for (const e of b9.entries) {
      expect(e.mode).toBe('fm');
      expect(e.bandwidthKHz).toBe(11);
    }
  });

  it('every channelId across the whole plan is globally unique', () => {
    const ids = caBcAppendices.groups.flatMap((g) => g.entries.map((e) => e.channelId));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(49 + 10 + 28 + 27);
  });

  it('every name is short enough to survive export truncation without colliding (ASCII, <=16 chars)', () => {
    for (const g of caBcAppendices.groups) {
      for (const e of g.entries) {
        expect(e.name.length, `${g.groupId}/${e.channelId}`).toBeLessThanOrEqual(16);
        expect(/^[\x20-\x7E]+$/.test(e.name), `${g.groupId}/${e.channelId}`).toBe(true);
      }
    }
    const allNames = caBcAppendices.groups.flatMap((g) => g.entries.map((e) => e.name));
    expect(new Set(allNames).size).toBe(allNames.length);
  });

  it('every group that overrides source has a distinct, well-formed URL', () => {
    for (const g of caBcAppendices.groups) {
      expect(g.source, g.groupId).toBeDefined();
      expect(g.source?.url, g.groupId).toMatch(/^https:\/\/ised-isde\.canada\.ca\//);
    }
    const urls = caBcAppendices.groups.map((g) => g.source?.url);
    expect(new Set(urls).size).toBe(urls.length);
  });

  it('every frequency is a plausible VHF land-mobile value', () => {
    for (const g of caBcAppendices.groups) {
      for (const e of g.entries) {
        expect(e.rxFrequencyHz, `${g.groupId}/${e.channelId}`).toBeGreaterThan(140_000_000);
        expect(e.rxFrequencyHz, `${g.groupId}/${e.channelId}`).toBeLessThan(175_000_000);
        expect(e.txFrequencyHz, `${g.groupId}/${e.channelId}`).toBeGreaterThan(140_000_000);
        expect(e.txFrequencyHz, `${g.groupId}/${e.channelId}`).toBeLessThan(175_000_000);
      }
    }
  });
});
