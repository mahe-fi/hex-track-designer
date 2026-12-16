# Hex Track Designer: how it works

A browser app for designing Hex Track layouts, model railways of hexagonal track tiles: drag tiles from a palette onto a
hex grid, rotate and mirror them, and get a live parts list of the track pieces and printed parts to buy or make. This
page describes the app as it is: its
scope, the geometry it rests on, the domain model, the user interface and the code. Levels and ramps have their own
page, [`multi-level.md`](multi-level.md); the printed tiles [`tile-design.md`](tile-design.md); the Z Hex Track systems
[`z-hex-track.md`](z-hex-track.md); T Hex Track 180 [`t-hex-track.md`](t-hex-track.md); the site and its deployment [`site.md`](site.md). Work still to do is in the GitHub
issues.

Source: the Hex TRAK deck, Terry Moore's *Hex-TRAK Introduction* ("HEX TRAK Expanded", 28 slides, scanned, no text
layer), published by NTRAK as
[HEX-TRAK_240903_095724.pdf](https://ntrak.org/resources/Documents/HEX-TRAK_240903_095724.pdf). Slide numbers in the
code and tests refer to it. All outside sources are listed in [`background/README.md`](background/README.md).

## 1. Scope

| Topic | What the app does |
|---|---|
| Editing | Place, move, copy, rotate, mirror and delete tiles and connected groups; undo and redo; layout names |
| Levels | Two levels, joined by ramps (see [`multi-level.md`](multi-level.md)) |
| Systems | Four hex systems, each with its track system: Hex TRAK (N scale, 248 mm hex) with KATO Unitrack; Z Hex Track 220 (Z scale, 220 mm hex, flex-track curves) and Z Hex Track 275 (Z scale, 275 mm hex, stock track only) with Rokuhan; T Hex Track 180 (T gauge, 180 mm hex, stock track) with Eishindo |
| Parts list | Pieces rounded up to the maker's packs, with the spares they leave; ramp parts; support posts; printed parts and tile joints where a system has them. No prices or shop links |
| Storage | Local only: autosave in the browser, and layout files to import and export. No accounts, no sharing tools |
| Export | PDF: the drawing at a standard scale and the parts list. No image export |
| Lanes | At most three parallel tracks per tile edge (port offsets −1, 0, +1), in every system |

**Three lanes:** at KATO's 33 mm spacing, two lanes either side of the middle would put a track 5.6 mm from the corner
of the 143.2 mm edge, where half the 25 mm roadbed needs 12 mm. For Z Hex Track 220 five lanes would fit, but they multiply the
tiles far beyond a catalog anyone can review; the five-lane research stays in [`research/rokuhan/`](research/rokuhan/).

**No R183 curves (Hex TRAK):** with offsets limited to −1…+1, the only 60° curve radii are R183, R216 and R249. Leaving out
R183 leaves single curves (R216, or R249 at an offset) and the double curve R249 + R216. There are no triple-track
curves: an S-track tile moves the outer track of a three-track section onto an inner lane before a curve, so
three-track sections can still turn.

**No flex track on Hex TRAK tiles:** KATO makes none, and other makers' N flex track joins Unitrack only through the
20-045 S62J conversion piece, one at each end. With those, no 60° curve fits the 248 mm hex at R216 or wider; without
them, a flex curve reaches only the ports the stock R216 and R249 curves already reach. Worked out in
[`research/kato-flex.md`](research/kato-flex.md).

**Tight curves:** KATO says R249 is the minimum radius for any vehicle that doesn't state its own, and that Unitrack
Compact (R150 compact turnouts, R183 and tighter curves) isn't for standard N vehicles. Hex TRAK's own R216 is below
that, and the deck says so ("sharp curves will limit the locomotives and rolling stock"). The app shows the layout's
tightest curve, turnouts' diverging routes and flex track included, and below the system's safe radius (KATO R249,
Rokuhan R195) the parts list advises checking the models: advice, not an error (`src/catalog/radius.ts`).

## 2. What the Hex TRAK deck establishes

**The module.** A hexagonal base. Every track crosses the hex across its flats, so the across-flats distance is
**248 mm**, the length of a KATO 20-000 straight. That makes the apothem 124 mm and the edge 143.2 mm. Tracks enter and
leave **at right angles to an edge**, at the edge's midpoint or offset from it in **33 mm steps** (KATO's double-track
spacing).

