import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  clearOcarcCatalogueCache,
  fetchOcarcRepeaters,
  filterOcarcListings,
  mapOcarcRecords,
  parseOcarcJson,
  searchOcarcByCallsign,
} from './ocarcClient.ts';
import {
  mockTextFetch,
  setupRepeaterDirectoryTestMocks,
  teardownRepeaterDirectoryTestMocks,
} from './testHelpers.ts';
import { RepeaterDirectoryError } from './types.ts';

// Realistic shape, trimmed to the fields this client reads. Two FM repeaters (one open, one
// tone-accessed) plus one digital listing with a combined mode string, matching the real feed.
const SAMPLE_RECORDS = [
  {
    field_callsign: 'VE7OKN',
    field_band: '2 Meters (144-148 MHz)',
    field_base_frequency: '146.92',
    field_tx_tone: '123.00000 Hz',
    field_transmit_offset: '-0.60 MHz',
    field_rx_tone: '123.00 Hz',
    field_mode_1: 'FM Voice',
    field_lat_long: '49.35922401,-119.9100101',
    field_elevation: '2240',
    field_coordinated_by: 'Penticton Amateur Radio Club',
    field_s: 'On Air',
    field_location: 'Penticton (PARC)',
    title_1: '<a href="/frequencies/apex-mtn" hreflang="en">Apex Mtn</a>',
    uuid: '063b8a2a-7f64-4179-bf38-85e32e570b0d',
    nid: '167',
  },
  {
    field_callsign: 'VA7AHR',
    field_band: '2 Meters (144-148 MHz)',
    field_base_frequency: '147.14',
    field_tx_tone: '',
    field_transmit_offset: '0.60 MHz',
    field_rx_tone: '',
    field_mode_1: 'FM Voice',
    field_lat_long: '50.90127364,-119.63982579',
    field_elevation: '1045',
    field_coordinated_by: 'Other',
    field_s: 'Off Air',
    field_location: 'Chase / Sorrento (SARC)',
    title_1: '<a href="/frequencies/adams-hill" hreflang="en">Adams Hill</a>',
    uuid: 'd5d41e64-4314-4214-914c-9598cbab8690',
    nid: '180',
  },
  {
    field_callsign: 'VE7CAP',
    field_band: '70 Centimeters (420-450 MHz)',
    field_base_frequency: '443.625',
    field_tx_tone: '',
    field_transmit_offset: '5.00 MHz',
    field_rx_tone: '',
    field_mode_1: 'DMR, P25, Fusion (C4FM), D-Star',
    field_lat_long: '49.45895,-115.63063',
    field_elevation: '2210',
    field_coordinated_by: 'Other',
    field_s: 'On Air',
    field_location: 'Cranbrook / Kimberley (EKARC)',
    title_1: '<a href="/frequencies/baker-mtn-0" hreflang="en">Baker Mtn</a>',
    uuid: '27b102fe-dd80-4887-9714-89a9a6531b15',
    nid: '318',
  },
  // Synthetic (no real OCARC repeater sits here) — exists only to exercise band resolution
  // for a frequency this app's shared band catalog actually covers (2 m is 144-146 MHz here,
  // narrower than the 144-148 MHz most real OCARC/North American repeaters use — see the
  // bandFilter note in repeaterSearchCapabilities.ts). All three real fixtures above fall
  // outside every catalog range on purpose, to document that known gap honestly.
  {
    field_callsign: 'VE7TEST',
    field_band: '2 Meters (144-148 MHz)',
    field_base_frequency: '145.00',
    field_tx_tone: '',
    field_transmit_offset: '-0.60 MHz',
    field_rx_tone: '',
    field_mode_1: 'FM Voice',
    field_lat_long: '49.0,-119.0',
    field_elevation: '1000',
    field_coordinated_by: 'Other',
    field_s: 'On Air',
    field_location: 'Test Site',
    title_1: '<a href="/frequencies/test">Test Site</a>',
    uuid: 'test-0000-0000-0000-000000000000',
    nid: '999',
  },
];

// The real upstream appends a leaked PHP/Symfony debug trace after the actual JSON array —
// confirmed live against ocarc.ca, not a hypothetical. parseOcarcJson must ignore this.
const LEAKED_DEBUG_TRAIL =
  '\n#0 Drupal\\Core\\EventSubscriber\\FinishResponseSubscriber->onKernelTerminate()' +
  '\nSymfony\\Component\\EventDispatcher\\EventDispatcher->dispatch(\'kernel.terminate\', Object)' +
  '\nSymfony\\Component\\HttpKernel\\HttpKernel->terminate(Object, Object)' +
  '\n</pre>';

function sampleJsonWithTrailingGarbage(): string {
  return JSON.stringify(SAMPLE_RECORDS) + LEAKED_DEBUG_TRAIL;
}

beforeEach(() => {
  setupRepeaterDirectoryTestMocks();
});

afterEach(() => {
  teardownRepeaterDirectoryTestMocks();
  clearOcarcCatalogueCache();
});

