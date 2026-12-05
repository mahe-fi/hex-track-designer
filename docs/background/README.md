# Background material and where it comes from

Every outside source the planner relies on, with where it was downloaded from. Third-party documents are **not** kept in
this repository; link to them instead. To read one locally, download it into this folder: `docs/background/*.pdf` is
ignored by git.

## Hex TRAK

- **The HEX TRAK deck:** Terry Moore, *Hex-TRAK Introduction* ("HEX TRAK Expanded", 28 slides, scanned, no text layer).
  Published by NTRAK at
  [HEX-TRAK_240903_095724.pdf](https://ntrak.org/resources/Documents/HEX-TRAK_240903_095724.pdf), linked from the
  Hex-TRAK section of [NTRAK's Mini Modules page](https://ntrak.org/Mini-Modules#hex). We first got it from a post in an
  N scale Facebook group (2026-10-20); the NTRAK copy was checked to be the same file on 2026-10-31 (SHA-256
  `f19ccc3651b9cb98b9df96d7d27862696ae88cc94aa624fb2e0d1d26da762420`). The geometry checks, part numbers and tile
  catalog taken from it are in [`../design.md`](../design.md) §2; slide numbers in the code and tests refer to this deck.
- **The system itself:** originated by Justin (TableTopRailroad YouTube channel) and developed with Train Trax UK, who
  sell the MDF modules: [traintrax.co.uk/hex-trak](https://traintrax.co.uk/hex-trak) (248 mm across the flats, about 286 mm point to
  point). Launched in August 2024
  ([World of Railways](https://www.world-of-railways.co.uk/News/train-trax-js-models-launch-the-hex-trak-modular-system-for-n-gauge)).
  No licence or written terms of use were found (2026-10-31). Community: the Facebook group
  [The Hex Trak Hive](https://www.facebook.com/groups/924449766015358/).
- **Train Trax UK's MDF modules** (read 2026-11-04): laser cut from
  6 mm MDF. [Standard modules](https://traintrax.co.uk/standard-hex-trak-modules-pack-3), pack of 3, 248 mm across the
  flats, 12 mm thick; the Double-Height Module, a 12 mm lower tile with an upper one 60 mm above it (72 mm overall), the
  upper part removable, described on [traintrax.co.uk/hex-trak](https://traintrax.co.uk/hex-trak); the
  [Embankment module](https://traintrax.co.uk/embankment-hex-trak-module), single track, 60 mm between levels. No ramp or
  incline module is sold.
- **How they are built** (product photos, read 2026-11-07): a Standard Module is a 6 mm plate on six small hexagonal
  6 mm feet near its corners; a feeder wire goes down through a hole in the plate. The
  [Double-Height Module](https://traintrax.co.uk/double-height-hex-trak-module) (sold singly) holds its upper deck on six
  box-shaped supports, one at each corner, slotted into both decks; the lower deck takes track "on each of the 2 levels",
  through the opening in the middle of each edge, and the upper deck lifts off. The Embankment Module (sold singly) is a
  straight or curved single-track deck on walls over a full lower hex, with room for track, a road or a river under it.
  Modules can be ordered with straights or R216 curves fitted.
- **Train Trax UK's partial modules** (read 2026-11-06), for squaring off a layout's edges, both 12 mm thick, from 6 mm
  MDF, in pairs. No corner piece is sold.
  - [Half Hex-TRAK modules](https://traintrax.co.uk/half-hex-trak-modules-pack-2): "124mm (across the flat edges) by
    286mm (point-to point)", fitted with "216mm radius curves (Kato 20-170 & 20-171)", "used in place of full modules on
    an edge, to save some space".
  - [Edge Hex-TRAK modules](https://traintrax.co.uk/edge-hex-trak-modules-pack-2): "248mm (across the flat edges) by
    213mm", fitted with "either 248mm of straight track (Kato 20-000) or 216mm radius curves (Kato 20-170 & 20-171)", to
    fit a 600 mm table. "A circle of 4 edge modules and 2 half modules measures 499mm wide by 575mm deep. An oval of 6
    edge modules and 2 half modules measures 747mm wide by 575mm deep", growing in 248 mm steps. Dimension drawings are
    on the product page (images only).
  - *The shapes, worked out from these figures* (the pages don't say where the cuts are): the half module is a hex
    cut in two along its long diagonal, point to point: 124 × 286.4, three edges and the cut. The edge module is a hex
    with one point cut off along the line through the two neighbouring corners: 248 × 214.8 (stated as 213, so the cut
    is probably about 2 mm further in, shortening the two edges beside it a little): four edges and the cut. The
    track fits: on the half module the curve between its two slanted edges comes no nearer the cut than 33 mm; on the
    edge module the straight and the curves from a side edge to a far slanted edge stay below the cut. Check: with
    straights running across the page, the circle is a ring of six round an empty hex: two edge modules above (points cut off at
    the top), two below (at the bottom), and a half module at each side, its cut facing out. Its width is 2 × 248 = 496
    (stated 499), its depth 71.6 + 2 × 214.8 + 71.6 = 572.8 (stated 575); the oval adds one edge module above and one
    below, 248 wider. Half modules square off the sides a layout's rows step out at, edge modules its top and bottom.

### Asked about this project

The planner's name, the credit, the use of the deck and the Z scale variants were put to HEX TRAK's creators by email on
2026-11-03. Answers, as of 2026-11-11:

- **Train Trax UK:** fine to publish. The scales are to be kept apart: the Z scale variants are to be called **Z Hex
  TRAK**, clearly. The spelling of the name (HEX TRAK, Hex TRAK, Hex-TRAK…) is asked and not yet answered.
- **Terry Moore** (the deck): praised the work and asked for no changes.
- **Justin** (TableTopRailroad): no answer.

## Track systems

- **KATO Unitrack (N):** [`kato-unitrack-lineup.md`](kato-unitrack-lineup.md), compiled from
  [unitrack-kato.com](https://www.unitrack-kato.com/lineup-en) and KATO's catalog PDFs (links in that file). The
  [Unitrack system chart](https://www.unitrack-kato.com/_files/ugd/241d2f_061a8baf9ab84b3d8d67f16bb8e33826.pdf) confirms
  the compact turnout's straight leg ([`../design.md`](../design.md) §2).
- **Rokuhan (Z):** [`rokuhan-track-lineup.md`](rokuhan-track-lineup.md), compiled from
  [rokuhan.com](https://rokuhan.com/products/track/) product pages and instruction manuals (links in that file).
- **Eishindo (T gauge):** [`eishindo-track-lineup.md`](eishindo-track-lineup.md), compiled from David K. Smith's
  [T gauge track reference](http://davidksmith.com/modeling/resources/t-gauge/tech_2.htm) and TGauge.com's product pages
  (links in that file).

## Clearances and grades

[`clearances.md`](clearances.md), from:

- MOROP [NEM 102](https://www.morop.eu/images/NEM_register/NEM_E/nem102_en_2019_20231122.pdf) and
  [NEM 105](https://morop.eu/images/NEM_register/NEM_E/nem105_en_2013_20170903.pdf);
- NMRA S-7, via an
  [archived copy](https://web.archive.org/web/2016/http://www.nmra.org/sites/default/files/standards/sandrp/pdf/s-7_2012.02.pdf);
- forum threads on trains.com about N scale grades (links in that file).

[`clearances-z.md`](clearances-z.md), the Z scale counterpart, from the same NEM 102, NEM 105 and NMRA S-7 documents
(their Z rows), and Märklin users' forum threads and Wikipedia on Z scale grades (links in that file).

[`clearances-t.md`](clearances-t.md), the T gauge counterpart: no standard covers T gauge, so its figures are the Z and N
rows scaled by the gauges. Car sizes and track height from David K. Smith's T gauge technical reference
([103 Series](http://davidksmith.com/modeling/resources/t-gauge/tech_1.htm),
[Hankyu 9000 Series](http://davidksmith.com/modeling/resources/t-gauge/tech_3.htm),
[KIHA 40 Series](http://davidksmith.com/modeling/resources/t-gauge/tech_4.htm),
[track](http://davidksmith.com/modeling/resources/t-gauge/tech_2.htm)); magnetic wheels and grades from
[Wikipedia](https://en.wikipedia.org/wiki/T_gauge) and a Japanese blog post taking a power unit apart
([日ノ出前検車区](https://hinodemaeinspection.hatenablog.com/entry/20200501/1588310366)).

## Made here

Everything else in `docs/` and the repository is our own work: the research results in [`../research/`](../research/)
(`pnpm research`, `pnpm research:rokuhan`, `pnpm research:eishindo`), the figures in [`../z-hex-track/`](../z-hex-track/)
(`scripts/rokuhan-figures.mjs`) and [`../palette/`](../palette/) (`scripts/palette-screenshots.mjs`), the CAD models and the test-fit templates.
