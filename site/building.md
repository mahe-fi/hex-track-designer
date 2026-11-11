# Building the tiles

What a tile needs, for 3D printing or any other way of making it. Sizes in mm.

| | Hex TRAK | Z Hex Track 220 | Z Hex Track 275 | T Hex Track 180 |
|---|---|---|---|---|
| Across the flats | 248 | 220 | 275 | 180 |
| Edge length (also centre to corner) | 143.2 | 127.0 | 158.8 | 103.9 |
| Thickness | 12 | 10 | 10 | 8 |
| Lanes | 3, 33 apart | 3, 25 apart | 3, 25 apart | 3, 12.5 apart |
| Levels apart (tile top to tile top) | 60 | 50 | 50 | 30 |
| Post height between tiles | 48 | 40 | 40 | 22 |

## The base tile

- **Every tile has the same base,** scenery tiles included, so any tile can sit next to, under or above any other.
- **Track** crosses each edge at right angles, at the midpoint or one lane spacing either side. The rail joint is exactly
  at the tile edge.
- **Wire notches:** a small notch in the edge at every lane position (18 per tile), half on each tile, for feeder wires
  from both rails. Power can then be fed or carried on at any joint.

## Fit between tiles

Don't expect the tiles to meet seamlessly. Some pieces of track don't fit the hex exactly, so their ends stop a little
short of the tile edge or reach a little past it. How much the track's joiners take is still to be measured.

- **Leave 2–3 mm of play between tiles** in every direction, along the edges and across them, until you have laid the
  tiles together with their track.
- **Spread any overshoot evenly.** Where a tile's track reaches past its edges, fix it so the difference is shared
  between its ends, if possible, rather than leaving one end exact and the other far out. The #6 turnout is the largest:
  2.3 mm on its diverging route, so about 1.1 mm at each end when spread.
- **The designer marks joints** where two tiles' track ends meet more than 2 mm apart, even with the track spread
  evenly: check those first.

## Joining tiles

Neighbouring tiles are held together by **disc magnets just inside their edges**: detachable, without glue, and a tile
can go into a gap between several neighbours, round the track ends sticking out of their edges.

- **Two magnets per edge,** one either side of the midpoint, pushed into slots from the tile's underside after printing.
- **The same rule on every edge:** the magnet clockwise of the midpoint, seen from above, has its N pole facing out,
  the other its S pole. A neighbour's edge runs the other way, so any two tiles attract at any rotation.
- **A magnet alignment tool,** a printed bar holding two magnets the way a neighbour would, turns each magnet the right
  way round as it goes in, and shows a wrong one by pushing away.
- **Test coupons,** a corner of the tile printed on its own, try a printer's fit of the magnets, posts and notches before
  printing whole tiles.
- **T Hex Track 180:** its edges are too short for the magnet places the other tiles use, and its own aren't worked out
  yet.

## Levels

A tile on level 1 stands on six hexagonal posts, one in each corner, on a tile below.

- **Post:** a regular hexagon with 8 sides (16 corner to corner).
- **Sockets:** every tile has a hexagonal recess in each corner, top and underside, for the posts.
- **Clearance:** track keeps clear of the posts on every tile in the catalog.
- **Under a raised tile** there must be a tile for its posts to stand on: a scenery tile if nothing else. The designer
  points out raised tiles without one and counts the posts.

## Ramps

A ramp tile is a scenery tile with a **spacer** under each climbing track: a strip as wide as the track and shaped like
it (straight, curve or S-track), flat across and rising evenly from its low end to its high end. The designer lists
every spacer with its heights.

Plan ramps at the grade limit or below (5% for Hex TRAK, 4% for the Z Hex Track systems and T Hex Track 180). Curves pull
like extra grade, and the designer includes that. A straight ramp needs 5 tiles in Hex TRAK, 6 in Z Hex Track 220, 5 in
Z Hex Track 275 and 5 in T Hex Track 180.

## Train Trax UK's MDF modules (Hex TRAK)

[Train Trax UK](https://traintrax.co.uk/hex-trak) sell Hex TRAK modules in laser-cut MDF, 12 mm thick like the printed
tiles, so the two can stand side by side. The designer's parts list gives the modules to buy instead of printing:

- **Standard Modules,** in packs of 3: one per tile on level 0 that has no raised tile over it.
- **Double-Height Modules:** one per raised tile, with its own lower deck in place of the tile under it, and supports in
  its corners. Track on the lower deck runs through the middle of the edges. No posts needed.
- **Embankment Modules:** a single track's deck on supports, for a raised tile with one straight or R216 curve.
- **Ramps:** there is no MDF ramp. A ramp tile is a Standard Module with the printed spacers on it.

## Printed curve guides (Z Hex Track 220)

Z Hex Track 220's curves are flex track bent on a printed guide: a base plate with a wall either side of the roadbed. Bend the
flex track in it, pin or screw the track to the tile through its roadbed, and take the guide off for the next curve.
One guide of each shape is enough. Z Hex Track 275 and T Hex Track 180 need none: their curves are stock pieces.

The guides are one parametric OpenSCAD model,
[`models/curve-guide`](https://github.com/mahe-fi/hex-track-designer/tree/main/models/curve-guide), with a preset for
each shape the catalog uses. Print them flat side down, without supports.

## Still to measure

- The track's height above the deck, which sets the clearance under level 1.
- Where a feeder wire leaves KATO's terminal unijoiner, to size the notches.
- Whether the magnets pull hard enough through the tile walls (a pair of test coupons answers it).
- Whether Eishindo's joiners part when a T Hex Track 180 tile is lifted straight out from between its neighbours.

## Licence

The printable models are under [CC BY-NC-SA 4.0](https://github.com/mahe-fi/hex-track-designer/blob/main/models/LICENSE).
