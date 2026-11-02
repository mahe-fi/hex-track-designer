# Rokuhan Z (L): the 275 mm hex from stock track

A third track system for the designer: option A of [the Z scale study](rokuhan-z-scale.md) (§3), a **275 mm hex built
from stock Rokuhan track only**. "L" for large, beside Rokuhan Z, the 220 mm hex with printed curves (option B). Both
systems stay in the app; a layout is one or the other.

**Why have it:** no printed track and no bending, every curve Rokuhan's own R195 or R220 30° pieces, so nothing below
R195. The cost is a hex 25% larger in area than HEX TRAK's and a smaller catalog: 54 tiles with three lanes, no curve on
the inside lane (it would need R170 in 30° pieces, which Rokuhan doesn't make).

Planned 2026-11-02. Decisions so far:

- **Name:** Rokuhan Z (L), id `rokuhan-z-l`.
- **Catalog:** stock first. The 54 three-lane tiles of the option A research come in first (ZL.3); the printed-curve
  tiles (588 in the research with flex track where stock track fails) are a later, optional milestone (ZL.7), after a
  review of which are worth having.
- **Lanes:** three, as KATO N and Rokuhan Z.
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
into `z-scale` first (it is behind), branch each milestone from it, and merge `z-scale` into `main` when the system is
ready to ship, at the owner's request.

- **ZL.1 Shared Rokuhan data (refactor).** Rokuhan Z's pieces, packs, joints, sizes and track look move to a shared
  Rokuhan module that both systems use, so piece numbers and pack contents live in one place. Add the four new pieces and
  their packs. No change in behaviour: every existing test passes unchanged.
- **ZL.2 Test figures first.** Rokuhan Z (L)'s reference figures in `src/testing/systems.ts`, written from the study, not
  from the app: hex 275, edge 158.77 (275 ÷ √3), lanes 25, offsets −1 to +1, snap 1 mm, 22 mm between tracks, clearance
  half-width 12, posts 8, levels 50, tiles 10, grade 4%, curve drag 3.2, safe radius 195. Added to `TEST_SYSTEMS`, so every
  rule that holds for any system runs for it; they fail until ZL.3 adds the system, and pass after.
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
- **ZL.4 Tile design.** A Rokuhan Z (L) section in [`tile-design.md`](tile-design.md): the 275 mm tile (edge 158.8,
  10 thick), wire notches, 40 mm posts and sockets, ramp spacers, and the S220's feed point. No printed track parts. The
  test-fit kit already has the option A sheets (A1 straight and turnout, A2 double curve).
- **ZL.5 Documentation.** A Rokuhan Z (L) page on the site (figures and tile catalog from the app's data, as the other
  system pages), and the system added to What HEX TRAK is, Building the tiles (a column in the table) and Using the
  designer (New). An e2e test opens its catalog. Optionally an example layout, checked by the example test.
- **ZL.6 Test fit (owner).** Sheets A1 and A2 of [`test-fit/`](../test-fit/README.md) with real track: the 275 mm
  straight, the turnout's routes and the R195 / R220 double curve on a printed or drawn 275 mm hex. Results recorded in the
  study's §9 and here. Shared open questions with Rokuhan Z: the double crossover's spacing, the joint rule, track height.
- **ZL.7 Printed curves (optional, later).** From the research with printed curves (588 three-lane tiles), pick the
  tiles worth adding: inside-lane curves (R213.2), the inward and two-lane lane-change curves, turnout branches to a 60°
  edge, the 90° crossing. Then: R016 flex track and guide shapes in the parts list, curve-guide presets in
  [`models/curve-guide/`](../models/curve-guide/model.scad), ramp spacers for the new shapes, and the documentation.
  The palette's Flex track switch appears by itself once the catalog has flex tiles.

## Open questions

- The stock lane-change curve (two different radii) on a ramp: its effective grade takes the tighter R195; check the
  spacer is described right.
- Whether the curved turnout (R220 / R195, 30°) fits a double-curve tile: its inner route isn't published (study §3).
- Ramp lengths: at 4%, one level (50 mm) takes 1250 mm of track, about 5 straight tiles.
