import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { NumberInput } from '@mantine/core';
import { IconPlaylistAdd } from '@tabler/icons-react';
import { newChannel } from '@core/domain/factories.ts';
import type { Channel } from '@core/models/library.ts';
import { buildTaflImportPlan } from '@core/services/taflImport.ts';
import { filterToPublicSafety } from '@integrations/landMobile/taflClient.ts';
import type { TaflListing } from '@integrations/landMobile/types.ts';
import { formatDistanceM } from '@core/domain/geoDistance.ts';
import { hzToMhzString } from '../../lib/units.ts';
import { ICON_SIZE_NAV, ICON_STROKE } from '../../lib/iconSizes.ts';
import { useTaflSearch } from '../../hooks/useTaflSearch.ts';
import { persistTaflImport, formatTaflImportMessage, taflListingToChannelInput } from '../../lib/taflImport.ts';
import { persistence } from '../../state/persistence.ts';
import { useLibrary } from '../../state/useLibrary.ts';
import { useProjects } from '../../state/useProjects.ts';
import UseMyLocationButton from '../UseMyLocationButton/UseMyLocationButton.tsx';
import DirectoryIngestPage from '../directories/DirectoryIngestPage.tsx';
import pageClasses from '../directories/DirectoryIngestPage.module.css';
import CodeplugMap from '../CodeplugMap/CodeplugMap.tsx';
import {
  Button,
  DataTable,
  FormField,
  MapPanel,
  Panel,
  Pill,
  StatusBanner,
  TextInput,
  ToggleSwitch,
  type DataTableColumn,
} from '../v2/index.ts';

const DEFAULT_ZONE_NAME = 'TAFL public safety';

const LEGAL_COPY =
  'Receive-only. Every channel added here has transmit forbidden and cannot be set otherwise during import. These are licensed government frequencies, not amateur ones — you have no right to transmit on them. Reception rules vary by jurisdiction; you are responsible for compliance where you operate.';

const CATEGORY_LABEL: Record<TaflListing['category'], string> = {
  publicSafety: 'Public safety',
  transitRail: 'Transit/rail',
  utilities: 'Utility',
  marinePorts: 'Marine/port',
  schools: 'School',
  government: 'Government',
  businessOther: 'Business/other',
};

function listingKey(listing: TaflListing): string {
  return `${listing.rxFrequencyHz}:${listing.licensee}:${listing.location.lat}:${listing.location.lon}`;
}

function mapChannelsFromListings(listings: readonly TaflListing[]): Channel[] {
  return listings.map((listing) => {
    const base = newChannel('map-preview', listing.licensee);
    return {
      ...base,
      rxFrequency: listing.rxFrequencyHz,
      location: listing.location,
      useLocation: true,
    };
  });
}

type PreviewStatus = 'add' | 'skip_duplicate';

interface PreviewRow {
  listing: TaflListing;
  status: PreviewStatus;
}

function isPreviewSelectable(status: PreviewStatus): boolean {
  return status === 'add';
}

