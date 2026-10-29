# Octagon + square tiles from Rokuhan Z track

**Question.** Hex tiles give 6 directions, and with Rokuhan track the hex has to be 275 mm across
(see [`rokuhan-z-scale.md`](rokuhan-z-scale.md)), because Z track has no 60° curve tighter than 2 × R195-30°. Does the
**octagon + square tiling** suit Rokuhan better? It gives 8 directions, 45° apart, and Z track does have 45° curves from R145 up.

**Answer.** It works with stock pieces, and it gives 8 directions, but it **doesn't give a smaller footprint**:

- A 45° curve fits from R145 (octagon 270.7 mm) or R170 (octagon 190.9 mm), with all ends within 1 mm.
- Each tile turns only 45°, so a 180° turn takes four octagons and two squares instead of three hexes. The two sides of an
  oval end up three octagons apart. The smallest closed loop is 764 × 764 mm with 190.9 mm octagons, against 825 × 794 mm
  for the Rokuhan hex and 744 × 716 mm for HEX TRAK.
- The full turnout lineup (110 mm turnouts, double crossover) needs octagons of 270.7 mm or more. The small 190.9 mm
  octagon only takes the 55 mm turnout, with its R127 curve.

Written 2026-10-29 on branch `rokuhan-z-scale`. Piece data: [`background/rokuhan-track-lineup.md`](background/rokuhan-track-lineup.md).

---

## 1. The tiling

Regular octagons on a square grid, with a small square in each gap, turned 45°.

- **Octagon:** across-flats D, apothem a = D / 2, edge e = D · tan 22.5° = 0.414 · D. Four edges face octagons (east,
  north, west, south), four face squares (the diagonals).
- **Square:** side e. It joins two octagons on a diagonal, which are D + e = D · √2 apart.
- **Ports:** as in HEX TRAK, tracks cross edges at right angles, at the edge midpoint or 25 mm lanes either side.
  A diagonal track crosses one octagon and then one square, so **both D and e must be lengths Rokuhan straights add up to**.

**Tiles:**

- **45° curve:** joins two edges with two edges between them. The tracks, extended, meet at the octagon centre, a from each
  port. A 45° arc of radius R has tangent length R · tan 22.5°, so it needs a straight of **T = a − R · tan 22.5°** at each
  end. Concentric curves on other lanes take the same T with R ± 25 mm per lane, as in the hex study.
- **90° curve:** joins edges one apart, T = a − R. With Rokuhan radii this only fits octagons of about 390 mm or more,
  so a 90° turn is two 45° tiles.
