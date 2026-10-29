# Z scale hex modules from Rokuhan track: feasibility and plan

**Question.** HEX TRAK builds hexagonal modules from KATO Unitrack (N scale). Can a similar hex module system be built for
Z scale (1:220) from Rokuhan track, the Z-scale sectional system closest to Unitrack?

**Answer: yes.** A hex measuring **275 mm across the flats**, with lanes **25 mm** apart (Rokuhan's double-track spacing),
takes straights, 60° curves, S-tracks, turnouts and the double crossover from stock Rokuhan pieces, with every track end
within **0.5 mm** of its port. No piece needs cutting. The standard curve is **R195**, Rokuhan's own standard radius. The
hex has to be larger than HEX TRAK's 248 mm, though Z is the smaller scale, because Rokuhan makes no curve that turns 60°
at a radius small enough for a smaller hex.

Piece data: [`background/rokuhan-track-lineup.md`](background/rokuhan-track-lineup.md) (from rokuhan.com, 2026-10-29).
Written 2026-10-29 on branch `rokuhan-z-scale`. Nothing in the app has changed yet; §6 is the proposed plan.
An alternative with octagon and square tiles (8 directions) is studied in [`rokuhan-octagon-tiling.md`](rokuhan-octagon-tiling.md).

---

## 1. The geometry a hex needs

HEX TRAK's rules (see [`PLAN.md`](PLAN.md) §1): tracks cross edges at right angles, at the edge midpoint or at lane
offsets from it; a straight runs across the flats; a 60° curve joins two edges with one edge between them.

For a hex with across-flats distance D and apothem a = D / 2:

- **Straight:** pieces adding up to D.
- **60° curve:** the two tracks, extended, meet at the hex centre, a from each port. A 60° arc of radius R has tangent
  length R · tan 30° = R / √3, so it needs a straight of **T = a − R / √3** at each end. With T = 0 the arc is pure and
  R = a · √3 (HEX TRAK: 124 · √3 = 214.8 mm, hence R216). Concentric curves on other lanes use the same T with R ± 25 mm per
  lane, because their tangent points lie on the same radial lines.
- **S-track (one lane over):** two opposite arcs plus straights adding up to D, shifting the track sideways 25 mm.
- **Turnout:** the straight route is a sum of straights equal to D; the diverging route ends on another port.

## 2. What Rokuhan offers

- **Lane spacing 25 mm** (HEX TRAK: 33 mm), stated by Rokuhan for its turnouts and matching its concentric curve radii.
- **Straights:** 25, 55, 110, 112.8, 220, 440 mm.
- **60° curves only from 2 × 30°**, available at R195, R220, R245 and R270. Rokuhan has no 15° curves, and its smaller radii
  (R45 to R170) come in 45° pieces only, so 45° + 15° is impossible. This sets the smallest workable curve: R195.
- **S-track:** 2 × R490-13°. Hand calculation: length 2 · 490 · sin 13° = 220.46 mm, shift 2 · 490 · (1 − cos 13°) = 25.13 mm.
- **Turnout:** 110 mm long, diverging R490 at 13°. Followed by an R490-13° curve it gives 25 mm spacing, the same S as above.
- **Double crossover:** 220 mm long (spacing presumably 25 mm, to be confirmed).

## 3. Choosing the hex size

Every candidate D below is a sum of Rokuhan straights. The fit error is the distance between where the pieces end and where
the port is (HEX TRAK's limit is 3 mm; less is better, since Rokuhan joiners have little play).

| D (mm) | Straight | 60° curve | S-track and turnout diverging route | Verdict |
|---|---|---|---|---|
| 220 | S220 | R195 pure arc: **4.5 mm** off (needs R190.5) | 2 × R490-13°: 0.5 mm | curves don't fit |
| 225.6 | 2 × S112.8 | R195 pure arc: 0.4 mm | 2 × R490-13° is 220.46 long, **5.1 mm** short; no piece fills the gap | S-tracks and turnouts don't fit |
| **275** | **S220 + S55** | **R195 with S25 at each end: 0.14 mm** | **2 × R490-13° + S55: 0.5 mm** | **everything fits** |
| 325, 332.8, 385… | various | fits | fits | work, but larger with no gain |

The fits for 220, 225.6 and 275 mm were computed by laying the pieces end to end (arcs and lines in mm) and measuring the
end against the port; a sweep over every buildable D from 200 to 400 mm found no smaller size than 275 mm where all
three fit within 1 mm.

**Hand calculation for the 275 mm curve:** a = 137.5 mm; R195 / √3 = 112.58 mm; T = 137.5 − 112.58 = 24.92 mm, so an S25
at each end is 0.08 mm too long per side. The R220 curve on the next lane out takes the same S25 straights.

275 mm is also 5 × 55 mm and 2.5 × 110 mm, so it sits on Rokuhan's own 55 mm grid.

**The 275 mm hex:** apothem 137.5 mm, edge 158.8 mm, 317.5 mm across the corners, area 0.0655 m² (HEX TRAK: 0.0533 m², so
23% more per hex).

## 4. Tiles this size allows

All with stock pieces, ends within 0.5 mm unless noted.

| Tile | Pieces (per track) | Fit |
|---|---|---|
| Straight | S220 + S55 (or 5 × S55, or 2 × S110 + S55) | exact |
| Power feed | S220 (has a feed point) + S55 | exact |
| 60° curve | S25 + 2 × R195-30° + S25 | 0.14 mm |
| Double curve | as above, plus S25 + 2 × R220-30° + S25 on the outer lane | 0.14 mm |
| S-track, one lane | 2 × R490-13° + S55 | 0.5 mm |
| Turnout L / R, to the next lane | straight: turnout + S110 + S55; diverging: turnout + R490-13° + S55 | 0.5 mm |
| Double crossover | R078/R082 (220 mm) + S55 | to confirm: spacing not published |
| Curved turnout in a double curve | S25 + curved turnout (R220 / R195, 30°) + R195-30° cut curve / R220-30° + S25 | to confirm: depends on where the inner route ends |

**Lanes.** The 158.8 mm edge leaves room for five lanes (offsets −2 to +2, 50 mm either side of the midpoint, plus 8 mm of
roadbed). With lanes 0, +1 and +2, a **triple curve R195 / R220 / R245** fits, which HEX TRAK can't do without R183. A lane
inside R195 (R170) is not possible, for the same reason as above: R170 comes only in 45° pieces.

**What doesn't fit, or not yet known:**

- **No turnout to a 60° edge.** The 110 mm turnout diverges at 13° and the next curve angles are 30° and 45°, so a diverging
  route can't make up 60°. HEX TRAK's compact turnout tile has no Rokuhan equivalent. Branches to another direction go
  through a turnout to the next lane and then a curve tile, or through the curved turnout.
- **13° crossing (112.8 mm) and double slip:** Rokuhan's own scissors layout with the crossing is 330 mm long, longer than a
  hex. A search like milestone 1.4 would show whether any one-hex use exists.
- **55 mm turnout:** diverging R127, tight for many Z models (Rokuhan warns that models that can't take R127 can't use it),
  and its angle is unpublished. Left out for now.
- **Wye:** Rokuhan makes none.

## 5. Things to settle

**Check on real track before building on this:**

1. A 275 mm straight and the R195 curve tile (S25 + 2 × R195-30° + S25) laid on a printed 275 mm hex.
2. The turnout tile: does turnout + R490-13° + S55 really land on the 25 mm lane, with S110 + S55 on the straight route?
3. The double crossover's length and track spacing.
4. Where the curved turnout's inner route ends, and whether its R195-30° cut curve completes a 60° curve.
5. Which Z models run reliably through R195 and the R490 turnouts. Rokuhan's standard oval uses R195, so most should.

**Decisions for you:**

- **One app or two.** Recommended: one app with a track system setting (KATO N / Rokuhan Z) per layout, since the grid,
  editing, levels, ramps, parts list and PDF are all the same; only the pieces, sizes and tile catalog differ.
- **Lanes:** −1 to +1, as HEX TRAK, or −2 to +2, which allows triple curves.
- **Classic or PC Track** as the default in the parts list. The geometry is the same; the PC line lacks some short pieces
  (no S25, so curve tiles would need Classic S25s).
- **Levels and ramps:** Z needs less clearance than N, so the level height and grade limit change. Not yet worked out.

## 6. Proposed plan

Milestones numbered **Z.n**, separate from the HEX TRAK phases.

- **Z.1 Feasibility.** ✔ This document and the lineup file.
- **Z.2 Test fit.** Lay the pieces in §5 on a printed 275 mm hex template and record the results here.
- **Z.3 Track systems in the code.** The hex size (248 mm), lane spacing (33 mm), lane limit and snap tolerance are module
  constants today (`geometry/hex.ts`, `geometry/ports.ts`). Move them into a track system description, with KATO as the
  only system at first and all tests still passing. This is the largest change and touches most of `geometry/`, `catalog/`
  and `research/`.
- **Z.4 Rokuhan lineup and tile search.** Add the Rokuhan pieces to the research search, run it for the 275 mm hex and write
  the findings in `docs/research/`, as milestone 1.4 did for KATO. It should confirm §4 and settle the crossing and double
  slip.
- **Z.5 Rokuhan catalog and parts list.** Tiles from the search (picked by you), Rokuhan part numbers in the parts list
  (Classic or PC), a track system choice for new layouts, stored in the layout file.
- **Z.6 Z tile design.** Tile size, wire notches and level supports in [`tile-design.md`](tile-design.md) for the 275 mm hex,
  and Z level height and ramp grades.
