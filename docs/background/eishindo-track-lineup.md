# Eishindo T gauge track lineup

Eishindo (Japan) makes T gauge (1:450) trains and a sectional track system with raised roadbed, sold in Europe by
TGauge.com. This file lists the pieces relevant to a hexagonal module system, for the tile research in
[`../research/eishindo/`](../research/eishindo/README.md).

**Sources:**

- David K. Smith, [Technical Reference: Track](http://davidksmith.com/modeling/resources/t-gauge/tech_2.htm): the
  track dimensions table and a track geometry drawing. Retrieved 2026-11-09.
- TGauge.com: [track, page 1](https://www.tgauge.com/section/3/1/track) and
  [page 2: flex track](https://www.tgauge.com/section/3/2/track), [S-curved track](https://www.tgauge.com/product/10/s-curved-track),
  [left hand manual turnout](https://www.tgauge.com/product/74/left-hand-manual-turnout),
  [Flexi to Raised Track Joiner](https://www.tgauge.com/product/149/flexi-to-raised-track-joiner). The site blocks
  automated access; these were read through the Wayback Machine.

## Track

| Dimension | mm | Source |
|---|---|---|
| Gauge | 3.2 (± 0.1) | Smith |
| Rail height | 1.0 | Smith |
| Roadbed width | **12.5** (average) | Smith |
| Roadbed height, rail included | 3.55 (average) | Smith |
| Parallel track spacing | **12.5** | Smith; also the S-curve's offset and the step between curve radii |

The roadbed is as wide as the track spacing, so parallel tracks' roadbeds touch.

## Pieces

| Piece | Geometry | Item | Notes |
|---|---|---|---|
| Straights | 30, 60, 120 mm | | power tracks 30 and 60 mm, isolating track 30 mm |
| Curves | R120, R132.5, R145, R157.5, each in 15° and 30° | | |
| S-curve, left and right | **90 mm long, 12.5 mm offset** | R-018 (pair) | Smith's table gives the length and offset for both switch and S-curve |
| Turnout, left / right | **90 mm long, 12.5 mm offset**: the diverging route curves back to parallel, one track over | R-016 / R-017 | manual, electric and one-way versions |
| Crossings | 30° and 90° | | legs 60 mm (TGauge.com); whether they cross at their centres isn't stated |
| Flex track | 200 mm; longer lengths too (Smith: 1 m; TGauge.com: 500 and 750 mm) | | no roadbed; grey or brown, and a wider-sleeper version |
| FlexiTrack joiners | joins flex track to flex track | R-011-2 | |
| Flexi to Raised Track Joiner | a shallow ramp from flex track up to roadbed height, plus a metal joiner | | |

Neither source gives the radius and angle of the S-curve's and the turnout's arcs. A user on the TRAX track-planning
forum estimated the turnout's at about R163.5 and 15.8°, which gives 89.0 × 12.4 mm; that thread is no longer online.
Two equal arcs of R165.1 and 15.8° give the stated 90 × 12.5 mm exactly.

## Joints

From the product photos on TGauge.com: every end has a metal joiner and a plastic tab on one rail and a notch on the
other, the male half on the left seen from outside the end. Seen on the 30 and 120 mm straights, the 30° curves, the
30° crossing and the turnout's toe end; the other ends of the turnout, the S-curve and the 90° crossing aren't clear in
the photos.

**Not yet confirmed:** the S-curve's and turnout's arcs, the crossings' leg lengths and where the legs cross, the joints
on every end, and whether the joiners come off.
