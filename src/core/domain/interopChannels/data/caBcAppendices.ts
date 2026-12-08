import type { InteropChannelEntry, InteropChannelGroup, InteropChannelPlan } from '../types.ts';

/**
 * ISED Canada's "Conditions of licence — Appendices" for British Columbia land mobile light
 * licensing: RR (resource road channels), B1 (western/northern Canada mobile-only frequencies),
 * I2 (BC search and rescue), B9 (BC Ministry of Forests, Lands and Natural Resource Operations).
 * Each is its own ISED page, not one shared bulletin like TB-8 — see each group's own `source`.
 *
 * Unlike TB-8, RR and I2/B9 are legally different in kind from each other, not just by band:
 * RR and B1 are an open "light-licensed mobile" pool anyone can hold a simplified ISED licence
 * for; I2 and B9 are each restricted to one specific organization (a named SAR group, or
 * MoFLNRO under its own Letter of Authority) — see each group's own `usageNote`. Every channel
 * here is still generated receive-only regardless (see generate.ts), so this distinction is
 * informational, not something the code enforces differently per group.
 */

const INDEX_URL =
  'https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/licences-and-certificates/conditions-licence-appendices';

const RR_BW_CAVEAT =
  "This ISED appendix lists only a channel label, frequency, and geographic restriction — no bandwidth or emission designator column at all. This dataset defaults to 12.5 kHz (Canada's standard narrowband VHF land-mobile channel spacing) rather than assume wideband. Verify locally before relying on bandwidth.";

const rrLoadChannels: InteropChannelEntry[] = [
  { channelId: 'ca-bc-rr-ld-1', name: 'LD-1', rxFrequencyHz: 151_700_000, txFrequencyHz: 151_700_000, bandwidthKHz: 12.5, mode: null, notes: RR_BW_CAVEAT },
  { channelId: 'ca-bc-rr-ld-2', name: 'LD-2', rxFrequencyHz: 151_745_000, txFrequencyHz: 151_745_000, bandwidthKHz: 12.5, mode: null, notes: `${RR_BW_CAVEAT} Not to be used within 64 km of the Southern British Columbia border, within 50 km of Ketchikan, Alaska, or within 200 km of Juneau, Alaska.` },
  { channelId: 'ca-bc-rr-ld-3', name: 'LD-3', rxFrequencyHz: 151_790_000, txFrequencyHz: 151_790_000, bandwidthKHz: 12.5, mode: null, notes: `${RR_BW_CAVEAT} Not to be used within 20 km of Victoria, British Columbia.` },
  { channelId: 'ca-bc-rr-ld-4', name: 'LD-4', rxFrequencyHz: 151_805_000, txFrequencyHz: 151_805_000, bandwidthKHz: 12.5, mode: null, notes: `${RR_BW_CAVEAT} Not to be used within 64 km of the Canada-United States border.` },
  { channelId: 'ca-bc-rr-ld-5', name: 'LD-5', rxFrequencyHz: 151_850_000, txFrequencyHz: 151_850_000, bandwidthKHz: 12.5, mode: null, notes: `${RR_BW_CAVEAT} Not to be used within 85 km of Petersburg, Alaska.` },
  { channelId: 'ca-bc-rr-ld-6', name: 'LD-6', rxFrequencyHz: 150_485_000, txFrequencyHz: 150_485_000, bandwidthKHz: 12.5, mode: null, notes: RR_BW_CAVEAT },
  { channelId: 'ca-bc-rr-ld-7', name: 'LD-7', rxFrequencyHz: 153_215_000, txFrequencyHz: 153_215_000, bandwidthKHz: 12.5, mode: null, notes: RR_BW_CAVEAT },
  { channelId: 'ca-bc-rr-ld-8', name: 'LD-8', rxFrequencyHz: 154_665_000, txFrequencyHz: 154_665_000, bandwidthKHz: 12.5, mode: null, notes: RR_BW_CAVEAT },
  { channelId: 'ca-bc-rr-ld-9', name: 'LD-9', rxFrequencyHz: 152_330_000, txFrequencyHz: 152_330_000, bandwidthKHz: 12.5, mode: null, notes: RR_BW_CAVEAT },
  { channelId: 'ca-bc-rr-ld-10', name: 'LD-10', rxFrequencyHz: 153_635_000, txFrequencyHz: 153_635_000, bandwidthKHz: 12.5, mode: null, notes: RR_BW_CAVEAT },
  { channelId: 'ca-bc-rr-ld-11', name: 'LD-11', rxFrequencyHz: 157_590_000, txFrequencyHz: 157_590_000, bandwidthKHz: 12.5, mode: null, notes: RR_BW_CAVEAT },
  { channelId: 'ca-bc-rr-ld-12', name: 'LD-12', rxFrequencyHz: 159_750_000, txFrequencyHz: 159_750_000, bandwidthKHz: 12.5, mode: null, notes: RR_BW_CAVEAT },
  { channelId: 'ca-bc-rr-ld-13', name: 'LD-13', rxFrequencyHz: 164_010_000, txFrequencyHz: 164_010_000, bandwidthKHz: 12.5, mode: null, notes: RR_BW_CAVEAT },
  { channelId: 'ca-bc-rr-ld-14', name: 'LD-14', rxFrequencyHz: 165_960_000, txFrequencyHz: 165_960_000, bandwidthKHz: 12.5, mode: null, notes: RR_BW_CAVEAT },
];

