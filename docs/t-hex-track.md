# T Hex Track 180: T gauge with Eishindo track

T Hex Track 180 (`eishindo-t`) is Hex TRAK's counterpart in T gauge (1:450, 3.2 mm gauge), with Eishindo's sectional
track on a **180 mm hex**. Its lanes are **12.5 mm** apart, three per edge as in Hex TRAK. Every tile is built from
Eishindo's stock pieces: no track is bent or printed.

| | T Hex Track 180 |
|---|---|
| Hex across the flats | 180 mm (S120 + S60) |
| Edge (centre to corner) | 103.9 mm |
| 60° curve, lane 0 | 2 × R157.5-30°, 1.62 mm off |
| Inner lane curve | 2 × R145-30°, 1.62 mm off |
| Outer lane curve | R132.5-30° + S30 + R145-30°, 1.71 mm off; not concentric with the others |
| Lane-change curve | R145-15° + R157.5-15° + R120-30° + S30, 0.58 mm off |
| S-curve | one lane over: S30 + S-curve + S60; two: 2 × S-curve; both exact |
| Turnout to the next lane | S60 + S30 + turnout, or the turnout with S60 + S30 or an S-curve on each route; exact |
| Crossings | 30° and 90°, set at 15° to the hex with R120-15° lead-ins, 1.30 mm off; the lane swap over the 30° crossing |
| Tightest curve | R132.5 on the curve tiles (the outer lane); R120 on lane-change curves and crossings |
| Catalog | 264 tiles (38 symmetric, 113 left/right pairs) + scenery |
| Area per hex (Hex TRAK = 100%) | 0.028 m² (53%) |
| Smallest loop (Hex TRAK: 744 × 716 mm) | 540 × 520 mm |

Piece data: [`background/eishindo-track-lineup.md`](background/eishindo-track-lineup.md). The tile research is in
[`research/eishindo/`](research/eishindo/README.md). Levels and grades: [`background/clearances-t.md`](background/clearances-t.md).

## 1. Why 180 mm

The geometry rules are Hex TRAK's ([`z-hex-track.md`](z-hex-track.md) §1). With D = 180 mm and a = 90 mm:

- **Straight:** S120 + S60, exact.
- **60° curve:** a pure arc needs R = a · √3 = 155.9 mm. Eishindo's R157.5 is 1.6 mm larger, so 2 × R157.5-30° laid from
  one port misses the other by 1.62 mm (0.93 mm at each end when centred). The inner lane's R145 misses by the same: its
  radius is 12.5 mm less, and so is the distance to the corner, 12.5 · tan 30° less each way.
- **The outer lane** would need R170 for a curve concentric with the others, and Eishindo's largest is R157.5. The
  research's outer curve, R132.5-30° + S30 + R145-30°, is tighter than the inner lane's, so it can't sit beside the lane 0
  curve: there is no double curve on the outer lane, and no triple curve.
- **S-curve and turnout:** 90 mm long, one lane (12.5 mm) over, so either one plus S60 + S30 spans the hex exactly.

A 240 mm hex (S120 + S120) has the same missing R170 and gains only size.

## 2. Eishindo's pieces

- **Straights** 30, 60 and 120 mm; **curves** R120, R132.5, R145 and R157.5, in 15° and 30° each.
- **S-curve** (R-018, left and right) and **turnouts** (R-016 left, R-017 right): 90 mm long, 12.5 mm over. Eishindo
  doesn't publish their arcs; the designer takes two arcs of R165.1 and 15.8° (`reverseCurveArcs` in
  `src/systems/eishindo/pieces.ts`), which give exactly 90 × 12.5 mm.
- **Crossings,** 30° (R-029) and 90° (R-019): two 60 mm legs (TGauge.com), taken to cross at their centres. The second
  leg is a route that starts with a shift from the first leg's start to its own near end, turned by the crossing angle
  (`TrackChain.crossing` lays it and builds on from both its ends).
- **Roadbed 12.5 mm wide,** as wide as the lane spacing, so neighbouring tracks' roadbeds touch: separate tracks keep
  12.4 mm apart (0.1 mm for rounding), and the track centre keeps 6.25 mm from the hex edge.
- **Packs:** the parts list rounds up to Eishindo's packs (`src/systems/eishindo/packs.ts`), and lays an S120 from
  2 × S60 or 4 × S30 when asked (Build options).
