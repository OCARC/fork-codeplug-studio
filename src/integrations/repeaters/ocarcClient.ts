import { bandFromFrequencyMhz } from '@core/domain/bandCatalog.ts';
import type { ChannelMode } from '@core/models/libraryTypes.ts';
import { resolveApiUrl } from '../platform/resolveApiUrl.ts';
import { RepeaterDirectoryError, type RepeaterListing } from './types.ts';
import { fetchDirectoryText } from './directoryFetch.ts';
import { clearDirectoryCache, OCARC_CACHE_PREFIX } from './sessionCache.ts';

export const OCARC_FREQUENCIES_API_PATH = '/api/ocarc/frequencies';

const BAND_ID_TO_WIRE: Record<string, string> = {
  '6m': '6M',
  '2m': '2M',
  '70cm': '70CM',
  '33cm': '33CM',
  '23cm': '23CM',
};

interface OcarcRecord {
  field_callsign?: string;
  field_band?: string;
  field_base_frequency?: string;
  field_tx_tone?: string;
  field_transmit_offset?: string;
  field_rx_tone?: string;
  field_mode_1?: string;
  field_lat_long?: string;
  field_elevation?: string;
  field_coordinated_by?: string;
  field_s?: string;
  field_location?: string;
  title_1?: string;
  uuid?: string;
  nid?: string;
}

/**
 * OCARC's endpoint is a Drupal JSON view that, as served, appends a leaked
 * PHP/Symfony debug trace after the real JSON array (seen live: valid array,
 * then an HTML `kernel.terminate` backtrace, no separating boundary). Browsers'
 * `JSON.parse`/`response.json()` are strict and throw on the trailing bytes, so
 * this walks the text to find the `]` that actually closes the top-level array
 * — tracking string/escape state so a `]` or `[` inside a quoted field doesn't
 * miscount — and parses only that prefix. A `Content-Type: application/json`
 * with no body-shape guarantee from the upstream is not unusual; this is
 * defensive parsing at the boundary, not a bug in this client.
 */
