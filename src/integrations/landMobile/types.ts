/**
 * TAFL (ISED's land-mobile licensing data, the SMS Authorization Data Extract, formerly
 * published as the Technical and Administrative Frequency List) by way of ferriteClient.ts.
 * Government licensees, never amateur callsigns — a user has no legal right to transmit on
 * these frequencies, which taflGenerate.ts enforces at channel creation (see its own header).
 */

/**
 * Ferrite's own licensee categories (confirmed against the FerriteFW/data README): every TAFL
 * row the feed carries, not only public safety — callers decide what to show (filterToPublicSafety
 * below is what the UI uses by default, matching what this feature is for).
 */
export type TaflCategory =
  | 'publicSafety'
  | 'transitRail'
  | 'utilities'
  | 'marinePorts'
  | 'schools'
  | 'government'
  | 'businessOther';

const CATEGORY_BY_CODE: Record<number, TaflCategory> = {
  0: 'businessOther',
  1: 'publicSafety',
  2: 'transitRail',
  3: 'utilities',
  4: 'marinePorts',
  5: 'schools',
  6: 'government',
};

export function taflCategoryFromCode(code: number): TaflCategory {
  return CATEGORY_BY_CODE[code] ?? 'businessOther';
}

export interface TaflListing {
  /** The licensee's own name, as ISED has it on file — not an amateur callsign. */
  licensee: string;
  category: TaflCategory;
  rxFrequencyHz: number;
  location: { lat: number; lon: number };
  distanceM: number;
  bandwidthKHz?: number;
  /** A mobile's frequency (often a repeater input), not a fixed base or repeater output. */
  mobile: boolean;
  /**
   * The feed carries no digital-mode indicator at all — every TAFL row is modelled as FM here
   * because that is the one mode ferrite's own data can attest to, not because every licensee
   * is actually analogue: a modern trunked P25/DMR system on this frequency would still show
   * up as a bare FM entry. Treat this as "known to be licensed here", not "known to be FM".
   */
  source: 'tafl';
}

export class LandMobileDirectoryError extends Error {
  readonly status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'LandMobileDirectoryError';
    this.status = status;
  }
}
