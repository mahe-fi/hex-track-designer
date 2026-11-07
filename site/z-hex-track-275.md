<script setup>
import { data } from './data/z-hex-track-275.data';
import SystemFacts from './.vitepress/theme/components/SystemFacts.vue';
import TileCatalog from './.vitepress/theme/components/TileCatalog.vue';
</script>

# Z Hex Track 275

Hex TRAK in Z scale with stock Rokuhan track only, on a 275 mm hex: nothing is bent or printed for the track. Choose
it under **New** in the designer. It has fewer tiles than [Z Hex Track 220](/z-hex-track-220), on a larger hex.

::: warning Not yet tried on real track
The tile sizes come from Rokuhan's published figures and still need a test fit with real track. You can help: see
[Test fit](/test-fit).
:::

<SystemFacts :facts="data.facts" />

## Track

- **Straights:** the hex is a 220 mm and a 55 mm straight (S220 + S55) across. The parts list can lay the S220 from
  2 × S110 or 4 × S55 instead (Build options); only the S220 has a power feed point.
- **Curves:** a 60° curve is two Rokuhan 30° curves with a 25 mm straight at each end: R195 on the middle lane, R220 one
  lane out. There is no curve on the inner lane, which would need R170 in 30° pieces.
- **Lane changes:** an S-track is two R490 13° curves and an S55; a curve can also change lane, two S25s then R195 and
  R220 30°, ending one lane out.
- **Turnouts and the double crossover** are stock Rokuhan pieces, each with an S55 to fill the hex.
- **Tile joints:** the tile edges are bare. Each joint where track crosses takes 2 metal rail joiners and 1 plastic
  roadbed joiner, which the parts list counts.

## Tiles

Every tile the designer offers, grouped as in its palette. The pieces are those for one tile; the parts list adds them up
for a layout and rounds them up to Rokuhan's packs.

<TileCatalog :catalog="data.catalog" />
