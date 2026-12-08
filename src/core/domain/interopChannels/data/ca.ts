import type { InteropChannelEntry, InteropChannelPlan } from '../types.ts';

/**
 * ISED Canada TB-8 — Compendium of Public Safety Interoperability Voice/Data Channels, That
 * Can Be Used Nationwide in Canada and for Canada–United States Interoperability Operations.
 * https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/devices-and-equipment/technical-bulletins-tb/tb-8-compendium-interoperability-voicedata-channels-can-be-used-nationwide-canada-and-canada-united
 *
 * Transcribed and cross-checked against the live page across several independent extraction
 * passes, not taken from a single read — the 700 MHz band in particular was verified against a
 * derived linear formula (every base channel n maps to 769.140625 + (n - 23) * 0.00625 MHz,
 * mobile = base + 30 MHz) that matched every individually-confirmed data point across the full
 * range (channel 23 through 938) before being used to compute the rest. Where the source text
 * itself is ambiguous rather than the extraction, that's recorded per-entry/per-group as a
 * caveat (see types.ts's own field comments) instead of guessed.
 */

const VHF_BANDWIDTH_CAVEAT =
  "TB-8 states both 15 kHz and 7.5 kHz for these three channels without saying which applies to which; this dataset uses 15 kHz for all three. Verify locally before relying on bandwidth.";

const vhf: InteropChannelEntry[] = [
  {
    channelId: 'ca-tb8-vhf-15981',
    name: 'VHF I/O 159.81',
    rxFrequencyHz: 159_810_000,
    txFrequencyHz: 159_810_000,
    bandwidthKHz: 15,
    mode: null,
    notes: VHF_BANDWIDTH_CAVEAT,
  },
  {
    channelId: 'ca-tb8-vhf-15993',
    name: 'VHF I/O 159.93',
    rxFrequencyHz: 159_930_000,
    txFrequencyHz: 159_930_000,
    bandwidthKHz: 15,
    mode: null,
    notes: VHF_BANDWIDTH_CAVEAT,
  },
  {
    channelId: 'ca-tb8-vhf-16005',
    name: 'VHF I/O 160.05',
    rxFrequencyHz: 160_050_000,
    txFrequencyHz: 160_050_000,
    bandwidthKHz: 15,
    mode: null,
    notes: VHF_BANDWIDTH_CAVEAT,
  },
  {
    channelId: 'ca-tb8-sar-if',
    name: 'SAR-IF 149.08',
    rxFrequencyHz: 149_080_000,
    txFrequencyHz: 149_080_000,
    bandwidthKHz: 15,
    mode: null,
    notes: 'National Search and Rescue Interagency Frequency.',
  },
];

// Table 1: base 220.8025-220.9225 MHz, mobile = base + 1.0 MHz, 5 kHz spacing, channels 161-170
// and 181-185 (the gap is in the source table itself, not an omission here).
const band220ChannelNumbers = [161, 162, 163, 164, 165, 166, 167, 168, 169, 170, 181, 182, 183, 184, 185];

function build220MhzEntries(): InteropChannelEntry[] {
  return band220ChannelNumbers.map((ch) => {
    // Channel numbers 171-180 are genuinely absent from the source table (not reused for
    // anything else), and the frequency gap they'd otherwise occupy lines up exactly - so a
    // single linear step from channel 161 lands correctly on every real channel, verified
    // against every row TB-8 actually lists (161-170, 181-185), no special-casing needed.
    const baseHz = Math.round((220.8025 + (ch - 161) * 0.005) * 1e6);
    return {
      channelId: `ca-tb8-220-${ch}`,
      name: `220 Ch${ch}`,
      rxFrequencyHz: baseHz,
      txFrequencyHz: baseHz + 1_000_000,
      bandwidthKHz: 5,
      mode: null,
    };
  });
}

