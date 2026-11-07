# Test-fit kit: Z Hex Track 220

The 220 mm hex with printed curves ([`docs/z-hex-track.md`](../../docs/z-hex-track.md) §4): three sheets
and the bending guides the catalog's curves need. How to print and use the sheets: [`../README.md`](../README.md).

## Files

| File | What it is |
|---|---|
| `sheets-a3.pdf` | 3 full-size sheets, A3 portrait |
| `sheets-a4.pdf` | The same sheets for an A4 printer: two landscape pages per sheet, overlapping 25 mm |
| `curve-guide-r190.5.stl` | Bending guide R190.5 60°: curves on lane 0 (8.5 cm³) |
| `curve-guide-r165.5.stl` | Bending guide R165.5 60°: inner curves, one lane in (7.4 cm³) |
| `curve-guide-r215.5.stl` | Bending guide R215.5 60°: outer curves, one lane out (9.6 cm³) |
| `curve-guide-s43.3-r165.5-left.stl` | Bending guide S43.3 + R165.5 60°, left: the lane-change curve (9.2 cm³) |
| `curve-guide-s43.3-r165.5-right.stl` | The same, right: its mirror image, as the guide can't be turned over |
| `previews/*.png` | Pictures of the sheets |

The guides are the presets of the OpenSCAD model in [`../../models/curve-guide/`](../../models/curve-guide/model.scad),
named as the planner's parts list names them; the tiles' guides are the same. For another channel width or radius, use
the model ([`docs/tile-design.md`](../../docs/tile-design.md), "Printed curve guides").

**Printing the guides:** flat side down, no supports; 4.1 mm tall. The channel is 16.4 mm wide for a 16 mm roadbed
(Rokuhan's Classic Track; R016's loose roadbed pieces are assumed the same, so measure them first). The guides' ends are
square to the track, so they line up with the ticks on a sheet.

## The sheets

| Sheet | Tile | Checks |
|---|---|---|
| B1 | Turnout left + parallel straight | the straight, S220; the turnout's straight route (turnout + S110) and diverging route (+ R490-13°, the S-track's line too) |
| B2 | Triple curve | R016 bent on the R165.5, R190.5 and R215.5 guides |
| B3 | Curve changing lane, left | R016 bent on the lane-change guide, S43.3 + R165.5 |

For a flex-track curve: put the guide on its line, bend R016 in it, cut it and join it to stock track at both ends as
R016's manual describes; then pin it, take the guide off and check it keeps its curve.

## Also try

- A joiner on one rail only at a tile joint (the joint rule, [`docs/z-hex-track.md`](../../docs/z-hex-track.md) §7).
- Your longest models through R165.5 and the turnouts, and two long coaches side by side on the triple curve.

## Results

| Check | Sheet | Expected off | Measured off at the far end (along / across) | Notes |
|---|---|---|---|---|
| Straight | B1 | exact | | |
| Turnout, straight route | B1 | exact | | |
| Turnout, diverging | B1 | 0.47 mm | | |
| Flex curve R165.5 | B2 | 0.03 mm | | |
| Flex curve R190.5 | B2 | 0.03 mm | | |
| Flex curve R215.5 | B2 | 0.03 mm | | |
| Lane-change curve | B3 | 0.03 mm | | |
| Flex curve keeps its shape, guide off | B2 | | | |
| Joiner on one rail, tile joint | — | | | |
| Rolling stock on R165.5 and the turnouts | — | | | |