export function parseOcarcJson(raw: string): OcarcRecord[] {
  const text = String(raw ?? '');
  const start = text.indexOf('[');
  if (start < 0) {
    throw new RepeaterDirectoryError('OCARC frequency list did not start with a JSON array.');
  }
  let depth = 0;
  let inString = false;
  let escaped = false;
  let end = -1;
  for (let i = start; i < text.length; i++) {
    const ch = text[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\' && inString) {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === '[') depth++;
    else if (ch === ']') {
      depth--;
      if (depth === 0) {
        end = i + 1;
        break;
      }
    }
  }
  if (end < 0) {
    throw new RepeaterDirectoryError('OCARC frequency list: no closing bracket for the JSON array.');
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text.slice(start, end));
  } catch (error) {
    throw new RepeaterDirectoryError(
      `OCARC frequency list returned invalid JSON: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
  return Array.isArray(parsed) ? (parsed as OcarcRecord[]) : [];
}

function mhzStringToHz(value: string | undefined): number | null {
  if (!value?.trim()) return null;
  const mhz = Number.parseFloat(value);
  return Number.isFinite(mhz) && mhz > 0 ? Math.round(mhz * 1_000_000) : null;
}

/** e.g. "0.60 MHz" / "-0.60 MHz" (OCARC uses a non-breaking space before the unit) -> MHz as a signed number. */
function offsetStringToMhz(value: string | undefined): number {
  if (!value?.trim()) return 0;
  const mhz = Number.parseFloat(value.replace(/[^\d.+-]/g, ''));
  return Number.isFinite(mhz) ? mhz : 0;
}

/** e.g. "123.00000 Hz" / "123.00 Hz" -> Hz, or null for blank (no tone). */
function toneStringToHz(value: string | undefined): number | null {
  if (!value?.trim()) return null;
  const hz = Number.parseFloat(value.replace(/[^\d.]/g, ''));
  return Number.isFinite(hz) && hz > 0 ? hz : null;
}

/** "50.90127364,-119.63982579" -> {lat, lon}, or null if either half isn't a finite number. */
function parseLatLong(value: string | undefined): { lat: number; lon: number } | null {
  if (!value?.trim()) return null;
  const parts = value.split(',').map((part) => Number.parseFloat(part.trim()));
  if (parts.length !== 2 || !parts.every((part) => Number.isFinite(part))) return null;
  return { lat: parts[0], lon: parts[1] };
}

/** Strips the `<a href="...">Name</a>` markup OCARC's title field carries, keeping just the link text. */
function stripSiteNameMarkup(value: string | undefined): string {
  return String(value ?? '').replace(/<[^>]*>/g, '').trim();
}

const MODE_KEYWORD_TO_CHANNEL_MODE: Array<[string, ChannelMode]> = [
  ['dmr', 'dmr'],
  ['d-star', 'dstar'],
  ['fusion', 'ysf'],
  ['wires-x', 'ysf'],
  ['p25', 'p25'],
  ['nxdn', 'nxdn'],
  ['fm voice', 'fm'],
  ['aprs', 'fm'],
  ['packet', 'fm'],
];

/** OCARC's free-text mode field ("FM Voice, IRLP", "MMDVM, DMR, Fusion (C4FM)", ...) to the modes it advertises. */
function parseModes(value: string | undefined): ChannelMode[] {
  const lower = String(value ?? '').toLowerCase();
  const found = new Set<ChannelMode>();
  for (const [keyword, mode] of MODE_KEYWORD_TO_CHANNEL_MODE) {
    if (lower.includes(keyword)) found.add(mode);
  }
  return found.size ? Array.from(found) : ['fm'];
}

/** Digital modes take priority as the primary mode when a listing advertises more than one. */
function primaryModeFrom(modes: ChannelMode[]): ChannelMode {
  const digitalFirst: ChannelMode[] = ['dmr', 'dstar', 'ysf', 'p25', 'nxdn'];
  return digitalFirst.find((mode) => modes.includes(mode)) ?? modes[0] ?? 'fm';
}

function statusFrom(value: string | undefined): string {
  const trimmed = String(value ?? '').trim();
  if (trimmed === 'On Air' || trimmed === 'On Air*') return 'active';
  if (trimmed === 'Off Air' || trimmed === 'Problems') return 'inactive';
  return 'unknown';
}

function bandWireLabelFromRxHz(rxHz: number | null): string {
  if (rxHz == null) return '';
  const band = bandFromFrequencyMhz(rxHz / 1_000_000);
  if (!band) return '';
  return BAND_ID_TO_WIRE[band.id] ?? band.id.toUpperCase();
}

/** Maps OCARC's wire records into normalised listings. Records missing a callsign or usable frequency are skipped. */
export function mapOcarcRecords(records: OcarcRecord[]): RepeaterListing[] {
  const listings: RepeaterListing[] = [];
  for (const record of records) {
    const callsign = String(record.field_callsign ?? '').trim().toUpperCase();
    const rxFrequencyHz = mhzStringToHz(record.field_base_frequency);
    if (!callsign || rxFrequencyHz == null) continue;

    const offsetMhz = offsetStringToMhz(record.field_transmit_offset);
    const txFrequencyHz = offsetMhz !== 0 ? Math.round(rxFrequencyHz + offsetMhz * 1_000_000) : rxFrequencyHz;
    const modes = parseModes(record.field_mode_1);
    const latLong = parseLatLong(record.field_lat_long);
    const name = stripSiteNameMarkup(record.title_1) || String(record.field_location ?? '').trim();

    listings.push({
      source: 'ocarc',
      remoteId: String(record.uuid ?? record.nid ?? `${callsign}@${rxFrequencyHz}`),
      callsign,
      name,
      rxFrequencyHz,
      txFrequencyHz,
      // field_tx_tone/field_rx_tone are already from the subscriber radio's point of
      // view (confirmed against OCARC directly, not assumed) — tx is what a radio
      // must transmit to access the repeater, rx is what it hears back.
      txToneHz: toneStringToHz(record.field_tx_tone),
      rxToneHz: toneStringToHz(record.field_rx_tone),
      modes,
      primaryMode: primaryModeFrom(modes),
      colourCode: null,
      locator: null,
      location: latLong ? { lat: latLong.lat, lon: latLong.lon } : null,
      band: bandWireLabelFromRxHz(rxFrequencyHz),
      status: statusFrom(record.field_s),
    });
  }
  return listings;
}

export interface OcarcSearchFilters {
  query?: string;
  bands?: string[];
  modes?: ChannelMode[];
  operationalOnly?: boolean;
}

export function filterOcarcListings(
  listings: RepeaterListing[],
  filters: OcarcSearchFilters = {},
): RepeaterListing[] {
  let result = listings;
  if (filters.operationalOnly) {
    result = result.filter((listing) => listing.status === 'active');
  }
  if (filters.query?.trim()) {
    const needle = filters.query.trim().toUpperCase();
    result = result.filter(
      (listing) =>
        listing.callsign.toUpperCase().includes(needle) ||
        listing.name.toUpperCase().includes(needle),
    );
  }
  if (filters.bands?.length) {
    const wanted = new Set(filters.bands.map((band) => band.trim().toUpperCase()).filter(Boolean));
    result = result.filter((listing) => wanted.has(listing.band.toUpperCase()));
  }
  if (filters.modes?.length) {
    const wanted = new Set(filters.modes);
    result = result.filter((listing) => listing.modes.some((mode) => wanted.has(mode)));
  }
  return result;
}

/** Clear session cache for the OCARC catalogue (tests, manual refresh). */
export function clearOcarcCatalogueCache(): void {
  clearDirectoryCache(OCARC_CACHE_PREFIX);
}

export async function fetchOcarcRepeaters(options?: { refresh?: boolean }): Promise<RepeaterListing[]> {
  const url = resolveApiUrl(OCARC_FREQUENCIES_API_PATH);
  const { body, status } = await fetchDirectoryText(url, {
    provider: 'ocarc',
    cachePrefix: OCARC_CACHE_PREFIX,
    skipCache: options?.refresh === true,
    networkErrorMessage: 'Could not reach the OCARC repeater listing — check your network connection.',
  });

  if (status < 200 || status >= 300) {
    throw new RepeaterDirectoryError(`OCARC repeater listing returned ${status}.`, status);
  }

  return mapOcarcRecords(parseOcarcJson(body));
}

export async function searchOcarcByCallsign(callsign: string): Promise<RepeaterListing[]> {
  const needle = callsign.trim().toUpperCase();
  if (!needle) return [];
  const all = await fetchOcarcRepeaters();
  return all.filter((listing) => listing.callsign.toUpperCase() === needle);
}

export async function searchOcarcCatalogue(filters: OcarcSearchFilters = {}): Promise<RepeaterListing[]> {
  const all = await fetchOcarcRepeaters();
  return filterOcarcListings(all, filters);
}