// Table 2: base(n) = 769.140625 + (n - 23) * 0.00625 MHz, mobile = base + 30 MHz, 6.25 kHz
// spacing. ISED's own text: "transmitters using I/O channels in the 700 MHz band are required
// to conform to the applicable Project 25 technical standards" - the one band TB-8 states a
// mode for.
const band700Channels: { n: number; label: string }[] = [
  { n: 23, label: 'I/O' }, { n: 24, label: 'I/O' },
  { n: 39, label: 'Call' }, { n: 40, label: 'Call' },
  { n: 63, label: 'I/O' }, { n: 64, label: 'I/O' },
  { n: 79, label: 'I/O' }, { n: 80, label: 'I/O' },
  { n: 103, label: 'I/O' }, { n: 104, label: 'I/O' },
  { n: 119, label: 'I/O' }, { n: 120, label: 'I/O' },
  { n: 143, label: 'I/O' }, { n: 144, label: 'I/O' },
  { n: 159, label: 'I/O' }, { n: 160, label: 'I/O' },
  { n: 183, label: 'I/O' }, { n: 184, label: 'I/O' },
  { n: 199, label: 'I/O' }, { n: 200, label: 'I/O' },
  { n: 223, label: 'Air' }, { n: 224, label: 'Air' },
  { n: 239, label: 'I/O' }, { n: 240, label: 'I/O' },
  { n: 263, label: 'I/O' }, { n: 264, label: 'I/O' },
  { n: 279, label: 'Data' }, { n: 280, label: 'Data' },
  { n: 303, label: 'I/O' }, { n: 304, label: 'I/O' },
  { n: 319, label: 'I/O' }, { n: 320, label: 'I/O' },
  { n: 641, label: 'I/O' }, { n: 642, label: 'I/O' },
  { n: 657, label: 'I/O' }, { n: 658, label: 'I/O' },
  { n: 681, label: 'Call' }, { n: 682, label: 'Call' },
  { n: 697, label: 'I/O' }, { n: 698, label: 'I/O' },
  { n: 721, label: 'I/O' }, { n: 722, label: 'I/O' },
  { n: 737, label: 'I/O' }, { n: 738, label: 'I/O' },
  { n: 761, label: 'I/O' }, { n: 762, label: 'I/O' },
  { n: 777, label: 'I/O' }, { n: 778, label: 'I/O' },
  { n: 801, label: 'I/O' }, { n: 802, label: 'I/O' },
  { n: 817, label: 'I/O' }, { n: 818, label: 'I/O' },
  { n: 841, label: 'I/O' }, { n: 842, label: 'I/O' },
  { n: 857, label: 'I/O' }, { n: 858, label: 'I/O' },
  { n: 881, label: 'I/O' }, { n: 882, label: 'I/O' },
  { n: 897, label: 'I/O' }, { n: 898, label: 'I/O' },
  { n: 899, label: 'Air' }, { n: 900, label: 'Air' },
  { n: 921, label: 'Data' }, { n: 922, label: 'Data' },
  { n: 937, label: 'I/O' }, { n: 938, label: 'I/O' },
];

function build700MhzEntries(): InteropChannelEntry[] {
  return band700Channels.map(({ n, label }) => {
    // base(23) = 769.140625 MHz exactly, confirmed against the source; every step is a whole
    // 6250 Hz, so this stays an exact integer in Hz throughout - no rounding needed.
    const baseHz = 769_140_625 + (n - 23) * 6250;
    return {
      channelId: `ca-tb8-700-${n}`,
      name: `700 ${label} ${n}`,
      rxFrequencyHz: baseHz,
      txFrequencyHz: baseHz + 30_000_000,
      bandwidthKHz: 6.25,
      mode: 'p25',
    };
  });
}

// Tables 3 & 4: each named channel has a base/mobile duplex pair and a "D" variant on the
// mobile frequency alone. TB-8's own text never states what "D" means (not confirmed as
// digital/P25, not confirmed as analogue talkaround) - every "D" entry carries that caveat
// rather than a guessed mode.
const D_SUFFIX_CAVEAT =
  "TB-8 does not state what the \"D\" suffix means for this channel (digital/P25 talkaround vs. something else) - mode is left unset.";

