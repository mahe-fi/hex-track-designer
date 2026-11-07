# Test-fit kit: Z Hex Track 275

The 275 mm hex from stock Rokuhan track only ([`docs/z-hex-track.md`](../../docs/z-hex-track.md) §3): four sheets that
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
| L1 | Turnout left + parallel straight | the straight, S220 + S55; the turnout's straight route (S55 + turnout + S110) and diverging route (+ R490-13°) |
| L2 | Curve changing lane left + S-track | the S-track, 2 × R490-13° + S55; the lane-change curve, 2 × S25 + R195-30° + R220-30° |
| L3 | Double curve R195 + R220 | S25 + 2 × R195-30° + S25, and outside it S25 + 2 × R220-30° + S25 |
| L4 | Double crossover | DX220 + S55 on each track: its length and track spacing (taken as 25 mm) |

## Also try

- A joiner on one rail only at a tile joint (the joint rule, [`docs/z-hex-track.md`](../../docs/z-hex-track.md) §7).
- Your longest models through R195 and the turnouts, and two long coaches side by side on the double curve.

## Results

| Check | Sheet | Expected off | Measured off at the far end (along / across) | Notes |
|---|---|---|---|---|
| Straight | L1 | exact | | |
| Turnout, straight route | L1 | exact | | |
| Turnout, diverging | L1 | 0.47 mm | | |
| S-track | L2 | 0.47 mm | | |
| Lane-change curve | L2 | 0.14 mm | | |
| Curve R220 (outer) | L3 | 0.14 mm | | |
| Curve R195 | L3 | 0.14 mm | | |
| Double crossover, both tracks | L4 | exact | | |
| Double crossover, track spacing | L4 | 25 mm | | |
| Joiner on one rail, tile joint | — | | | |
| Rolling stock on R195 and the turnouts | — | | | |
