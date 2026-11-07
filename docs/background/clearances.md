# N scale clearances, for multi-level layouts

Collected 2026-10-21. What the designer takes from it is at the end; how it uses it is in
[`../multi-level.md`](../multi-level.md). All heights are measured from the **top of the rail** of the lower track. N scale gauge G = 9 mm.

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
wasn't available online; Hex TRAK's R216 curves are tight, so E will matter for tunnel portals on curves.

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

## Used in the designer (Hex TRAK)

- **Levels 60 mm apart** (tile top to tile top) with **12 mm tiles**, so the upper tile's underside is 48 mm above the
  lower tile's top. With Unitrack about 6 mm tall (a retailer figure, not yet measured) that leaves **≈ 42 mm above the
  lower rail**: enough for NEM with overhead wire (41 mm) and, just, NMRA Classic (42 mm), not NMRA Modern (44 mm).
- **Grade limit 5% by default**, compared with the effective grade (grade + curve drag, 4.445 mm ÷ radius).
- **Train half-width 17 mm** (half NMRA Modern's 34 mm width), for keeping track clear of the level support posts.
