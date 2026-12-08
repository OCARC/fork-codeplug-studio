import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { IconPlaylistAdd } from '@tabler/icons-react';
import { classifyPublicServiceDedup } from '@core/domain/publicServices/index.ts';
import { generateChannelsFromGroups } from '@core/domain/interopChannels/generate.ts';
import { ca } from '@core/domain/interopChannels/data/ca.ts';
import type { InteropChannelGroup, InteropChannelPlan } from '@core/domain/interopChannels/types.ts';
import type { ChannelMode } from '@core/models/libraryTypes.ts';
import { buildInteropChannelImportPlan } from '@core/services/interopChannelImport.ts';
import ModePill from '../pills/ModePill.tsx';
import DirectoryIngestPage from '../directories/DirectoryIngestPage.tsx';
import pageClasses from '../directories/DirectoryIngestPage.module.css';
import {
  Button,
  Checkbox,
  DataTable,
  Panel,
  Pill,
  StatusBanner,
  ToggleSwitch,
  type DataTableColumn,
} from '../v2/index.ts';
import { hzToMhzString } from '../../lib/units.ts';
import { ICON_SIZE_NAV, ICON_STROKE } from '../../lib/iconSizes.ts';
import { persistence } from '../../state/persistence.ts';
import { useLibrary } from '../../state/useLibrary.ts';
import { useProjects } from '../../state/useProjects.ts';
import {
  formatInteropChannelImportMessage,
  persistInteropChannelImport,
} from '../../lib/interopChannelImport.ts';
import classes from './InteropChannelPicker.module.css';

const PLAN: InteropChannelPlan = ca;

const LEGAL_COPY =
  'Receive-only. Every channel added here has transmit forbidden and cannot be set otherwise during import — these are government-licensed interoperability channels, not amateur allocations. Where the source bulletin itself does not state an emission mode, the channel is added as plain FM with a note rather than a guessed digital mode; check the note for each channel before relying on it.';

type PreviewStatus = 'add' | 'add_advisory' | 'skip_name';

interface PreviewRow {
  name: string;
  rxHz: number;
  txHz: number;
  mode: ChannelMode | null;
  notes?: string;
  status: PreviewStatus;
  advisoryExistingName?: string;
}

function previewStatusLabel(row: PreviewRow): string {
  switch (row.status) {
    case 'add':
      return 'Will add';
    case 'add_advisory':
      return `Will add — you already have a channel on this frequency (${row.advisoryExistingName})`;
    case 'skip_name':
      return 'Already in library';
  }
}

function previewStatusTone(status: PreviewStatus): 'success' | 'warning' | 'neutral' {
  if (status === 'add') return 'success';
  if (status === 'add_advisory') return 'warning';
  return 'neutral';
}

function formatFrequencyCell(rxHz: number, txHz: number): string {
  if (rxHz === txHz) {
    return `${hzToMhzString(rxHz)} simplex`;
  }
  return `${hzToMhzString(rxHz)} / ${hzToMhzString(txHz)}`;
}

function groupModeSummary(group: InteropChannelGroup): string {
  const modes = new Set(group.entries.map((entry) => entry.mode));
  if (modes.size === 1 && modes.has(null)) return 'Unset (see note)';
  const labels = [...modes].map((mode) => mode ?? 'unset');
  return labels.join(' + ').toUpperCase();
}

function isPreviewSelectable(status: PreviewStatus): boolean {
  return status === 'add' || status === 'add_advisory';
}

