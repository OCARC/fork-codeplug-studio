/**
 * TAFL (ISED land-mobile licensing) rows near a point, normalised from ferriteClient.ts's
 * generic shape into TaflListing. See types.ts for what this can and can't say about a
 * listing, and taflGenerate.ts for why every channel built from one is receive-only.
 */
import { findFerriteRowsNear, FerriteDirectoryError, type FerriteRowNear } from './ferriteClient.ts';
import { LandMobileDirectoryError, taflCategoryFromCode, type TaflListing } from './types.ts';

function toTaflListing(row: FerriteRowNear): TaflListing {
  return {
    licensee: row.name,
    category: taflCategoryFromCode(row.category),
    rxFrequencyHz: Math.round(row.mhz * 1e6),
    location: { lat: row.lat, lon: row.lon },
    distanceM: row.distanceM,
    bandwidthKHz: row.bandwidth === '12.5kHz' ? 12.5 : row.bandwidth === '25kHz' ? 25 : undefined,
    mobile: row.mobile,
    source: 'tafl',
  };
}

/** Every TAFL listing within `radiusMetres` of a point, nearest first — every category; callers
 * filter (see filterToPublicSafety) rather than this fetching per category, since ferrite's own
 * tiles mix every category together regardless. */
export async function findNearbyTafl(
  lat: number,
  lon: number,
  radiusMetres: number,
  onProgress?: (progress: { loaded: number; total: number; percent: number }) => void,
): Promise<TaflListing[]> {
  try {
    const rows = await findFerriteRowsNear('tafl', lat, lon, radiusMetres, onProgress);
    return rows.map(toTaflListing);
  } catch (err) {
    if (err instanceof FerriteDirectoryError) {
      throw new LandMobileDirectoryError(err.message, err.status);
    }
    throw err;
  }
}

export function filterToPublicSafety(listings: readonly TaflListing[]): TaflListing[] {
  return listings.filter((listing) => listing.category === 'publicSafety');
}