const rrRoadChannelData: { n: string; hz: number; restriction?: string }[] = [
  { n: '01', hz: 150_080_000 }, { n: '02', hz: 150_110_000 }, { n: '03', hz: 150_140_000 },
  { n: '04', hz: 150_185_000 }, { n: '05', hz: 150_200_000 }, { n: '06', hz: 150_245_000 },
  { n: '07', hz: 150_260_000 }, { n: '08', hz: 150_320_000 }, { n: '09', hz: 150_365_000 },
  { n: '10', hz: 150_410_000 }, { n: '11', hz: 150_440_000 }, { n: '12', hz: 150_500_000 },
  { n: '13', hz: 150_530_000 }, { n: '14', hz: 150_545_000 }, { n: '15', hz: 150_560_000 },
  { n: '16', hz: 150_590_000 }, { n: '17', hz: 150_680_000 }, { n: '18', hz: 150_710_000 },
  { n: '19', hz: 150_770_000 },
  { n: '20', hz: 150_830_000, restriction: 'Not to be used within 64 km of Alaska State.' },
  { n: '21', hz: 151_010_000, restriction: 'Not to be used within 64 km of the Canada-United States border.' },
  { n: '22', hz: 151_130_000, restriction: 'Not to be used within 64 km of the Canada-United States border.' },
  { n: '23', hz: 151_190_000, restriction: 'Not to be used within 64 km of the Canada-United States border.' },
  { n: '24', hz: 151_220_000, restriction: 'Not to be used within 64 km of the Canada-United States border.' },
  { n: '25', hz: 151_310_000, restriction: 'Not to be used within 64 km of the Canada-United States border.' },
  { n: '26', hz: 151_340_000, restriction: 'Not to be used within 64 km of the Canada-United States border.' },
  { n: '27', hz: 151_370_000, restriction: 'Not to be used within 64 km of the Canada-United States border.' },
  { n: '28', hz: 151_430_000, restriction: 'Not to be used within 64 km of Alaska State.' },
  { n: '29', hz: 151_460_000, restriction: 'Not to be used within 64 km of the Southern British Columbia border.' },
  { n: '30', hz: 151_490_000, restriction: 'Not to be used within 64 km of the Canada-United States border.' },
  { n: '31', hz: 151_520_000, restriction: 'Not to be used within 64 km of the Canada-United States border.' },
  { n: '32', hz: 151_580_000, restriction: 'Not to be used within 64 km of the Canada-United States border.' },
  { n: '33', hz: 151_610_000 },
  { n: '34', hz: 151_640_000, restriction: 'Not to be used within 64 km of Washington State.' },
  { n: '35', hz: 151_670_000, restriction: 'Not to be used within 20 km of Victoria, British Columbia.' },
];

