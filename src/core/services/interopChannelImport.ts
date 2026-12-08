import { newZone } from '@core/domain/factories.ts';
import { generateChannelsFromGroups } from '@core/domain/interopChannels/generate.ts';
import {
  classifyPublicServiceDedup,
  type PublicServiceDedupAdvisory,
} from '@core/domain/publicServices/index.ts';
import type { InteropChannelPlan } from '@core/domain/interopChannels/types.ts';
import type { Channel, Library, Zone, ZoneMemberEntry } from '@core/models/library.ts';

export interface InteropChannelImportOptions {
  /** Off by default. When true, create one library zone per selected group that adds channels. */
  alsoCreateZones?: boolean;
}

export interface SkippedInteropChannel {
  channel: Channel;
  reason: 'name';
}

export interface InteropChannelImportPlan {
  planCode: string;
  groupIds: readonly string[];
  channelsToAdd: Channel[];
  skipped: SkippedInteropChannel[];
  advisories: PublicServiceDedupAdvisory[];
  zones: Zone[];
}

function zoneMembersFromChannelIds(channelIds: string[]): ZoneMemberEntry[] {
  return channelIds.map((channelId) => ({ kind: 'channel' as const, channelId }));
}

function normaliseName(name: string): string {
  return name.trim().toLowerCase();
}

/**
 * Pure plan for importing interoperability channel groups (e.g. TB-8) into a library.
 * Reuses classifyPublicServiceDedup directly — it's generic over any generated Channel[],
 * not specific to the publicServices domain (see its own header comment).
 */
export function buildInteropChannelImportPlan(
  library: Library,
  projectId: string,
  plan: InteropChannelPlan,
  groupIds: readonly string[],
  options: InteropChannelImportOptions = {},
): InteropChannelImportPlan {
  const generated = generateChannelsFromGroups(projectId, plan, groupIds);
  const dedup = classifyPublicServiceDedup(library.channels, generated);

  const skipped: SkippedInteropChannel[] = dedup.skippedByName.map((channel) => ({
    channel,
    reason: 'name',
  }));

  const zones: Zone[] = [];
  if (options.alsoCreateZones) {
    const addableByName = new Map(
      dedup.toAdd.map((channel) => [normaliseName(channel.name), channel] as const),
    );
    const selected = new Set(groupIds);
    for (const group of plan.groups) {
      if (!selected.has(group.groupId)) continue;
      const memberIds = group.entries
        .map((entry) => addableByName.get(normaliseName(entry.name))?.id)
        .filter((id): id is string => id != null);
      if (memberIds.length === 0) continue;
      zones.push({
        ...newZone(projectId, group.label),
        members: zoneMembersFromChannelIds(memberIds),
      });
    }
  }

  return {
    planCode: plan.planCode,
    groupIds,
    channelsToAdd: dedup.toAdd,
    skipped,
    advisories: dedup.advisories,
    zones,
  };
}
