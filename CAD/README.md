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
| Parts | `Tile` | The base tile every tile shares: hexagon 248 across the flats, 10 thick, a post socket in each corner (top and underside, 4 deep), a wire notch at each of the 18 ports, and two peg sockets in each edge (see *Joining tiles*) |
| Parts | `Peg` | Joint peg: 4 round, 19 long, chamfered ends |
| Parts | `Post` | Level support post: hexagonal prism, side 8, 58 long (50 visible + 2 × 4 in the sockets) |
| Spacers | `Straight248_…`, `Curve_R249_L_…`, … | One example ramp spacer of each shape: straight, curve R249 / R216, S-track (2 × R481 15°), wide S (4 × R249 15°). The name ends in its base and top height (`10p0-20p5` = 10.0 to 20.5) |
| Demo_RaisedTile | | A level 1 tile on six posts over a level 0 tile, 60 apart |
| Demo_RampTile | | A base tile with a straight spacer on two lanes, 20 to 32 |
| Demo_Joint | | Three tiles joined by pegs, one of them turned, to show any rotation lines up |
| — | `Params` | Spreadsheet listing the sizes used (for reference only) |

Spacers are drawn in the tile frame (origin at the tile centre, starting at the west edge on their lane), so they can be
checked against a tile. A spacer's end lands within about 1.2 mm of the port: KATO's own curve geometry isn't exact
(the planner allows 3).

## Joining tiles

Neighbouring tiles are joined by **separate pegs in horizontal sockets in their edges**: detachable, no glue.

- Tiles come together **sideways, across the shared edge**: the same way the track's unijoiners slide together. A tile
  carrying track (with joiners sticking out of its edges) can't be dropped in from above, and doesn't need to be.
- Every edge has **two sockets, at ±52 from the edge midpoint**, halfway up the tile. They're symmetric, so the sockets
  of any two edges line up whichever way the tiles are turned. Use one or two pegs per edge, or none.
- **Peg:** 4 round, 19 long (9.5 in each tile, so it never bottoms out in a 10 deep socket), 0.6 chamfer on the ends.
  Print it standing up, or use a 4 × 20 steel dowel pin.
- **Socket:** 4.1 round (0.1 over the peg: a firm push fit, so the pegs hold the tiles together), 10 deep, 0.5 lead-in
  at the mouth. 2.95 of wall above and below; clear of the post sockets (5.4) and the wire notches (8.4).
- Checked in the model: pegs and tiles don't overlap in any of the six relative rotations, or with three tiles round a
  corner.

**Limit:** pegs on two edges at 60° to each other can't both engage in one sideways move, so a tile sliding into a gap
between several neighbours can only take pegs on the edge it slides across (and on an edge parallel to that). Unijoiners
have the same limit, so this matches how track-carrying tiles go together anyway. Print a test pair of edges to tune
`SOCKET_HOLE_FIT` for the printer.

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
- Print a pair of tile edges as a test piece to tune the peg fit for the printer.
- A recess for the ramp's first spacer, and wire routing under the tile.
