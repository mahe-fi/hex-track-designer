# N scale clearances, for multi-level layouts

Collected 2026-10-21 as input for the multi-level draft (two-level tiles and ramp tiles).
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

## Decided (2026-10-21)

- **Level height 50 mm** (tile top to tile top). **Tiles are 10 mm thick**, so the upper tile's underside is 40 mm above
  the lower tile's top. Clearance above the lower rail top = 40 mm minus the Unitrack height (deck to rail top, still to verify).
- **Ramps climb 10 mm per hex**, so 5 ramp tiles make one level. Ramp tiles are only single- and double-track straights and curves.
- Grade per track (10 mm over the track length in one hex): straight 248 mm → **4.0%**; R249 60° (260.8 mm) → 3.8%;
  R216 60° (226.2 mm) → **4.4%**, plus the extra drag of a tight curve.

## What this means for HEX TRAK

- **Clearance to plan for:** 33 mm covers European and Japanese stock without overhead wire (NEM). 42–44 mm covers
  North American stock, including double stacks, and European stock with overhead wire. A setting with a default of
  about 45 mm under the upper deck is a safe start.
- **Level difference** = clearance + thickness of the upper level (its baseboard or deck plus the track's own height
  from deck to rail top). With a thin deck that is roughly 50–60 mm. (KATO's own viaduct piers are reported to
  give about 50 mm under the viaduct, which would fit this; that is from a retailer and a hobby site, not verified.)
- **Ramp length:** a 50 mm climb over straight 248 mm hexes takes:

  | Grade | Rise per hex | Hexes for 50 mm |
  |---|---|---|
  | 2% | 5.0 mm | 10 |
  | 3% | 7.4 mm | 6.7 |
  | 4% | 9.9 mm | 5 |

  So a ramp isn't one tile: it is a run of tiles, each climbing a fixed step, and it can include curves (which add
  drag, so grades on curves should be gentler). KATO trains are commonly described as handling 4%; 2–3% is the
  usual advice for mixed stock and longer trains.
- **Still to verify:** NEM 103 curve widening for N at R216/R249; KATO Unitrack height (deck to rail top);
  KATO incline pier heights and steps (23-015 is sold as 15–50 mm); Japanese (JNR/JR) loading gauge in N.
