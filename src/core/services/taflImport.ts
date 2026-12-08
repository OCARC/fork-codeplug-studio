import { newZone } from '@core/domain/factories.ts';
import { classifyChannelSetDedup } from '@core/domain/channelSets/dedup.ts';
import { generateChannelsFromTafl } from '@core/domain/landMobile/taflGenerate.ts';
import type { TaflChannelInput } from '@core/domain/landMobile/types.ts';
import type { Channel, Library, Zone, ZoneMemberEntry } from '@core/models/library.ts';

export interface TaflImportOptions {
  /** Off by default. When true, put the added channels in a new zone. */
  alsoCreateZone?: boolean;
  /** Zone name when alsoCreateZone is true; defaults to "TAFL public safety". */
  zoneName?: string;
}

export interface SkippedTaflChannel {
  channel: Channel;
  reason: 'rx_hz' | 'name';
}

export interface TaflImportPlan {
  channelsToAdd: Channel[];
  skipped: SkippedTaflChannel[];
  zone?: Zone;
}

const DEFAULT_ZONE_NAME = 'TAFL public safety';

function zoneMembersFromChannelIds(channelIds: string[]): ZoneMemberEntry[] {
  return channelIds.map((channelId) => ({ kind: 'channel' as const, channelId }));
}

/**
 * Pure plan for importing TAFL listings into a library — generates (taflGenerate.ts, always
 * receive-only), then dedups against what's already there by RX Hz or name, same rule
 * airbandImport.ts uses for its own live/repeated-area searches.
 */
export function buildTaflImportPlan(
  library: Library,
  projectId: string,
  listings: readonly TaflChannelInput[],
  options: TaflImportOptions = {},
): TaflImportPlan {
  const generated = generateChannelsFromTafl(projectId, listings);
  const dedup = classifyChannelSetDedup(library.channels, generated);

  const skipped: SkippedTaflChannel[] = [
    ...dedup.skippedByRxHz.map((channel) => ({ channel, reason: 'rx_hz' as const })),
    ...dedup.skippedByName.map((channel) => ({ channel, reason: 'name' as const })),
  ];

  let zone: Zone | undefined;
  if (options.alsoCreateZone && dedup.toAdd.length > 0) {
    zone = {
      ...newZone(projectId, options.zoneName?.trim() || DEFAULT_ZONE_NAME),
      members: zoneMembersFromChannelIds(dedup.toAdd.map((channel) => channel.id)),
    };
  }

  return { channelsToAdd: dedup.toAdd, skipped, zone };
}
