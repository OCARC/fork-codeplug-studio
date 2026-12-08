# data.ferritefw.dev reference (TAFL)

Authoritative reference for [FerriteFW](https://ferritefw.dev/)'s tile service
(`https://data.ferritefw.dev`), used by the TAFL public-safety-nearby directory in Codeplug
Studio. This is a **static tile host**, not a search API — there is no text/name search, only
"what's in this tile". HTTP client and decoding live in
[`src/integrations/landMobile/`](../../../../src/integrations/landMobile/). Feature behaviour:
[land-mobile](../../../features/land-mobile/README.md).

Ported from NeonPlug (a sibling app in this project, `services/ferrite/`), which is where this
format was first decoded for this project — this doc and the client carry that forward rather
than re-deriving it independently.

## Service

| Property | Value |
| --- | --- |
| Base URL | `https://data.ferritefw.dev` |
| Auth | None |
| CORS | `Access-Control-Allow-Origin: *` — confirmed live, called directly from the browser |
| Update cadence | Daily rebuild, per the source's own `index.json` `build_date`/`source_date` |
| Sources used here | `tafl` (Canada, ISED's SMS Authorization Data Extract). `fcc` (US) exists in the same format but isn't wired up in this fork |

Data repository and format spec: [github.com/FerriteFW/data](https://github.com/FerriteFW/data).

## Index: `GET /{source}/index.json`

```json
{
  "source": "tafl",
  "title": "...",
  "source_date": "2026-...",
  "licence": "Open Government Licence - Canada",
  "format": "columnar-1",
  "level": 4,
  "rows": 123456,
  "tiles": { "DN09": 1743, "CN79": 3069 },
  "split": ["FN35"]
}
```

`level` names the tile grid: `2` is a Maidenhead field (20°×10°), `4` a square (2°×1°, split into
6-character subsquares for busy areas named in `split`). `tiles` maps a tile name to its row
count — only tiles with rows exist.

## Tile: `GET /{source}/{tile}.json`

Format `columnar-1` — one column per field, running differences for position and frequency (the
client sums them back up). Confirmed against the FerriteFW/data README and live tiles, not
assumed:

| Column | Meaning |
| --- | --- |
| `n` | Licensee/station names, each once; `c` indexes into it |
| `c` | Name index per row |
| `a`, `o` | Latitude/longitude, 1/100,000 degree, as running differences |
| `f` | Transmit frequency, half kHz, as a running difference |
| `m` | FM bandwidth: `0` under 14 kHz, `1` 16–20 kHz, `3` unknown. Omitted when every row is unknown |
| `s` | `1` when the row is a mobile's frequency (often a repeater input), omitted when every row is `0` |
| `k` | **Licensee category** (see below). Omitted when every row is `0` |
| `d` | Repeaters: input minus output, half kHz, each row's own value (not a running difference) |
| `pn`, `pe`, `pd` | Repeaters: tone strings once, then an encode/decode index per row (`-1` none) |
| `tn`, `t` | Airports: use strings once (`TWR`, `GND`, ...), then an index per row (`-1` none) |

### Licensee category (`k`)

Confirmed against the FerriteFW/data README:

| Code | Category |
| --- | --- |
| 0 | Business or other |
| 1 | **Public safety** |
| 2 | Transit and rail |
| 3 | Utilities |
| 4 | Marine and ports |
| 5 | Schools |
| 6 | Government |

The land-mobile feature's default filter keeps only code `1`.

### Tone strings (`pn`)

A bare number is CTCSS Hz (`"103.5"`). `D` followed by three octal digits is normal DCS
(`"D023"`); a trailing `I` is inverted (`"D023I"`) — there is no `N` suffix for normal, unlike
some CPS wire conventions.
