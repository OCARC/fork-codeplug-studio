/**
 * TAFL channel inputs (mapped in the app layer from @integrations/landMobile/types.ts's
 * TaflListing — see this folder's own types.ts for why core takes its own shape instead of
 * importing that one) to receive-only library channels.
 *
 * These are government licensees, not amateur callsigns — a user has no legal right to
 * transmit on them. Every channel this module creates has `forbidTransmit: 'forbid'` and
 * `txFrequency: null` with no caller-settable override, the same guarantee
 * publicServices/generate.ts makes for its own receive-only datasets (see its
 * transmitGuarantee.test.ts for the pattern this module's own test mirrors).
 */
import { newChannel } from '../factories.ts';
import { defaultModeProfile } from '../modeProfiles.ts';
import type { Channel, ChannelModeProfileAnalog } from '../../models/library.ts';
import type { TaflChannelInput, TaflCategory } from './types.ts';

const CATEGORY_LABEL: Record<TaflCategory, string> = {
  publicSafety: 'Public safety',
  transitRail: 'Transit/rail',
  utilities: 'Utility',
  marinePorts: 'Marine/port',
  schools: 'School',
  government: 'Government',
  businessOther: 'Business/other',
};

function taflProfile(bandwidthKHz: number): ChannelModeProfileAnalog {
  const base = defaultModeProfile('fm') as ChannelModeProfileAnalog;
  return { ...base, bandwidthKHz };
}

export function generateChannelFromTafl(projectId: string, listing: TaflChannelInput): Channel {
  const base = newChannel(projectId, listing.licensee || 'TAFL licensee');
  return {
    ...base,
    rxFrequency: listing.rxFrequencyHz,
    txFrequency: null,
    power: null,
    forbidTransmit: 'forbid',
    txPermit: 'default',
    comment: `ISED TAFL — ${CATEGORY_LABEL[listing.category]}`,
    primaryMode: 'fm',
    modeProfiles: [taflProfile(listing.bandwidthKHz ?? 25)],
    location: listing.location,
    useLocation: true,
  };
}

export function generateChannelsFromTafl(projectId: string, listings: readonly TaflChannelInput[]): Channel[] {
  return listings.map((listing) => generateChannelFromTafl(projectId, listing));
}
