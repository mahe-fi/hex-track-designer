# Z scale clearances and grades, for multi-level layouts

Collected 2026-11-01 for milestone Z.5 of [`../rokuhan-z-scale.md`](../rokuhan-z-scale.md), the Z counterpart of
[`clearances.md`](clearances.md) (N scale). The decisions taken from it are at the end. All heights are measured from the
**top of the rail** of the lower track. Z scale gauge G = 6.5 mm.

## European: MOROP NEM

**NEM 102, Area Clearances on Straight Track** (edition 2019, revised 2023-11-22), the same document as for N; its table
gives every scale side by side.
Source: [nem102_en_2019_20231122.pdf](https://www.morop.eu/images/NEM_register/NEM_E/nem102_en_2019_20231122.pdf)

| Dimension | Z, mm | N, mm | Meaning |
|---|---|---|---|
| BL1 | 20 | 27 | full width of the clearance outline (centred on the track) |
| BL2 | 14 | 18 | width at the rail tops |
| BL3 | 18 (17*) | 25 (23*) | width at the bottom, beside the rails |
| HL1 / HL2 | 4.5 / 5 | 6 / 7 | heights of the lower steps |
| HL3 | 18 | 25 | height of the straight sides |
| **HL4** | **23** | **31** | **total height, without overhead wire** |
| BL4 / BL5 | 16 / 13 | 22 / 18 | widths at the top, with overhead wire |
| **HL5** | **27** | **37** | **total height with overhead wire** (lowest wire position) |

\* Only when all rolling stock meets NEM 301, or has been tested.

**NEM 105, Tunnel Profiles**, with the same formulas as in [`clearances.md`](clearances.md):

| | Formula | Z scale |
|---|---|---|
| Height, no overhead wire | HL4 + ≈0.2 G | 23 + 1.3 ≈ **24 mm** |
| Height, with overhead wire | HL5 + ≈0.4 G | 27 + 2.6 ≈ **30 mm** |
| Width, single track | BL1 + 2 × 0.3 G | 20 + 3.9 ≈ **24 mm** |
| Width, double track | add the track spacing (Rokuhan 25 mm) | 24 + 25 ≈ **49 mm** |

## North American: NMRA S-7

**NMRA S-7, Clearances** (February 2012), the same document as for N. Its tables give each scale's figures in millimetres
as well. H is the height above the rail top; A is half the width at the widest point. The Old Time table has no Z row.
Source: [s-7_2012.02.pdf (archived)](https://web.archive.org/web/2016/http://www.nmra.org/sites/default/files/standards/sandrp/pdf/s-7_2012.02.pdf).

| Era | Z: H, height | Z: width (2 × A) | N: H | N: width |
|---|---|---|---|---|
| Classic (1920–1969) | **30 mm** | 20 mm | 42 mm | 28 mm |
| Modern (post-1983) | **32 mm** | 24 mm | 44 mm | 34 mm |

## Rokuhan track height

Not published: Rokuhan's product pages give lengths and radii only, and no retailer or forum figure was found. A Rokuhan
straight's "product size" (0.6 × 23.5 × 1.6 cm for the 220 mm straight) looks like the packet, not the track. Planned
as **at most 6 mm**, deck to rail top; to measure with the test-fit kit (milestone Z.2).

## Grade advice for Z scale

No NEM or NMRA limit, and no figure from Märklin's or Rokuhan's own documents, was found. Advice from Z modellers
([Z scale, Wikipedia](https://en.wikipedia.org/wiki/Z_scale);
[Z scale grades](https://www.marklin-users.net/forum/posts/m79896-Z-Scale-grades),
[What is the absolute maximum % for track incline](https://www.marklin-users.net/forum/posts/t31533-What-is-the-absolute-maximum---for-tracks-incline),
on the Märklin users' forum):

- About **2%** for trains of about six four-axle cars; Z locomotives are light, which limits what they pull uphill.
- Up to **4%** for short trains; one forum member reports 4% as Märklin's recommended maximum.
- Modellers add weight (lead, tungsten powder) to locomotives to climb better.
- **Curve drag:** no Z figure found. N's rule of thumb, 4.445 mm ÷ radius (see [`clearances.md`](clearances.md)), is
  scaled here by the gauges (6.5 ÷ 9), to **3.2 mm ÷ radius**: derived, not measured. R165.5 then adds 1.9%, R190.5
  1.7% and R215.5 1.5%.

## Decided (2026-11-01)

- **Levels are 50 mm apart** (tile top to tile top), with **10 mm tiles** as in N. With Rokuhan track at most 6 mm tall,
  that leaves **≥ 34 mm above the lower rail**: more than NEM with overhead wire (27 mm, a 30 mm tunnel) and NMRA Modern
  (32 mm), as HEX TRAK's 60 mm does in N.
- **Default grade limit 4%**, for short trains; layouts with longer trains can set less. At 4% a ramp climbs one level in
  1250 mm of track, about 6 straight tiles.
- **Curve drag 3.2 mm ÷ radius**, N's rule scaled to Z (above).
- **Train half-width 12 mm**, half NMRA Modern's 24 mm width, as N uses half of its 34 mm. Track keeps at least post side
  + 12 mm from the centre of a level support post.
