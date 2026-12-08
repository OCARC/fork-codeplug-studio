# Interoperability channels

Receive-only memories for bundled, published national public-safety **interoperability** channel
plans — e.g. ISED Canada's **TB-8** compendium. Operators add them from **Library → Channels →
Add from… → Interop channels** without typing frequencies by hand. No live fetch and no
location/"near me" search: every plan is a static, pre-curated list the operator selects from, the
same shape as [Channel sets](../../../reference/channel-sets.md) and
[public-service-channels](../public-service-channels/README.md), not a directory lookup.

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
that family that actually publishes channel-level numbers, so it is the one this feature ships.

## Implementation status

| Area                        | Status   | Notes                                                                                      |
| ---------------------------- | -------- | -------------------------------------------------------------------------------------------- |
| Add-from picker               | Shipped  | `/library/channels/add-interop-channels`; groups pre-ticked, single bundled plan (`ca-tb8`) |
| Transmit at creation          | Shipped  | `forbidTransmit: 'forbid'` is not a parameter; no UI toggle                                 |
| TB-8 Canada dataset            | Shipped  | VHF, 220 MHz, 700 MHz (P25), 800 MHz domestic + Canada–US border — ~105 channels total       |
| Dedup                         | Shipped  | Reuses `classifyPublicServiceDedup` directly (generic, not duplicated)                       |
| Ambiguity caveats              | Shipped  | Per-entry `notes` + per-group `modeCaveat`/`usageNote` — see "What TB-8 doesn't say" below   |
| Zone creation                  | Shipped  | Optional, one zone per selected group                                                        |
| Other countries / plans        | Deferred | `InteropChannelPlan` is generic; only `ca-tb8` is registered today                           |
| Site/region filtering          | Deferred | Flat groups by band — no regional split                                                     |

## Operator flow

1. **Add from… → Interop channels.**
2. Groups default to ticked, one per band (VHF, 220 MHz, 700 MHz, 800 MHz domestic, 800 MHz
   Canada–US border). Untick bands you don't want.
3. Preview shows mode pill (or **Unset** when the source states none), skips for matching names,
   and advisories when another library channel already occupies the RX frequency.
4. **Add N channels.** Optional: one library zone per selected group.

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
| Published, citable national interoperability channel tables     | Band-plan/SP documents with no concrete channel table (e.g. the SRSP family) |
| A stated emission mode, when the source states one (700 MHz P25) | A guessed mode where the source states none — left `null` with a caveat instead |
| Verified against the live source across multiple extraction passes, with a derived formula cross-checked against every individually-confirmed data point for dense tables (700 MHz) | Single-pass table scrapes taken on faith |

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

## Data flow

```mermaid
flowchart LR
  Data["core/domain/interopChannels/data/ca.ts"]
  Gen["generate.ts"]
  Plan["core/services/interopChannelImport.ts"]
  Dedup["classifyPublicServiceDedup"]
  Persist["app/lib/interopChannelImport.ts"]
  Lib["Library channels + zones"]
  Data --> Gen --> Plan
  Plan --> Dedup --> Plan
  Plan --> Persist --> Lib
```

## Code anchors

| Layer                   | Path                                                           |
| ------------------------ | ------------------------------------------------------------------ |
| Types, generate           | `src/core/domain/interopChannels/`                                  |
| TB-8 Canada dataset        | `src/core/domain/interopChannels/data/ca.ts`                        |
| Import plan                | `src/core/services/interopChannelImport.ts`                         |
| Persist                    | `src/app/lib/interopChannelImport.ts`                               |
| UI                         | `src/app/components/interopChannels/InteropChannelPicker.tsx`       |

## Attribution

Interoperability channel data from [ISED Canada](https://ised-isde.canada.ca/) (TB-8). Programming
convenience only — verify locally before relying on any channel for an actual interoperability
event; this dataset is not authoritative for operations.
