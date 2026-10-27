# CAD models (FreeCAD)

3D-printable HEX TRAK parts, built from the numbers in [`../docs/tile-design.md`](../docs/tile-design.md) and
[`../docs/multi-level.md`](../docs/multi-level.md) §2.6–2.7. All sizes in mm.

- [`hextrak_cad.py`](hextrak_cad.py) is the parametric model: every size is a constant at its top. Change a number and
  run it again to rebuild the document.
- [`hex-trak.FCStd`](hex-trak.FCStd) is the result. Don't edit it by hand; it's overwritten on every
  rebuild.
- [`stl/`](stl/) has every designed part as STL, ready for the slicer, each in its own frame (mm). Running the script
  as a macro rebuilds the document and rewrites them.

## Requirements

The tools assume these are installed and on the PATH; they don't install or look for anything else.

- **FreeCAD 1.0 or newer**, for the models. Its Python runs the CAD script (no separate Python needed); `FreeCADCmd`
  runs it without the GUI.
- **DejaVu Sans Bold or Arial Bold** installed, for the engraved markings on the magnet tool (`FONT_FILES` lists where
  the script looks).
- **Node.js** (version in [`../.nvmrc`](../.nvmrc)) and **pnpm**, with `pnpm install` done in the repository, only
  to build the spacers of a layout file (see *Spacers for a layout*): the ramp heights come from the planner's own code.

## Rebuilding

In FreeCAD, *Macro → Macros…*, pick `hextrak_cad.py` and *Execute*, or in the Python console:

```python
import sys; sys.path.insert(0, r"<repo>\CAD")
import hextrak_cad; doc = hextrak_cad.build_document(r"<repo>\CAD\hex-trak.FCStd")
hextrak_cad.export_all_stl(doc, r"<repo>\CAD\stl")
```

## What's in the document

| Group | Object | What it is |
|---|---|---|
| Parts | `Tile` | The base tile every tile shares: hexagon 248 across the flats, 10 thick, a post socket in each corner (top and underside, 4 deep), a wire notch at each of the 18 ports, and two magnet pockets in each edge (see *Joining tiles*) |
| Parts | `Post` | Level support post: hexagonal prism, side 8, 58 long (50 visible + 2 × 4 in the sockets) |
| Spacers | `Straight248_…`, `Curve_R249_L_…`, … | One example ramp spacer of each shape: straight, curve R249 / R216, S-track (2 × R481 15°), wide S (4 × R249 15°). Adjustable: change their heights in the property editor (see *Made-to-measure spacers*) |
| Demo_RaisedTile | | A level 1 tile on six posts over a level 0 tile, 60 apart |
| Demo_RampTile | | A base tile with a straight spacer on two lanes, 20 to 32 |
| TestPieces | `TestCoupon` | Corner 0 of the tile, cut out for print tuning (see *Test pieces*) |
| TestPieces | `TestPost` | A 14 long post, to try in the coupon's sockets |
| Tools | `MagnetTool` | Magnet alignment tool (see *Magnet alignment tool*) |
| Demo_MagnetTool | | The tool against a tile edge, with the reference and tile magnets coloured by the pole each turns towards the other part |
| Demo_TestPair | | Two coupons mated as on two neighbouring tiles, with their magnets |
| Demo_Joint | | Three tiles held by magnets, one of them turned, to show N meets S at any rotation (red: N faces out, blue: S) |
| — | `Params` | Spreadsheet listing the sizes used (for reference only) |

Spacers are drawn in the tile frame (origin at the tile centre, starting at the west edge on their lane), so they can be
checked against a tile. A spacer's end lands within about 1.2 mm of the port: KATO's own curve geometry isn't exact
(the planner allows 3).

## Joining tiles

Neighbouring tiles are held together by **disc magnets just inside their edges**: detachable, no glue.

- Magnets need **no movement in any particular direction**, so a tile goes into its place however it fits round the
  track's protruding unijoiners, also into a gap between several neighbours.
- Every edge has **two 6 × 3 magnets, at ±55 from the edge midpoint**, halfway up the tile, axis across the edge.
- **Polarity:** the magnet clockwise of the midpoint (seen from above) has its **N pole facing out**, the other **S**.
  A neighbour's edge runs the other way, so N always meets S: any two tiles attract at any rotation. One magnet the
  wrong way round makes that edge repel, so check each with a marked magnet before pushing it in.
