import { useCallback, useState } from 'react';
import { findNearbyTafl } from '@integrations/landMobile/taflClient.ts';
import { LandMobileDirectoryError } from '@integrations/landMobile/types.ts';
import type { TaflListing } from '@integrations/landMobile/types.ts';

const KM_TO_M = 1000;

/**
 * TAFL has no text/name search — data.ferritefw.dev only answers "what's near this point",
 * so this hook (unlike useOpenAipAirportSearch.ts) never needs a query string or an API key.
 */
export function useTaflSearch() {
  const [radiusKm, setRadiusKm] = useState(25);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [listings, setListings] = useState<TaflListing[]>([]);
  const [referencePoint, setReferencePoint] = useState<{ lat: number; lon: number } | null>(null);
  const [progressPercent, setProgressPercent] = useState<number | null>(null);

  const search = useCallback(
    async (lat: number, lon: number) => {
      setLoading(true);
      setError(null);
      setProgressPercent(0);
      try {
        const found = await findNearbyTafl(lat, lon, radiusKm * KM_TO_M, (progress) => {
          setProgressPercent(progress.percent);
        });
        setListings(found);
        setReferencePoint({ lat, lon });
        if (found.length === 0) {
          setError('No TAFL listings found in that radius.');
        }
      } catch (err) {
        setListings([]);
        setReferencePoint(null);
        setError(
          err instanceof LandMobileDirectoryError ? err.message : 'Search failed. Please try again.',
        );
      } finally {
        setLoading(false);
        setProgressPercent(null);
      }
    },
    [radiusKm],
  );

  return {
    radiusKm,
    setRadiusKm,
    loading,
    error,
    listings,
    referencePoint,
    progressPercent,
    search,
  };
}
