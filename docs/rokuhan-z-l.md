# Rokuhan Z (L): the 275 mm hex from stock track

A third track system for the designer: option A of [the Z scale study](rokuhan-z-scale.md) (§3), a **275 mm hex built
from stock Rokuhan track only**. "L" for large, beside Rokuhan Z, the 220 mm hex with printed curves (option B). Both
systems stay in the app; a layout is one or the other.

**Why have it:** no printed track and no bending, every curve Rokuhan's own R195 or R220 30° pieces, so nothing below
R195. The cost is a hex 25% larger in area than HEX TRAK's and a smaller catalog: 54 tiles with three lanes, no curve on
the inside lane (it would need R170 in 30° pieces, which Rokuhan doesn't make).

Planned 2026-11-02. Decisions so far:

- **Name:** Rokuhan Z (L), id `rokuhan-z-l`.
- **Catalog:** stock track only: the 54 three-lane tiles of the option A research (ZL.3). The printed-curve tiles (588
  in the research with flex track where stock track fails) were an optional milestone, ZL.8, dropped on 2026-11-04: the
  system's point is that nothing is bent or printed for the track.
- **Lanes:** three, as KATO N and Rokuhan Z.
- **Test-fit kits:** one per system. Rokuhan Z (L) gets its own kit, and both kits are documented on the site: how to
  print, how to use them, and the files to download (ZL.5, ZL.6).
- **Levels, ramps and joints:** as Rokuhan Z ([`background/clearances-z.md`](background/clearances-z.md)): levels 50 mm
  apart, 10 mm tiles, 8 mm posts, 4% default grade limit, curve drag 3.2 ÷ R, a 12 mm train half-width; every port bare,
  with loose joiners at each joint. Same scale and track, so the same clearances.

## What the system is

From the study (§3) and the research ([`research/rokuhan/README.md`](research/rokuhan/README.md), findings for option A).
Figures in mm.

| | Rokuhan Z (L) | For comparison: Rokuhan Z |
|---|---|---|
| Hex across the flats | 275 (S220 + S55) | 220 |
| Edge (centre to corner) | 158.8 | 127.0 |
| Lanes | 3, 25 apart | 3, 25 apart |
| Snap tolerance | 1 | 1 |
| 60° curve, lane 0 | S25 + 2 × R195-30° + S25, 0.14 off | flex R190.5 |
| Outer lane curve | S25 + 2 × R220-30° + S25 | flex R215.5 |
| Inner lane curve | none | flex R165.5 |
| Lane-change curve | S25 + S25 + R195-30° + R220-30°, outwards only | flex S43.3 + R165.5 |
| S-track | 2 × R490-13° + S55, 0.47 off | 2 × R490-13° |
| Turnout to the next lane | turnout + S110 + S55; turnout + R490-13° + S55 | turnout + S110; turnout + R490-13° |
| Double crossover | DX220 + S55 per track | DX220 |
| Tightest curve | R195 | R165.5 |
| Tiles, three lanes | 54 (14 symmetric, 20 left/right pairs) + scenery | 153 + scenery |

**New pieces** the app's Rokuhan table lacks (Classic numbers, [`background/rokuhan-track-lineup.md`](background/rokuhan-track-lineup.md)):
S25 (R030, 4 per pack), S55 (R024, 2), R195-30° (R032, 6) and R220-30° (R033, 6).

## Milestones

Numbered **ZL.n**. Like every Z milestone they go through the `z-scale` branch (AGENTS.md, Git workflow): merge `main`
into `z-scale` first (done 2026-11-04, a fast-forward), branch each milestone from it, and merge `z-scale` into `main` when the system is
ready to ship, at the owner's request.

- **ZL.1 Shared Rokuhan data (refactor).** Rokuhan Z's pieces, packs, joints, sizes and track look move to a shared
  Rokuhan module that both systems use, so piece numbers and pack contents live in one place. Add the four new pieces and
  their packs. No change in behaviour: every existing test passes unchanged.
  ✔ Done 2026-11-04, in `src/systems/rokuhan/`: pieces and packs (with S25, S55, R195-30° and R220-30°), and the sizes,
  track look, joints and vendor in `track.ts`. Rokuhan Z's recipes stay its own, since its straight differs.
- **ZL.2 Test figures first.** Rokuhan Z (L)'s reference figures in `src/testing/systems.ts`, written from the study, not
  from the app: hex 275, edge 158.77 (275 ÷ √3), lanes 25, offsets −1 to +1, snap 1 mm, 22 mm between tracks, clearance
  half-width 12, posts 8, levels 50, tiles 10, grade 4%, curve drag 3.2, safe radius 195. Added to `TEST_SYSTEMS`, so every
  rule that holds for any system runs for it. Written before the system code, and committed with ZL.3's first
  commit, so every commit passes the tests.
  ✔ Done 2026-11-04, with ZL.3.
- **ZL.3 The system and its stock catalog.** `src/systems/rokuhanZL/`:
  - *Grid and sizes* as above.
  - *Primitives* for option A, each built from stock pieces: straight (S220 + S55), 60° curve (S25 + 2 × R…-30° + S25,
    lane 0 and the outer lane only), the stock lane-change curve (outwards only), S-track, turnout to the next lane, and
    the double crossover. Kinds Rokuhan Z has are reused where the geometry allows; the rest are new, with their palette
    features (tab, track count).
  - *Catalog:* the 54 three-lane tiles of the research (ZA001–ZA054), generated once from the research data and kept by
    hand, with ids that name their research row and a test checking each against it (as Z.6 did), plus a scenery tile.
    Names follow the other catalogs ("Curve R195", "Double curve R195 + R220"…).
  - *Build options:* the straight as S220 + S55 (default; the S220 has the power feed point), 5 × S55, or 2 × S110 + S55.
  - *Ramp spacers:* straight 275, curve (with its S25 lead-ins), the stock lane-change curve, S-track; check spacer
    shapes and names cover a curve that isn't a pure arc.
  - *Tests,* with expected values from the study's hand calculations: the curve's 0.14 mm and the S-track's 0.47 mm fits,
    the pieces of the straight, curve, S-track and turnout tiles, no curve tighter than R195, every track clear of the posts
    (more than 20 mm from a post centre), and a parts list for a small layout counted by hand (pieces, packs, joints).
  - *In the app:* **New** offers it ("Rokuhan Z (L) · 275 mm hex"); the toolbar shows it; the palette has no Flex track
    switch (no flex tiles); the parts list counts tile joints as Rokuhan Z does. An e2e test starts a layout, places a
    curve and checks the parts list.
  ✔ Done 2026-11-04, in `src/systems/rokuhanZL/`. The six primitive kinds are Rokuhan Z's, with the same ports (shared
  in `src/systems/rokuhan/primitives.ts`), built from stock: the S55 goes before the turnout, after the S-track's curves
  and on both tracks after the DX220. Tile ids follow Rokuhan Z's where a tile has the same ports there (`curve-r195` for
  its `curve-r190`); the catalog test names each tile's research row and checks its ports and pieces against it. The
  shared test of the straight tile now adds up its pieces (S220 + S55) instead of expecting one piece.