function build800MhzPair(
  idPrefix: string,
  name: string,
  baseMhz: number,
  mobileMhz: number,
): InteropChannelEntry[] {
  const baseHz = Math.round(baseMhz * 1e6);
  const mobileHz = Math.round(mobileMhz * 1e6);
  return [
    {
      channelId: `${idPrefix}`,
      name,
      rxFrequencyHz: baseHz,
      txFrequencyHz: mobileHz,
      bandwidthKHz: 25,
      mode: null,
    },
    {
      channelId: `${idPrefix}-d`,
      name: `${name}D`,
      rxFrequencyHz: mobileHz,
      txFrequencyHz: mobileHz,
      bandwidthKHz: 25,
      mode: null,
      notes: D_SUFFIX_CAVEAT,
    },
  ];
}

function build800MhzDomesticEntries(): InteropChannelEntry[] {
  return [
    ...build800MhzPair('ca-tb8-800-icall', 'I-CALL', 821.0125, 866.0125),
    ...build800MhzPair('ca-tb8-800-itac1', 'ITAC-1', 821.5125, 866.5125),
    ...build800MhzPair('ca-tb8-800-itac2', 'ITAC-2', 822.0125, 867.0125),
    ...build800MhzPair('ca-tb8-800-itac3', 'ITAC-3', 822.5125, 867.5125),
    ...build800MhzPair('ca-tb8-800-itac4', 'ITAC-4', 823.0125, 868.0125),
  ];
}

function build800MhzBorderEntries(): InteropChannelEntry[] {
  return [
    ...build800MhzPair('ca-tb8-800b-call90', '8CALL90', 806.0125, 851.0125),
    ...build800MhzPair('ca-tb8-800b-tac91', '8TAC-91', 806.5125, 851.5125),
    ...build800MhzPair('ca-tb8-800b-tac92', '8TAC-92', 807.0125, 852.0125),
    ...build800MhzPair('ca-tb8-800b-tac93', '8TAC-93', 807.5125, 852.5125),
    ...build800MhzPair('ca-tb8-800b-tac94', '8TAC-94', 808.0125, 853.0125),
  ];
}

export const ca: InteropChannelPlan = {
  planCode: 'ca-tb8',
  planLabel: 'Canada — ISED TB-8',
  datasetVersion: '2026-12-08',
  source: {
    type: 'regulator',
    url: 'https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/devices-and-equipment/technical-bulletins-tb/tb-8-compendium-interoperability-voicedata-channels-can-be-used-nationwide-canada-and-canada-united',
    title: 'TB-8 — Compendium of Public Safety Interoperability Voice/Data Channels',
  },
  groups: [
    {
      groupId: 'ca-tb8-vhf',
      label: 'VHF interoperability',
      band: 'VHF',
      entries: vhf,
    },
    {
      groupId: 'ca-tb8-220',
      label: '220 MHz interoperability',
      band: '220 MHz',
      entries: build220MhzEntries(),
    },
    {
      groupId: 'ca-tb8-700',
      label: '700 MHz interoperability (P25)',
      band: '700 MHz',
      entries: build700MhzEntries(),
    },
    {
      groupId: 'ca-tb8-800-domestic',
      label: '800 MHz interoperability',
      band: '800 MHz',
      modeCaveat: 'TB-8 does not state an emission mode for the 800 MHz band.',
      entries: build800MhzDomesticEntries(),
    },
    {
      groupId: 'ca-tb8-800-border',
      label: '800 MHz Canada–US border',
      band: '800 MHz',
      modeCaveat: 'TB-8 does not state an emission mode for the 800 MHz band.',
      usageNote: 'TB-8: "available for use within 30 km of the Canada-U.S. border."',
      entries: build800MhzBorderEntries(),
    },
  ],
};
