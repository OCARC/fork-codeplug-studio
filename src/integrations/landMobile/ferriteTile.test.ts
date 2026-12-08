import { describe, expect, it } from 'vitest';
import { decodeFerriteTile, parseFerriteTone, type FerriteTile } from './ferriteTile.ts';

describe('decodeFerriteTile', () => {
  it('sums running-difference position and frequency back up, by name index', () => {
    const tile: FerriteTile = {
      n: ['Kelowna RCMP', 'BC Ferries'],
      c: [0, 1],
      a: [4_988_800, 100], // first row's absolute lat*1e5, second as a diff from it
      o: [-11_949_600, -200],
      f: [311_490, 20], // half-kHz
      k: [1, 0],
      s: [0, 1],
    };
    const rows = decodeFerriteTile(tile);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toMatchObject({ name: 'Kelowna RCMP', lat: 49.888, lon: -119.496, mhz: 155.745, category: 1, mobile: false });
    // position and frequency are running sums, not each row's own absolute value
    expect(rows[1].lat).toBeCloseTo(49.889, 5);
    expect(rows[1].lon).toBeCloseTo(-119.498, 5);
    expect(rows[1].mhz).toBeCloseTo(155.755, 5);
    expect(rows[1].category).toBe(0);
    expect(rows[1].mobile).toBe(true);
  });

  it('decodes bandwidth from the mode column, omits it when every row is unknown', () => {
    const withModes = decodeFerriteTile({
      n: ['A', 'B'], c: [0, 1], a: [0, 0], o: [0, 0], f: [0, 0], m: [0, 1],
    });
    expect(withModes[0].bandwidth).toBe('12.5kHz');
    expect(withModes[1].bandwidth).toBe('25kHz');

    const noModes = decodeFerriteTile({ n: ['A'], c: [0], a: [0], o: [0], f: [0] });
    expect(noModes[0].bandwidth).toBeUndefined();
  });

  it('decodes a repeater pair: offset and encode/decode tones by index into pn', () => {
    const tile: FerriteTile = {
      n: ['Repeater'], c: [0], a: [0], o: [0], f: [0],
      d: [-1200], // half-kHz offset: -0.6 MHz
      pn: ['103.5', 'D023'],
      pe: [0], pd: [1],
    };
    const [row] = decodeFerriteTile(tile);
    expect(row.offsetMhz).toBeCloseTo(-0.6, 5);
    expect(row.encodeTone).toEqual({ type: 'CTCSS', hz: 103.5 });
    expect(row.decodeTone).toEqual({ type: 'DCS', code: 23, inverted: false });
  });

  it('leaves tone and use off a row whose index is -1 (none)', () => {
    const [row] = decodeFerriteTile({
      n: ['A'], c: [0], a: [0], o: [0], f: [0], pn: ['103.5'], pe: [-1], pd: [-1], tn: ['TWR'], t: [-1],
    });
    expect(row.encodeTone).toBeUndefined();
    expect(row.decodeTone).toBeUndefined();
    expect(row.use).toBeUndefined();
  });
});

describe('parseFerriteTone', () => {
  it('reads a plain number as CTCSS Hz', () => {
    expect(parseFerriteTone('103.5')).toEqual({ type: 'CTCSS', hz: 103.5 });
  });
  it('reads bare D### as normal DCS, D###I as inverted', () => {
    expect(parseFerriteTone('D023')).toEqual({ type: 'DCS', code: 23, inverted: false });
    expect(parseFerriteTone('D023I')).toEqual({ type: 'DCS', code: 23, inverted: true });
  });
  it('is undefined for empty, zero, or unparseable text', () => {
    expect(parseFerriteTone(undefined)).toBeUndefined();
    expect(parseFerriteTone('0')).toBeUndefined();
    expect(parseFerriteTone('not a tone')).toBeUndefined();
  });
});