- **ZL.4 Tile design.** A Rokuhan Z (L) section in [`tile-design.md`](tile-design.md): the 275 mm tile (edge 158.8,
  10 thick), wire notches, 40 mm posts and sockets, ramp spacers, and the S220's feed point. No printed track parts.
  ✔ Done 2026-11-04. The magnets keep HEX TRAK's ±55 from the edge midpoint: the longer edge leaves them clear of the
  sockets and notches. The spacer table gives each shape's length along the track, checked against the app's tiles.
- **ZL.5 A test-fit kit per system.** Today's kit in [`test-fit/`](../test-fit/README.md) holds the study's three
  options together. It becomes one kit per system, each generated by `scripts/test-fit.mjs` into its own folder:
  - *Rokuhan Z (L)* (`test-fit/rokuhan-z-l/`): full-size sheets for every stock tile shape of the catalog: straight
    (S220 + S55), turnout's straight and diverging routes, S-track, double curve R195 / R220, the stock lane-change curve,
    and the double crossover with its S55s. Sheets A3, and A4 in overlapping halves, with the 100 mm check bar, and its
    own results table. No guides to print.
  - *Rokuhan Z* (`test-fit/rokuhan-z/`): today's B sheets and the curve guides the catalog uses (R165.5, R190.5,
    R215.5, and the lane-change guide in both hands), from the OpenSCAD presets so the kit and the tiles' guides match.
  - *Option C's sheets and the R164.5 guide* are dropped from the kits (option C wasn't chosen; they stay in the
    history).
  - Each kit's figures come from the system's own data in the app (pieces and assemblies), not a copy, so a kit follows
    its catalog; a test checks each sheet's track ends land on their ports.
  - The study's §9 and Z.2 point to the kits; the results go in each kit's table and then in the study.
  ✔ Done 2026-11-04. Each sheet is one catalog tile (sheets L1–L4 for Rokuhan Z (L), B1–B3 for Rokuhan Z; not A1–A4, which read as paper sizes), laid by the
  app's own primitives, in `src/testfit/`; `scripts/test-fit.ts` (`pnpm test-fit`) replaces `test-fit.mjs`. The guides
  are meshed from the OpenSCAD model's presets and defaults (read, not run: OpenSCAD isn't a dependency), and a test
  checks the presets are exactly the guides the catalog uses.
