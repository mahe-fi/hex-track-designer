# N scale clearances, for multi-level layouts

Collected 2026-10-21 as input for the multi-level draft (two-level tiles and ramp tiles). The decisions taken from it
are at the end.
All heights are measured from the **top of the rail** of the lower track. N scale gauge G = 9 mm.

## European: MOROP NEM

**NEM 102, Area Clearances on Straight Track** (binding standard, edition 2019, revised 2023-11-22).
Source: [nem102_en_2019_20231122.pdf](https://www.morop.eu/images/NEM_register/NEM_E/nem102_en_2019_20231122.pdf)

| Dimension (N) | mm | Meaning |
|---|---|---|
| BL1 | 27 | full width of the clearance outline (centred on the track) |
| BL3 | 25 (23*) | width at the bottom, beside the rails |
| HL3 | 25 | height of the straight sides |
| **HL4** | **31** | **total height, without overhead wire** |
| BL4 / BL5 | 22 / 18 | widths at the top, with overhead wire |
| **HL5** | **37** | **total height with overhead wire** (lowest wire position); under bridges and in tunnels add the height of the catenary itself |

\* Only when all rolling stock meets NEM 301, or has been tested.

**NEM 105, Tunnel Profiles** (recommendation, edition 2013). Source:
[nem105_en_2013_20170903.pdf](https://morop.eu/images/NEM_register/NEM_E/nem105_en_2013_20170903.pdf).
A rectangular tunnel (which also applies to bridge crossings) is the NEM 102 outline plus some room:

| | Formula | N scale |
|---|---|---|
| Height, no overhead wire | HL4 + ≈0.2 G | 31 + 1.8 ≈ **33 mm** |
| Height, with overhead wire | HL5 + ≈0.4 G | 37 + 3.6 ≈ **41 mm** |
| Width, single track | BL1 + 2 × 0.3 G | 27 + 5.4 ≈ **32 mm** |
| Width, double track | add the track spacing A (NEM 112) | 32 + 33 (KATO spacing) ≈ **65 mm** |

On curves the width grows on both sides by E (NEM 103, which depends on radius and vehicle length). NEM 103
wasn't available online; HEX TRAK's R216 curves are tight, so E will matter for tunnel portals on curves.

## North American: NMRA S-7

**NMRA S-7, Clearances** (February 2012; NMRA has since folded it into RP-7 *Track Centers and Obstacle Clearances*).
Source: [s-7_2012.02.pdf (archived)](https://web.archive.org/web/2016/http://www.nmra.org/sites/default/files/standards/sandrp/pdf/s-7_2012.02.pdf).
H is the height above the rail top; A is half the width at the widest point.

| Era (N scale) | H, height | Width (2 × A) | Prototype H |
|---|---|---|---|
| Old Time (pre-1920) | 32 mm | 22 mm | 17 ft |
| Classic (1920–1969) | **42 mm** | 28 mm | 22 ft |
| Modern (post-1983) | **44 mm** | 34 mm | 23 ft (double-stack containers) |

## Grade advice for N scale

No NMRA or NEM limit was found; these are rules of thumb from experienced N scalers
([N scale grades](https://forum.trains.com/t/n-scale-grades/150407),
[Maximum practical grade in N scale?](https://forum.trains.com/t/maximum-practical-grade-in-n-scale/49091),
[Helixology for N scalers](https://www.trains.com/?p=30480)):

- About **2%** is the comfortable maximum for main lines; above it, trains get shorter or need two locomotives.
- Above **3%** performance drops sharply, unless locomotives have traction tires.
- **4–5%** works for short trains; a 4% helix is called a challenge for most N locomotives.
- **Curves add drag**, counted as extra grade of about 4.445 mm ÷ radius in mm (quoted in the source as 17.5 ÷ radius in
  inches, in percent)
  ([Grades and level clearance help](https://forum.trains.com/t/grades-and-level-clearance-help/315257)):
  R249: 4.445 ÷ 249 ≈ +1.8%, R216: 4.445 ÷ 216 ≈ +2.1%.

## Decided (2026-10-21)

*The ramp decisions below (10 mm per hex, the fixed list of ramp tiles) were replaced on 2026-10-23 by the ramp tool in
[`../multi-level.md`](../multi-level.md): ramp length is free, and the grade figures are checked instead. The level spacing
and tile thickness still stand.*


- **Levels are 60 mm apart** (tile top to tile top). **Tiles are 10 mm thick**, so the upper tile's underside is 50 mm above
  the lower tile's top. With Unitrack about 6 mm tall (a retailer figure, still to verify) that leaves **≈ 44 mm above the
  lower rail**: enough for NEM with overhead wire (41 mm), NMRA Classic (42 mm) and, just, NMRA Modern (44 mm).
- **Ramps rise 10 mm per hex, so 6 ramp tiles climb one level** (1.49 m of straight ramp). Chosen over 7.5 mm per hex
  (8 tiles, 2 m) to keep ramps short on hex modules; it suits short trains, which is what HEX TRAK layouts run.
- **Ramp tiles** are limited to tiles whose grade stays manageable:

  | Tile | Track length in the hex | Grade at 10 mm | With curve drag | On a ramp |
  |---|---|---|---|---|
  | Any straight: single, offset, double, triple | 248 mm | 4.0% | 4.0% | ✔ |
  | S-tracks and wide S | a little over 248 mm | ≈ 4.0% | ≈ 4.0% | ✔ |
  | Single R249 curve (outer lane) | 260.8 mm | 3.8% | ≈ 5.6% | ✔ |
  | R216 curve (centre lane, or inside of the double curve) | 226.2 mm | 4.4% | ≈ 6.5% | ✗ |
  | Turnouts, crossovers, wyes | | | | ✗ (uneven pickup, cars roll away) |

- **Consequences:** a single track turns on a ramp by moving to the outer lane with an S-track and taking the R249 curve.
  Double track can't turn on a ramp (the only double curve has R216 inside), so double-track ramps are straight.

## Open questions for the draft

- **Easing in and out:** going from level to 4% at one tile edge is a kink that long cars can catch on. Options: accept it
  (hexes are short), or half-rise (5 mm) tiles at each end of a ramp: 5 + 10 × 5 + 5 = 60 mm over 7 tiles.
- **Curved double-track ramps:** half-rise (5 mm) curved tiles would bring R216 to ≈ 4.2% effective, at the cost of ramps
  mixing 10 mm and 5 mm steps. Left out of the first draft.
- **Still to verify:** KATO Unitrack height (deck to rail top); NEM 103 curve widening for N at R216/R249 (tunnel portals
  on curves); KATO incline pier heights and steps (23-015 is sold as 15–50 mm); Japanese (JNR/JR) loading gauge in N.