- **Flex track** isn't used: no tile needs it.

## 3. Tiles

The catalog is the research's 264 stock tiles, generated once from the research data and checked tile by tile against
it ([`design.md`](design.md) §4). The primitives (`src/systems/eishindoT/primitives.ts`) start on the west edge and lay
the pieces in the research's order, so the misfit falls where the research measured it.

- **Fits come in four steps:** exact (straights, S-curves and turnouts), 0.6 mm (the lane-change curve), 1.3 mm (the
  crossings) and 1.6–1.7 mm (anything with a 60° curve). The joint tolerance is 2 mm.
- **No turnout branch reaches a 60° edge:** the diverging route ends parallel, 90 mm in, at the hex centre, too close to
  a 60° edge for a curve of R120 or more. Branches go through a turnout tile, then a curve tile.
- **No crossover:** each turnout's diverging route is already back on the next lane at its end, so two turnouts back to
  back make a loop off one track, not a path between two. The sources list no crossover piece.
- **Crossings and the lane swap** set the crossing at 15° to the hex: S30 + R120-15° lead in from an outer lane, and
  R120-15° + S30 lead out at each of the other three ends. A leg on a hex axis can't be used: the other leg, at 30°,
  would move 30 mm sideways, more than the 25 mm between the outer lanes. Bent 15°, each track moves
  2 · 120 · (1 − cos 15°) + 60 · sin 15° = 23.7 mm instead of 25, hence the 1.3 mm.

The research also found tiles with printed curves (flex track on a printed roadbed), which make every 60° curve exact.
The designer doesn't offer them.

## 4. Joints between tiles

Every Eishindo track end has a metal rail joiner and a plastic tab on one rail and a notch on the other, the joiner and tab
on the left seen from outside the end (TGauge.com's photos). Two ends facing each other then meet joiner to bare rail and tab
to notch, at any rotation, as KATO's Unijoiners do. The tile edges need no loose parts, and the parts list counts none.
The tiles have no magnets.

Whether the joiners and tabs engage and part again when a tile is dropped in, or lifted out, from above is part of the
test fit.

## 5. Levels, ramps and clearances

From [`background/clearances-t.md`](background/clearances-t.md), where no standard covers T gauge and the figures are
scaled from Z and N:

- **Levels 30 mm apart,** tile top to tile top, with **8 mm tiles**: 18.4 mm above the lower rail, with track 3.55 mm
  tall. More than the scaled tunnel height with overhead wire (15 mm), and twice the tallest Eishindo car's roof.
- **Default grade limit 4%,** for short trains: one level takes 750 mm of track, so a straight ramp needs 5 tiles. The
  powered cars' magnetic wheels grip well; their power, not grip, is what limits a grade.
- **Curve drag 1.6 mm ÷ radius,** N's rule scaled by the gauges (R120: +1.3%).
- **Posts with 8 mm sides,** 22 mm visible between the tiles. Track keeps more than 8 + 6.25 mm from a post centre; the
  catalog's track comes no nearer than about 34 mm.
- **Safe radius R120,** Eishindo's smallest curve, so the parts list advises checking models on no tile.
- **Ramp spacers** come in five shapes: straight, curve, lane-change curve, S-curve and the two-lane S-curve.

## 6. Not yet checked on real track

The tiles come from Eishindo's and its sellers' published figures. The test fit
([#78](https://github.com/mahe-fi/hex-track-designer/issues/78)), with the kit in
[`test-fit/t-hex-track-180/`](../test-fit/t-hex-track-180/README.md), checks:

1. The S-curve's and turnout's 90 × 12.5 mm, and whether the turnout's diverging route ends on the next lane.
2. The crossings' 60 mm legs and where they cross.
3. The curves' 1.62 mm and the crossings' 1.3 mm with Eishindo's joiners.
4. The joints on every end (§4), and how they behave when a tile is lifted out.
5. The 12.5 mm roadbed, and whether cars on neighbouring tracks clear each other.
6. Which models run through R120, the turnouts and the crossings, and what grade a train climbs.

## 7. Smallest loop

Six curve tiles round one hex make the smallest loop, **540 × 520 mm** (Hex TRAK: 744 × 716 mm). The sides of an oval are
180 · √3 = 312 mm apart, centre to centre, and each extra straight adds 180 mm.
