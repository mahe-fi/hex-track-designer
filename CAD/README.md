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
| Parts | `Tile` | The base tile every tile shares: hexagon 248 across the flats, 10 thick, a post socket in each corner (top and underside, 4 deep), a wire notch at each of the 18 ports, and a dovetail tongue and groove on each edge (see *Joining tiles*) |
| Parts | `Post` | Level support post: hexagonal prism, side 8, 58 long (50 visible + 2 × 4 in the sockets) |
| Spacers | `Straight248_…`, `Curve_R249_L_…`, … | One example ramp spacer of each shape: straight, curve R249 / R216, S-track (2 × R481 15°), wide S (4 × R249 15°). The name ends in its base and top height (`10p0-20p5` = 10.0 to 20.5) |
| Demo_RaisedTile | | A level 1 tile on six posts over a level 0 tile, 60 apart |
| Demo_RampTile | | A base tile with a straight spacer on two lanes, 20 to 32 |
| Demo_Joint | | Three tiles joined by their dovetails, one of them turned, to show any rotation fits |
| — | `Params` | Spreadsheet listing the sizes used (for reference only) |

Spacers are drawn in the tile frame (origin at the tile centre, starting at the west edge on their lane), so they can be
checked against a tile. A spacer's end lands within about 1.2 mm of the port: KATO's own curve geometry isn't exact
(the planner allows 3).

## Joining tiles

Neighbouring tiles lock together with **vertical sliding dovetails** moulded into their edges: no loose parts, no glue.

- Every edge has a **tongue** standing 7 out of the edge at +52 from the edge midpoint (clockwise) and a **groove** at
  −52. A neighbour's edge runs the other way, so a tongue always meets a groove, whichever way either tile is turned,
  and every tile still fits next to every other.
- A tile **drops straight down** into place, also into a gap with neighbours on several sides, and **lifts straight
  up** to come out. Sideways it's locked: it can't be pulled apart or slid along the edge.
- Nothing goes in from the top (that's under the scenery) or from below (the layout never has to be lifted).
- Dovetail 7 wide at the edge, 13 at its end, 0.15 clearance per side in the groove, 0.8 lead-in chamfer on the
  tongue's bottom, so a dropped tile finds its grooves.
- Checked in the model: two tiles in all six relative rotations, and three round a corner, don't overlap; moved 0.5
  apart or along the edge they collide (locked); lifted, they come free.

Trade-offs: a group of tiles can't be lifted as one piece (each tile lifts off on its own), and the tongues stick out
7 beyond the hexagon, so a loose tile needs a little care. A small detent could hold tiles against lifting later if
that's wanted.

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
- Print a pair of tiles' edges as a test piece to tune the dovetail clearance for the printer.
- A recess for the ramp's first spacer, and wire routing under the tile.