- **ZL.6 Documentation.**
  - A Rokuhan Z (L) page on the site (figures and tile catalog from the app's data, as the other system pages), and the
    system added to What HEX TRAK is, Building the tiles (a column in the table) and Using the designer (New).
  - A **Test fit** page for both Rokuhan systems: what the kit checks and why; the files, downloadable from the site
    (sheets as PDF, guides as STL, with sizes); how to print them (100% / actual size, check the 100 mm bar, taping A4
    halves; guides flat side down without supports, the channel width and how to change it); how to use them (laying
    the pieces from the port tick, measuring how far the far end is off, bending flex track in a guide, what else to
    try); and the results table to fill in. The site build copies the kit files into the site, so the links never point
    at a stale copy.
  - e2e tests open the Rokuhan Z (L) catalog and fetch each kit file the Test fit page links to. Optionally an example
    layout, checked by the example test.
  - Added 2026-11-04: a **Want to help?** page (test fits first, then problems, built tiles, code) and a **Test fit
    report** issue form (`.github/ISSUE_TEMPLATE/test_fit.yml`), so results from others come in once the repository is
    public; they are checked and written into the kit's results table, and a tile that misses is rebuilt or dropped.
  ✔ Done 2026-11-04, without an example layout. The Test fit page's tables of sheets, tracks and expected misses come from
  `src/testfit/`, its file list and sizes from `test-fit/`; the site build copies the kit files into `test-fit/` in the
  site. Rokuhan Z (L)'s sheets are L1–L4.
- **ZL.7 Test fit (owner).** ([#42](https://github.com/mahe-fi/hex-trak-designer/issues/42)) The Rokuhan Z (L) kit with real track, on its printed sheets. Results recorded in the kit's
  table, the study's §9 and here. Shared open questions with Rokuhan Z: the double crossover's spacing, the joint rule,
  track height.
  *Waiting (2026-11-04)* until the owner has track, as Rokuhan Z's Z.2; results from others can come in through the
  site's Test fit page once the repository is public. Until then the app keeps the published figures.
- ~~**ZL.8 Printed curves.**~~ Dropped 2026-11-04. It would have added tiles from the research with printed curves
  (inside-lane curves, inward lane changes, turnout branches to a 60° edge, the 90° crossing), against the system's
  point of stock track only. The research stays in `docs/research/rokuhan/` (option A with printed curves).

## Open questions

- The stock lane-change curve (two different radii) on a ramp: its effective grade takes the tighter R195; check the
  spacer is described right.
- Whether the curved turnout (R220 / R195, 30°) fits a double-curve tile: its inner route isn't published (study §3).
- Ramp lengths: at 4%, one level (50 mm) takes 1250 mm of track, about 5 straight tiles.
