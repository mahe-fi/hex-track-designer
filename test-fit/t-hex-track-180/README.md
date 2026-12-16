# Test-fit kit: T Hex Track 180

The 180 mm hex from stock Eishindo T gauge track ([`docs/research/eishindo/`](../../docs/research/eishindo/README.md)):
seven sheets that cover every stock shape of the catalog, the crossings included. There is nothing to print but paper.
The hex fits on A4, so each sheet is one A4 page. How to print and use the sheets: [`../README.md`](../README.md).

## Files

| File | What it is |
|---|---|
| `sheets-a4.pdf` | 7 full-size sheets, A4 portrait |
| `previews/*.png` | Pictures of the sheets |

## The sheets

| Sheet | Tile | Checks |
|---|---|---|
| T1 | Turnout left + straight | the straight, S120 + S60; the turnout after S60 + S30, its straight route and its diverging route one lane over |
| T2 | Curve R145 + curve R157.5 | the 60° curves on lane 0, 2 × R157.5-30°, and one lane in, 2 × R145-30° |
| T3 | S-curve + lane-change curve | the S-curve one lane over, S30 + SC90 + S60; the lane-change curve, R145-15° + R157.5-15° + R120-30° + S30 |
| T4 | Double S-curve | two lanes over with 2 × SC90 |
| T5 | Lane swap | two tracks swapping outer lanes over the 30° crossing, with R120-15° curves either side of it |
| T6 | Crossing 30° | the 30° crossing set at 15° to the hex: S30 + R120-15° on each of its four ends |
| T7 | Crossing 90° | the 90° crossing, the same way |

## Check these first

The planner takes three things as given until real track settles them:

- **The S-curve and turnout:** 90 mm long, one lane (12.5 mm) over, as Eishindo states. T1, T3 and T4 show whether
  they end on the lane.
- **The crossings' legs:** 60 mm long, crossing at their centres. T5 to T7 show whether the four ends land near their
  ports.
- **The roadbed:** 12.5 mm wide, the lane spacing, so neighbouring tracks' roadbeds touch. T1 and T2 show whether they
  sit side by side.

## Also try

- The joiner clips at a tile joint: whether two pieces join and part again when one is lifted straight up, as tiles
  dropped in between neighbours need (issue #78).
- Your models through R120 (the lane-change curve, the lane swap and the crossings' lead-ins) and over the crossings.

## Results

| Check | Sheet | Expected off | Measured off at the far end (along / across) | Notes |
|---|---|---|---|---|
| Straight | T1 | exact | | |
| Turnout, straight route | T1 | exact | | |
| Turnout, diverging | T1 | exact | | |
| Curve R145 | T2 | 1.62 mm | | |
| Curve R157.5 | T2 | 1.62 mm | | |
| S-curve | T3 | exact | | |
| Lane-change curve | T3 | 0.58 mm | | |
| Double S-curve | T4 | exact | | |
| Lane swap, W+1 → E+1 | T5 | 1.30 mm | | |
| Lane swap, second leg to E−1 / W−1 | T5 | 0.07 / 1.29 mm | | |
| Crossing 30°, W+1 → E+1 | T6 | 1.30 mm | | |
| Crossing 30°, second leg to SE−1 / NW−1 | T6 | 0.58 / 1.16 mm | | |
| Crossing 90°, W+1 → E+1 | T7 | 1.30 mm | | |
| Crossing 90°, second leg to SW−1 / NE−1 | T7 | 1.08 / 0.71 mm | | |
| Joiner clips, lifted straight up | — | | | |
| Rolling stock on R120 and the crossings | — | | | |
