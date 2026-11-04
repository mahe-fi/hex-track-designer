# Test-fit kit: Rokuhan Z (L)

The 275 mm hex from stock Rokuhan track only ([`docs/rokuhan-z-l.md`](../../docs/rokuhan-z-l.md)): four sheets that
cover every kind of track in the catalog. There is nothing to print but paper: no curve guides, as every curve is
Rokuhan's R195 or R220 30°. How to print and use the sheets: [`../README.md`](../README.md).

## Files

| File | What it is |
|---|---|
| `sheets-a3.pdf` | 4 full-size sheets, A3 portrait |
| `sheets-a4.pdf` | The same sheets for an A4 printer: two landscape pages per sheet, overlapping 25 mm |
| `previews/*.png` | Pictures of the sheets |

## The sheets

| Sheet | Tile | Checks |
|---|---|---|
| A1 | Turnout left + parallel straight | the straight, S220 + S55; the turnout's straight route (S55 + turnout + S110) and diverging route (+ R490-13°) |
| A2 | Curve changing lane left + S-track | the S-track, 2 × R490-13° + S55; the lane-change curve, 2 × S25 + R195-30° + R220-30° |
| A3 | Double curve R195 + R220 | S25 + 2 × R195-30° + S25, and outside it S25 + 2 × R220-30° + S25 |
| A4 | Double crossover | DX220 + S55 on each track: its length and track spacing (taken as 25 mm) |

## Also try

- A joiner on one rail only at a tile joint (the joint rule, study §7).
- Your longest models through R195 and the turnouts, and two long coaches side by side on the double curve.

## Results

| Check | Sheet | Expected off | Measured off at the far end (along / across) | Notes |
|---|---|---|---|---|
| Straight | A1 | exact | | |
| Turnout, straight route | A1 | exact | | |
| Turnout, diverging | A1 | 0.47 mm | | |
| S-track | A2 | 0.47 mm | | |
| Lane-change curve | A2 | 0.14 mm | | |
| Curve R220 (outer) | A3 | 0.14 mm | | |
| Curve R195 | A3 | 0.14 mm | | |
| Double crossover, both tracks | A4 | exact | | |
| Double crossover, track spacing | A4 | 25 mm | | |
| Joiner on one rail, tile joint | — | | | |
| Rolling stock on R195 and the turnouts | — | | | |