- **S-track and turnout:** as in the hex. 2 × R490-13° is 220.46 mm long and shifts 25.13 mm, so S-tracks and 110 mm turnout
  tiles need an octagon of at least about 221 mm. 2 × R127-26° (the 55 mm turnout's curve) is 111.35 mm long and shifts 25.7 mm.
- **No turnout to a diagonal.** Rokuhan's turnouts diverge at 13° (110 mm) or about 26° (55 mm), not 45°. A 45° branch is a
  turnout tile followed by a **junction tile**: a straight on the next lane plus a 45° curve away from it.

## 2. The sweep

Script: [`scripts/octagon-sweep.mjs`](../scripts/octagon-sweep.mjs) (`node scripts/octagon-sweep.mjs`).

- Octagon sizes D from 120 to 400 mm in 0.1 mm steps.
- Straights: Rokuhan Classic S25, S55, S110, S112.8, S220, in any combination. No adjustable or flexible track, no cutting.
- 45° curves: R145, R170, R195, R220 (45° pieces). R120 and smaller are left out as too tight, and R245/R270 come only as 30°.
- For each D: the octagon straight, the square straight, the best 45° curve (straights T rounded to a buildable length),
  the S-track and the turnout. The fit is the distance from the end of the last piece to the port, from laying the pieces
  end to end, as in the hex study.

**Hand check for the 270.7 mm octagon:** a = 135.35 mm; R145 · tan 22.5° = 145 · 0.4142 = 60.06 mm; T = 135.35 − 60.06 =
75.29 mm, built as 3 × S25, 0.29 mm short per side.

## 3. Results

Sizes where the octagon straight, the square straight and the 45° curve all fit within 1 mm, with what else fits
(fit errors in brackets; "—" means it doesn't fit within 3 mm):

| Octagon D | Square | Octagon straight | Square straight | 45° curve | S-track | Turnout | Double crossover | 90° crossing |
|---|---|---|---|---|---|---|---|---|
| **190.9** | 79.1 | S110 + S55 + S25 (0.9) | S55 + S25 (0.9) | **R170** + S25 each end (0.06) | 2 × R127-26° + S55 + S25 (0.8) | **55 mm** (0.9) | — | — |
| 240.8 | 99.7 | S110 + S55 + 3 × S25 (0.8) | 4 × S25 (0.3) | R170 + 2 × S25 (0.03) | R127 S-track (0.9) | 55 mm (0.8) | — | — |
| **270.7** | 112.1 | S220 + 2 × S25 (0.7) | S112.8 (0.7) | **R145** + 3 × S25 (0.5) | 2 × R490-13° + 2 × S25 (0.3) | **110 mm** (0.7) | + 2 × S25 (0.7) | — |
| 272.2 | 112.7 | S110 + S112.8 + 2 × S25 (0.6) | S112.8 (0.1) | R195 + S55 (0.6) | 1.8 | 110 mm (1.8) | 2.2 | 2.8 |
| **300.8** | 124.6 | 2 × S112.8 + 3 × S25 (0.2) | 5 × S25 (0.4) | **R170** + S55 + S25 (0.03) | + S55 + S25 (0.4) | 110 mm (0.8) | + S55 + S25 (0.8) | **2 × (S112.8 + S25) + 90° crossing (0.2)** |
| 332.8 | 137.9 | S220 + S112.8 (0) | S112.8 + S25 (0.1) | R220 + 3 × S25 (0.5) | + S112.8 (0.5) | 110 mm (0.5) | + S112.8 (0) | 2.2 |

Nothing smaller than 190.9 mm fits; below that, no octagon/square pair is buildable with a 45° curve that fits.
In each size the octagon and square errors have opposite signs, so they cancel along a diagonal run: for 270.7 mm,
S220 + 2 × S25 + S112.8 = 382.8 mm against a pitch of 270.7 + 112.1 = 382.8 mm.

**Lanes.** The edge sets how many parallel tracks fit (lane offset × 25 mm + 8 mm of roadbed within half the edge):
lanes −1 to +1 up to 272.2 mm, so three parallel tracks; −2 to +2 from 300.8 mm. Double curves fit at every size (R145 + R170 at 270.7 mm, R170 + R195 at
190.9 mm). A curve on the lane inside the base radius would be R120 (270.7 mm) or R145 (190.9 mm).

**Three sizes stand out:**

- **190.9 mm, the small one.** Octagon + square 0.036 m² (HEX TRAK hex: 0.053 m²). Curves R170, turnouts only the 55 mm
  one (R127, which Rokuhan says not all models can take, and whose angle is still to be confirmed).
- **270.7 mm, the full lineup.** Octagon + square 0.073 m². Curves R145 (tight: Märklin's minimum), the 110 mm turnout
  (R490), S-tracks and the double crossover.
- **300.8 mm, with a crossing.** Octagon + square 0.091 m². Curves R170, everything at 270.7 mm, plus the 90° crossing,
  so a figure-of-eight is possible. Large.

## 4. Pictures

Generated by [`scripts/octagon-figures.mjs`](../scripts/octagon-figures.mjs), which lays the same pieces end to end and
marks any track end that misses its neighbour by more than 3 mm (none do). Regenerate with
`LD_LIBRARY_PATH=$HOME/.local/lib/libasound/root/usr/lib/x86_64-linux-gnu node scripts/octagon-figures.mjs`
(Playwright's Firefox renders the PNGs; see AGENTS.md).

**Tiles at 270.7 mm.** The double crossover is drawn as straight lines between the tracks, because the piece's inner
geometry isn't published.

![Tiles at 270.7 mm](octagon-tiling/tiles-271.png)

**Tiles at 190.9 mm.**

![Tiles at 190.9 mm](octagon-tiling/tiles-191.png)

**An oval with a passing loop and a 45° branch** (270.7 mm, 1895 × 1354 mm). The branch is a turnout tile followed by a
junction tile; the siding ends in a buffer (black dot). Gaps between octagons that carry no track are left empty here;
a real layout would fill them with plain squares.

![Oval with passing loop and branch, 270.7 mm](octagon-tiling/layout-oval-branch.png)

**The same oval at 190.9 mm** (1336 × 955 mm), with 55 mm turnouts.

![Oval with passing loop and branch, 190.9 mm](octagon-tiling/layout-oval-branch-191.png)

**A loop using all eight directions** (270.7 mm): every corner is two 45° curves with a diagonal straight between them.

![Loop in eight directions](octagon-tiling/layout-eight-directions.png)

**Smallest closed loops at the same scale.** The octagon loops are wider because each tile turns only 45°.

![Smallest loops compared](octagon-tiling/smallest-loops.png)

| Tiling | Smallest loop (tiles) | Oval sides apart (centre to centre) | Per extra straight |
|---|---|---|---|
| HEX TRAK, KATO N, hex 248 mm | 744 × 716 mm | 430 mm | + 248 mm |
| Rokuhan, hex 275 mm | 825 × 794 mm | 476 mm | + 275 mm |
| Rokuhan, octagon 190.9 mm | 764 × 764 mm | 573 mm | + 191 mm |
| Rokuhan, octagon 270.7 mm | 1083 × 1083 mm | 812 mm | + 271 mm |

## 5. Comparison with the hex

| | Hex 275 mm | Octagon 190.9 mm | Octagon 270.7 mm |
|---|---|---|---|
| Directions | 6 | 8 | 8 |
| Tile shapes | 1 | 2 | 2 |
| Standard curve | R195 | R170 | R145 |
| Turnouts | 110 mm (R490) | 55 mm only (R127) | 110 mm (R490) |
| Double crossover | yes | no | yes |
| Smallest loop | 825 × 794 mm | 764 × 764 mm | 1083 × 1083 mm |
| Planner changes | track system only | new grid code as well | new grid code as well |

**Conclusion.** No tiling made from stock Rokuhan pieces beats HEX TRAK's footprint. The octagon + square tiling buys eight
directions and freer layouts; the 190.9 mm size keeps loops about as small as the Rokuhan hex, at the cost of tighter curves
and only the 55 mm turnout. The 270.7 mm size takes the whole lineup but makes loops much larger. If eight directions
matter more than footprint, 270.7 mm is the practical size; if footprint matters most, the 275 mm hex stays the better choice.

**To check on real track**, on top of the hex study's list: a 45° curve tile at 190.9 mm and at 270.7 mm, the 55 mm turnout's
angle and how the R127 S-track lands, and whether favoured models run through R145 or R170 and the 55 mm turnout.
