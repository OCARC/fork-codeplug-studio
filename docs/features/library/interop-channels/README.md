# Interoperability channels

Receive-only memories for bundled, published public-safety and light-licensed **interoperability**
channel plans — ISED Canada's **TB-8** compendium, plus four of ISED's BC "conditions of licence"
appendices (**RR**, **B1**, **I2**, **B9**). Operators add them from **Library → Channels →
Add from… → Interop channels** without typing frequencies by hand. No live fetch and no
location/"near me" search: every plan is a static, pre-curated list the operator selects from, the
same shape as [Channel sets](../../../reference/channel-sets.md) and
[public-service-channels](../public-service-channels/README.md), not a directory lookup. A **Plan**
selector in the picker switches between the registered plans.

**Related:** [public-service-channels](../public-service-channels/README.md) (the closest existing
bundled-dataset and receive-only legal-copy pattern — this feature reuses its dedup function
directly rather than duplicating it) · [land-mobile/TAFL](../../land-mobile/README.md) (a sibling
ISED-sourced receive-only feature, but live-fetched/location-based, not bundled)

## Why this exists

ISED's TB-8 bulletin ("Compendium of Public Safety Interoperability Voice/Data Channels, That Can
Be Used Nationwide in Canada and for Canada–United States Interoperability Operations") publishes
a fixed, nationwide table of VHF, 220 MHz, 700 MHz, and 800 MHz channels — the same kind of static,
citable allocation table `channelSets` and `publicServices` already model, just not yet covering
Canadian national interoperability. Earlier "ISED Appendix" research for this project's other radios
(the SP/SRSP band-allocation documents) turned up no concrete channel table at all — those are
band-plan documents, not something a picker can meaningfully list. TB-8 is the one ISED document in
that family that actually publishes channel-level numbers, so it was the first one this feature
shipped.

