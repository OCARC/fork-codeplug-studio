import type { ChannelMode, ChannelTone } from '../../models/libraryTypes.ts';

/**
 * National/regional public-safety interoperability channel plans — e.g. ISED Canada's TB-8
 * compendium. These are real government-licensee frequencies, the same legal category as
 * publicServices and landMobile/taflGenerate.ts's datasets: generate.ts hardcodes
 * forbidTransmit, no caller override — see its own header comment.
 *
 * Deliberately NOT publicServices/types.ts's PublicServiceEntry/Group/Country: that family's
 * PublicServiceMode is `'fm' | 'dmr'` only, and TB-8's 700 MHz band is explicitly P25 (ISED's
 * own text: "transmitters using I/O channels in the 700 MHz band are required to conform to the
 * applicable Project 25 technical standards") — a mode that family can't express. This type
 * family uses core/models' own ChannelMode directly instead of inventing a narrower one.
 */

export type InteropSourceType = 'regulator';

export interface InteropSource {
  type: InteropSourceType;
  url: string;
  title: string;
  date?: string;
}

export interface InteropChannelEntry {
  channelId: string;
  /** The published designator, e.g. "ITAC-2", "I/O Calling 39". Kept short enough (≤16 ASCII
   * chars) to stand alone as the generated channel's name without truncation. */
  name: string;
  rxFrequencyHz: number;
  /** Equal to rxFrequencyHz for a simplex channel. */
  txFrequencyHz: number;
  bandwidthKHz: number;
  /** Null when the source document doesn't state a mode for this channel (see group-level
   * modeCaveat) — left unset rather than guessed; the generated channel gets a plain FM
   * profile either way (the only profile that needs no per-mode parameters this feed can't
   * supply), but validate()/the UI should not claim the mode as confirmed. */
  mode: ChannelMode | null;
  rxTone?: ChannelTone;
  txTone?: ChannelTone;
  /** Per-channel caveat, additive to the group's own modeCaveat/usageNote — e.g. the 800 MHz
   * "D" variants, whose exact meaning TB-8's own text doesn't state. */
  notes?: string;
}

export interface InteropChannelGroup {
  groupId: string;
  label: string;
  /** e.g. "VHF", "220 MHz", "700 MHz", "800 MHz (domestic)", "800 MHz (Canada–US border)". */
  band: string;
  /** Shown whenever the group's mode is uncertain or mixed — see InteropChannelEntry.mode. */
  modeCaveat?: string;
  /** Operational restriction worth surfacing even though it isn't enforced in software —
   * e.g. the border-proximity limit on TB-8's Canada–US channels, or who may legitimately hold
   * a licence for these frequencies (an open light-licence pool vs. one restricted agency). */
  usageNote?: string;
  /** Overrides the plan's own `source` when a group is drawn from a different document than its
   * siblings — e.g. each of Canada's BC "conditions of licence" appendices (RR, B1, I2, B9) is
   * its own ISED page, unlike TB-8 where every group shares one bulletin. */
  source?: InteropSource;
  entries: readonly InteropChannelEntry[];
}

export interface InteropChannelPlan {
  planCode: string;
  planLabel: string;
  datasetVersion: string;
  /** Default source for groups that don't set their own — see InteropChannelGroup.source. */
  source: InteropSource;
  groups: readonly InteropChannelGroup[];
}