function buildRrRoadChannels(): InteropChannelEntry[] {
  return rrRoadChannelData.map(({ n, hz, restriction }) => ({
    channelId: `ca-bc-rr-${n}`,
    name: `RR-${n}`,
    rxFrequencyHz: hz,
    txFrequencyHz: hz,
    bandwidthKHz: 12.5,
    mode: null,
    notes: restriction ? `${RR_BW_CAVEAT} ${restriction}` : RR_BW_CAVEAT,
  }));
}

const rr: InteropChannelGroup = {
  groupId: 'ca-bc-rr',
  label: 'RR — BC resource road channels',
  band: 'VHF',
  usageNote:
    'Open to anyone who holds a British Columbia resource-road light mobile licence for these channels — not restricted to one organization, unlike I2 or B9 below.',
  source: {
    type: 'regulator',
    url: 'https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/licences-and-certificates/conditions-licence-appendices/rr-british-columbia-resource-road-channels',
    title: 'RR — British Columbia Resource Road Channels',
  },
  entries: [...rrLoadChannels, ...buildRrRoadChannels()],
};

const B1_BW_CAVEAT =
  "This ISED appendix lists only a frequency and a province/exclusion-zone restriction — no bandwidth or emission designator column at all. This dataset defaults to 12.5 kHz (Canada's standard narrowband VHF land-mobile channel spacing) rather than assume wideband. Verify locally before relying on bandwidth.";

const b1Data: { hz: number; restriction: string }[] = [
  { hz: 153_050_000, restriction: 'Licensed mobiles. Alberta, Saskatchewan, Manitoba, Northwest Territories and Nunavut only. Excluding a 90 km radius of Strathmore, Alberta.' },
  { hz: 154_100_000, restriction: "Licensed mobiles. British Columbia, Alberta, Yukon, Northwest Territories and Nunavut only. Excluding Greater Vancouver, Fraser Valley west of Hope, Vancouver Island south of Nanaimo, British Columbia, south of 53°30'00\" latitude and 100 km radius of Bonnyville, Alberta (LAD-1)." },
  { hz: 154_325_000, restriction: 'Licensed mobiles. British Columbia, Yukon, Northwest Territories and Nunavut only. Excluding Greater Vancouver, Fraser Valley west of Hope and Vancouver Island south of Nanaimo, British Columbia (LAD-3).' },
  { hz: 158_940_000, restriction: 'Licensed mobiles. British Columbia, Yukon, Northwest Territories and Nunavut only (LAD-2).' },
  { hz: 162_210_000, restriction: 'Licensed mobiles. Alberta, Northwest Territories and Nunavut only. Excluding a 50 km radius of Crossfield, Alberta.' },
  { hz: 163_050_000, restriction: "Licensed mobiles. Alberta, Saskatchewan and Manitoba only. Excluding north of 53°00'00\" latitude and east of 104°00'00\" longitude in Saskatchewan." },
  { hz: 165_480_000, restriction: 'Licensed mobiles. Alberta, Saskatchewan and Manitoba only.' },
  { hz: 166_620_000, restriction: 'Licensed mobiles. Alberta and Saskatchewan only. Excluding south of 50°00\'00" latitude, a 50 km radius of Calgary, Alberta, a 50 km radius of Magrath, Alberta, a 110 km radius of Wiseton, Saskatchewan and a 110 km radius of Fillmore, Saskatchewan.' },
  { hz: 168_120_000, restriction: 'Licensed mobiles. Alberta only. Excluding a 50 km radius of Lake Louise, Alberta.' },
  { hz: 173_370_000, restriction: 'Licensed mobiles. British Columbia, Alberta, Saskatchewan, Yukon, Northwest Territories and Nunavut only. Excluding a 50 km radius of Saskatoon, Saskatchewan and a 50 km radius of Margo, Saskatchewan (LAD4).' },
];

