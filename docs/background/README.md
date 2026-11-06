# Background material and where it comes from

Every outside source the planner relies on, with where it was downloaded from. Third-party documents are **not** kept in
this repository; link to them instead. To read one locally, download it into this folder: `docs/background/*.pdf` is
ignored by git.

## HEX TRAK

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

## Track systems

- **KATO Unitrack (N):** [`kato-unitrack-lineup.md`](kato-unitrack-lineup.md), compiled from
  [unitrack-kato.com](https://www.unitrack-kato.com/lineup-en) and KATO's catalog PDFs (links in that file). The
  [Unitrack system chart](https://www.unitrack-kato.com/_files/ugd/241d2f_061a8baf9ab84b3d8d67f16bb8e33826.pdf) confirms
  the compact turnout's straight leg ([`../design.md`](../design.md) §2).
- **Rokuhan (Z):** [`rokuhan-track-lineup.md`](rokuhan-track-lineup.md), compiled from
  [rokuhan.com](https://rokuhan.com/products/track/) product pages and instruction manuals (links in that file).

## Clearances and grades

[`clearances.md`](clearances.md), from:

- MOROP [NEM 102](https://www.morop.eu/images/NEM_register/NEM_E/nem102_en_2019_20231122.pdf) and
  [NEM 105](https://morop.eu/images/NEM_register/NEM_E/nem105_en_2013_20170903.pdf);
- NMRA S-7, via an
  [archived copy](https://web.archive.org/web/2016/http://www.nmra.org/sites/default/files/standards/sandrp/pdf/s-7_2012.02.pdf);
- forum threads on trains.com about N scale grades (links in that file).

[`clearances-z.md`](clearances-z.md), the Z scale counterpart, from the same NEM 102, NEM 105 and NMRA S-7 documents
(their Z rows), and Märklin users' forum threads and Wikipedia on Z scale grades (links in that file).

## Made here

Everything else in `docs/` and the repository is our own work: the research results in [`../research/`](../research/)
(`pnpm research`), the figures in [`../rokuhan-z/`](../rokuhan-z/) (`scripts/rokuhan-figures.mjs`) and
[`../palette/`](../palette/) (`scripts/palette-screenshots.mjs`), the CAD models and the test-fit templates.