A separate family — ISED's per-item "**conditions of licence** — **appendices**" pages (distinct
from TB-8; each appendix is its own page, not sections of one document) — covers the light-licensed
VHF channels relevant to BC Interior backcountry and resource-industry use: **RR** (BC resource road
channels) and **B1** (western/northern Canada mobile-only frequencies) are a genuinely open
"light-licensed mobile" pool anyone can hold a simplified ISED licence for, while **I2** (BC search
and rescue) and **B9** (BC's Ministry of Forests, Lands and Natural Resource Operations) are each
restricted to one specific organization. All four ship together as a second plan,
`ca-bc-licence-appendices`, alongside TB-8 — see "What the BC appendices don't say" below for the
real ambiguities found researching them, and "Open pool vs. single-organization" for why that
distinction matters even though every channel here is still receive-only regardless.

## Implementation status

| Area                        | Status   | Notes                                                                                      |
| ---------------------------- | -------- | -------------------------------------------------------------------------------------------- |
| Add-from picker               | Shipped  | `/library/channels/add-interop-channels`; groups pre-ticked; **Plan** selector switches dataset |
| Transmit at creation          | Shipped  | `forbidTransmit: 'forbid'` is not a parameter; no UI toggle                                 |
| TB-8 Canada dataset            | Shipped  | VHF, 220 MHz, 700 MHz (P25), 800 MHz domestic + Canada–US border — ~105 channels total       |
| BC licence appendices dataset  | Shipped  | RR + B1 (light-licensed pool) + I2 + B9 (single-organization) — ~114 channels total          |
| Dedup                         | Shipped  | Reuses `classifyPublicServiceDedup` directly (generic, not duplicated)                       |
| Ambiguity caveats              | Shipped  | Per-entry `notes` + per-group `modeCaveat`/`usageNote` — see the "don't say" sections below  |
| Per-group source override      | Shipped  | `InteropChannelGroup.source` — each BC appendix is its own ISED page, unlike TB-8's one bulletin |
| Zone creation                  | Shipped  | Optional, one zone per selected group                                                        |
| Other provinces / countries    | Deferred | `InteropChannelPlan` is generic; only the two Canadian plans are registered today            |
| Site/region filtering          | Deferred | Flat groups by appendix/band — no further regional split                                    |

## Operator flow

1. **Add from… → Interop channels.**
2. Pick a **Plan** — TB-8, or the BC licence appendices. Switching plans resets group/row selection.
3. Groups default to ticked, one per appendix/band. Untick the ones you don't want. Each group
   shows its own source link when it differs from the plan's default (every BC appendix does).
4. Preview shows mode pill (or **Unset** when the source states none), skips for matching names,
   and advisories when another library channel already occupies the RX frequency.
5. **Add N channels.** Optional: one library zone per selected group.

Every generated channel is receive-only. The page banner states that transmit cannot be enabled
during import and that unset-mode channels are a dataset gap, not a confirmed FM channel.

## What TB-8 doesn't say — and how this dataset handles it

TB-8's own published text leaves three things ambiguous. Rather than guess, each is recorded as a
caveat on the dataset and surfaced in the picker, per an explicit decision to ship all four bands
with mode left unset where the source doesn't state one, instead of asserting a digital mode as
fact:

- **VHF channel bandwidth.** TB-8 states both 15 kHz and 7.5 kHz for the three VHF simplex
  channels without saying which applies to which. This dataset uses 15 kHz for all three and
  carries a per-channel note saying so (`ca-tb8-vhf` entries, `data/ca.ts`).
- **800 MHz "D" suffix.** Each named 800 MHz channel (I-CALL, ITAC-1–4, 8CALL90, 8TAC-91–94) has a
  same-frequency "D" variant on the mobile frequency. TB-8 never states what "D" means — digital/P25
  talkaround, or something else — so every "D" entry's `mode` is `null` with a note explaining the
  gap, not a guessed digital mode.
- **Missing emission mode.** TB-8 states P25 explicitly only for the 700 MHz band ("transmitters
  using I/O channels in the 700 MHz band are required to conform to the applicable Project 25
  technical standards"). VHF, 220 MHz, and 800 MHz have no stated mode at all. Those channels are
  generated with `mode: null` on the dataset entry; `generate.ts` falls back to plain FM for the
  actual channel profile (the one mode that needs no per-mode parameters this feed can't supply),
  while the group's `modeCaveat` and the picker's legal-copy banner both say the mode is unconfirmed.

700 MHz is the one band this dataset asserts a digital mode for, and only because TB-8's own text
says so explicitly — every other band ships as FM with a visible caveat instead of an assumed mode.

## What the BC appendices don't say — and how this dataset handles it

- **RR and B1 bandwidth.** Neither appendix's table has a bandwidth or emission-designator column
  at all — just a channel label (or none), a frequency, and a geographic restriction. This dataset
  defaults every RR/B1 entry to 12.5 kHz (Canada's standard VHF land-mobile narrowband channel
  spacing) with a per-entry note saying the source doesn't state it, rather than assume wideband.
  `mode` is `null` on every RR/B1 entry for the same reason — these two appendices state no
  emission mode anywhere in their text.
- **I2 and B9 mode and bandwidth — genuinely stated, not guessed.** Unlike RR/B1, both of these
  appendices' tables carry an ITU emission designator per channel (`"16F3EJN"`, `"11F3EJN"`,
  `"11K0F3EJN"`). The leading digits are the necessary bandwidth in kHz; `F3E` is frequency
  modulation telephony. So `data/caBcAppendices.ts` sets `mode: 'fm'` and the stated `bandwidthKHz`
  (11 or 16) directly from the designator for every I2/B9 entry — the one place in either plan
  where a non-TB-8 mode claim is backed by the source text itself rather than a fallback default.
- **B9's actual row count.** The first extraction pass summarized B9 as "28 frequency entries";
  a full literal re-fetch found 27. A third, separate check caught a second discrepancy — one pass
  claimed Fire–B2 and Fire–B3 shared the same frequency (172.050 MHz), contradicting an earlier
  pass that had them at 171.030 and 172.050 respectively. A final, row-scoped re-check confirmed
  the distinct values; `caBcAppendices.test.ts` asserts all three Fire-A/B frequencies are unique
  specifically because this was caught, not assumed.

## Open pool vs. single-organization

RR and B1 are a genuinely open "light-licensed mobile" pool: ISED's own simplified light-licence
category lets anyone apply to use these specific channels, closer in spirit to TB-8's nationwide
interoperability channels than to a directory of one agency's private frequencies. I2 and B9 are
the opposite — every I2 channel is licensed to one specific, named search-and-rescue
organization or repeater (not a shared pool), and B9 requires "a valid Letter of Authority" from
BC's Ministry of Forests, Lands and Natural Resource Operations specifically. Each group's own
`usageNote` states which kind it is.

This distinction is informational only — it does not change how any channel is generated. Every
channel from every group in both plans is still receive-only by the same hardcoded guarantee (see
below); a listener has no right to transmit on an I2 or B9 channel regardless of whether it's
"open" or "restricted" in the licensing sense, same as RR/B1/TB-8.

## Transmit guarantee

Generation always sets `forbidTransmit: 'forbid'`. There is no option on
`generateChannelsFromGroups` and no toggle on the picker — the same guarantee
[public-service-channels](../public-service-channels/README.md) and
[land-mobile/TAFL](../../land-mobile/README.md) make for their own datasets. A whole-plan test
(`transmitGuarantee.test.ts`) asserts the property for every group of every registered plan.

This is a **creation** guarantee, not a lock: the channel editor exposes `forbidTransmit`, and bulk
edit can patch it back to `'allow'` or `'default'` afterward. These are government-licensed
interoperability channels, not amateur allocations — a user who re-enables transmit on one of these
channels, or on a "D" talkaround variant, has no legal right to use it that way without the
appropriate authorization.

## Dataset policy

| Include                                                      | Exclude                                                    |
| -------------------------------------------------------------- | ------------------------------------------------------------- |
| Published, citable interoperability or light-licence channel tables with real per-channel frequencies | Band-plan/SP documents with no concrete channel table (e.g. the SRSP family) |
| A stated emission mode, when the source states one (700 MHz P25; I2/B9's F3E designators) | A guessed mode where the source states none — left `null` with a caveat instead |
| Verified against the live source across multiple extraction passes, with a derived formula cross-checked against every individually-confirmed data point for dense tables (700 MHz), and row-count/value re-checks when two passes disagreed (B9) | Single-pass table scrapes taken on faith |
| Site- or organization-specific channels, same as public-services' port-specific entries (I2, B9) | — |

## Defaults on generated channels

| Field            | Value                                                               |
| ----------------- | ---------------------------------------------------------------------- |
| `forbidTransmit`  | `'forbid'`                                                              |
| `txPermit`        | `'default'`                                                             |
| `power`           | `null`                                                                  |
| `scanInclusion`   | `'default'`                                                             |
| `primaryMode`     | The entry's stated mode, or `'fm'` when TB-8 states none                |
| `comment`         | Plan + group label, plus the entry's ambiguity note when it has one     |
| `name`            | Short designator (e.g. `ITAC-2`, `700 I/O 223`), ≤ 16 ASCII characters  |

## Architecture boundary

`InteropChannelEntry`/`InteropChannelGroup`/`InteropChannelPlan` (`@core/domain/interopChannels/types.ts`)
are their own type family, not a reuse of `publicServices/types.ts`'s `PublicServiceEntry` — that
family's `PublicServiceMode` is `'fm' | 'dmr'` only, and TB-8's 700 MHz band is explicitly P25, a
mode that family can't express. This family uses `core/models`' own `ChannelMode` directly instead
of inventing a second narrower union. `classifyPublicServiceDedup` is reused as-is (confirmed
generic over any generated `Channel[]`, not specific to the `publicServices` domain) rather than
duplicated for this feature.

`InteropChannelGroup.source` is optional, overriding `InteropChannelPlan.source` for that one
group — added specifically for the BC appendices, where RR/B1/I2/B9 are four separate ISED pages,
unlike TB-8 where every group shares one bulletin and never sets its own `source`.

## Data flow

```mermaid
flowchart LR
  DataTB8["core/domain/interopChannels/data/ca.ts"]
  DataBC["core/domain/interopChannels/data/caBcAppendices.ts"]
  Gen["generate.ts"]
  Plan["core/services/interopChannelImport.ts"]
  Dedup["classifyPublicServiceDedup"]
  Persist["app/lib/interopChannelImport.ts"]
  Lib["Library channels + zones"]
  DataTB8 --> Gen
  DataBC --> Gen
  Gen --> Plan
  Plan --> Dedup --> Plan
  Plan --> Persist --> Lib
```

## Code anchors

| Layer                   | Path                                                           |
| ------------------------ | ------------------------------------------------------------------ |
| Types, generate           | `src/core/domain/interopChannels/`                                  |
| TB-8 Canada dataset        | `src/core/domain/interopChannels/data/ca.ts`                        |
| BC licence appendices dataset | `src/core/domain/interopChannels/data/caBcAppendices.ts`        |
| Import plan                | `src/core/services/interopChannelImport.ts`                         |
| Persist                    | `src/app/lib/interopChannelImport.ts`                               |
| UI                         | `src/app/components/interopChannels/InteropChannelPicker.tsx`       |

## Attribution

Interoperability and light-licence channel data from [ISED Canada](https://ised-isde.canada.ca/)
(TB-8; conditions of licence appendices RR, B1, I2, B9). Programming convenience only — verify
locally before relying on any channel for an actual interoperability event or backcountry trip;
neither dataset is authoritative for operations.
