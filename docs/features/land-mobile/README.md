# Land mobile — TAFL public-safety nearby

Tier-1 reference for **TAFL public-safety monitoring** — searching ISED Canada's land-mobile
licensing data (the SMS Authorization Data Extract, formerly the Technical and Administrative
Frequency List) for public-safety frequencies near a location and importing receive-only
channels into the library.

**Source:** `src/app/routes/library/AddFromTaflPage.tsx`, `src/app/components/landMobile/`,
`src/integrations/landMobile/`, `src/core/domain/landMobile/`, `src/core/services/taflImport.ts`

**Related:** [aviation](../aviation/README.md) (the closest existing workflow: live location/radius
search, no API key, RX-only generation) · [public-service-channels](../library/public-service-channels/README.md)
(the closest existing receive-only guarantee and legal-copy pattern, though that dataset is bundled,
not live-fetched) · [repeater-directories](../repeater-directories/README.md) (the directory-search UX
pattern this borrows the least from — TAFL licensees aren't amateur callsigns)

## Why this exists

ISED's own TAFL/SMS extract is bulk CSV, several hundred MB, split by region, updated monthly —
not something to ingest fresh per search from the browser. [FerriteFW](https://ferritefw.dev/)
already rebuilds it daily into small per-area map tiles and serves them with real CORS headers;
NeonPlug (a sibling app in this project) already depends on this exact service for the same data.
Rather than build a second ingestion pipeline for data this project doesn't publish itself, this
feature is a thin client against the same tiles, ported from NeonPlug's own decoder
(`src/integrations/landMobile/ferriteTile.ts`, `ferriteGrid.ts`, `ferriteClient.ts`) in metres
throughout to match this app's own distance convention (`@core/domain/geoDistance.ts`) rather than
NeonPlug's miles.

## Implementation status

| Area                    | Status  | Notes                                                                                    |
| ------------------------ | ------- | ----------------------------------------------------------------------------------------- |
| Ferrite tile client      | Shipped | `src/integrations/landMobile/ferrite*.ts` — direct fetch, no proxy (real CORS, confirmed) |
| TAFL normalisation       | Shipped | `src/integrations/landMobile/taflClient.ts` — category code → `TaflCategory`              |
| Location/radius search   | Shipped | `/library/channels/add-from-tafl` — no name search; TAFL has none                         |
| Transmit at creation     | Shipped | `forbidTransmit: 'forbid'` is not a parameter; no UI toggle (see Transmit guarantee)      |
| Public-safety filter     | Shipped | Default on; toggle to see every licence category the feed carries                         |
| Dedup                    | Shipped | RX Hz or name, same rule `airbandImport.ts` uses for its own live/repeated-area searches  |
| Zone creation            | Shipped | Optional, one flat zone over everything added                                            |
| US land-mobile (FCC)     | Deferred | Ferrite serves an `fcc` source with the same tile format; not wired up here yet          |
| Digital-mode detection   | Not possible from this feed | See "What this can't say" below                                      |

## Workflow

| Step    | Behaviour                                                                                               |
| ------- | --------------------------------------------------------------------------------------------------------- |
| Locate  | **Use my location**, or enter latitude/longitude by hand (no API key, no geocoding — a plain point)       |
| Search  | Radius in km; fetches only the map tiles the circle touches                                               |
| Review  | Map + table: licensee, category, RX frequency, distance; "Already in library" rows are not selectable    |
| Filter  | **Public safety only** toggle, on by default — the feed carries every licence category, not only this one |
| Import  | `buildTaflImportPlan` → `putChannel`; optional single zone over everything added                           |

**Route:** `/library/channels/add-from-tafl` — section nav **Add from TAFL**

## What this can and can't say

- **Category.** Ferrite's own `k` column (confirmed against the FerriteFW/data README): `0`
  business/other, `1` public safety, `2` transit/rail, `3` utilities, `4` marine/ports, `5`
  schools, `6` government. This is ISED's own licence classification, not inferred from the
  licensee's name.
- **Mode.** The feed carries no digital-mode indicator at all — every TAFL channel this feature
  generates is modelled as plain FM, because that is the one thing the data can attest to, not
  because every licensee is actually analogue. A modern P25/DMR trunked system on this frequency
  would still show up here as a bare FM entry with no way to tell the difference. Treat a channel
  from this source as "known to be licensed here", not "known to be FM".
- **Duplex.** Every generated channel is simplex-shaped (`txFrequency: null`) regardless of
  whether the real licensee operates a repeater pair — there is no legal reason to populate a TX
  frequency on a receive-only channel, so this feature doesn't carry the offset through even
  though ferrite's own tile format has one (see `FerriteRow.offsetMhz`, used by the amateur-repeater
  source this format was originally built for).

## Transmit guarantee

Generation always sets `forbidTransmit: 'forbid'` and `txFrequency: null`. There is no option on
`generateChannelsFromTafl`/`generateChannelFromTafl` and no toggle on the picker — the same
guarantee [public-service-channels](../library/public-service-channels/README.md) makes for its own
datasets. A whole-category test (`taflGenerate.test.ts`) asserts the property for every TAFL licence
category, not just public safety.

This is a **creation** guarantee, not a lock: the channel editor exposes `forbidTransmit`, and bulk
edit can patch it back to `'allow'` or `'default'` afterward. These are government licensees, not
amateur callsigns — a user who re-enables transmit on one of these channels has no legal right to
use it that way.

## Architecture boundary

`TaflListing` (`@integrations/landMobile/types.ts`, what the ferrite client answers) and
`TaflChannelInput` (`@core/domain/landMobile/types.ts`, what `taflGenerate.ts` takes) are
deliberately two separate types, not one re-exported: `core` must not import `integrations`
(enforced by lint, `no-restricted-imports`) — the same boundary `airband/types.ts`'s
`AirbandAirportInput` keeps from `aviation`'s richer `AirportListing`. The app layer
(`taflListingToChannelInput` in `src/app/lib/taflImport.ts`) is the only place allowed to see both
sides, mirroring `openAipAirport.ts`'s `airportListingToAirbandInput`.

## Data flow

```mermaid
flowchart LR
  Tiles[data.ferritefw.dev tiles]
  Grid[ferriteGrid.ts]
  Client[ferriteClient.ts]
  Tafl[taflClient.ts: TaflListing]
  Map[app/lib/taflImport.ts: TaflChannelInput]
  Gen[core/domain/landMobile]
  Plan[taflImport.ts]
  Lib[Library channels]
  Tiles --> Client
  Grid --> Client
  Client --> Tafl --> Map --> Gen --> Plan --> Lib
```

## Attribution

Land-mobile licensing data from [ISED Canada](https://ised-isde.canada.ca/) (the SMS Authorization
Data Extract, formerly TAFL), rebuilt and tiled by [FerriteFW](https://ferritefw.dev/). Programming
convenience only — licensing data changes; not authoritative for operations.