- **Slot:** 6.2 along the edge, 3.2 deep, behind a **0.6 wall** at the edge face, **open at the tile's underside** and
  closed 1.9 below the top. After printing, push the magnet up into it, standing on edge, until it stops at the roof
  (it's then centred at mid-height). Two vertical **crush ribs** on the slot's inner wall stand 0.3 into it, so the
  magnet is a press fit (0.1 interference) and doesn't drop out, also on a raised tile standing on posts. The pull of
  the neighbour goes through the wall at the edge face, so it presses the magnet against plastic, never out of the
  slot. To take one out, pull it down with pliers or a stronger magnet.
- Checked in the model: in all six relative rotations every magnet faces one of the other pole on the neighbour,
  lined up, 1.4 apart (two walls and the fit). Slots stay 2.7 clear of the post sockets and 11.9 of the wire notches.

**Limits:** magnets hold against pulling apart, much less against sliding along the edge (the tiles' own fit and the
unijoiners help there). The magnets sit 22 from the nearest track centreline at the tile edge; keep in mind couplers
that uncouple magnetically. The 1.4 gap costs some pull; for more, use 8 × 3 discs with a thinner wall, or 10 × 5
blocks.

## Magnet alignment tool

`MagnetTool` makes putting the tile magnets in the right way round foolproof. It's a bar as thick as a tile, standing
in for a correctly built neighbour: two reference magnets at the tile magnets' spacing, facing the tile with the poles
a neighbour would.

- **Markings:** one face is engraved **TILE TOP**, the other **UNDERSIDE**, each with arrows pointing at the tile.
  Always lay the tool the same way up as the tile: TILE TOP up when the tile's top is up, UNDERSIDE up when the tile
  lies upside down. Three ribs on the tile side drop into the edge's wire notches and centre it.
- **Making it (once):** push a magnet into each slot from the top. The letter beside a slot is the pole that must face
  the tile side: **N** in one, **S** in the other. Check the poles with a compass (a magnet's N pole repels the needle's
  north end) or a magnet marked N. It matters that every tool and tile follows the same rule, so use the letters
  rather than just making the two opposite.
- **Fitting tile magnets:** lay the tile upside down (its slots open upwards) and the tool against an edge with
  UNDERSIDE up. Drop a magnet into each slot of that edge: the tool's magnet turns it the right way round and pulls it
  against the wall. Push it home, then move the tool to the next edge.
- **Checking a tile:** with the tool against an edge, the same way up as the tile, it sticks at both ends if both
  magnets are right. If one end pushes away, that magnet is the wrong way round. A tool laid the wrong way up pushes
  away at both ends.

Checked in the model: the ribs fit the notches (no overlap), both reference magnets face the opposite pole of the tile
magnet in front of them, lined up and 1.4 apart, and turned upside down the tool repels at both ends.

## Test pieces

To tune clearances for a printer before printing whole tiles (a tile is about 520 cm³, the coupon 21):

- **`TestCoupon`**: corner 0 of the real tile, 48 along each edge and 22 deep, so it has exactly the tile's features: a
  post socket top and underside, a magnet slot in each edge (N facing out on edge 0, S on edge 1) and a wire notch on
  each edge. Print **two**: they mate edge 0 to edge 1, as two tiles do, so they test the magnets' pull and polarity
  through the walls, the slot press fit, and the notch halves meeting.
- **`TestPost`**: a post 14 long (both socket depths and 6 between), to try in the sockets.

What to tune, in `hextrak_cad.py`: `SOCKET_CLEARANCE` (post in socket), `MAGNET_RIB` and `MAGNET_FIT` (magnet press
fit), `MAGNET_WALL` (pull through the wall), the `WIRE_NOTCH_*` sizes once the 24-818 is measured. Then rebuild.

## Spacers for a layout

Every spacer a layout needs, straight from a layout file exported by the planner (*Save*), for any number of ramps,
each with its own grade:

```
FreeCADCmd -c "import sys; sys.path.insert(0, r'<repo>\CAD'); import hextrak_cad; hextrak_cad.build_layout_spacers(r'<layout.json>')"
```

or the same `build_layout_spacers(...)` call in FreeCAD's Python console. It writes to `CAD/export/<layout file name>/`
(git ignores `CAD/export/`), or to a folder given as a second argument:

- one STL per spacer, named by its part number from the planner's *Ramp parts* list, its shape and its heights:
  `A2-1_Curve_R216_R_10p1-20p1.stl` is ramp A, tile 2, first track: a curve R216 turning right going uphill, from
  10.1 to 20.1 mm above the base tile (labels round to 0.1; the shapes use the exact heights);
- `spacers.FCStd`, with a group per ramp (named with its grade) of adjustable spacers.

Ramps that don't work in the planner are reported and skipped. Behind it, `pnpm ramp-parts <layout.json>
[ramp-parts.json]` ([`../scripts/ramp-parts.ts`](../scripts/ramp-parts.ts)) turns the layout into a ramp parts file:
every spacer with its part number, shape, radius, hand and heights, as the planner works them out.
`build_layout_spacers` runs it for a layout file, or takes a ramp parts file directly (then Node.js isn't needed).

## Made-to-measure spacers

Every spacer in the document is an **adjustable object**. Select it and change its properties in the property editor
(group *Spacer*); it rebuilds on recompute (F5 or the recompute button):

| Property | What it sets |
|---|---|
| `BaseHeight`, `TopHeight` | The track heights at the spacer's low and high end, mm above the base tile: the ramp's entry and exit heights on this tile, and so its rise and grade |
| `SpacerShape` | Straight, Curve, S-track or Wide S |
| `Radius` | 216 or 249 (curves) |
| `Hand` | Which way a curve turns, or an S-track shifts, going uphill |
| `Lane` | −1, 0 or +1 at the west edge (where it sits on the tile, for checking) |

Group *Result* shows the `Rise`, `TrackLength` and `GradePercent`, read-only, and the label follows the heights
(`Curve_R249_L_10p0-20p5` = 10.0 to 20.5). Copy a spacer (Ctrl+C, Ctrl+V) for another line of the parts list.

To edit spacers in a saved `hex-trak.FCStd`, FreeCAD must be able to import `hextrak_cad`: run the macro once in the
session, or put `CAD/` on the path in the Python console (`import sys; sys.path.insert(0, r"<repo>\CAD")`) before
opening the document. Without it the spacers still show, but don't rebuild.

From the console, a line of the planner's *Ramp parts* list, e.g. "Curve R249, turns left: 10 mm to 20.3 mm":

```python
obj = hextrak_cad.add_spacer(App.ActiveDocument, shape="curve", radius=249, hand="L", base_height=10, top_height=20.3)
hextrak_cad.export_stl(obj, r"<repo>\CAD\export")
```

Shapes: `"straight"`, `"curve"`, `"s-track"`, `"wide-s"`. Keep one-off spacers for a layout in `CAD/export/`, which git
ignores.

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
- Print two test coupons and a test post, and tune the clearances (see *Test pieces*).
- A recess for the ramp's first spacer, and wire routing under the tile.