export default function TaflSearch() {
  const navigate = useNavigate();
  const search = useTaflSearch();
  const { library, reload } = useLibrary();
  const { activeProjectId } = useProjects();

  const [lat, setLat] = useState<number | ''>('');
  const [lon, setLon] = useState<number | ''>('');
  const [locationError, setLocationError] = useState<string | null>(null);
  const [publicSafetyOnly, setPublicSafetyOnly] = useState(true);
  const [untickedKeys, setUntickedKeys] = useState<Set<string>>(new Set());
  const [alsoCreateZone, setAlsoCreateZone] = useState(false);
  const [zoneName, setZoneName] = useState(DEFAULT_ZONE_NAME);
  const [adding, setAdding] = useState(false);
  const [addMessage, setAddMessage] = useState<string | null>(null);
  const [addError, setAddError] = useState<string | null>(null);

  const shownListings = useMemo(
    () => (publicSafetyOnly ? filterToPublicSafety(search.listings) : search.listings),
    [search.listings, publicSafetyOnly],
  );

  // Reuses the exact plan the Add button will build, so "already in the library" reflects
  // buildTaflImportPlan's own dedup (by RX Hz or by name) rather than a looser approximation
  // that could show a row as addable here and then silently get skipped at Add time.
  // generateChannelFromTafl sets name/rxFrequency straight from licensee/rxFrequencyHz with no
  // transformation, so a channel-to-add's (rxFrequency, name) pair identifies its listing
  // directly - no need to search back through shownListings to find which one it came from.
  const previewRows = useMemo((): PreviewRow[] => {
    if (!activeProjectId) return [];
    const plan = buildTaflImportPlan(library, activeProjectId, shownListings.map(taflListingToChannelInput));
    const addableKeys = new Set(plan.channelsToAdd.map((channel) => `${channel.rxFrequency}:${channel.name}`));
    return shownListings.map((listing) => ({
      listing,
      status: addableKeys.has(`${listing.rxFrequencyHz}:${listing.licensee}`) ? 'add' : 'skip_duplicate',
    }));
  }, [activeProjectId, library, shownListings]);

  const selectedKeys = useMemo(
    () =>
      previewRows
        .filter((row) => isPreviewSelectable(row.status) && !untickedKeys.has(listingKey(row.listing)))
        .map((row) => listingKey(row.listing)),
    [previewRows, untickedKeys],
  );

  const mapChannels = useMemo(() => mapChannelsFromListings(shownListings), [shownListings]);

  function onSelectionChange(keys: string[]) {
    const addable = previewRows.filter((row) => isPreviewSelectable(row.status)).map((row) => listingKey(row.listing));
    const selected = new Set(keys);
    setUntickedKeys(new Set(addable.filter((key) => !selected.has(key))));
  }

  function validatedCoords(): { lat: number; lon: number } | null {
    if (lat === '' || lon === '') {
      setLocationError('Enter a latitude and longitude, or use your current location.');
      return null;
    }
    setLocationError(null);
    return { lat, lon };
  }

  async function runSearch(coords: { lat: number; lon: number }) {
    await search.search(coords.lat, coords.lon);
    setUntickedKeys(new Set());
    setAddMessage(null);
    setAddError(null);
  }

  async function handleSearch() {
    const coords = validatedCoords();
    if (!coords) return;
    await runSearch(coords);
  }

  async function handleUseMyLocation(foundLat: number, foundLon: number) {
    setLat(foundLat);
    setLon(foundLon);
    setLocationError(null);
    await runSearch({ lat: foundLat, lon: foundLon });
  }

  async function handleAddSelected() {
    if (!activeProjectId || selectedKeys.length === 0) return;
    const keep = new Set(selectedKeys);
    const chosen = shownListings.filter((listing) => keep.has(listingKey(listing)));
    if (chosen.length === 0) return;

    setAdding(true);
    setAddMessage(null);
    setAddError(null);
    try {
      const plan = buildTaflImportPlan(library, activeProjectId, chosen.map(taflListingToChannelInput), {
        alsoCreateZone,
        zoneName,
      });
      const outcome = await persistTaflImport({ persistence, plan });
      if (!outcome.ok) {
        setAddError(outcome.message);
        return;
      }
      if (plan.zone) await reload();
      setAddMessage(formatTaflImportMessage(outcome, plan.zone?.name));
      setUntickedKeys((prev) => new Set([...prev, ...keep]));
    } catch (err) {
      setAddError(err instanceof Error ? err.message : 'Import failed. Please try again.');
    } finally {
      setAdding(false);
    }
  }

  const columns = useMemo((): DataTableColumn<PreviewRow>[] => {
    return [
      {
        key: 'licensee',
        header: 'Licensee',
        render: (row) => row.listing.licensee,
        sortValue: (row) => row.listing.licensee,
        sortable: true,
      },
      {
        key: 'category',
        header: 'Category',
        width: '140px',
        render: (row) => (
          <Pill tone={row.listing.category === 'publicSafety' ? 'success' : 'neutral'}>
            {CATEGORY_LABEL[row.listing.category]}
          </Pill>
        ),
      },
      {
        key: 'rx',
        header: 'RX (MHz)',
        width: '110px',
        render: (row) => hzToMhzString(row.listing.rxFrequencyHz),
        sortValue: (row) => row.listing.rxFrequencyHz,
        sortable: true,
      },
      {
        key: 'distance',
        header: 'Distance',
        width: '100px',
        hideOnMobile: true,
        render: (row) => formatDistanceM(row.listing.distanceM),
        sortValue: (row) => row.listing.distanceM,
        sortable: true,
      },
      {
        key: 'status',
        header: 'Status',
        width: '140px',
        render: (row) => (row.status === 'skip_duplicate' ? <Pill tone="neutral">Already in library</Pill> : null),
      },
    ];
  }, []);

  return (
    <DirectoryIngestPage
      crumb="Channels"
      crumbTo="/library/channels"
      title="Add from TAFL"
      subtitle="Search ISED's land-mobile licensing data (via data.ferritefw.dev) for public-safety frequencies near a location and import them as receive-only channels."
      footer={
        <Button variant="secondary" onClick={() => navigate('/library/channels')}>
          Back to library
        </Button>
      }
    >
      <StatusBanner tone="info">{LEGAL_COPY}</StatusBanner>

      <Panel title="Search" sub="TAFL has no name search — search by location instead.">
        <div className={pageClasses.filterGrid}>
          <FormField label="Latitude" className={pageClasses.filterField}>
            <NumberInput
              value={lat}
              onChange={(value) => setLat(typeof value === 'number' ? value : '')}
              decimalScale={5}
              variant="unstyled"
              placeholder="49.888"
            />
          </FormField>
          <FormField label="Longitude" className={pageClasses.filterField}>
            <NumberInput
              value={lon}
              onChange={(value) => setLon(typeof value === 'number' ? value : '')}
              decimalScale={5}
              variant="unstyled"
              placeholder="-119.496"
            />
          </FormField>
          <FormField label="Radius (km)" className={pageClasses.filterField}>
            <NumberInput
              value={search.radiusKm}
              onChange={(value) => search.setRadiusKm(typeof value === 'number' ? value : 25)}
              min={1}
              max={200}
              variant="unstyled"
            />
          </FormField>
        </div>

        <div className={pageClasses.filterActions}>
          <UseMyLocationButton onLocation={(foundLat, foundLon) => void handleUseMyLocation(foundLat, foundLon)} />
          <Button onClick={() => void handleSearch()} loading={search.loading}>
            Search
          </Button>
        </div>

        {locationError ? <StatusBanner tone="warning">{locationError}</StatusBanner> : null}
        {search.progressPercent != null ? (
          <p className={pageClasses.attribution}>Loading map tiles… {Math.round(search.progressPercent)}%</p>
        ) : null}
        {search.error ? <StatusBanner tone="warning">{search.error}</StatusBanner> : null}
        {addError ? <StatusBanner tone="warning">{addError}</StatusBanner> : null}
        {addMessage ? <StatusBanner tone="success">{addMessage}</StatusBanner> : null}
      </Panel>

      {search.listings.length > 0 ? (
        <Panel title="Results">
          <div className={pageClasses.filterActions}>
            <ToggleSwitch label="Public safety only" checked={publicSafetyOnly} onChange={setPublicSafetyOnly} />
          </div>

          {mapChannels.length > 0 ? (
            <MapPanel title="Results map" height={360}>
              <CodeplugMap channels={mapChannels} zones={[]} allChannels={mapChannels} height="100%" />
            </MapPanel>
          ) : null}

          <DataTable
            rows={previewRows}
            getRowId={(row) => listingKey(row.listing)}
            columns={columns}
            caption={`${selectedKeys.length} selected to add`}
            selectable
            selectedKeys={selectedKeys}
            onSelectionChange={onSelectionChange}
            isRowSelectable={(row) => isPreviewSelectable(row.status)}
            emptyMessage={publicSafetyOnly ? 'No public-safety listings in this radius.' : 'No listings in this radius.'}
          />

          <div className={pageClasses.filterActions} style={{ marginTop: 12 }}>
            <ToggleSwitch label="Also create a zone" checked={alsoCreateZone} onChange={setAlsoCreateZone} />
            {alsoCreateZone ? (
              <FormField label="Zone name">
                <TextInput
                  variant="plain"
                  value={zoneName}
                  onChange={(e) => setZoneName(e.currentTarget.value)}
                  placeholder={DEFAULT_ZONE_NAME}
                />
              </FormField>
            ) : null}
            <Button
              leftSection={<IconPlaylistAdd size={ICON_SIZE_NAV} stroke={ICON_STROKE} />}
              onClick={() => void handleAddSelected()}
              loading={adding}
              disabled={selectedKeys.length === 0}
            >
              Add {selectedKeys.length} channel{selectedKeys.length === 1 ? '' : 's'}
            </Button>
          </div>
        </Panel>
      ) : null}

      <p className={pageClasses.attribution}>
        Land-mobile licensing data from{' '}
        <a href="https://ised-isde.canada.ca/" target="_blank" rel="noreferrer">
          ISED Canada
        </a>{' '}
        (the SMS Authorization Data Extract, formerly TAFL), rebuilt and tiled by{' '}
        <a href="https://ferritefw.dev/" target="_blank" rel="noreferrer">
          FerriteFW
        </a>
        . Receive-only — licensing data changes; not authoritative for operations.
      </p>
    </DirectoryIngestPage>
  );
}
