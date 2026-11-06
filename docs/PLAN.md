# HEX TRAK Designer — Plan

A browser app for designing HEX TRAK layouts: drag tiles from a palette onto a hex grid,
rotate and mirror them, and get a live bill of materials (BOM) of KATO Unitrack parts to buy.

Source: the HEX TRAK deck, Terry Moore's *Hex-TRAK Introduction* ("HEX TRAK Expanded", 28 slides, scanned, no text layer),
published by NTRAK as [HEX-TRAK_240903_095724.pdf](https://ntrak.org/resources/Documents/HEX-TRAK_240903_095724.pdf).
All outside sources, and where they were downloaded from, are listed in [`background/README.md`](background/README.md).

## 0. Scope decisions

| Topic | Phase 1 (MVP, done) | Phase 2 | Phase 3 | Phase 4 |
|---|---|---|---|---|
| Editing | Place, move, rotate, mirror, delete | Undo/redo, copy, multi-select, layout names | — | — (tile editor: phase 8) |
| Levels | One level | — | Two levels with ramp tiles (draft first, then build) | — |
| BOM | Quantities of individual KATO pieces | — | — | Rounding up to packs (no prices or shop links) |
| Storage | Local only: browser autosave + JSON import/export | — | — | — (no sharing tools) |
| Export | **PDF**: layout image, list of track pieces, hex count | — | — | — (PDF only; no PNG/SVG export) |
| Parallel tracks | **At most 3 per hex** (port offsets −1, 0, +1) | — | — | — |
| R183 | **Not included** | — | — | — (dropped 2026-11-01) |
| Part data | Part numbers in §1, checked against KATO lineup | — | — | Pack contents in §1 |

**What the R183 exclusion means:** with offsets limited to −1…+1, the only curve radii are R183, R216 and R249.
Dropping R183 leaves single curves (R216, or R249 at an offset) and the double curve R249 + R216.
There are no triple-track curves, and that is fine: an S-track tile can move the outer track of a
three-track section onto an inner position before a curve, so three-track sections can still turn.
R183 curves were planned for phase 4 and dropped on 2026-11-01, so KATO N has no triple curves.

---

## 1. What the source document establishes

**The module.** A hexagonal base. Every track crosses the hex across its flats, so the
across-flats distance is **248 mm**, the length of a KATO 20-000 straight. That makes the
apothem 124 mm and the edge length 143.2 mm. Tracks enter and leave **at right angles to an edge**,
either at the edge's midpoint or offset from it in **33 mm steps** (KATO double-track spacing).

**Parts used in phase 1.** Part numbers come from the HEX TRAK PDF and were checked against KATO's lineup
(https://www.unitrack-kato.com/lineup-en, retrieved 2026-10-20). The full lineup, with geometry codes, pack contents and sources, is in
[`background/kato-unitrack-lineup.md`](background/kato-unitrack-lineup.md). Pack contents are recorded now for phase 4.

| Part | Geometry code | Description | Pack contents | Used for |
|---|---|---|---|---|
| 20-000 | S248 | Straight 248 mm | 4 | basic straight |
| 20-010 | S186 | Straight 186 mm | 4 | straight, combined with 62 mm |
| 20-020 | S124 | Straight 124 mm | 4 | 2× as straight, lets you fit 24-818 terminal unijoiners |
| 20-040 | S62 | Straight 62 mm | 4 | fills out straights and turnout assemblies |
| 20-041 | S62F | Feeder straight 62 mm | 1 | power-supply module |
| 20-091 | S29, S45.5 | Short track assortment | 8× S29 + 2× S45.5 | compact turnout tile (S29) |
| 20-092 | S33, S38 | Short track assortment B | 4× S33 + 4× S38 | compact turnout tile (S33) |
| 24-818 | — | Terminal Unijoiner (feeder cord) | 1 | power feed between 2× 20-020 |
| 20-170 | R216-45 | Curve R216 45° | 4 | 60° curve (with 20-171) |
| 20-171 | R216-15 | Curve R216 15° | 4 | 60° curve (or 4× on its own) |
| 20-100 | R249-45 | Curve R249 45° | 4 | outer concentric curve |
| 20-101 | R249-15 | Curve R249 15° | 4 | outer concentric curve |
| 20-121 | R315-15 | Curve R315 15° | 4 | compact turnout diverging leg |
| 20-160 | R481-15 | Curve R481 15° | 4 | S-tracks, wye legs |
| 20-240 / 20-241 | EP150-45L/R | Compact turnout L / R, R150 45°, 124 mm | 1 | standard turnout modules. Part of the **Unitrack Compact** series, listed only in KATO's catalog PDF |
| 20-220 / 20-221 | EP481-15L/R | #4 turnout L / R | turnout + S64 ×2, R481-15 ×1, S60L ×1, S60R ×1 | #4 turnout assembly (+ 20-040) |
| 20-222 | EP481-15Y | #2 wye turnout | turnout only | wye module (+ 2× 20-160, not included) |
| 20-230 / 20-231 | SX248L/R | Double-track **single** crossover L / R, 248 mm | 1 | crossover modules (not 20-210 WX310, which is 310 mm) |
| *(not used)* 20-172 | R183-45 | Curve R183 45° | 4 | R183 curves |

The phase 1 parts list counts **individual pieces** (for example "S29 × 3"). Pack numbers like 20-091 belong to phase 4,
where pieces are rounded up to packs.

**Rules stated in the document.**
- Any set of Unitrack pieces that adds up to 248 mm can make a module, so there are far more
  modules than the ones drawn ("many (NOT all!!)").
- A module can sit in any of 6 rotations. Some modules have a mirrored **left/right companion**,
  which is a physically different module with different parts.
- 90° corners are impossible. The tightest radius is R150, inside the compact turnouts.
- An R183 curve can't be built as a self-contained 60° module from uncut track. You either cut
  the pieces or build a 3-module 180° set (4× 20-172). Either way a 180° corner needs 4 pieces.
- A layout can run 1, 2 or 3 main lines (single main, T-TRAK style, NTRAK style).

### Geometry checks (this is what the renderer and connection checker rely on)

| Claim | Check |
|---|---|
| A 60° curve joins two edges with one edge between them, midpoint to midpoint | chord = 214.8 mm, and for a 60° arc chord = R, so **R216 fits** ✔ |
| Concentric curves at ±33 mm offset are R249 and R183 | 216 ± 33 ✔ |
| Compact turnout diverging leg: S29 → R150·45° → R315·15° ends at the 60° edge midpoint | lands at (61.1, 109.2) against a target of (62.0, 107.4), within ~2 mm ✔ |
| S-track = 2× R481·15° | lateral shift 32.8 mm (≈33), length 249 mm ✔ |
| Compact turnout straight route = S29 + turnout + S62 + S33 = 248 | turnout straight leg 124 mm ✔ (confirmed by the [KATO Unitrack system chart](https://www.unitrack-kato.com/_files/ugd/241d2f_061a8baf9ab84b3d8d67f16bb8e33826.pdf): EP150-45, 45°, 124 mm) |

So tile geometry can be **generated from a few primitives** instead of drawn by hand.

---

## 2. Domain model

### Coordinates
- Hexes are **pointy-top** (as drawn in the PDF: rows of hexes meeting on vertical edges, straights running horizontally).
- Use **axial coordinates** `(q, r)`. Edge `e ∈ 0..5`, with edge 0 facing east and edges counted **clockwise on screen** in 60° steps (0 E, 1 SE, 2 SW, 3 W, 4 NW, 5 NE). Geometry is in mm, with y pointing down.
- The neighbor across edge `e` is `(q, r) + DIR[e]`. That neighbor's matching edge is `(e + 3) % 6`.

### Ports
A **port** is the point where a track crosses a tile edge: `{ edge: 0..5, offset: -1..1 }`
(the limit of 3 parallel tracks). The offset counts
33 mm steps from the edge midpoint, positive clockwise along the edge. Two tiles connect when
port `(e, o)` on one meets port `(e+3, -o)` on the neighbor. The sign flips because the neighbor sees the edge from the other side.

### Primitives (track elements)
A primitive is one piece of track inside a tile, defined in the tile's own frame (before rotation):

```ts
type Primitive =
  | { kind: 'straight'; offset: number }                 // edge 3 → edge 0
  | { kind: 'curve60'; offset: number; dir: 'L'|'R' }    // R = 216 - 33*offset*sign; R183 rejected (phase 1)
  | { kind: 'sTrack'; from: number; to: number }         // 2x R481 15°
  | { kind: 'compactTurnout'; hand: 'L'|'R'; offset: number }
  | { kind: 'turnout4'; hand: 'L'|'R'; offset: number }  // #4 assembly, diverges to offset ±1
  | { kind: 'wye' }
  | { kind: 'crossover'; hand: 'L'|'R'; offset: number }
  | { kind: 'feeder'; offset: number }                   // straight with power feed
```

Each primitive kind provides:
- `ports(params)`: the ports it connects, and which pairs are routes (a turnout has 3 ports and 2 routes)
- `path(params)`: SVG path data in millimetres in the tile frame, built from exact lines and arcs
- `bom(params, prefs)`: KATO parts, choosing between alternative recipes (see §4)

### Tiles
```ts
interface TileType {
  id: string;              // 'turnout-compact-L'
  name: string;
  category: 'straight' | 'curve' | 'turnout' | 'turnout4' | 's-track' | 'special';
  primitives: Array<{ prim: Primitive; rotation: 0..5 }>;
  companionId?: string;    // the mirrored L/R version
  label?: string;          // 'STATION', 'POWER SUPPLY'
}

interface PlacedTile { id: string; typeId: string; q: number; r: number; rotation: 0..5 }
interface Layout { name: string; tiles: PlacedTile[]; bomPrefs: BomPrefs }
```

A tile's ports, paths and BOM all come from its primitives. That means:
- **rotation** adds `rotation` to every edge index, which needs no extra data
- **mirror** swaps L↔R and negates offsets, so companions can be generated instead of written by hand
- the document's mixed modules (for example a straight at offset +1 plus a curve between other edges) are just several primitives on one tile
- users can **compose custom tiles** in a tile editor from the same primitives, which covers the "NOT all" cases

---

## 3. Starting tile catalog

Transcribed from slides 2, 3, 6–8, 11–13 and 19–25. All are generated from primitives:

- **Straights:** single at offset 0 and ±1; double (0, +1); triple (−1, 0, +1); power supply (feeder at offset 0); station (straight + label)
- **Curves:** R216 single; R249 single (offset +1); R249 + R216 double. *(Leaving out R183 means no R183 single, no R216 + R183 double and no triple curves.)*
- **Compact turnouts:** L and R, plain and with an added parallel straight or curve (slide 19 grid)
- **#4 turnouts:** L and R assemblies, and versions with an added parallel track or crossing curve (slides 20–21)
- **S-tracks:** single, double, and combined with straights or curves (slide 22)
- **Crossovers:** 20-230 and 20-231
- **Wye:** 20-222 with R481 legs, and wye + 2× #4 (slide 12)
- **Mixed modules:** straight + curve on other edges, three-way curve "triangle" tiles (slides 23–25)

Leave out any drawn tile that has more than 3 parallel tracks or needs an R183 curve (most of slide 25).
The catalog loader rejects such tiles, and so will the tile editor.

The catalog is stored as JSON (`catalog/tiles.json`), so adding a tile means adding data, not code.

---

## 4. BOM

**Phase 1 pipeline:** layout tiles → primitives → part lines → add up by part number → **quantities of individual pieces**.
Phase 4 adds rounding up to pack sizes.

- **Recipes with alternatives.** The document gives several ways to build some primitives. A
  `BomPrefs` setting picks the default for each, and the user can change it in the BOM panel:
  - 248 straight: `20-000` | `2× 20-020` (+ 24-818 option) | `20-010 + 20-040` | `4× 20-040`
  - R216 60° curve: `20-170 + 20-171` | `4× 20-171`
  - Feeder: `20-010 + 20-041` | `2× 20-020 + 24-818`
- **Output:** a live side panel showing part no., description and quantity, grouped by category,
  with a total hex count. It can be copied as text and is included in the PDF export.
- **Packs (milestone 4.1):** each item's pack contents are part of its track system (KATO N's in
  `systems/katoN/packs.ts`); the panel shows the *packs to buy* and the spare pieces they leave, above the pieces used. No prices or shop links (decided 2026-10-26).
- **Per-tile breakdown:** hover a BOM line to highlight the tiles that use it.

---

## 5. UX

- **Canvas:** an SVG hex grid that pans (drag on empty space or middle mouse) and zooms (wheel). Tiles are drawn as in
  the PDF: tan hex, grey track, joint markers.
- **Palette:** tiles in tabs by their main feature (worked out from their tracks since Z.6), each shown as an SVG thumbnail. Drag a tile onto the grid and it snaps to the
  hex under the cursor (pixel → axial, then rounded), with a ghost preview while dragging.
- **Editing:** drag placed tiles to move them (Alt-drag copies); `R` / `Shift+R` rotates ±60°, and so does the mouse wheel
  over the selected tile or while dragging (elsewhere the wheel zooms, so it still zooms over a crowded layout);
  `F` swaps to the mirrored companion; `Del` removes;
  undo and redo (`Ctrl+Z`, `Ctrl+Shift+Z` / `Ctrl+Y`, toolbar buttons) cover every change to the document, including
  build options, renaming, import and New. Restoring the autosave at startup isn't an undo step.
- **Selection:** click a tile to select it; Shift-click adds or removes one. The selection is always one connected
  piece: a tile must border it (share an edge) to be added, and a tile whose removal would split it can't be taken out.
  `Ctrl+A` extends the selection to every tile connected to it; `Escape` or a click on empty space clears it.
  Dragging any selected tile drags the whole selection (Alt copies it); dragging empty space pans.
  Rotate, mirror and delete act on the whole selection. A group turns about its middle tile (the one nearest its
  centre). Mirroring makes the group's mirror image, positions included, across the middle tile's mirror axis, chosen
  so that mirroring twice gives back the original (a turnout's own axis, so a single turnout just swaps hands; a curve's
  symmetry line, so a single curve stays as it is).
- **Levels:** two levels, 60 mm apart, both always shown; level 1 is tinted and casts a shadow. Where a level 1 tile
  lies over a level 0 tile, its base is see-through (and casts no shadow), so the track below shows. The toolbar's level
  switch (`L`) sets the active level, where palette drops and pastes land and which a click prefers where both levels
  have a tile on a hex. Page Up / Page Down (or the context menu) move the selection up or down a level. Levels don't
  matter in selection: Shift-click adds neighbours on either level, and Ctrl+A follows neighbours on any level, but not
  from a tile to the one directly above or below it.
- **Ramps** (see [`multi-level.md`](multi-level.md)): select a run of track whose ends lead to tiles on different
  levels and choose Make ramp in the context menu. A ramp has no direction of its own: it climbs from the end meeting
  the lower level, at an even grade along the track. Each tile shows its effective grade (with curve drag), amber with
  ⚠ above the grade limit (5% by default, set in the parts panel), and the ends show the ramp letter and height.
  Selecting a ramp shows every edge height and each tile's number (A1, A2…). The parts panel lists the ramp parts tile
  by tile: a base tile (the scenery tile) and a made-to-measure spacer under each track, with its base and top height. Remove ramp is in the context menu. A change that breaks a ramp (deleting a
  tile, turning one, losing the track at an end) leaves it broken, with a dashed red outline, until it's fixed or
  removed.
- **Overlapping tiles:** a drop, turn or mirror may put tiles on top of other tiles on the same level, so a piece can be parked over the
  layout while room is made for it. The tile list is the drawing order: moved tiles go to the end, on top. A tile on a
  hex that an earlier tile already holds is overlapping: drawn red (the tile under it shows through), counted in the
  status line, left out of the connection check, and picked up first by a click. Nothing extra is stored, so a tile
  stops being red as soon as it, or the tile under it, moves away. Autosave and files keep overlaps; Export and PDF
  save anyway but warn. The parts list still counts overlapping tiles.
- **Copy and paste:** `Ctrl+C`, `Ctrl+X`, `Ctrl+V` (an in-app clipboard). A paste follows the pointer like a dragged
  tile and drops on the next click; `Escape` cancels.
- **Context menu:** right-click (long press on touch) on a tile: cut, copy, paste, rotate both ways, mirror, select
  connected, delete; on empty space: paste.
- **Layout name:** edited in the toolbar, stored when the field loses focus or on Enter (Escape cancels). Saved in the file,
  used as the PDF title and for file names (`kitchen-loop-2026-10-21.json`; unnamed layouts are `hex-trak-layout-…`).
- **Connection check:** after each change, mark mismatched or dangling ports (a red tick at the edge),
  plus a status line such as "3 open track ends". This is advice only, because open ends are normal for stub sidings.
- **Info:** layout footprint (bounding box in metres), tile count, minimum radius used (milestone 4.2).
- **Persistence (local only):** autosave to localStorage, plus JSON file import and export.
- **PDF export:** a page showing the layout drawing (vector, at the largest standard scale from 1:5 to 1:200 that fits A4,
  with date, hex count, footprint and a scale bar), followed by the track-piece list (part no., KATO number, description,
  qty, pieces included in packs, build options in use). Generated in the browser with jsPDF + svg2pdf.js, so the drawing
  stays vector and nothing is sent to a server. The PDF is titled with the layout name ("HEX TRAK layout" when it has none) and dated.

---

## 6. Architecture

Client-only single-page app with no backend.

| Concern | Choice | Why |
|---|---|---|
| Build | Vite + TypeScript, **pnpm**, Node major version in `.nvmrc` | fast, no setup |
| UI | React 19 | widely used |
| Rendering | SVG | layouts have hundreds of tiles at most; SVG gives exact arcs, hit-testing, crisp zoom and easy export |
| State | Zustand (no immer) | small; every document change goes through one `commit()`, which records the undo step |
| Tests | Vitest; Playwright smoke tests in Firefox, Chromium and WebKit (`e2e/`, `pnpm test:e2e`) | the logic is pure functions; the UI is checked in a real browser |
| PDF | jsPDF + svg2pdf.js, loaded on first use | client-side vector PDF, nothing sent to a server |

```
src/
  systems/   types.ts (TrackSystem: grid, pieces, packs, primitive set with palette features, sizes, build options, vendor,
             track look, tile joint parts, tile catalog), index.ts (every system, by id),
             katoN/ (KATO N: grid, pieces, packs (what each item's pack holds), primitives (kinds and the pieces that
             build them), recipes, tiles.json with
             68 tiles including a trackless scenery tile and right-hand variants as mirrorOf),
             rokuhan/ (what the Rokuhan systems share: pieces, packs, sizes, track look, tile joints, primitive
             kinds), rokuhanZ/ (Rokuhan Z, option B: grid, primitives, recipes, printed curves as R016 flex track on a
             named guide, tiles.json with every three-lane research tile, 154 with scenery),
             rokuhanZL/ (Rokuhan Z (L), option A: the 275 mm hex from stock track, tiles.json with the 54 three-lane
             research tiles, 55 with scenery)
  geometry/  grid.ts (a system's hex size, lane spacing, lane limit, snap tolerance), hex.ts (axial coords, pixel <-> hex,
             rotation about a hex, bounds), pose.ts (poses, line/arc/shift segments), ports.ts (edge + lane offset),
             track.ts (turtle builder from a piece table, sampling), primitives.ts (placements, mirroring, start pose,
             matching ends to ports), svg.ts (path data), supports.ts (level support posts in the tile corners)
  catalog/   pieces.ts (the piece type and table lookup), packs.ts (the pack type and table lookup),
             tiles.ts (checking a system's catalog, rotations, mirror images, tracks through a tile),
             palette.ts (tabs by main feature, track and flex filters, simplest first)
  bom/       recipes.ts (alternative ways to buy a piece), aggregate.ts (bill of materials, plain-text list),
             packs.ts (rounding up to packs, spares), rampParts.ts (ramp base tiles and spacers),
             levelSupports.ts (posts under raised tiles), joints.ts (tile joints and their loose joiners)
  state/     layout.ts (placed tiles, levels, overlap, drawing order),
             document.ts (LayoutDoc: name, tiles, ramps, build options, grade limit; readDoc),
             editorStore.ts (Zustand store: doc via commit(), undo history, selection, drag, view, notices),
             history.ts (undo/redo stacks), selection.ts (connected selection, group rotate/mirror/delete),
             drag.ts (dragging one tile or a group, dropping), ramps.ts (ramp checks, heights, grades, conflicts),
             contextMenu.ts (menu items),
             view.ts (pan/zoom maths), wheel.ts (wheel: rotate or zoom),
             shortcuts.ts (keyboard), connections.ts (open/mismatched track ends), persistence.ts (file format, autosave, import),
             fitsHere.ts (the tiles that fit an empty hex beside open track ends)
  export/    drawing.ts (print SVG, layout bounds), pages.ts (scale, page plan, parts rows), pdf.ts (jsPDF glue, browser only)
  research/  tile-variant searches: kato/ (KATO N, behind docs/research; `pnpm research`), rokuhan/ (Rokuhan Z, options A
             and B, behind docs/research/rokuhan; `pnpm research:rokuhan`), shared/ (piece counts, straight
             runs, tile keys); tested by `pnpm test:research`
  testing/   reference figures for each track system (systems.ts), the app's systems for them (appSystems.ts), and a
             made-up test system (madeUpSystem.ts)
  testfit/   the test-fit kits (test-fit/): sheets.ts (each kit's sheets, catalog tiles laid by the system's primitives),
             drawing.ts (a sheet as page shapes and SVG), guides.ts (bending guides meshed from the OpenSCAD presets)
  ui/        Canvas, HexTile, RampMarks, Palette, BomPanel, Toolbar, NewLayoutMenu, LayoutName, ContextMenu, DragPreview,
             Notice, download.ts
scripts/     research.ts (regenerates docs/research), research-rokuhan.ts (regenerates docs/research/rokuhan),
             test-fit.ts (regenerates the kits in test-fit/; `pnpm test-fit`)
e2e/         Playwright smoke tests (*.e2e.ts) and helpers
models/      OpenSCAD models for printed parts (CC BY-NC-SA 4.0, models/LICENSE): curve-guide/ (flex track guides);
             the layout phase 7's customizer builds on
```

Everything outside `ui/` (and `export/pdf.ts`) is plain TypeScript with no React or DOM dependency and has unit tests
next to it (`*.test.ts`), including the geometry checks in §1 as regression tests.

Shared code takes the track system (or its grid) as a parameter; nothing outside `systems/` holds a system's figures.
A layout records its system (`LayoutDoc.systemId`, file version 3), and the editor works with `systemOf(doc)`.

---

## 7. Milestones

Milestones are numbered *phase.step*. Each open milestone links to its GitHub issue, which tracks the work; the GitHub milestones group the issues by phase.

**Phase 1** (done)

Milestone 1.3 is independent of milestones 1.4 and 1.5, so they can proceed in parallel: the BOM reads whatever pieces each tile's
primitives lay, so new tiles need no BOM changes.

- **1.1 Geometry core.** ✔ Done. Hex maths, primitives (straight, curve60, compact turnout, S-track), path generation, tests.
  The starter catalog in `src/catalog/tiles.json` grew alongside it (straights, curves, compact turnouts, S-tracks and their combinations).
- **1.2 Canvas MVP.** ✔ Done. Grid, pan and zoom, palette, drag to place, move, rotate, delete. The palette shows **every tile in
  `src/catalog/tiles.json`**, whatever that file contains at the time; no hard-coded count or list, so tiles added later appear automatically.
- **1.3 Live BOM.** ✔ Done. Recipes, adding up quantities of individual pieces, preferences, hex count, copy as text.
- **1.4 Tile variant research.** ✔ Done: [`research/README.md`](research/README.md) (findings) and
  [`research/tile-variants.md`](research/tile-variants.md) (generated data, rerun with `pnpm research`).
  Searched the KATO lineup ([`background/kato-unitrack-lineup.md`](background/kato-unitrack-lineup.md)) for every tile buildable within
  the phase 1 rules, instead of relying on the deck's examples ("many (NOT all!!)").
  - *Rules:* track enters and leaves at right angles through edge ports (offset −1, 0 or +1, 33 mm apart); at most 3 parallel tracks;
    every end within the snap tolerance (3 mm) of a port; separate tracks at least 30 mm apart; track centres at least 12 mm inside
    the hex edge away from the ports.
  - *Restrictions (user decisions):* **no variable-length track** (S78S expansion track); **no compact curves as plain track** (R150-45,
    R117-45; the compact turnouts keep their own R150 curve); **no R183** (dropped for good on 2026-11-01).
  - *Method:* step 1 finds every piece sequence joining two ports (up to 3 arcs), plus routes through one turnout, wye, crossing or
    crossover; step 2 combines non-conflicting connections into tiles, merges rotations and pairs mirror images. Chained junctions
    (a turnout on another turnout's branch) are not searched.
  - *Result:* 76 tiles (12 symmetric + 32 L/R pairs). All 19 catalog tiles and all 11 tiles on the `m5-full-catalog` branch are among
    them; 46 are new, in four groups (A plain track, B #4 variants, C #6 turnout, D compact turnout variants). No crossing fits.
  - The search is code (`src/research/kato/`), so it can be rerun when the rules change, for example with flex track in phase 5 (milestone 5.1).
- **1.5 Full catalog.** ✔ Done in two passes on branch `m5-full-catalog`:
  - *First pass:* 11 tiles (#4 turnouts plain / with a parallel straight / with an outer straight, wye, crossovers plain / with a
    parallel straight) plus in-place mirroring (F key / Mirror button), all confirmed by milestone 1.4.
  - *Second pass, the owner's picks from milestone 1.4* (IDs from [`research/tile-variants.md`](research/tile-variants.md)):
    **group A** plain track (12 tiles), placed in the existing palette categories (outer-lane straights under Straights, curve
    combinations under Curves, wide S and S + curve under S-tracks); **group B** #4 turnout variants (8); **group C** #6 turnout (16).
    Group D (compact turnout variants, 2.5–2.9 mm fit) is left out.
  - *Added by hand:* the deck's chained wye + 2× #4 turnout ladder (slide 12), which the search doesn't cover.
  - Result: 67 tiles. 66 match a research tile exactly (checked by `pnpm research` and its test); the ladder is the one exception.
  - The palette has ten tabs (Straight, Curves, Compact, S-track, Wide S, #4, #4 combos, #6, #6 combos, Crossover), none needing
    scrolling at 1280 × 800. An eleventh, Scenery, was added on 2026-10-26 with an empty tile to fill out a layout.
  - Still limited to 3 tracks, no R183, no plain compact curves, no variable-length track.
- **1.6 Connection check and persistence.** ✔ Done. Track ends are marked orange (open: no tile beyond) or red (mismatch:
  the next tile's track is missing or in another lane), with counts in the toolbar. The layout autosaves to the browser and
  comes back on reload; New, Import and Export (versioned JSON, `hex-trak-layout-YYYY-MM-DD.json`). Damaged or foreign files
  load what they can or are refused, with a notice saying what happened.
- **1.7 PDF export.** ✔ Done. The PDF button saves `hex-trak-layout-YYYY-MM-DD.pdf`: the drawing at a standard scale on A4
  (landscape for wide layouts) with footprint, hex count and scale bar, then the parts list on A4 portrait pages.
  The PDF libraries load on first use.

**Phase 2**: editing (reordered 2026-10-21)

- **2.1 Editing basics.** ✔ Done. Undo and redo (toolbar and `Ctrl+Z` / `Ctrl+Shift+Z` / `Ctrl+Y`, 200 steps) for every
  document change; Alt-drag copies a tile; the mouse wheel turns the selected tile when over it, or the tile being dragged
  (only the selected one, so the wheel still zooms over a crowded layout); layout names in the toolbar, saved in the file
  and used for the PDF title and file names. Playwright is in the project: `pnpm test:e2e` runs browser smoke tests in
  Firefox (place, move, copy, rotate, mirror, delete, undo, parts list, autosave, name, import/export, PDF, phone width).
- **2.2 Multi-select.** ✔ Done. Shift-click selects and deselects tiles, keeping the selection connected; `Ctrl+A`
  selects the connected piece; dragging a selected tile moves (or with Alt copies) the whole selection; rotate, mirror
  (a true mirror image: positions too, and mirroring twice restores it) and delete act on the group; copy, cut and paste
  with `Ctrl+C` / `Ctrl+X` / `Ctrl+V` and a right-click context menu. Box select and a select/pan tool switch were tried
  and dropped (2026-10-22): they didn't fit how layouts are edited.
- **2.3 Overlapping drops.** ✔ Done. Tiles and groups can be dropped, turned and mirrored onto other tiles; they lie on
  top in red until moved to free hexes, and saving a file or PDF with overlaps shows a warning (see §5). Overlap is
  within one level; the levels of phase 3 will be stored explicitly, and the overlap check will then compare tiles on
  the same level only.

**Phase 3**: multiple levels

- **3.1 Multi-level draft.** ✔ Done 2026-10-23: [`multi-level.md`](multi-level.md). Levels 60 mm apart, 10 mm thick tiles
  (≈ 44 mm clearance, see [`background/clearances.md`](background/clearances.md)). All levels stay visible, tinted by
  height. A **ramp tool** turns a selected chain of tiles into a ramp: heights rise in equal steps per tile, effective
  grades (with curve drag) are checked against a limit (5% by default) and steep tiles marked on the canvas. Levels only
  cross where fully separated: a tile above or below a ramp is a conflict (red), parked tiles are fine. Ramp tiles are
  3D-printed stacks (flat base, a spacer of the height needed, a wedge, from parameterised designs), and the parts list
  counts those parts, spacers by height. (Changed 2026-10-26: an even grade along the track, and each ramp tile is a
  scenery base tile with a track-wide spacer per track, listed tile by tile; see the draft, §2.3, §2.6, §4.)
- **3.2 Levels.** ✔ Done. Tiles have a `level` (0 or 1; file version 2, version 1 files load on level 0). A toolbar
  switch (`L`) sets the active level: palette drops and pastes land on it, and where both levels have a tile on a hex a
  click picks the active one. Page Up / Page Down (or the context menu) move the selection up or down a level. Level 1 is
  tinted lavender and casts a shadow, on the canvas and in the PDF. Overlap, connections, selections and Ctrl+A count
  tiles on the same level only.
- **3.3 Ramp tool.** ✔ Done. Select a run of track and choose Make ramp (context menu): the planner checks it (one
  continuous run, on any levels, with no junctions or side exits and the track lined up at every joint) and that its
  ends lead to tiles on two different levels, moves its tiles to the lower level, and climbs 60 mm from the low end
  (in equal steps then; an even grade since milestone 3.4). Ramps have no stored direction (reworked 2026-10-26): the low end is read from the ends after every
  change. Ramp tiles are tinted by height and show chevrons,
  their effective grade (amber ⚠ above the limit), the ramp letter and end heights; a selected ramp shows every edge
  height and spacer. Remove ramp in the context menu; the grade limit is set in the parts panel. Changes that
  break a ramp leave it broken (dashed red, counted) rather than deleting it; copying a whole ramp copies it as a ramp.
  Tiles on the other level above or below a ramp are red, like overlaps. Connections compare edge heights, so a ramp's
  top end joins level 1.
- **3.4 Ramps in the parts list and PDF.** ✔ Done 2026-10-26, to the reworked construction (draft §2.6, §4): ramps rise at
  an even grade along the track; the parts panel, the copied text and the PDF list the ramp parts tile by tile (a
  scenery base tile, and per track a spacer named by shape, size and hand, with its base and top height), plus the
  totals and the ramp tile count; ramp tiles are numbered A1, A2… on the canvas (selected ramp) and in the PDF drawing.
- **3.5 Level supports.** ✔ Done 2026-10-26 (draft §2.7): a raised tile stands on six hexagonal posts of its own (50 mm,
  8 mm sides), in sockets in the tile corners, on a tile below. The parts list counts the posts, and the parts list and
  status line flag raised tiles with nothing under them. A catalog test keeps every track clear of the posts.
- **3.6 Level track on ramp tiles.** ✔ Done 2026-11-01 (draft §2.2, §2.6): a ramp tile can carry level track beside the
  climbing track, such as a straight + curve tile whose straight climbs while its curve stays level, or double track
  with one track climbing. A track climbs when it runs the whole ramp from track on one level to track on another; the
  others stay on the level their ends meet (the low one when they meet none), the upper level on a flat full-height
  spacer. Level track may leave through a side edge. Connections compare heights per track end, not per tile edge.
  Ramps may share tiles, each climbing its own track (a track climbs in one ramp only), so a U-turn on level 1 can be
  reached by one ramp and left by another over the same double track; the shared tile's base tile is counted once.
  Since 2026-11-05 a junction beside the climbing track stays level too, on the ramp's low level only (a #4 turnout +
  curve tile can climb its curve), and track running into another ramp's tile is followed on through that ramp to
  where it ends, so a way back down can end on the tile the way up starts on, climbing its other lane.

**Phase 4**

- **4.1 Pack sizes.** ✔ Done 2026-10-26. Pack contents are in `systems/katoN/packs.ts` (from the KATO lineup: packs of 4, 2 or 1,
  the two short-track assortments, and the #4 turnouts' extra track). The parts list (panel, copied text, PDF) starts
  with the packs to buy and the spare pieces they leave, then the pieces used. Packs are bought for the piece they're
  sold for first, so track that comes with another pack (the S64s and S60s in #4 turnout packs) isn't bought twice.
  No prices or shop links.
- **4.2 Tight-radius info.** ✔ Done 2026-11-01. The toolbar status shows the layout's tightest curve ("tightest curve
  R216"), turnouts' diverging routes and flex track included; the parts list (panel, copied text, PDF) has it under
  Curves, and the PDF's drawing page in its header line. Below the system's safe radius (`sizes.safeRadius`: KATO
  R249, Rokuhan R195) the parts list advises checking the models' minimum radius, as advice, not an error: HEX TRAK's
  own R216 is below KATO's R249. Logic in `src/catalog/radius.ts`.
- **4.3 Tile make: 3D-printed or Train Trax UK MDF** ([#28](https://github.com/mahe-fi/hex-trak-designer/issues/28)) (planned 2026-11-04, KATO N only). A layout setting chooses how its
  tiles are made: the 3D-printed tiles of [`tile-design.md`](tile-design.md) (the default), or Train Trax UK's laser-cut
  MDF modules ([sources](background/README.md#hex-trak)). The drawing doesn't change; the sizes and the parts list do.
  - *Train Trax UK's figures* (traintrax.co.uk, 2026-11-04): Standard Modules, 248 across the flats, **12 thick**, packs
    of 3; the Double-Height Module, a 12 mm lower tile and an upper one **60 apart** (72 overall), the upper part
    removable for cleaning. Also Half-Hex, Edge and Embankment modules, which the catalog has no tiles for (out of scope).
  - *Levels* (decided 2026-11-04): with MDF, a raised tile is a Double-Height Module: no posts and no post sockets, and
    no warning for a raised tile with nothing under it, as the module brings its own lower tile. Levels stay 60 apart, so
    ramp grades don't change.
  - *Clearance:* 12 mm tiles leave 48 between the lower tile's top and the upper one's underside (printed: 50), about
    42 above the lower rail ([`background/clearances.md`](background/clearances.md): NEM with overhead wire 41 and NMRA
    Classic 42 still fit, NMRA Modern 44 no longer does). Say so where the designer and the site give the clearance.
  - *Parts list* (decided 2026-11-04): Train Trax products instead of printed parts: Standard Modules in packs of 3 for
    the level 0 tiles that have nothing above them, one Double-Height Module per raised tile (its lower part counted
    with it), no posts. No prices or shop links, as for the track.
  - *Ramps: open, to ask Train Trax UK* (2026-11-04), as they sell no ramp or incline module: whether a ramp is the
    planner's printed spacers on an MDF module (spacer heights then start from a 12 mm base), something they make or
    plan, or something else. Until answered the milestone isn't started, or starts without ramps and warns that ramps
    need printed spacers.
  - *Where it lives:* the choice is part of the layout (saved in the file, a version bump with old files read as
    printed), offered for KATO N only, beside the grade limit. The sizes are a variant of KATO N's (`Sizes`), so the
    shared code takes them as before.
  - *Tests:* the clearance figures, the parts list for a small layout with a raised tile counted by hand, the file round
    trip and old files; e2e: switch to MDF and check the parts list.
  - *Docs:* the KATO N and Building the tiles pages on the site, and the Train Trax pages in
    [`background/README.md`](background/README.md).

Dropped 2026-10-26: share links and other sharing tools, and PNG/SVG export (the PDF export is enough). Dropped
2026-11-01: R183 curves (the old 4.4). The tile editor (the old 4.2) moved to phase 8.

**Phase 5**: flex track (added 2026-11-01)

KATO makes no flex track, but other makers' N-scale flex track can be laid on a 3D-printed guide, as option B of the Z
study does with Rokuhan's R016 (see §9). A flex curve can have any radius, so tiles the stock lineup can't build become
possible. Whether to use flex track is the user's choice; the switch for it comes with the palette work (Z.6, see below).

- **5.1 KATO research with flex track.** ✔ Closed 2026-11-02: no KATO tile can use flex track. The flex track would join
  Unitrack through KATO's conversion piece, 20-045 S62J (62 mm, a Unijoiner at one end and a conventional rail joiner at
  the other), one at each end. With those, no 60° curve fits the 248 mm hex at R216 or wider, nor above R140. Without
  them, a curve of R216 or wider reaches only the ports the stock R216 and R249 curves already reach. Worked out by hand
  in [`research/kato-flex.md`](research/kato-flex.md); the search was not written.
- **5.2 Flex tiles in the catalog.** Dropped for KATO with 5.1 (2026-11-02). Rokuhan Z has its flex tiles and their parts
  (flex track, printed guides) from the Z milestones.

  *Palette (moved 2026-11-01):* the palette for large catalogs (tabs by main feature, a track count filter, the flex
  track on / off switch) and "fits here" were milestones 5.3 and 5.4. They are now part of the Rokuhan work, together as milestone
  Z.6 of [`rokuhan-z-scale.md`](rokuhan-z-scale.md), done 2026-11-01 and in `main` since `z-scale` was merged into
  it the same day.

  *Lanes (decided 2026-11-01):* three lanes for every track system, so there is no lane switch. KATO N can't take more
  (at 33 mm spacing the ±2 lanes would sit 5.6 mm from the corner of the 143.2 mm edge, where half the 25 mm roadbed
  needs 12 mm), and for Rokuhan Z five lanes multiply the tiles far beyond a reviewable catalog. The Rokuhan five-lane
  research stays in `docs/research/rokuhan/` as research only.

**Phase 6**: publication (added 2026-11-01)

The repository goes public. It comes before the OpenSCAD customizer (phase 7), which needs a public repository with
GitHub Pages. The plan, with where things stand and who does what, is [`publication.md`](publication.md):

- **6.1 Contact HEX TRAK's creators** ([#25](https://github.com/mahe-fi/hex-trak-designer/issues/25)) about the name, credit and use of the deck, before anything else.
- **6.2 History and branches:** ([#26](https://github.com/mahe-fi/hex-trak-designer/issues/26)) everything on GitHub becomes public; merged branches, the commit email, and a final
  scan.
- **6.3 Licences and notices:** ✔ Done 2026-11-02: MIT for the code, CC BY-NC-SA for the models, a dependency licence check in CI, notices
  in the published site, a trademark disclaimer.
- **6.4 Security review and hardening:** ✔ Done 2026-11-02: untrusted layout files, no unsafe HTML, a Content Security Policy, dependency
  alerts, workflow permissions, CodeQL, `SECURITY.md`.
- **6.5 Documentation for outside readers:** ✔ Done 2026-11-02: README, contribution policy and bug reports, a review of every document.
- **6.6 GitHub Pages site:** ✔ Done 2026-11-02: the documentation pages and the designer app, deployed from `main`.
- **6.7 Site content:** ✔ Done 2026-11-02 (the credit's wording waits for 6.1): documentation for builders, the site's
  front page, with the designer under `/app/`: HEX TRAK, KATO N, Rokuhan Z, building the tiles, using the designer; the
  tile catalogs are generated from the app's data. Since ZL.6 (2026-11-04) also Rokuhan Z (L), Test fit (the kits to
  download) and Want to help?.
- **6.8 Repository settings and going public:** ([#27](https://github.com/mahe-fi/hex-trak-designer/issues/27)) the owner's checklist; the site goes live with it.

The site's focus from the start is the designer app and the documentation of the systems; the customizer (phase 7)
joins it later under its own path.

**Phase 7**: parametric models in the browser (added 2026-11-01)

A customizer on the GitHub Pages site of phase 6, under its own path: anyone can open a model page, set its OpenSCAD
Customizer parameters, preview it in 3D and download an STL, with OpenSCAD running in the browser as WebAssembly. Each
model is also published on Printables with default STLs and a link back. The plan, with its technical decisions, repo layout, CI and risks, is
[`openscad-customizer.md`](openscad-customizer.md); its phases become milestones 7.1–7.6.

- **7.1 Spike:** ([#29](https://github.com/mahe-fi/hex-trak-designer/issues/29)) prove WASM rendering (pinned OpenSCAD snapshot, BOSL2, no `SharedArrayBuffer`), dump the parameter
  export format, decide on reusing `openscad-playground`'s runner; answers in `docs/decisions.md`. Also adds the model
  licence (`models/LICENSE`) and third-party notices.
- **7.2 Worker and render client:** ([#30](https://github.com/mahe-fi/hex-trak-designer/issues/30)) a fresh WASM instance per render in a worker, cancel and timeout, `-D` serialisation
  with validation.
- **7.3 Customizer page:** ([#31](https://github.com/mahe-fi/hex-trak-designer/issues/31)) form from `params.json`, debounced render, three.js viewer with dimensions in mm, presets,
  share links, STL and parameter-set downloads.
- **7.4 Multi-model build and gallery:** ([#32](https://github.com/mahe-fi/hex-trak-designer/issues/32)) adding a model is adding a folder under `models/`.
- **7.5 Printables bundle:** ([#33](https://github.com/mahe-fi/hex-trak-designer/issues/33)) CI renders each preset to STL plus a thumbnail; uploading stays manual.
- **7.6 Hardening** ([#34](https://github.com/mahe-fi/hex-trak-designer/issues/34)) (optional): offline cache, 3MF export, render-time warning.

*Fitting the customizer plan to this repository* (these override the plan document where they differ):

- pnpm, not npm (`pnpm smoke`, `pnpm dev`), Node from `.nvmrc`, and Playwright's browsers, as everywhere else here
  (AGENTS.md).
- The designer app already sits at the repo root with its own Vite config, `e2e/` and `ci.yml`. The customizer goes in
  its own folder (`app/`, as the plan says) with its own Vite config and tests, and the existing CI is extended, not
  replaced. The Pages workflow from 6.6 builds it too. The customizer lives under `/models/`, not at the site root as
  its plan says: the root is the documentation, with the designer under `/app/` (decided 2026-11-01, 2026-11-02).
- **7.7 Tile parts in OpenSCAD** ([#35](https://github.com/mahe-fi/hex-trak-designer/issues/35)) (added 2026-11-03): the printed parts of [`tile-design.md`](tile-design.md) as
  parametric models in `models/`, one track system per preset: the base tile (magnet slots, post sockets, wire
  notches), the support post, the ramp spacers, the magnet alignment tool and the test coupon and test post. Spacers are
  made to measure from a layout: the designer exports a layout's ramp parts (shape, radius, hand, lane, heights and part
  number per spacer) as a parameter file the models read. A FreeCAD draft of these parts (October 2026) was dropped;
  its decisions are in `tile-design.md`, and its sizes are confirmed or changed here.
- *Likely first models:* the Rokuhan curve guides (Z.5), then the tile parts (7.7).

**Phase 8**: tile editor (moved from phase 4 on 2026-11-01)

- **8.1 Tile editor.** ([#36](https://github.com/mahe-fi/hex-trak-designer/issues/36)) Compose custom tiles from primitives and save them to a user catalog. It comes after phase 5 and
  after the palette work (Z.6) has reached `main`, so custom tiles can use flex track and land in the palette's tabs
  like catalog tiles.

**Phase 9**: half hexes and corners (added 2026-11-05)

Train Trax UK also sell half hexes and corner pieces, which square off a layout's edges so it can be rectangular. They
are big enough for at least the inner straights or R216 curves.

- **9.1 Shapes and sizes.** ([#37](https://github.com/mahe-fi/hex-trak-designer/issues/37)) Find the exact shapes and sizes of the half hexes and corner pieces (Train Trax UK's
  product pages, or ask them), and write them down in `docs/background/` with the source.
- **9.2 The tiles in the designer.** ([#38](https://github.com/mahe-fi/hex-trak-designer/issues/38)) Place half hexes and corners at a layout's edge alongside the hex grid: their
  positions and turns, drawing, connections, and the parts list (the MDF pieces to buy as well as the track).
- **9.3 Research: which track fits.** ([#39](https://github.com/mahe-fi/hex-trak-designer/issues/39)) Run the track search (`src/research/`) over the new shapes to find which KATO
  pieces fit, starting with the inner straights and R216 curves, and add the tiles that fit to the catalog. Then the
  same for Rokuhan Z, if the pieces come in Z scale sizes.

---

## 7a. Tile design

What the 3D-printed tiles must provide (dimensions, wire notches for terminal unijoiners at every port, corner sockets
for level support posts, magnet joints between tiles and the tool that sets their polarity, test pieces for tuning a
printer, made-to-measure ramp spacers) is collected in [`tile-design.md`](tile-design.md). The models follow in
milestone 7.7.

## 8. Open questions and things to verify

- **Part data:** every phase 1 part number is now known. S29 comes from 20-091 and S33 from 20-092, so the compact turnout tile uses
  S29 + EP150-45 + S62 + S33 as the HEX TRAK deck shows. Pack contents are known too: the 20-222 wye has no legs (the BOM adds 2× 20-160),
  and the #4 turnouts include their S60 and R481-15.
- **Rolling stock on tight curves:** KATO's catalog says Unitrack Compact (R150 compact turnouts, R183 and tighter curves) isn't suitable for
  standard N-gauge vehicles, and that **R249 is the minimum radius for any vehicle that doesn't state its own**. HEX TRAK's standard R216 curve
  is tighter than that, and its compact turnouts use R150. The deck acknowledges this ("sharp curves will limit the locomotives and rolling stock").
  Decided in milestone 4.2 (2026-11-01): the planner shows the tightest radius, and advises checking the models below R249.
- **Module base size:** is the physical base exactly 248 mm across flats, or larger? This only affects the footprint figure.

Decided: individual pieces only (rounding up to packs in phase 4; no prices, shop links, sharing tools or image export), local storage only, PDF export in phase 1,
at most 3 parallel tracks (confirmed for every track system on 2026-11-01), no R183 (dropped for good on 2026-11-01). Colours: our own drafting sheet palette with a dark mode, in place of the slide set's (2026-11-01, [`palette.md`](palette.md)). Triple-track sections turn by using S-tracks to merge onto the inner positions.

## 9. Z scale with Rokuhan track

A study of whether the same hex system works for Z scale with Rokuhan track (2026-10-29): it does, with 25 mm lanes, in
three ways: a 275 mm hex from stock track (R195 curves); a 220 mm hex where only the curves are flex track on a printed
guide (R190.5); or a 190 mm hex with printed curves and S-tracks (R164.5), the smallest. Findings, figures, open checks and
the milestones Z.0–Z.6 are in [`rokuhan-z-scale.md`](rokuhan-z-scale.md); the piece data is in
[`background/rokuhan-track-lineup.md`](background/rokuhan-track-lineup.md).

Z.4 (2026-11-01) adds Rokuhan Z to the app as a second track system, chosen under New: option B's 220 mm hex with the
first catalog from the research, and a parts list with flex track, printed curve guides and tile joints.

The palette for large catalogs and "fits here" (Z.6, done 2026-11-01) were done as part of the Rokuhan work, where the
catalogs grow largest, but serve every track system; KATO N has them since `z-scale` was merged into `main`
(2026-11-01). Rokuhan Z uses three lanes, as KATO N does. Of the Z milestones only Z.2, the test fit on real track, is
left; it waits until the parts for it are bought.

**Z.0, the first step,** is a refactor of this app: the hex size, lane spacing, pieces, recipes and other KATO figures move
out of the tile-building and parts-list logic into a track system description, with KATO N as the only system and no
change in behaviour. It starts with the tests (Z.0.1): the suite is made system-aware and must pass against today's
code before any application code moves (Z.0.2). That opens the way to Rokuhan Z, and later to other scales such as H0 after a similar study.

**Rokuhan Z (L)** (planned 2026-11-02): option A of the study, the 275 mm hex from stock track only, as a third track
system beside Rokuhan Z, from stock track only. Milestones ZL.1–ZL.7 in [`rokuhan-z-l.md`](rokuhan-z-l.md): ZL.1–ZL.6
done 2026-11-04; the test fit, ZL.7, waits for track. Printed curves (ZL.8) were dropped.

**KATO N test-fit kit** (2026-11-04, [#40](https://github.com/mahe-fi/hex-trak-designer/issues/40)): the per-system kits of ZL.5 gained a KATO N kit, `test-fit/kato-n/`, sheets K1–K4
with the research tiles that miss the most and that HEX TRAK's deck doesn't have: the #6 turnout (2.3 mm, which the
research says to check on real track first), the compact turnout (2.0 mm) and the wide S (1.2 mm). Results come in
through the site's Test fit page and its issue form once the repository is public.
