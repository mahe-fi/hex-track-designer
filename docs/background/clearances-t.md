# T gauge clearances and grades, for multi-level layouts

Collected 2026-11-10 for the T gauge hex system on Eishindo track, the T gauge counterpart of
[`clearances-z.md`](clearances-z.md) (Z scale) and [`clearances.md`](clearances.md) (N scale). What the designer takes
from it is at the end. All heights are measured from the **top of the rail** of the lower track. T gauge is 1:450;
Eishindo's gauge G = 3.2 mm ([`eishindo-track-lineup.md`](eishindo-track-lineup.md)).

## No standard covers T gauge

Neither MOROP's NEM 102 and NEM 105 nor NMRA S-7 has a T gauge row, and no clearance or tunnel figure from Eishindo or
TGauge.com was found. The figures below are the Z and N rows of those standards
([`clearances-z.md`](clearances-z.md), [`clearances.md`](clearances.md)) scaled by the gauges: × 3.2 ÷ 6.5 = 0.492 from Z,
× 3.2 ÷ 9 = 0.356 from N. Both give nearly the same, since the scales' ratios (220 ÷ 450 = 0.489, 160 ÷ 450 = 0.356) are
close to the gauges'. Derived, not published.

| | From Z, mm | From N, mm | Taken, mm |
|---|---|---|---|
| NEM 102 HL4, height without overhead wire | 23 → 11.3 | 31 → 11.0 | **11** |
| NEM 102 HL5, height with overhead wire | 27 → 13.3 | 37 → 13.2 | **13** |
| NEM 102 BL1, width of the outline | 20 → 9.8 | 27 → 9.6 | **10** |
| NMRA S-7 Classic, height | 30 → 14.8 | 42 → 14.9 | **15** |
| NMRA S-7 Modern, height | 32 → 15.8 | 44 → 15.6 | **16** |
| NMRA S-7 Modern, width (2 × A) | 24 → 11.8 | 34 → 12.1 | **12** |

**NEM 105 tunnels**, with its formulas and G = 3.2 mm:

| | Formula | T gauge |
|---|---|---|
| Height, no overhead wire | HL4 + ≈0.2 G | 11 + 0.6 ≈ **12 mm** |
| Height, with overhead wire | HL5 + ≈0.4 G | 13 + 1.3 ≈ **15 mm** |
| Width, single track | BL1 + 2 × 0.3 G | 10 + 1.9 ≈ 12 mm, less than the **12.5 mm roadbed**, which sets the width |
| Width, double track | add the track spacing (12.5 mm) | 12.5 + 12.5 = **25 mm** |

## Eishindo's cars

David K. Smith's technical reference gives the sizes of three Eishindo cars
([103 Series](http://davidksmith.com/modeling/resources/t-gauge/tech_1.htm),
[Hankyu 9000 Series](http://davidksmith.com/modeling/resources/t-gauge/tech_3.htm),
[KIHA 40 Series](http://davidksmith.com/modeling/resources/t-gauge/tech_4.htm); retrieved 2026-11-10):

| Car | Length, less couplers | Truck spacing | Width | Rail head to roof |
|---|---|---|---|---|
| 103 Series (EMU, pantographs) | 44 | 31 | 6.7 | 8.5 |
| Hankyu 9000 Series (EMU, pantographs) | 41.2 | 28 | 6.1 | 8.6 |
| KIHA 40 Series (diesel railcar) | 47.0 | 31.4 | 6.9 | **9.2** |

The roof heights are "less roof details", so pantographs and vents add to them. Eishindo's other models aren't covered.
Every height above is under the scaled NEM figure with overhead wire (13 mm).

**On a curve,** a car swings out at its ends and in at its middle. Hand calculation for the KIHA 40, the longest, on
R120, Eishindo's tightest curve: the truck centres lie on the curve, 15.7 mm either side of the car's middle, so the
car's centreline is √(120² − 15.7²) = 118.97 mm from the curve's centre. Its middle's inner side is then at
118.97 − 3.45 = 115.52 (4.5 mm inside the track centre), and its outer end corners at √(23.5² + 122.42²) = 124.65
(4.7 mm outside). So a car needs at most **4.7 mm either side** of the track centre, less than half the roadbed
(6.25 mm). Two cars on neighbouring tracks, 12.5 mm apart, keep at least 12.5 − 4.7 − 4.5 = 3.3 mm between them.

**Minimum radius:** Smith's track table gives **120 mm**, Eishindo's smallest curve; no Eishindo car is listed as
needing more.

## Track height

Smith's [track table](http://davidksmith.com/modeling/resources/t-gauge/tech_2.htm): the roadbed with the rail is
**3.55 mm** high (average), rail 1.0 mm. Flex track has no roadbed and sits lower; a printed roadbed under it brings it to
the same height.

## Grades

No figure from Eishindo, TGauge.com or Smith was found, and no forum report of a grade tried with a whole train.

- **Grip isn't the limit.** The powered cars' wheels are magnets and the rails steel, so a car is held to the track by
  magnetism rather than its weight. [Wikipedia](https://en.wikipedia.org/wiki/T_gauge) says this lets powered units
  "climb acute grades as steep as 45 degrees", and a Japanese blogger
  ([日ノ出前検車区](https://hinodemaeinspection.hatenablog.com/entry/20200501/1588310366), taking a power unit apart)
  says it runs even up a vertical wall.
- **Power is.** The same blogger found the unit too weak to drag even a small N scale car. A train's powered cars pull
  its unpowered ones uphill on a 4.5 V supply (Wikipedia; the controller runs on three AA cells): two powered cars of
  four in the 103 and 9000 sets (Smith).
- So the planner keeps the Z default, **4%**, for short trains, until a test fit measures what an Eishindo set climbs.
- **Curve drag:** no T gauge figure. N's rule of thumb, 4.445 mm ÷ radius ([`clearances.md`](clearances.md)), scaled by
  the gauges (3.2 ÷ 9), is **1.6 mm ÷ radius** (4.445 × 3.2 ÷ 9 = 1.58). R120 then adds 1.3%, R145 1.1% and
  R157.5 1.0%. Derived, not measured; magnetic wheels press harder on the rails than the cars' weight alone, so the real
  drag may be higher.

## Used in the designer

- **Levels are 30 mm apart** (tile top to tile top), with **8 mm tiles**. With track 3.55 mm tall, that leaves
  **30 − 8 − 3.55 = 18.4 mm above the lower rail**: more than the scaled NEM tunnel height with overhead wire (15 mm) and
  NMRA Modern (16 mm), and twice the tallest car's roof (9.2 mm). In proportion to the track, as Hex TRAK's 60 mm and
  the Z systems' 50 mm.
- **Default grade limit 4%**, for short trains, as Z. At 4% a ramp climbs one level in 30 ÷ 0.04 = 750 mm of track,
  about 4 straight tiles of 180 mm (five give 30 ÷ 900 = 3.3%).
- **Curve drag 1.6 mm ÷ radius**, N's rule scaled to T (above).
- **Train half-width 6.25 mm,** half the roadbed: wider than half the scaled NMRA Modern outline (6 mm) and the 4.7 mm a
  car swings out to on R120. Track keeps more than post side + 6.25 mm from the centre of a level support post.
- **Posts with 8 mm sides,** as the other systems, with 22 mm visible between the tiles: track keeps more than
  8 + 6.25 = 14.25 mm from a post centre. On the 180 mm hex the tile research's track comes no nearer than about 34 mm, so the
  posts limit no tile.
- **Safe radius 120 mm,** Eishindo's smallest curve and stated minimum: the parts list advises checking the models only
  below it, which no T gauge tile uses.
