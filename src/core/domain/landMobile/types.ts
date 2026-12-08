/**
 * Minimal, vendor-neutral channel-generation input for TAFL — deliberately its own type,
 * not a re-export of @integrations/landMobile/types.ts's TaflListing: core must not import
 * integrations (no-restricted-imports), the same boundary airband/types.ts's
 * AirbandAirportInput keeps from @integrations/aviation's richer AirportListing. The app layer
 * maps TaflListing to this shape (see TaflSearch.tsx) before calling taflGenerate.ts.
 */

/** Mirrors @integrations/landMobile/types.ts's TaflCategory — kept in sync by hand, not
 * imported, for the same reason this whole file exists. */
export type TaflCategory =
  | 'publicSafety'
  | 'transitRail'
  | 'utilities'
  | 'marinePorts'
  | 'schools'
  | 'government'
  | 'businessOther';

export interface TaflChannelInput {
  licensee: string;
  category: TaflCategory;
  rxFrequencyHz: number;
  location: { lat: number; lon: number };
  bandwidthKHz?: number;
}
