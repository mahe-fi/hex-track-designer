# Building the tiles

What a tile needs, for 3D printing or any other way of making it. Sizes in mm.

| | KATO N | Rokuhan Z |
|---|---|---|
| Across the flats | 248 | 220 |
| Edge length (also centre to corner) | 143.2 | 127.0 |
| Thickness | 10 | 10 |
| Lanes | 3, 33 apart | 3, 25 apart |
| Levels apart (tile top to tile top) | 60 | 50 |
| Post height between tiles | 50 | 40 |

## The base tile

- **Every tile has the same base,** scenery tiles included, so any tile can sit next to, under or above any other.
- **Track** crosses each edge at right angles, at the midpoint or one lane spacing either side. The rail joint is exactly
  at the tile edge.
- **Wire notches:** a small notch in the edge at every lane position (18 per tile), half on each tile, for feeder wires
  from both rails. Power can then be fed or carried on at any joint.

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

Plan ramps at the grade limit or below (5% for KATO N, 4% for Rokuhan Z). Curves pull like extra grade, and the designer
includes that. At 5%, a straight KATO N ramp needs 5 tiles.

## Printed curve guides (Rokuhan Z)

Rokuhan Z's curves are flex track bent on a printed guide: a base plate with a wall either side of the roadbed. Bend the
flex track in it, pin or screw the track to the tile through its roadbed, and take the guide off for the next curve.
One guide of each shape is enough.

The guides are one parametric OpenSCAD model,
[`models/curve-guide`](https://github.com/mahe-fi/hex-trak-designer/tree/main/models/curve-guide), with a preset for
each shape the catalog uses. Print them flat side down, without supports.

## Still to measure

- The track's height above the deck, which sets the clearance under level 1.
- Where a feeder wire leaves KATO's terminal unijoiner, to size the notches.
- How neighbouring tiles are fixed to each other.

## Licence

The printable models are under [CC BY-NC-SA 4.0](https://github.com/mahe-fi/hex-trak-designer/blob/main/models/LICENSE).
