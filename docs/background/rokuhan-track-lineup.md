# Rokuhan Z gauge track lineup

Rokuhan (Tochigi, Japan) makes a sectional track system for Z gauge (1:220), the Z-scale counterpart of KATO Unitrack.
This file lists the pieces relevant to a hexagonal module system, for the Rokuhan Z systems in [`../z-hex-track.md`](../z-hex-track.md).

**Sources**, retrieved 2026-10-29:

- Product categories on rokuhan.com: [straight](https://rokuhan.com/products/track/straghttrack/),
  [curved](https://rokuhan.com/products/track/carvetrack/), [turnouts](https://rokuhan.com/products/track/turnout/),
  [other track](https://rokuhan.com/products/track/tracketc/). Names and dimensions come from the product titles and pages.
- Instruction manuals (images on rokuhan.com): [curved turnout R026/R027](https://rokuhan.com/2026/09/15640/),
  [55 mm turnout R022/R023](https://rokuhan.com/2026/09/15622/), [13° crossing R020](https://rokuhan.com/2026/09/15616/).

## Product lines

Every piece comes in **Classic Track** (wooden sleepers, brown roadbed) and most also in **PC Track** (concrete sleepers, grey).
The geometry is the same; only the look differs. The Classic line is larger: the 25 mm straight, the small radii, the 55 mm
turnouts and the crossings are Classic only. Roadbed width is **16 mm** (product size 0.6 × 23.5 × 1.6 cm for the 220 mm straight).

**Standard double-track spacing: 25 mm.** Stated on the R040 page: a 110 mm turnout followed by an R490-13° curve gives
"the standard double-track spacing of 25 mm". The concentric curve radii also step by 25 mm (R195, R220, R245, R270).

## Straights

| Length (mm) | Classic | PC | Pieces per pack | Notes |
|---|---|---|---|---|
| 25 | R030 | — | 4 | |
| 55 | R024 | R048 | 2 | R092: 55 mm without roadbed |
| 110 | R001 | R049 | 4 | R045: 110 mm without roadbed |
| 112.8 | R036 | R038 | 2 | for island platforms: between a 110 mm turnout and an R490-13° curve |
| 220 | R009 | R050 | 4 | **has a power feed point** (給電部 有) |
| 440 | R083 | R084 | 2 | |
| 100–120 | R031 | — | 1 | adjustable track |
| 330 | R016 | — | 1 | flexible track: rail with Rokuhan end sections at both ends and loose roadbed pieces (fixed by pin or 1.4 mm screw); cut to length; minimum bend not published |

## Curves

| Radius (mm) | Angle | Classic | PC | Pieces per pack | Notes |
|---|---|---|---|---|---|
| 45 | 45° | R046 | — | 4 | R091: R45 180° without roadbed |
| 70 | 45° | R018 | — | 4 | |
| 95 | 45° | R010 | — | 4 | |
| 120 | 45° | R011 | — | 4 | |
| 127 | 26° | R019 | — | 2 | returns the 55 mm turnout's diverging route to 25 mm spacing |
| 145 | 45° | R005 | — | 4 | |
| 170 | 45° | R003 | — | 4 | |
| 195 | 45° | R002 | — | 4 | |
| 195 | 30° | R032 | R051 | 6 | canted: R064 (Classic), R066 (PC) |
| 220 | 45° | R004 | — | 4 | |
| 220 | 30° | R033 | R052 | 6 | canted: R065, R067 |
| 245 | 30° | R014 | R053 | 6 | canted: R073, R075 |
| 270 | 30° | R015 | R054 | 6 | canted: R074, R076 |
| 490 | 13° | R012 | R059 | 2 | completes the 110 mm turnout's diverging route |

There are **no 15° curves**. A 60° turn can only be made from 2 × 30°, which exist for R195 and larger.

## Turnouts and special track

| Piece | Classic | PC | Geometry | Contents |
|---|---|---|---|---|
| 110 mm turnout L / R | R039 / R040 | R055 / R056 | straight 110 mm; diverging R490, 13° | turnout + 110 mm cut straight |
| 55 mm turnout L / R | R022 / R023 | — | straight 55 mm; diverging R127 (minimum radius per the product page). **Angle not published**; the R127-26° curve returns it to 25 mm spacing, so 26° is likely | turnout + 55 mm cut straight |
| Curved turnout L / R | R026 / R027 | R057 / R058 | R220 30° outer route, R195 inner route, 30° | turnout + R195-30° cut curve |
| Double crossover | R078 | R082 | 220 mm long (retailer listings); spacing not published, presumably 25 mm | 1 |
| Double slip L / R | R034 / R035 | R068 / R069 | angle not published; probably 13°, since it comes with the same 53.6 mm straights as the 13° crossing | slip + 2 × 53.6 mm straight |
| 13° crossing | R020 | — | 112.8 mm long (from the manual's layouts: 55 + 53.6 + crossing + 53.6 + 55 = 3 × 110) | crossing + 2 × 53.6 mm straight |
| 90° crossing | R025 | — | 25 × 25 mm | 1 |

## Joiners

Each track end carries a metal rail joiner on each rail and a plastic roadbed joiner, or is bare. Both come off.

| Item | Contents | Notes |
|---|---|---|
| A012 | 10 metal + 10 plastic joiners | spares; for track without roadbed only the metal ones are used |
| A013 | insulating joiners | |
| A014 | 2 conversion joiners | join Rokuhan track to other makers' track without roadbed (Rokuhan's counterpart to KATO 20-045) |

Sources: [A012](https://rokuhan.com/2026/07/7196/), [A013](https://rokuhan.com/2026/07/7212/), [A014](https://rokuhan.com/2026/07/7215/),
[R016 manual](https://rokuhan.com/2026/09/15610/), retrieved 2026-10-29.

The turnouts are electric (point motor built in) and can be thrown by hand; screws switch them between power routing and
non-power routing (for DCC).

**Not yet confirmed from Rokuhan's own documents:** the 55 mm turnout's angle, the double crossover's length and track spacing,
the double slip's angle, and exactly where the curved turnout's inner route ends. Measure these on real pieces before relying on them.
