---
name: hextrak-cad
description: Build 3D-printable HEX TRAK parts with FreeCAD. Use when asked to make the ramp spacers for a layout (an exported hex-trak-layout JSON file), to rebuild or change the tile, support post, magnet joint, magnet alignment tool or test pieces, to re-export the STLs, or to make a single made-to-measure spacer. Covers the requirements, the commands, where output goes, and how to check the result.
---

# HEX TRAK CAD parts

The CAD model is a script, [`CAD/hextrak_cad.py`](../../../CAD/hextrak_cad.py); [`CAD/README.md`](../../../CAD/README.md)
explains every part and size. All sizes are in mm (AGENTS.md: metric only).

## Requirements

Assume these are installed and on the PATH. Don't install them, look for other copies, or add fallbacks; if one is
missing, say which and stop.

- **FreeCAD 1.0 or newer.** `FreeCADCmd` (`freecadcmd.exe` on Windows) runs the script without the GUI; FreeCAD's own
  Python runs it, no separate Python. Every command below runs this way, from a shell: **no FreeCAD MCP server or
  running FreeCAD GUI is needed.** If one happens to be connected (for example tools named `mcp__freecad__*`), its
  `execute_code` can run the same Python calls in the user's open FreeCAD and show screenshots; that's optional.
- **Node.js** (version in `.nvmrc`) and **pnpm**, with `pnpm install` done: only for reading a layout file, because the
  ramp heights come from the planner's own code (`pnpm ramp-parts`).
- **DejaVu Sans Bold or Arial Bold**, for the magnet tool's engraved markings (`FONT_FILES` in the script).

In every command below, `<repo>` is the absolute path of the repository root.

## Spacers for a layout

The user gives an exported layout (`"format": "hex-trak-layout"`). One call builds every spacer of every ramp:

```
FreeCADCmd -c "import sys; sys.path.insert(0, r'<repo>/CAD'); import hextrak_cad; hextrak_cad.build_layout_spacers(r'<layout.json>')"
```

- Output: `CAD/export/<layout file name>/`: one STL per spacer and `spacers.FCStd` (a group per ramp, adjustable
  spacers). A second argument picks another folder. `CAD/export/` is git-ignored: **never commit a layout's spacers.**
- STL names are the planner's part numbers: `A2-1_Curve_R216_R_10p1-20p1.stl` is ramp A, tile 2 from the low end,
  first track; a curve R216 turning right going uphill, 10.1 to 20.1 mm above the base tile (`p` is the decimal point).
- Ramps that don't work in the planner are printed as skipped, with the reason. Pass that on to the user.
- To see the numbers without FreeCAD: `pnpm ramp-parts <layout.json> [out.json]` writes the ramp parts file (every
  spacer's part number, shape, radius, hand, heights). `build_layout_spacers` also accepts that file directly, which
  needs no Node.js.

## Rebuilding the parts

After changing a size in `hextrak_cad.py` (the constants at its top), rebuild the document and the committed STLs:

```
FreeCADCmd -c "import sys; sys.path.insert(0, r'<repo>/CAD'); import hextrak_cad as h; h.export_all_stl(h.build_document(r'<repo>/CAD/hex-trak.FCStd'), r'<repo>/CAD/stl')"
```

Delete the old `CAD/stl/*.stl` first when labels may have changed, so no stale files are left. Then update
`CAD/README.md` (sizes, *Choices made here*) and, for design decisions, `docs/tile-design.md`.

## One spacer by hand

```python
obj = hextrak_cad.add_spacer(doc, shape="curve", radius=249, hand="L", base_height=10, top_height=20.3)
hextrak_cad.export_stl(obj, r"<repo>/CAD/export")
```

Shapes `straight`, `curve` (radius 216 or 249), `s-track`, `wide-s`; `hand` L or R is the way it turns or shifts going
uphill. In FreeCAD, a spacer's BaseHeight and TopHeight can be edited in the property editor; it rebuilds on recompute.

## Checking the result

Don't report parts as done from the build log alone. Check, in FreeCAD's Python:

- every `Part::Feature` / `Part::FeaturePython` shape is valid with one solid: `o.Shape.isValid() and len(o.Shape.Solids) == 1`;
- every STL is closed: `Mesh.Mesh(path).isSolid()`;
- spacers: `Shape.BoundBox.ZMax` equals the top height (or 1.0 at a ramp's low end: spacers are never thinner, see
  `SPACER_MIN_THICKNESS`), and `GradePercent` is the ramp's grade (higher on inner curves, lower on outer ones);
- after changing the tile: two tiles side by side at any of the six relative rotations don't overlap, and their
  magnets still meet N to S (the `Demo_Joint` and `Demo_TestPair` groups show it);
- after changing the tile edge or the magnet tool: the tool against a tile (`Demo_MagnetTool`) doesn't overlap it, each
  reference magnet faces the opposite pole of the tile magnet in front of it, and its engraved markings still read
  TILE TOP and UNDERSIDE with the arrows pointing at the tile.

If `pnpm ramp-parts` code changes, its tests are `src/bom/rampPartsFile.test.ts`; run `pnpm test`, `pnpm lint` and
`pnpm build` as AGENTS.md says.
