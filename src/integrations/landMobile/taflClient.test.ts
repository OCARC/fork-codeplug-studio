import { afterEach, describe, expect, it, vi } from 'vitest';
import { filterToPublicSafety, findNearbyTafl } from './taflClient.ts';
import { resetFerriteCachesForTests } from './ferriteClient.ts';
import { LandMobileDirectoryError } from './types.ts';

const INDEX = {
  source: 'tafl', title: 'TAFL', source_date: '2026-12-01', licence: 'OGL', licence_url: '', attribution: 'ISED',
  format: 'columnar-1', level: 4 as const, rows: 2, tiles: { DN09: 2 }, split: [],
};

// Kelowna, roughly centred in the DN09 tile.
const CENTRE = { lat: 49.888, lon: -119.496 };

const TILE = {
  n: ['Kelowna RCMP', 'BC Ferries'],
  c: [0, 1],
  a: [4_988_800, 0],
  o: [-11_949_600, 0],
  f: [311_490, 0],
  k: [1, 0],
};

function stubFetch() {
  vi.stubGlobal('fetch', vi.fn(async (url: string) => {
    if (url.endsWith('tafl/index.json')) return new Response(JSON.stringify(INDEX));
    if (url.endsWith('tafl/DN09.json')) return new Response(JSON.stringify(TILE));
    return new Response('', { status: 404 });
  }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  resetFerriteCachesForTests();
});

describe('findNearbyTafl', () => {
  it('normalises ferrite rows into TaflListing, nearest first', async () => {
    stubFetch();
    const listings = await findNearbyTafl(CENTRE.lat, CENTRE.lon, 50_000);
    expect(listings).toHaveLength(2);
    expect(listings[0]).toMatchObject({
      licensee: 'Kelowna RCMP', category: 'publicSafety', rxFrequencyHz: 155_745_000, source: 'tafl',
    });
    expect(listings[0].distanceM).toBeLessThanOrEqual(listings[1].distanceM);
  });

  it('wraps a ferrite failure as LandMobileDirectoryError', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 503 })));
    await expect(findNearbyTafl(CENTRE.lat, CENTRE.lon, 50_000)).rejects.toThrow(LandMobileDirectoryError);
  });
});

describe('filterToPublicSafety', () => {
  it('keeps only the public-safety category', async () => {
    stubFetch();
    const listings = await findNearbyTafl(CENTRE.lat, CENTRE.lon, 50_000);
    const filtered = filterToPublicSafety(listings);
    expect(filtered.map((listing) => listing.licensee)).toEqual(['Kelowna RCMP']);
  });
});