function buildB1Entries(): InteropChannelEntry[] {
  return b1Data.map(({ hz, restriction }) => ({
    channelId: `ca-bc-b1-${hz}`,
    name: `B1 ${(hz / 1e6).toFixed(3)}`,
    rxFrequencyHz: hz,
    txFrequencyHz: hz,
    bandwidthKHz: 12.5,
    mode: null,
    notes: `${B1_BW_CAVEAT} ${restriction}`,
  }));
}

const b1: InteropChannelGroup = {
  groupId: 'ca-bc-b1',
  label: 'B1 — Western/northern Canada mobile-only',
  band: 'VHF',
  usageNote:
    "Open 'light-licensed mobile' pool, like RR — not restricted to one organization. Each channel is restricted to specific provinces/territories and excludes specific zones; see each channel's own note before relying on it in your operating area.",
  source: {
    type: 'regulator',
    url: 'https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/licences-and-certificates/conditions-licence-appendices/land-mobile-aeronautical-maritime/b1-western-and-northern-canada-mobile-only-frequencies',
    title: 'B1 — Western and Northern Canada Mobile-Only Frequencies',
    date: '2011-12-14',
  },
  entries: buildB1Entries(),
};

interface SarRow {
  id: string;
  name: string;
  txHz: number;
  rxHz: number;
  bwKHz: number;
  note: string;
}