export default function InteropChannelPicker() {
  const navigate = useNavigate();
  const { activeProjectId } = useProjects();
  const { library } = useLibrary();

  const [untickedGroupIds, setUntickedGroupIds] = useState<Set<string>>(new Set());
  const [untickedPreviewKeys, setUntickedPreviewKeys] = useState<Set<string>>(new Set());
  const [alsoCreateZones, setAlsoCreateZones] = useState(false);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const selectedGroupIds = useMemo(
    () => new Set(PLAN.groups.map((group) => group.groupId).filter((id) => !untickedGroupIds.has(id))),
    [untickedGroupIds],
  );

  const previewRows = useMemo((): PreviewRow[] => {
    if (!activeProjectId) return [];
    const groupIds = [...selectedGroupIds];
    const generated = generateChannelsFromGroups(activeProjectId, PLAN, groupIds);
    const dedup = classifyPublicServiceDedup(library.channels, generated);
    const skipName = new Set(dedup.skippedByName.map((channel) => channel.name));
    const advisoryByName = new Map(
      dedup.advisories.map((advisory) => [advisory.channel.name, advisory.existingName] as const),
    );
    const entryByName = new Map(
      PLAN.groups.flatMap((group) => group.entries.map((entry) => [entry.name, entry] as const)),
    );

    return generated.map((channel) => {
      let status: PreviewStatus = 'add';
      if (skipName.has(channel.name)) status = 'skip_name';
      else if (advisoryByName.has(channel.name)) status = 'add_advisory';
      return {
        name: channel.name,
        rxHz: channel.rxFrequency ?? 0,
        txHz: channel.txFrequency ?? 0,
        mode: entryByName.get(channel.name)?.mode ?? null,
        notes: entryByName.get(channel.name)?.notes,
        status,
        advisoryExistingName: advisoryByName.get(channel.name),
      };
    });
  }, [activeProjectId, selectedGroupIds, library.channels]);

  const selectedKeys = useMemo(
    () =>
      previewRows
        .filter((row) => isPreviewSelectable(row.status) && !untickedPreviewKeys.has(row.name))
        .map((row) => row.name),
    [previewRows, untickedPreviewKeys],
  );

  const addCount = selectedKeys.length;

  function onSelectionChange(keys: string[]) {
    const addable = previewRows.filter((row) => isPreviewSelectable(row.status)).map((row) => row.name);
    const selected = new Set(keys);
    setUntickedPreviewKeys(new Set(addable.filter((name) => !selected.has(name))));
  }

  const previewColumns = useMemo((): DataTableColumn<PreviewRow>[] => {
    return [
      {
        key: 'name',
        header: 'Name',
        render: (row) => row.name,
        sortValue: (row) => row.name,
      },
      {
        key: 'rxTx',
        header: 'RX / TX (MHz)',
        hideOnMobile: true,
        render: (row) => formatFrequencyCell(row.rxHz, row.txHz),
      },
      {
        key: 'mode',
        header: 'Mode',
        width: '120px',
        render: (row) => (row.mode ? <ModePill mode={row.mode} size="xs" /> : <Pill>Unset</Pill>),
      },
      {
        key: 'status',
        header: 'Status',
        render: (row) => <Pill tone={previewStatusTone(row.status)}>{previewStatusLabel(row)}</Pill>,
      },
    ];
  }, []);

  function toggleGroup(groupId: string, checked: boolean) {
    setUntickedGroupIds((current) => {
      const next = new Set(current);
      if (checked) next.delete(groupId);
      else next.add(groupId);
      return next;
    });
  }

  async function handleAdd() {
    if (!activeProjectId || addCount === 0) return;
    setAdding(true);
    setError(null);
    setSuccess(null);

    const plan = buildInteropChannelImportPlan(library, activeProjectId, PLAN, [...selectedGroupIds], {
      alsoCreateZones,
    });
    const keep = new Set(selectedKeys);
    const channelsToAdd = plan.channelsToAdd.filter((channel) => keep.has(channel.name));
    const keepIds = new Set(channelsToAdd.map((channel) => channel.id));
    const zones = plan.zones
      .map((zone) => ({
        ...zone,
        members: zone.members.filter(
          (member) => member.kind === 'channel' && keepIds.has(member.channelId),
        ),
      }))
      .filter((zone) => zone.members.length > 0);

    const outcome = await persistInteropChannelImport({
      persistence,
      plan: {
        ...plan,
        channelsToAdd,
        advisories: plan.advisories.filter((advisory) => keep.has(advisory.channel.name)),
        zones,
      },
    });

    setAdding(false);

    if (!outcome.ok) {
      setError(outcome.message);
      return;
    }

    const zoneNames = zones.map((zone) => zone.name);
    const message = formatInteropChannelImportMessage(outcome, alsoCreateZones ? zoneNames : []);
    setSuccess(message);
    navigate('/library/channels', { state: { channelSetMessage: message } });
  }

  return (
    <DirectoryIngestPage
      crumb="Channels"
      crumbTo="/library/channels"
      title="Import interoperability channels"
      subtitle={`${PLAN.planLabel} — national public-safety interoperability channels, bundled for selection.`}
      footer={
        <Button variant="secondary" onClick={() => navigate('/library/channels')}>
          Cancel
        </Button>
      }
    >
      {error ? <StatusBanner tone="warning">{error}</StatusBanner> : null}
      {success ? <StatusBanner tone="success">{success}</StatusBanner> : null}

      <StatusBanner tone="info">{LEGAL_COPY}</StatusBanner>

      <Panel
        title="Source"
        actions={
          <a href={PLAN.source.url} target="_blank" rel="noreferrer">
            {PLAN.source.title}
          </a>
        }
      >
        <p className={classes.sourceNote}>
          Dataset version {PLAN.datasetVersion}. Transcribed and cross-checked against the
          published bulletin; verify locally before relying on any channel for an actual
          interoperability event.
        </p>
      </Panel>

      <Panel title="Groups">
        <div className={classes.groupList}>
          {PLAN.groups.map((group) => (
            <label key={group.groupId} className={classes.groupRow}>
              <Checkbox
                checked={selectedGroupIds.has(group.groupId)}
                onCheckedChange={(checked) => toggleGroup(group.groupId, checked)}
                aria-label={group.label}
              />
              <span className={classes.groupBody}>
                <span className={classes.groupLabel}>{group.label}</span>
                <span className={classes.groupMeta}>
                  <Pill>{group.band}</Pill>
                  <Pill>{groupModeSummary(group)}</Pill>
                  <span>
                    {group.entries.length} channel{group.entries.length === 1 ? '' : 's'}
                  </span>
                </span>
                {group.modeCaveat ? <span className={classes.caveat}>{group.modeCaveat}</span> : null}
                {group.usageNote ? <span className={classes.caveat}>{group.usageNote}</span> : null}
              </span>
            </label>
          ))}
        </div>
        <ToggleSwitch
          label="Also create a zone per selected group"
          checked={alsoCreateZones}
          onChange={setAlsoCreateZones}
        />
      </Panel>

      <Panel title={`Preview (${previewRows.length} channels)`}>
        <DataTable
          variant="embedded"
          rows={previewRows}
          getRowId={(row) => row.name}
          columns={previewColumns}
          caption={`${addCount} selected to add`}
          selectable
          selectedKeys={selectedKeys}
          onSelectionChange={onSelectionChange}
          isRowSelectable={(row) => isPreviewSelectable(row.status)}
        />
        <div className={pageClasses.filterActions} style={{ marginTop: 12 }}>
          <Button
            leftSection={<IconPlaylistAdd size={ICON_SIZE_NAV} stroke={ICON_STROKE} />}
            onClick={() => void handleAdd()}
            loading={adding}
            disabled={addCount === 0}
          >
            Add {addCount} channel{addCount === 1 ? '' : 's'}
          </Button>
        </div>
      </Panel>
    </DirectoryIngestPage>
  );
}