describe('parseOcarcJson', () => {
  it('extracts the JSON array even with a trailing debug trace appended', () => {
    const records = parseOcarcJson(sampleJsonWithTrailingGarbage());
    expect(records).toHaveLength(4);
    expect(records[0]?.field_callsign).toBe('VE7OKN');
  });

  it('parses clean JSON with no trailing garbage too', () => {
    expect(parseOcarcJson(JSON.stringify(SAMPLE_RECORDS))).toHaveLength(4);
  });

  it('throws when there is no array at all', () => {
    expect(() => parseOcarcJson('<html>not json</html>')).toThrow(RepeaterDirectoryError);
  });

  it('throws when the array is never closed', () => {
    expect(() => parseOcarcJson('[{"field_callsign": "VE7OKN"')).toThrow(RepeaterDirectoryError);
  });
});

describe('mapOcarcRecords', () => {
  const listings = mapOcarcRecords(SAMPLE_RECORDS);

  it('maps a symmetric-tone FM repeater, computing TX frequency from the signed offset', () => {
    const listing = listings.find((l) => l.callsign === 'VE7OKN');
    expect(listing).toMatchObject({
      source: 'ocarc',
      callsign: 'VE7OKN',
      name: 'Apex Mtn',
      rxFrequencyHz: 146_920_000,
      txFrequencyHz: 146_320_000,
      txToneHz: 123,
      rxToneHz: 123,
      modes: ['fm'],
      primaryMode: 'fm',
      status: 'active',
      location: { lat: 49.35922401, lon: -119.9100101 },
    });
  });

  it('maps an open (no-tone) repeater with a positive offset', () => {
    const listing = listings.find((l) => l.callsign === 'VA7AHR');
    expect(listing).toMatchObject({
      rxFrequencyHz: 147_140_000,
      txFrequencyHz: 147_740_000,
      txToneHz: null,
      rxToneHz: null,
      status: 'inactive',
    });
  });

  it('maps a multi-mode digital listing, preferring a digital primary mode', () => {
    const listing = listings.find((l) => l.callsign === 'VE7CAP');
    expect(listing?.modes).toEqual(expect.arrayContaining(['dmr', 'p25', 'ysf', 'dstar']));
    expect(listing?.primaryMode).toBe('dmr');
  });

  // Documents a real, known gap rather than hiding it: this app's shared band catalog covers
  // 2 m as 144-146 MHz and 70 cm as 430-440 MHz, narrower than the 144-148/420-450 MHz range
  // OCARC's own North American repeaters actually use. A real 146.92 MHz / 443.625 MHz
  // repeater therefore resolves to no band at all today — see the bandFilter note in
  // repeaterSearchCapabilities.ts, which is why that filter is off for this source.
  it('leaves band empty for real OCARC frequencies the shared catalog does not cover', () => {
    expect(listings.find((l) => l.callsign === 'VE7OKN')?.band).toBe('');
    expect(listings.find((l) => l.callsign === 'VE7CAP')?.band).toBe('');
  });

  it('resolves a band label for a frequency the catalog does cover', () => {
    expect(listings.find((l) => l.callsign === 'VE7TEST')?.band).toBe('2M');
  });

  it('skips records with no callsign or no usable frequency', () => {
    const skipped = mapOcarcRecords([
      { ...SAMPLE_RECORDS[0], field_callsign: '' },
      { ...SAMPLE_RECORDS[0], field_base_frequency: '' },
    ]);
    expect(skipped).toHaveLength(0);
  });
});

describe('filterOcarcListings', () => {
  const listings = mapOcarcRecords(SAMPLE_RECORDS);

  it('filters by callsign/name substring', () => {
    expect(filterOcarcListings(listings, { query: 'apex' }).map((l) => l.callsign)).toEqual([
      'VE7OKN',
    ]);
  });

  it('filters by band and mode', () => {
    // Only VE7TEST (synthetic, see mapOcarcRecords tests) resolves to a '2M' band label today.
    expect(filterOcarcListings(listings, { bands: ['2M'] }).map((l) => l.callsign)).toEqual([
      'VE7TEST',
    ]);
    expect(filterOcarcListings(listings, { modes: ['dmr'] })).toHaveLength(1);
  });

  it('filters to active-only listings', () => {
    expect(filterOcarcListings(listings, { operationalOnly: true }).map((l) => l.callsign)).toEqual(
      ['VE7OKN', 'VE7CAP', 'VE7TEST'],
    );
  });
});

describe('fetchOcarcRepeaters', () => {
  it('fetches, parses through the trailing-garbage response, and caches', async () => {
    mockTextFetch(200, sampleJsonWithTrailingGarbage());
    const first = await fetchOcarcRepeaters();
    expect(first).toHaveLength(4);
    const second = await fetchOcarcRepeaters();
    expect(second).toHaveLength(4);
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  it('throws on HTTP failure', async () => {
    mockTextFetch(502, '');
    await expect(fetchOcarcRepeaters()).rejects.toBeInstanceOf(RepeaterDirectoryError);
  });
});

describe('searchOcarcByCallsign', () => {
  it('returns exact callsign matches case-insensitively', async () => {
    mockTextFetch(200, sampleJsonWithTrailingGarbage());
    const listings = await searchOcarcByCallsign('ve7okn');
    expect(listings).toHaveLength(1);
    expect(listings[0]?.callsign).toBe('VE7OKN');
  });
});