const i2Data: SarRow[] = [
  { id: 'pep-coord-1', name: 'SAR PEP Coord 1', txHz: 148_655_000, rxHz: 148_655_000, bwKHz: 16, note: 'Authorized Stations (PEP Coord. 1).' },
  { id: 'pep-ep-1', name: 'SAR PEP EP 1', txHz: 148_685_000, rxHz: 148_685_000, bwKHz: 16, note: 'Authorized Stations (EP 1).' },
  { id: 'prov-repeater', name: 'Prov SAR Repeat', txHz: 148_750_000, rxHz: 143_820_000, bwKHz: 11, note: 'Authorized Repeaters (Province-wide Search and Rescue Repeater Allocation).' },
  { id: 'auth-sar', name: 'Auth SAR Station', txHz: 149_080_000, rxHz: 149_080_000, bwKHz: 16, note: 'Authorized SAR Stations.' },
  { id: 'pep-sar-1', name: 'SAR PEP SAR 1', txHz: 149_495_000, rxHz: 149_495_000, bwKHz: 16, note: 'Authorized Stations (PEP SAR 1).' },
  { id: 'pep-sar-2', name: 'SAR PEP SAR 2', txHz: 149_525_000, rxHz: 149_525_000, bwKHz: 16, note: 'Authorized Stations (PEP SAR 2).' },
  { id: 'cariboo-ta1', name: 'Cariboo TA1', txHz: 143_025_000, rxHz: 143_025_000, bwKHz: 11, note: 'Central Cariboo Search and Rescue, Williams Lake Area — talk-around channel.' },
  { id: 'comox-ta', name: 'Comox TA', txHz: 143_070_000, rxHz: 143_070_000, bwKHz: 16, note: 'Comox Valley Search and Rescue, Comox Valley, British Columbia — talk-around.' },
  { id: 'cariboo-ta2', name: 'Cariboo TA2', txHz: 143_205_000, rxHz: 143_205_000, bwKHz: 11, note: 'Central Cariboo Search and Rescue, Williams Lake Area — talk-around channel.' },
  { id: 'campbell-river', name: 'Campbell R SAR', txHz: 143_580_000, rxHz: 148_685_000, bwKHz: 16, note: 'Campbell River Search and Rescue via Repeater VDI865, Campbell River.' },
  { id: 'cariboo-vdr293', name: 'Cariboo VDR293', txHz: 148_045_000, rxHz: 143_025_000, bwKHz: 11, note: 'Central Cariboo Search and Rescue via Repeater VDR293, Williams Lake Area.' },
  { id: 'cariboo-cfi829', name: 'Cariboo CFI829', txHz: 148_135_000, rxHz: 143_205_000, bwKHz: 11, note: 'Central Cariboo Search and Rescue via Repeater CFI829, Williams Lake Area.' },
  { id: 'comox-vaq241', name: 'Comox VAQ241', txHz: 148_345_000, rxHz: 143_070_000, bwKHz: 16, note: 'Comox Valley Search and Rescue via Repeater VAQ241, Comox Valley.' },
  { id: 'elkvalley-vdr600', name: 'Elk Vly VDR600', txHz: 148_345_000, rxHz: 149_495_000, bwKHz: 16, note: 'Elk Valley SAR Society via Repeater VDR600, Sparwood / Elk Valley.' },
  { id: 'fernie-vby325', name: 'Fernie VBY325', txHz: 148_655_000, rxHz: 149_525_000, bwKHz: 16, note: 'Fernie and District SAR via Repeater VBY325, Fernie, British Columbia area.' },
  { id: 'pep-xma902', name: 'PEP XMA902', txHz: 148_655_000, rxHz: 149_495_000, bwKHz: 16, note: 'Authorized Stations via Provincial Emergency Program Repeater XMA902, Tabor Mountain.' },
  { id: 'keremeos-vej548', name: 'Keremeos VEJ548', txHz: 149_525_000, rxHz: 156_765_000, bwKHz: 11, note: 'Keremeos & District Emergency via Repeater VEJ548, Keremeos.' },
  { id: 'vernon-vaq445', name: 'Vernon VAQ445', txHz: 150_365_000, rxHz: 148_655_000, bwKHz: 16, note: 'Vernon Search and Rescue via Repeater VAQ445, North Okanagan area.' },
  { id: 'cowichan-cfr770', name: 'Cowichan CFR770', txHz: 150_815_000, rxHz: 153_260_000, bwKHz: 16, note: 'Cowichan Valley Regional District via Repeater CFR770, Duncan.' },
  { id: 'barriere-ta', name: 'Barriere SAR TA', txHz: 151_175_000, rxHz: 151_175_000, bwKHz: 16, note: 'Authorized Barriere SAR Stations, Barriere, British Columbia area — talk-around.' },
  { id: 'vernon-vbd702', name: 'Vernon VBD702', txHz: 153_950_000, rxHz: 149_495_000, bwKHz: 16, note: 'Vernon Search and Rescue via Repeater VBD702, North Okanagan.' },
  { id: 'loganlake-vbi942', name: 'Logan Lk VBI942', txHz: 154_830_000, rxHz: 149_495_000, bwKHz: 16, note: 'District of Logan Lake via Repeater VBI942, Logan Lake area.' },
  { id: 'castlegar-cfg502', name: 'Castlegar CFG502', txHz: 159_135_000, rxHz: 154_055_000, bwKHz: 16, note: 'City of Castlegar SAR via Repeater CFG502, Castlegar, British Columbia area.' },
  { id: 'cowichan-5w', name: 'Cowichan SAR 5W', txHz: 167_430_000, rxHz: 167_430_000, bwKHz: 16, note: 'Cowichan Valley Regional District SAR Group, Duncan, British Columbia (5 W).' },
  { id: 'nshore-sar', name: 'N Shore SAR', txHz: 167_775_000, rxHz: 162_180_000, bwKHz: 11, note: 'North Shore Search and Rescue via Authorized Repeaters, North Shore Mountains.' },
  { id: 'nshore-vfr506', name: 'N Shore VFR506', txHz: 167_955_000, rxHz: 163_290_000, bwKHz: 11, note: 'North Shore Search and Rescue via Repeater VFR506, North Shore Mountains.' },
  { id: 'osoyoos-sar', name: 'Osoyoos SAR', txHz: 169_080_000, rxHz: 169_080_000, bwKHz: 16, note: 'Town of Osoyoos Authorized Stations, South Okanagan, British Columbia.' },
  { id: 'kootenay-xkh533', name: 'Kootenay XKH533', txHz: 169_485_000, rxHz: 166_515_000, bwKHz: 11, note: 'Regional District of Central Kootenay via Repeater XKH533, Blewett-Beasley.' },
];

