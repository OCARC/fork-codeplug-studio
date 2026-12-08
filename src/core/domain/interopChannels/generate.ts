/**
 * National interoperability channel plans (e.g. ISED Canada's TB-8) to receive-capable but
 * never-transmit library channels.
 *
 * These are real government-licensee frequencies, not amateur callsigns — a user has no legal
 * right to transmit on them without the appropriate authorization. Every channel this module
 * creates has `forbidTransmit: 'forbid'` with no caller-settable override, the same guarantee
 * publicServices/generate.ts makes for its own datasets (see its transmitGuarantee.test.ts for
 * the pattern this module's own test mirrors).
 */
import { newChannel } from '../factories.ts';
import { defaultModeProfile, isAnalogChannelMode } from '../modeProfiles.ts';
import type { Channel, ChannelMode, ChannelModeProfile, ChannelModeProfileAnalog } from '../../models/library.ts';
import type { InteropChannelEntry, InteropChannelGroup, InteropChannelPlan } from './types.ts';

function profileFromEntry(entry: InteropChannelEntry): ChannelModeProfile {
  // entry.mode is null exactly when the source document itself states no mode (see
  // modeCaveat/notes) — falls back to plain FM, the one profile that needs no per-mode
  // parameters this feed can't supply, without asserting the mode as confirmed.
  const mode: ChannelMode = entry.mode ?? 'fm';
  if (isAnalogChannelMode(mode)) {
    const base = defaultModeProfile(mode) as ChannelModeProfileAnalog;
    return {
      ...base,
      bandwidthKHz: entry.bandwidthKHz,
      ...(entry.rxTone != null ? { rxTone: entry.rxTone } : {}),
      ...(entry.txTone != null ? { txTone: entry.txTone } : {}),
    };
  }
  return defaultModeProfile(mode);
}

function channelComment(plan: InteropChannelPlan, group: InteropChannelGroup, entry: InteropChannelEntry): string {
  const parts = [`${plan.planLabel} — ${group.label}`, entry.notes];
  return parts.filter((part): part is string => !!part).join('. ');
}

function generateChannelFromEntry(
  projectId: string,
  plan: InteropChannelPlan,
  group: InteropChannelGroup,
  entry: InteropChannelEntry,
): Channel {
  const base = newChannel(projectId, entry.name);
  return {
    ...base,
    rxFrequency: entry.rxFrequencyHz,
    txFrequency: entry.txFrequencyHz,
    power: null,
    scanInclusion: 'default',
    forbidTransmit: 'forbid',
    txPermit: 'default',
    comment: channelComment(plan, group, entry),
    primaryMode: entry.mode ?? 'fm',
    modeProfiles: [profileFromEntry(entry)],
  };
}

export function generateChannelsFromGroups(
  projectId: string,
  plan: InteropChannelPlan,
  groupIds: readonly string[],
): Channel[] {
  const selected = new Set(groupIds);
  const channels: Channel[] = [];
  for (const group of plan.groups) {
    if (!selected.has(group.groupId)) continue;
    for (const entry of group.entries) {
      channels.push(generateChannelFromEntry(projectId, plan, group, entry));
    }
  }
  return channels;
}
