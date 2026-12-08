/**
 * Channel data from data.ferritefw.dev: Canada's licensed land-mobile sites (ISED's TAFL,
 * now published as the SMS Authorization Data Extract), the US's (the FCC), world airport
 * frequencies and amateur repeaters — rebuilt daily and split into map tiles so a search near
 * a place downloads only the tiles around it. It sends `Access-Control-Allow-Origin: *`, so
 * this client fetches it directly, the same way openaipClient.ts fetches OpenAIP directly —
 * no same-origin proxy needed, and no session-cache/rate-limit wrapper (@integrations/http):
 * that layer is built around a handful of search requests per provider, not the many small
 * per-tile fetches a radius search here makes; ferrite's own index/tile caches below already
 * avoid repeat fetches within a page's life.
 *
 * NeonPlug (a sibling app in this project) already depends on this same service; this client
 * is ported from its services/ferrite/client.ts, in metres throughout to match this app's own
 * distance convention (@core/domain/geoDistance.ts) rather than NeonPlug's miles.
 */
import { haversineDistanceM } from '@core/domain/geoDistance.ts';
import { boxAround, cellOverlaps, locatorBounds, locatorsAround, type LocatorLevel } from './ferriteGrid.ts';
import { decodeFerriteTile, type FerriteRow, type FerriteTile } from './ferriteTile.ts';

export const FERRITE_DATA_URL = 'https://data.ferritefw.dev';

export type FerriteSource = 'tafl' | 'fcc' | 'airports' | 'repeaters';

export interface FerriteSourceIndex {
  source: string;
  title: string;
  source_date: string;
  licence: string;
  licence_url: string;
  attribution: string;
  format: string;
  /** 2: tiles are fields (CN); 4: squares (CN89), with busy ones as subsquares. */
  level: 2 | 4;
  rows: number;
  /** Tile name → row count. Only tiles with rows exist. */
  tiles: Record<string, number>;
  /** Squares published only as their 6-character subsquares. */
  split: string[];
}

export type FerriteRowNear = FerriteRow & { distanceM: number; source: FerriteSource };

export class FerriteDirectoryError extends Error {
  readonly status?: number;
  constructor(message: string, status?: number) {
    super(message);
    this.name = 'FerriteDirectoryError';
    this.status = status;
  }
}

const TILE_FORMAT = 'columnar-1';
const PARALLEL_FETCHES = 6;

const indexCache = new Map<FerriteSource, Promise<FerriteSourceIndex>>();
const tileCache = new Map<string, Promise<FerriteRow[]>>();

/** Test-only: these caches are page-lifetime by design (ferrite's data is rebuilt daily, not
 * per-session), so a test that stubs `fetch` differently per case needs to clear them itself. */
export function resetFerriteCachesForTests(): void {
  indexCache.clear();
  tileCache.clear();
}

async function fetchJson<T>(path: string): Promise<T> {
  const url = `${FERRITE_DATA_URL}/${path}`;
  let response: Response;
  try {
    response = await fetch(url);
  } catch {
    throw new FerriteDirectoryError(`Couldn't reach data.ferritefw.dev for ${path}. This search needs an internet connection.`);
  }
  if (!response.ok) {
    throw new FerriteDirectoryError(`data.ferritefw.dev answered ${response.status} for ${path}.`, response.status);
  }
  return (await response.json()) as T;
}

export function loadFerriteIndex(source: FerriteSource): Promise<FerriteSourceIndex> {
  let index = indexCache.get(source);
  if (!index) {
    index = fetchJson<FerriteSourceIndex>(`${source}/index.json`).then((i) => {
      if (i.format !== TILE_FORMAT) {
        throw new FerriteDirectoryError(
          `data.ferritefw.dev's ${source} data is in format "${i.format}", which this version can't read.`,
        );
      }
      return i;
    });
    // A failure is not kept: the next search tries again.
    index.catch(() => indexCache.delete(source));
    indexCache.set(source, index);
  }
  return index;
}

function loadTile(source: FerriteSource, name: string): Promise<FerriteRow[]> {
  const key = `${source}/${name}`;
  let tile = tileCache.get(key);
  if (!tile) {
    tile = fetchJson<FerriteTile>(`${key}.json`).then(decodeFerriteTile);
    tile.catch(() => tileCache.delete(key));
    tileCache.set(key, tile);
  }
  return tile;
}

/** The tiles of a source that a circle can reach, by the index's own names. */
export function tilesAround(index: FerriteSourceIndex, lat: number, lon: number, radiusMetres: number): string[] {
  const box = boxAround(lat, lon, radiusMetres);
  const names: string[] = [];
  const split = new Set(index.split);
  for (const cell of locatorsAround(lat, lon, radiusMetres, index.level as LocatorLevel)) {
    if (split.has(cell)) {
      for (const sub of Object.keys(index.tiles)) {
        if (sub.length === 6 && sub.startsWith(cell) && cellOverlaps(locatorBounds(sub), box)) names.push(sub);
      }
    } else if (index.tiles[cell]) {
      names.push(cell);
    }
  }
  return names;
}

export interface FerriteProgress {
  loaded: number;
  total: number;
  percent: number;
}

/** Every row of a source within `radiusMetres` of a point, nearest first. */
export async function findFerriteRowsNear(
  source: FerriteSource,
  lat: number,
  lon: number,
  radiusMetres: number,
  onProgress?: (progress: FerriteProgress) => void,
): Promise<FerriteRowNear[]> {
  const index = await loadFerriteIndex(source);
  const names = tilesAround(index, lat, lon, radiusMetres);
  const found: FerriteRowNear[] = [];
  let done = 0;
  const report = () =>
    onProgress?.({ loaded: done, total: names.length, percent: names.length ? (done / names.length) * 100 : 100 });
  report();

  const queue = [...names];
  const worker = async () => {
    for (let name = queue.shift(); name !== undefined; name = queue.shift()) {
      for (const row of await loadTile(source, name)) {
        const distanceM = haversineDistanceM(lat, lon, row.lat, row.lon);
        if (distanceM <= radiusMetres) found.push({ ...row, distanceM, source });
      }
      done++;
      report();
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL_FETCHES, names.length) }, worker));

  return found.sort((a, b) => a.distanceM - b.distanceM);
}