function sarRowToEntry(row: SarRow): InteropChannelEntry {
  return {
    channelId: `ca-bc-i2-${row.id}`,
    name: row.name,
    // The channel's RX is what a listener tunes; TX is the station's own transmit frequency per
    // ISED's table (labelled TX/RX from the licensee's point of view, not a scanner's).
    rxFrequencyHz: row.rxHz,
    txFrequencyHz: row.txHz,
    bandwidthKHz: row.bwKHz,
    // F3E in the source's own emission designator ("16F3EJN"/"11F3EJN") is frequency-modulated
    // telephony — the one band in this file where the source states the mode directly, not a guess.
    mode: 'fm',
    notes: row.note,
  };
}

const i2: InteropChannelGroup = {
  groupId: 'ca-bc-i2',
  label: 'I2 — BC search and rescue',
  band: 'VHF',
  usageNote:
    'Each channel is licensed to one specific, named search-and-rescue organization or repeater, not an open pool — unlike RR or B1. Receive-only regardless; see each channel\'s own note for which SAR group or repeater it belongs to.',
  source: {
    type: 'regulator',
    url: 'https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/licences-and-certificates/conditions-licence-appendices/land-mobile-aeronautical-maritime/i2-search-and-rescue-sar-province-british-columbia',
    title: 'I2 — Search and Rescue (SAR) in the Province of British Columbia',
    date: '2012-01-20',
  },
  entries: i2Data.map(sarRowToEntry),
};

interface MoflnroRow {
  id: string;
  name: string;
  txHz: number;
  rxHz: number;
  note?: string;
}

