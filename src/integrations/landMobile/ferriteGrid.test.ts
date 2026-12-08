import { describe, expect, it } from 'vitest';
import { boxAround, cellOverlaps, locator, locatorBounds, locatorsAround } from './ferriteGrid.ts';

describe('locator', () => {
  it('names a 2-, 4- or 6-character cell of the expected length and consistent prefix', () => {
    // Kelowna, BC: ~49.888 N, 119.496 W
    const two = locator(49.888, -119.496, 2);
    const four = locator(49.888, -119.496, 4);
    const six = locator(49.888, -119.496, 6);
    expect(two).toHaveLength(2);
    expect(four).toHaveLength(4);
    expect(six).toHaveLength(6);
    expect(four.startsWith(two)).toBe(true);
    expect(six.startsWith(four)).toBe(true);
  });

  it('two points a known field apart (20 degrees of longitude) get different field letters', () => {
    const here = locator(49, -119, 2);
    const twoFieldsWest = locator(49, -159, 2); // 40 degrees west: two 20-degree fields over
    expect(here).not.toBe(twoFieldsWest);
  });

  it('clamps the poles and the antimeridian into a cell rather than throwing', () => {
    expect(() => locator(90, 180, 4)).not.toThrow();
    expect(() => locator(-90, -180, 4)).not.toThrow();
  });
});

describe('locatorBounds', () => {
  it('round-trips with locator: the point that named a cell falls inside its own bounds', () => {
    const lat = 49.888;
    const lon = -119.496;
    for (const level of [2, 4, 6] as const) {
      const loc = locator(lat, lon, level);
      const bounds = locatorBounds(loc);
      expect(lat).toBeGreaterThanOrEqual(bounds.south);
      expect(lat).toBeLessThanOrEqual(bounds.north);
      expect(lon).toBeGreaterThanOrEqual(bounds.west);
      expect(lon).toBeLessThanOrEqual(bounds.east);
    }
  });
});

describe('cellOverlaps', () => {
  const box = { south: 0, north: 10, west: 0, east: 10 };
  it('true when the cell and box share any area', () => {
    expect(cellOverlaps({ south: 5, north: 15, west: 5, east: 15 }, box)).toBe(true);
  });
  it('false when entirely north/south of the box', () => {
    expect(cellOverlaps({ south: 11, north: 20, west: 0, east: 10 }, box)).toBe(false);
  });
  it('wraps longitude at the antimeridian', () => {
    const nearDateline = { south: 0, north: 10, west: 175, east: 185 }; // 185 == -175
    const cellAcrossLine = { south: 0, north: 10, west: -178, east: -172 };
    expect(cellOverlaps(cellAcrossLine, nearDateline)).toBe(true);
  });
});

describe('locatorsAround', () => {
  it('includes the cell containing the centre point', () => {
    const cells = locatorsAround(49.888, -119.496, 10_000, 4);
    expect(cells).toContain(locator(49.888, -119.496, 4));
  });

  it('grows with radius: a bigger circle touches at least as many cells', () => {
    const small = locatorsAround(49.888, -119.496, 5_000, 4);
    const large = locatorsAround(49.888, -119.496, 500_000, 4);
    expect(large.length).toBeGreaterThanOrEqual(small.length);
  });

  it('does not throw at the poles', () => {
    expect(() => locatorsAround(89.9, 0, 50_000, 4)).not.toThrow();
  });
});

describe('boxAround', () => {
  it('widens the longitude span near the poles to compensate for shrinking meridians', () => {
    const atEquator = boxAround(0, 0, 100_000);
    const nearPole = boxAround(85, 0, 100_000);
    const widthAtEquator = atEquator.east - atEquator.west;
    const widthNearPole = nearPole.east - nearPole.west;
    expect(widthNearPole).toBeGreaterThan(widthAtEquator);
  });
});
