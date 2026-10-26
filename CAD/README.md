# CAD models (FreeCAD)

3D-printable HEX TRAK parts, built from the numbers in [`../docs/tile-design.md`](../docs/tile-design.md) and
[`../docs/multi-level.md`](../docs/multi-level.md) §2.6–2.7. All sizes in mm.

- [`hextrak_cad.py`](hextrak_cad.py) is the parametric model: every size is a constant at its top. Change a number and
  run it again to rebuild the document.
- [`hex-trak.FCStd`](hex-trak.FCStd) is the result (FreeCAD 1.0). Don't edit it by hand; it's overwritten on every
  rebuild.

## Rebuilding

In FreeCAD, *Macro → Macros…*, pick `hextrak_cad.py` and *Execute*, or in the Python console:

```python
import sys; sys.path.insert(0, r"<repo>\CAD")
import hextrak_cad; hextrak_cad.build_document(r"<repo>\CAD\hex-trak.FCStd")
```

## What's in the document

| Group | Object | What it is |
|---|---|---|
| Parts | `Tile` | The base tile every tile shares: hexagon 248 across the flats, 10 thick, a post socket in each corner (top and underside, 4 deep), a wire notch at each of the 18 ports, and two magnet pockets in each edge (see *Joining tiles*) |
| Parts | `Post` | Level support post: hexagonal prism, side 8, 58 long (50 visible + 2 × 4 in the sockets) |
| Spacers | `Straight248_…`, `Curve_R249_L_…`, … | One example ramp spacer of each shape: straight, curve R249 / R216, S-track (2 × R481 15°), wide S (4 × R249 15°). The name ends in its base and top height (`10p0-20p5` = 10.0 to 20.5) |
| Demo_RaisedTile | | A level 1 tile on six posts over a level 0 tile, 60 apart |
| Demo_RampTile | | A base tile with a straight spacer on two lanes, 20 to 32 |
| Demo_Joint | | Three tiles held by magnets, one of them turned, to show N meets S at any rotation (red: N faces out, blue: S) |
| — | `Params` | Spreadsheet listing the sizes used (for reference only) |

Spacers are drawn in the tile frame (origin at the tile centre, starting at the west edge on their lane), so they can be
checked against a tile. A spacer's end lands within about 1.2 mm of the port: KATO's own curve geometry isn't exact
(the planner allows 3).

## Joining tiles

Neighbouring tiles are held together by **disc magnets sealed inside their edges**: detachable, no glue, no loose parts.

- Magnets need **no movement in any particular direction**, so a tile goes into its place however it fits round the
  track's protruding unijoiners, also into a gap between several neighbours. Nothing goes in from the top (scenery)
  or from below.
- Every edge has **two 6 × 3 magnets, at ±55 from the edge midpoint**, halfway up the tile, axis across the edge.
- **Polarity:** the magnet clockwise of the midpoint (seen from above) has its **N pole facing out**, the other **S**.
  A neighbour's edge runs the other way, so N always meets S: any two tiles attract at any rotation. Getting one
  magnet the wrong way round makes that edge repel, so check each with a marked magnet before closing the pocket.
- **Pocket:** a closed box 6.2 × 6.2 × 3.2 behind a **0.6 wall** at the edge face, 1.9 of plastic above and below. The
  magnet goes in during a **print pause** at the top of the pocket (z = 8.1), so it's sealed in: flush edges, and a
  strong neighbour can't pull it out. The pocket is square so its roof prints as a bridge.
- Checked in the model: in all six relative rotations every magnet faces one of the other pole on the neighbour,
  lined up, 1.4 apart (two walls and the fit). Pockets stay 2.7 clear of the post sockets and 11.9 of the wire notches.

**Limits:** magnets hold against pulling apart, much less against sliding along the edge (the tiles' own fit and the
unijoiners help there). The magnets sit 22 from the nearest track centreline at the tile edge; keep in mind couplers
that uncouple magnetically. The 1.4 gap costs some pull; for more, use 8 × 3 discs with a thinner wall, or 10 × 5
blocks.

## Made-to-measure spacers

Each spacer in the planner's *Ramp parts* list is made with `make_spacer`, e.g. "Curve R249, turns left: 10 mm to
20.3 mm":

```python
shape = hextrak_cad.make_spacer("curve", 10.0, 20.3, radius=249, hand="L")
Part.show(shape, "A2_spacer")
```

Shapes: `"straight"`, `"curve"` (radius 216 or 249), `"s-track"`, `"wide-s"`; `hand` `"L"` or `"R"` is which way it
turns or shifts going uphill. `export_stl(obj, folder)` writes an STL (keep exports in `CAD/export/`, which git ignores).

## Choices made here (not yet in the design docs)

- **Socket depth 4** top and underside, leaving a 2 mm web, and **0.15 clearance** per side. The tiles rest on the post
  ends, so the post length (50 + 2 × depth) sets the level spacing exactly.
- **Wire notch: 14 wide along the edge, 2.5 deep into each tile, through the full thickness.** A placeholder until the
  KATO 24-818's wire exit and diameter are measured.
- **Spacer width 25** (assumed Unitrack roadbed width, to be measured).
- **Spacers never thinner than 1.0.** The low end of a ramp's first spacer is 1.0 instead of 0, so there's a 1 mm step at
  the joint. The recess or lowered base tile the docs mention isn't modelled yet.

## Next steps

- Measure the 24-818 and Unitrack roadbed width; resize the notches and spacers.
- The tile is solid (about 520 cm³ of plastic) and 286 corner to corner, so it needs a bed of 300 or more. Hollow it
  out with ribs, or split it for smaller printers.
- Print a pair of tile edges with magnets as a test piece, to check the pull through the walls and the pocket fit.
- A recess for the ramp's first spacer, and wire routing under the tile.