const b9Data: MoflnroRow[] = [
  { id: 'gold', name: 'Gold', txHz: 163_830_000, rxHz: 163_830_000, note: 'Primary fire suppression along the Coast except for Vancouver Island and for the Northern Interior (Rupert) and Southern Interior (Cariboo and Nelson) forest regions.' },
  { id: 'silver', name: 'Silver', txHz: 163_890_000, rxHz: 163_890_000, note: 'Primary fire suppression in the Southern Interior (Kamloops), Northern Interior (Prince George) and Vancouver Island forest regions.' },
  { id: 'copper', name: 'Copper', txHz: 164_910_000, rxHz: 164_910_000, note: 'Secondary fire suppression for the province.' },
  { id: 'nickel', name: 'Nickel', txHz: 159_270_000, rxHz: 159_270_000, note: 'Secondary fire suppression for the province.' },
  { id: 'bronze', name: 'Bronze', txHz: 163_980_000, rxHz: 163_980_000, note: 'Secondary fire suppression for the province. Used within 200 km of Williams Lake for aircraft check-in.' },
  { id: 'iron', name: 'Iron', txHz: 168_885_000, rxHz: 168_885_000 },
  { id: 'zinc', name: 'Zinc', txHz: 155_850_000, rxHz: 155_850_000 },
  { id: 'red', name: 'Red', txHz: 163_065_000, rxHz: 163_935_000 },
  { id: 'purple', name: 'Purple', txHz: 163_095_000, rxHz: 163_965_000 },
  { id: 'green', name: 'Green', txHz: 163_125_000, rxHz: 163_995_000 },
  { id: 'pink', name: 'Pink', txHz: 163_185_000, rxHz: 164_055_000 },
  { id: 'blue', name: 'Blue', txHz: 163_215_000, rxHz: 164_085_000 },
  { id: 'orange', name: 'Orange', txHz: 163_275_000, rxHz: 164_145_000 },
  { id: 'brown', name: 'Brown', txHz: 163_305_000, rxHz: 164_175_000 },
  { id: 'yellow', name: 'Yellow', txHz: 163_335_000, rxHz: 164_205_000 },
  { id: 'grey', name: 'Grey', txHz: 163_365_000, rxHz: 164_235_000 },
  { id: 'black', name: 'Black', txHz: 163_395_000, rxHz: 164_265_000 },
  { id: 'white', name: 'White', txHz: 163_530_000, rxHz: 162_585_000 },
  { id: 'maroon', name: 'Maroon', txHz: 163_245_000, rxHz: 164_115_000 },
  { id: 'lime', name: 'Lime', txHz: 164_835_000, rxHz: 166_335_000 },
  { id: 'navy', name: 'Navy', txHz: 154_965_000, rxHz: 159_465_000 },
  { id: 'fire-a1', name: 'Fire A1', txHz: 162_930_000, rxHz: 167_670_000 },
  { id: 'fire-a2', name: 'Fire A2', txHz: 162_690_000, rxHz: 166_710_000 },
  { id: 'fire-a3', name: 'Fire A3', txHz: 163_905_000, rxHz: 167_070_000 },
  { id: 'fire-b1', name: 'Fire B1', txHz: 169_950_000, rxHz: 169_950_000 },
  { id: 'fire-b2', name: 'Fire B2', txHz: 171_030_000, rxHz: 171_030_000 },
  { id: 'fire-b3', name: 'Fire B3', txHz: 172_050_000, rxHz: 172_050_000 },
];

function moflnroRowToEntry(row: MoflnroRow): InteropChannelEntry {
  return {
    channelId: `ca-bc-b9-${row.id}`,
    name: row.name,
    rxFrequencyHz: row.rxHz,
    txFrequencyHz: row.txHz,
    bandwidthKHz: 11,
    // "11K0F3EJN" on every row: 11.0 kHz necessary bandwidth, F3E (FM telephony) — stated, not guessed.
    mode: 'fm',
    notes: row.note,
  };
}

const b9: InteropChannelGroup = {
  groupId: 'ca-bc-b9',
  label: 'B9 — BC MoFLNRO',
  band: 'VHF',
  usageNote:
    "Restricted to stations authorized by British Columbia's Ministry of Forests, Lands and Natural Resource Operations under a valid Letter of Authority from that ministry — not an open pool, unlike RR or B1. Receive-only regardless.",
  source: {
    type: 'regulator',
    url: 'https://ised-isde.canada.ca/site/spectrum-management-telecommunications/en/licences-and-certificates/conditions-licence-appendices/land-mobile-aeronautical-maritime/b9-british-columbias-ministry-forests-lands-natural-resource-operations-moflnro-mobile-stations-only',
    title: "B9 — British Columbia's Ministry of Forests, Lands & Natural Resource Operations (MoFLNRO) – Mobile Stations Only",
    date: '2016-07-07',
  },
  entries: b9Data.map(moflnroRowToEntry),
};

export const caBcAppendices: InteropChannelPlan = {
  planCode: 'ca-bc-licence-appendices',
  planLabel: 'Canada (BC) — ISED Conditions of Licence Appendices',
  datasetVersion: '2026-12-08',
  source: {
    type: 'regulator',
    url: INDEX_URL,
    title: 'ISED Canada — Conditions of Licence Appendices',
  },
  groups: [rr, b1, i2, b9],
};