**Parts.** The deck's part numbers, checked against KATO's lineup. The full lineup, with geometry codes, pack contents
and sources, is in [`background/kato-unitrack-lineup.md`](background/kato-unitrack-lineup.md); the app's tables are in
`src/systems/katoN/`.

| Part | Geometry code | Description | Pack | Used for |
|---|---|---|---|---|
| 20-000 | S248 | Straight 248 mm | 4 | basic straight |
| 20-010 | S186 | Straight 186 mm | 4 | straight, with 62 mm |
| 20-020 | S124 | Straight 124 mm | 4 | 2× as a straight |
| 20-040 | S62 | Straight 62 mm | 4 | fills out straights and turnout assemblies |
| 20-091 | S29, S45.5 | Short track assortment | 8× S29 + 2× S45.5 | compact turnout tile (S29) |
| 20-092 | S33, S38 | Short track assortment B | 4× S33 + 4× S38 | compact turnout tile (S33) |
| 20-170 | R216-45 | Curve R216 45° | 4 | 60° curve (with 20-171) |
| 20-171 | R216-15 | Curve R216 15° | 4 | 60° curve (or 4× on its own) |
| 20-100 | R249-45 | Curve R249 45° | 4 | outer concentric curve |
| 20-101 | R249-15 | Curve R249 15° | 4 | outer concentric curve |
| 20-121 | R315-15 | Curve R315 15° | 4 | compact turnout's diverging leg |
| 20-160 | R481-15 | Curve R481 15° | 4 | S-tracks, wye legs |
| 20-240 / 20-241 | EP150-45L/R | Compact turnout L / R, R150 45°, 124 mm | 1 | compact turnout tiles (Unitrack Compact, listed only in KATO's catalog PDF) |
| 20-220 / 20-221 | EP481-15L/R | #4 turnout L / R | turnout + 2× S64, R481-15, S60L, S60R | #4 turnout tiles (+ 20-040) |
| 20-222 | EP481-15Y | #2 wye turnout | turnout only | wye tile (+ 2× 20-160, not included) |
| 20-230 / 20-231 | SX248L/R | Double-track single crossover L / R, 248 mm | 1 | crossover tiles (not 20-210 WX310, which is 310 mm) |

**Rules in the deck.**
- Any set of Unitrack pieces that adds up to 248 mm can make a module, so there are far more modules than the ones drawn
  ("many (NOT all!!)"). The app's catalog comes from a search of the lineup ([`research/README.md`](research/README.md)).
- A module can sit in any of 6 rotations. Some modules have a mirrored **left/right companion**, a physically different
  module with different parts.
- 90° corners are impossible. The tightest radius is R150, inside the compact turnouts.
- An R183 curve can't be built as a self-contained 60° module from uncut track.
- A layout can run 1, 2 or 3 main lines (single main, T-TRAK style, NTRAK style).

**Geometry checks** (the drawing and the connection check rely on them; the tests repeat them):

| Claim | Check |
|---|---|
| A 60° curve joins two edges with one edge between them, midpoint to midpoint | chord = 214.8 mm, and for a 60° arc chord = R, so **R216 fits** |
| Concentric curves at ±33 mm offset are R249 and R183 | 216 ± 33 |
| Compact turnout diverging leg: S29 → R150·45° → R315·15° ends at the 60° edge midpoint | lands at (61.1, 109.2) against (62.0, 107.4), within about 2 mm |
| S-track = 2× R481·15° | sideways shift 32.8 mm (≈ 33), length 249 mm |
| Compact turnout straight route = S29 + turnout + S62 + S33 = 248 | turnout straight leg 124 mm (confirmed by the [KATO Unitrack system chart](https://www.unitrack-kato.com/_files/ugd/241d2f_061a8baf9ab84b3d8d67f16bb8e33826.pdf): EP150-45, 45°, 124 mm) |

So tile geometry is **generated from a few primitives** instead of drawn by hand.

## 3. Domain model

### Coordinates

- Hexes are **pointy-top** (as in the deck: rows of hexes meeting on vertical edges, straights running horizontally).
- **Axial coordinates** `(q, r)`. Edge `e ∈ 0..5`: edge 0 faces east, and edges count **clockwise on screen** in 60°
  steps (0 E, 1 SE, 2 SW, 3 W, 4 NW, 5 NE). Geometry is in mm, with y pointing down.
- The neighbour across edge `e` is `(q, r) + DIR[e]`; its matching edge is `(e + 3) % 6`.

### Hex systems, track systems and layout systems

**Hex Track** is the app's general name for model railways of hexagonal track tiles. The app is inspired by and
expands the original Hex TRAK, and keeps a little apart from that name, which stays Hex TRAK's own: only the N scale
system is called Hex TRAK. A **hex system** is a module standard: one hex size in one scale (Hex TRAK, Z Hex Track 220,
Z Hex Track 275, T Hex Track 180). A **track system** is a maker's sectional track (KATO Unitrack, Rokuhan, Eishindo). A layout is built with a
**layout system** (`LayoutSystem`, `src/systems/types.ts`): one hex system with one track system laid on it, named for
the user as both ("Z Hex Track 220 · Rokuhan", `systemName`). It holds everything that differs between them: the
grid (hex size, lane spacing, lane limit, snap tolerance), the pieces and packs, the primitive kinds and how pieces
build them, the physical sizes (level spacing, tile thickness, posts, clearance, curve drag, default grade limit, safe
radius), the build options, the vendor's wording, the track's look, the tile joints, and the tile catalog. Shared code
takes the system as a parameter; nothing outside `src/systems/` holds a system's figures. A layout records its system
(`LayoutDoc.systemId`), and the editor works with `systemOf(doc)`.

### Ports

A **port** is where a track crosses a tile edge: `{ edge: 0..5, offset: -1..1 }`. The offset counts lane spacings
(KATO: 33 mm) from the edge midpoint, positive clockwise along the edge. Two tiles connect when port `(e, o)` on one meets
port `(e+3, −o)` on the neighbour; the sign flips because the neighbour sees the edge from the other side.

### Primitives

A primitive is one piece of trackwork inside a tile, in the tile's own frame (before rotation):
`{ kind, dir?, hand?, offset? }`. Each system defines its kinds and the pieces that build them; Hex TRAK's are straight,
curve60, sTrack, wideS, compactTurnout, turnout4, turnout6, crossover, wye and wyeLadder. Each kind gives:

- the ports it connects, and which pairs are routes (a turnout has 3 ports and 2 routes);
- its path, in mm in the tile frame, built from exact lines and arcs;
- its pieces, choosing between alternative recipes where the parts list offers them (§5);
- its palette feature (straight, curve, lane change, turnout, crossing) and, for ramps, its spacer shape.

### Tiles

```ts
interface TileType { id: string; name: string; primitives: { prim: Primitive; rotation: 0..5 }[];
                     companionId?: string; mirrored?: boolean; label?: string }
interface PlacedTile { id: string; typeId: string; q: number; r: number; rotation: 0..5; level: number }
interface LayoutDoc { systemId; name; tiles: PlacedTile[]; ramps; bomPrefs; gradeLimit; trackFilter; flexTrack }
```

A tile's ports, paths and parts all come from its primitives, so:
- **rotation** adds `rotation` to every edge index, with no extra data;
- **mirroring** swaps L and R and negates offsets, so companions are generated (`mirrorOf` in `tiles.json`), not drawn;
- mixed modules (a straight at offset +1 plus a curve between other edges) are several primitives on one tile.

Each system's catalog is `src/systems/<system>/tiles.json`: adding a tile is adding data. Hex TRAK has 68 tiles, a
trackless scenery tile included; the catalog loader rejects a tile with more than three lanes or an unknown primitive.

## 4. Catalog

Hex TRAK's catalog follows the deck's slides (2, 3, 6–8, 11–13, 19–25) and the research that searched the lineup for
every tile that fits ([`research/README.md`](research/README.md)): straights on any lane, double and triple; curves R216,
R249 and the double curve; compact, #4 and #6 turnouts, alone and with parallel or crossing track; S-tracks and the wide
S; crossovers; the wye, and the deck's wye + 2× #4 ladder (slide 12), which the search doesn't cover; mixed tiles; and a
scenery tile. Every tile but the ladder matches a research tile exactly, and a test checks it. Rokuhan's catalogs are in
[`z-hex-track.md`](z-hex-track.md).

T Hex Track 180's catalog is the stock-track research tiles for Eishindo track on a 180 mm hex
([`research/eishindo/`](research/eishindo/README.md)), generated once from the research data and checked tile by tile
against it: all 264 tiles and a scenery tile. Ids are the research's (t009 for T009), except the two plain straights,
`straight` and `straight-offset`. The crossings' second leg is a route that starts with a shift to its near end, turned
by the crossing angle (`TrackChain.crossing` lays it and builds on from both its ends). More in
[`t-hex-track.md`](t-hex-track.md).

## 5. Parts list

Layout tiles → primitives → pieces → added up by piece → rounded up to packs.

- **Recipes with alternatives.** Some primitives can be built more than one way. A build option per recipe picks one,
  set in the parts panel and saved with the layout (`bomPrefs`). Hex TRAK: the 248 mm straight as `20-000`, `2× 20-020`,
  `20-010 + 20-040` or `4× 20-040`; the R216 and R249 45° part as one 45° piece or three 15° pieces.
- **Packs:** each piece's pack is part of its layout system (Hex TRAK's in `src/systems/katoN/packs.ts`). The list starts
  with the packs to buy and the spare pieces they leave, then the pieces used. A pack is bought for the piece it's sold
  for first, so track that comes with another pack (the S64s and S60s in #4 turnout packs) isn't bought twice.
- **More than track:** ramp base tiles and spacers (tile by tile, see [`multi-level.md`](multi-level.md) §4), support
  posts under raised tiles, the tile joints and their loose joiners (Rokuhan), flex track and printed curve guides
  (Z Hex Track 220), and the tightest curve.
- **Ready-made modules instead of printed tiles** (Hex TRAK: Train Trax UK's MDF modules, `src/bom/modules.ts`, the
  system's `modules`). The modules are as thick as the printed tiles, so the layout is the same either way and the
  modules are only an alternative in the list, not a setting. Every level 0 tile is a Standard Module (packs of 3),
  unless a raised tile stands over it; every raised tile is a Double-Height Module, whose lower deck takes the place of
  the tile under it; every ramp tile is a Standard Module with the printed spacers on it (no MDF ramp is sold). Raised
  tiles with a single centre straight or R216 curve could be Embankment Modules instead, and the list says how many.
  Nothing checks the track under a Double-Height Module against its corner supports.
- **Output:** the parts panel (part number, description, quantity, grouped), its copied text, and the PDF.

## 6. User interface

- **Canvas:** an SVG hex grid that pans (drag on empty space or middle mouse) and zooms (wheel). The colours are in
  [`palette.md`](palette.md).
- **Palette:** tiles in tabs by their main feature, the same for every system: **Straight · Curve · Lane change ·
  Turnout · Crossing · Scenery**, with tabs a system has no tiles for left out. A tile goes under its strongest feature
  (crossing > turnout > lane change > curve > straight), worked out from its tracks (`src/catalog/palette.ts`); KATO's
  #4, #6, compact and wye turnouts are sections of the Turnout tab. Within a tab, simplest first (fewest pieces, then
  largest radius). Each left/right pair shows once; its mirror image is one press of F away. A **track count filter**
  (all / 1 / 2 / 3+; a turnout counts as one track, a crossover as two) and, where a system has flex tiles, a **Flex
  track** switch, both saved with the layout. Flex track is drawn teal-green, on the canvas and in the thumbnails.
- **Fits here** (`src/state/fitsHere.ts`): a click on an empty hex next to open track ends on the active level (a ramp
  counts at its height at that edge) picks it, and the palette shows only the tiles that meet every such end without
  running into a neighbour with no track there, each drawn in the hand and rotation that fits. A click puts it on the
  hex; R or F turns it when more than one way fits. Show all, a click elsewhere, selecting tiles or changing level drops
  the pick.
- **Placing:** drag a tile onto the grid; it snaps to the hex under the pointer, with a ghost preview while dragging.
- **Editing:** drag placed tiles to move them (Alt-drag copies); `R` / `Shift+R` rotates ±60°, and so does the wheel over
  the selected tile or while dragging (elsewhere the wheel zooms); `F` swaps to the mirrored companion; `Del` removes.
  Undo and redo (`Ctrl+Z`, `Ctrl+Shift+Z` / `Ctrl+Y`, toolbar buttons, 200 steps) cover every change to the document,
  build options, renaming, import and New included. Restoring the autosave at startup isn't an undo step.
- **Selection:** click a tile to select it; Shift-click adds or removes one. The selection is always one connected piece:
  a tile must border it to be added, and a tile whose removal would split it can't be taken out. `Ctrl+A` extends it to
  every tile connected to it; `Escape` or a click on empty space clears it. Dragging any selected tile drags the whole
  selection; dragging empty space pans. Rotate, mirror and delete act on the whole selection. A group turns about its
  middle tile (the one nearest its centre). Mirroring makes the group's mirror image, positions included, across the
  middle tile's mirror axis, chosen so that mirroring twice gives back the original (a turnout's own axis, so a single
  turnout just swaps hands; a curve's symmetry line, so a single curve stays as it is).
- **Levels and ramps:** see [`multi-level.md`](multi-level.md).
- **Overlapping tiles:** a drop, turn or mirror may put tiles on top of other tiles on the same level, so a piece can be
  parked over the layout while room is made for it. The tile list is the drawing order: moved tiles go to the end, on
  top. A tile on a hex that an earlier tile on its level already holds is overlapping: drawn red (the tile under it
  shows through), counted in the status line, left out of the connection check, and picked up first by a click. Nothing
  extra is stored. Autosave and files keep overlaps; Export and PDF save anyway but warn. The parts list still counts
  overlapping tiles.
- **Copy and paste:** `Ctrl+C`, `Ctrl+X`, `Ctrl+V` (an in-app clipboard). A paste follows the pointer like a dragged
  tile and drops on the next click; `Escape` cancels. Copying a whole ramp copies it as a ramp.
- **Context menu:** right-click (long press on touch) on a tile: cut, copy, paste, rotate both ways, mirror, select
  connected, move up or down a level, make or remove a ramp, delete; on empty space: paste.
- **Layout name:** edited in the toolbar, stored when the field loses focus or on Enter (Escape cancels). Saved in the
  file, used as the PDF title and in file names (`kitchen-loop-2026-10-21.json`; unnamed layouts are
  `hex-track-layout-…`).
- **Connection check:** after each change, track ends are marked orange (open: no tile beyond) or red (mismatch: the
  next tile's track is missing, in another lane or at another height), with counts in the toolbar. Advice only, as open
  ends are normal for sidings.
- **Joint check** (`state/jointFit.ts`): where two tiles' track connects, the two track ends' actual positions are
  compared, each tile's track taken as placed to spread its misfit evenly over its ends (`catalog/endFit.ts`: each
  separate track moved by the centre of the smallest circle round its ends' misfits). Joints further apart than the
  system's `sizes.jointTolerance` (2 mm in every system, until test fits measure what the joiners take) get a purple
  mark with both tiles in its tooltip, a count in the status line, and a "Joints to check" note in the parts list,
  copied text and PDF. In Hex TRAK only joints with a #6 turnout reach it (up to 2.3 mm, two #6 tiles side by side);
  the worst without one is two compact turnouts at 2.0 mm, and curves meet 1.1–1.2 mm apart.
- **Status:** the tightest curve, steep ramp tiles, broken ramps, raised tiles with nothing under them, overlaps.
- **Files:** autosave to localStorage; New (which asks for the hex system), Import and Export of versioned JSON
  (`format: "hex-trak-layout"`, version 3; older versions load). Damaged or foreign files load what they can or are
  refused, with a notice saying what happened.
- **PDF:** the layout drawing (vector, at the largest standard scale from 1:5 to 1:200 that fits A4, landscape for wide
  layouts, with date, hex count, footprint, tightest curve and a scale bar), then the parts list on A4 portrait pages.
  Made in the browser with jsPDF and svg2pdf.js, loaded on first use, so the drawing stays vector and nothing is sent
  to a server. Titled with the layout name ("Hex TRAK layout" when it has none).
- **About** (the ? button): the credit, trademarks, privacy, licences and the third-party notices.

## 7. Architecture

A client-only single-page app with no backend.

| Concern | Choice | Why |
|---|---|---|
| Build | Vite + TypeScript, **pnpm**, Node major version in `.nvmrc` | fast, no setup |
| UI | React 19 | widely used |
| Rendering | SVG | layouts have hundreds of tiles at most; SVG gives exact arcs, hit-testing, crisp zoom and easy export |
| State | Zustand (no immer) | small; every document change goes through one `commit()`, which records the undo step |
| Tests | Vitest; Playwright browser tests in Firefox, Chromium and WebKit (`e2e/`) | the logic is pure functions; the UI is checked in real browsers |
| PDF | jsPDF + svg2pdf.js, loaded on first use | vector PDF in the browser |
| Documentation pages | VitePress 2 (`site/`) | see [`site.md`](site.md) |

```
src/
  systems/   types.ts (TrackSystem), index.ts (every system, by id),
             katoN/ (Hex TRAK: grid, pieces, packs, primitives, recipes, tiles.json),
             rokuhan/ (what the Rokuhan systems share: pieces, packs, sizes, track look, tile joints, primitive kinds),
             rokuhanZ/ (Z Hex Track 220, 220 mm hex: grid, primitives, recipes, flex-track curves on named guides, tiles.json),
             rokuhanZL/ (Z Hex Track 275, 275 mm hex from stock track: grid, primitives, recipes, tiles.json),
             eishindo/ (Eishindo's T gauge track: pieces, packs, sizes, track look),
             eishindoT/ (T Hex Track 180, 180 mm hex from stock track: grid, primitives, recipes, tiles.json)
  geometry/  grid.ts (a system's hex size, lane spacing, lane limit, snap tolerance), hex.ts (axial coordinates, pixel
             <-> hex, rotation about a hex, bounds), pose.ts (poses, line/arc/shift segments), ports.ts (edge + lane
             offset), track.ts (turtle builder from a piece table, sampling), primitives.ts (placements, mirroring, start
             pose, matching ends to ports), svg.ts (path data), supports.ts (level support posts in the tile corners),
             circle.ts (smallest circle round a set of points)
  catalog/   pieces.ts, packs.ts (types and lookups), tiles.ts (checking a catalog, rotations, mirror images, tracks
             and junctions through a tile), palette.ts (tabs, filters, order), radius.ts (tightest curve), endFit.ts
             (track ends against their ports, placed evenly)
  bom/       recipes.ts, aggregate.ts (parts list, plain text), packs.ts (packs and spares), rampParts.ts (ramp base
             tiles and spacers), levelSupports.ts (posts), joints.ts (tile joints and their loose joiners), modules.ts
             (ready-made modules instead of printed tiles)
  state/     layout.ts (placed tiles, levels, overlap, drawing order), document.ts (LayoutDoc, readDoc),
             editorStore.ts (Zustand store: doc via commit(), undo history, selection, drag, view, notices),
             history.ts, selection.ts (connected selection, group rotate/mirror/delete), drag.ts, ramps.ts (ramp checks,
             heights, grades, conflicts), contextMenu.ts, view.ts (pan/zoom), wheel.ts, shortcuts.ts,
             connections.ts (open and mismatched track ends), jointFit.ts (joints further off than the tolerance),
             persistence.ts (file format, autosave, import), fitsHere.ts
  export/    drawing.ts (print SVG, layout bounds), pages.ts (scale, page plan, parts rows), pdf.ts (jsPDF glue)
  research/  tile searches: kato/ (behind docs/research, `pnpm research`), rokuhan/ (behind docs/research/rokuhan,
             `pnpm research:rokuhan`), eishindo/ (behind docs/research/eishindo, `pnpm research:eishindo`), shared/;
             tested by `pnpm test:research`
  site/      catalog.ts (each system's figures and tile catalog for the documentation pages)
  testing/   reference figures per layout system (systems.ts), the app's systems for them (appSystems.ts), and a
             made-up test system (madeUpSystem.ts)
  testfit/   the test-fit kits: sheets.ts (each kit's sheets, tiles laid by the system's primitives), drawing.ts,
             guides.ts (bending guides meshed from the OpenSCAD presets)
  ui/        Canvas, HexTile, RampMarks, Palette, BomPanel, Toolbar, NewLayoutMenu, LayoutName, ContextMenu,
             DragPreview, Notice, About, download.ts
scripts/     research.ts, research-rokuhan.ts, test-fit.ts (`pnpm test-fit`), rokuhan-figures.mjs,
             palette-screenshots.mjs, site-screenshots.mjs, thirdPartyNotices.ts, previewSetup.mts
e2e/         Playwright browser tests (*.e2e.ts) and helpers
models/      OpenSCAD models for printed parts (CC BY-NC-SA 4.0): curve-guide/ (Z Hex Track 220's bending guides)
site/        the documentation pages (VitePress)
test-fit/    the test-fit kits: sheets and guides to print, per hex system
```

Everything outside `ui/` (and `export/pdf.ts`) is plain TypeScript with no React or DOM dependency, with unit tests next
to it (`*.test.ts`), the geometry checks of §2 included.

## 8. Security and privacy

The app runs entirely in the browser: no server, no analytics, no cookies, no outside connections; layouts stay in the
browser's storage.

- **Layout files and the autosave are untrusted input.** `readDoc` checks every field and caps sizes: at most 5,000
  tiles and ramps, hex coordinates within ±1,000, ids of at most 100 characters, values quoted in notes cut to 40
  characters, at most 20 notes; its work grows in step with the file. Files over 5 MB are refused before they are read.
  Tests with hostile files are in `document.test.ts` and `persistence.test.ts`.
- **No `dangerouslySetInnerHTML`, `innerHTML`, `eval` or `new Function`.** Layout names and other texts are shown as
  text; the PDF drawing escapes the labels it puts in its SVG.
- **Content Security Policy:** a `<meta>` tag in the built app (`vite.config.ts`; GitHub Pages can't send headers):
  scripts, styles, fonts and connections from the site only, images also from `data:` and `blob:`, no plugins. The dev
  server leaves it out, as hot reloading needs inline scripts. `pnpm test:e2e:built` runs the browser tests against the
  built site, and every browser test fails on anything the policy blocks. The documentation pages aren't covered:
  VitePress puts inline scripts in every page, and they show only our own text.
- **Dependencies and build:** `pnpm audit` in CI; the lockfile installed frozen; only esbuild may run install scripts;
  new versions wait 3 days (AGENTS.md); GitHub Actions pinned to commit hashes, each workflow `contents: read` unless it
  needs more; CodeQL (`.github/workflows/codeql.yml`), with its alerts in the Security tab. Dependabot
  (`.github/dependabot.yml`) proposes updates weekly for npm packages and for the pinned actions: npm minor and patch
  updates in one pull request and each major in its own, all action updates in one. The Playwright image the WebKit tests run in
  takes its version from `package.json`, so it moves with the npm update of Playwright.
- **Repository settings:** secret scanning with push protection, Dependabot alerts and security updates, private
  vulnerability reporting (`SECURITY.md`), approval before workflows from outside contributors' forks run, the default
  `GITHUB_TOKEN` read-only, and rulesets on `main`, `z-scale` and `t-gauge` (`.github/rulesets/`): changes only through
  pull requests, merge commits only, CI must pass, no force-push or deletion.
- **Licences of bundled code:** a Vite plugin (`scripts/thirdPartyNotices.ts`) collects the packages the bundle really
  contains, fails the build on a licence outside its allowlist (MIT, ISC, BSD-2/3-Clause, Apache-2.0, 0BSD, Zlib; SPDX
  `OR` needs one allowed, `AND` all), and writes `third-party-notices.txt` beside the app, linked from the About dialog.
  The documentation pages get their own, linked from the footer. What a bundle carries that isn't a module can't be
  traced, so it is listed by hand in `site/.vitepress/config.ts`, with its licence text in `scripts/notices/`: VitePress's
  Inter font (SIL Open Font License 1.1) and Lucide icons (ISC). A font file that no such entry covers fails the build.
  Packages whose licence texts differ only in their copyright lines (most of the MIT ones) share one entry: each named
  with its own copyright lines, then the text once.
- **Reporting:** [`SECURITY.md`](../SECURITY.md).
