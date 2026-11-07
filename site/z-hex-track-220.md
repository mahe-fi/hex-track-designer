<script setup>
import { data } from './data/z-hex-track-220.data';
import SystemFacts from './.vitepress/theme/components/SystemFacts.vue';
import TileCatalog from './.vitepress/theme/components/TileCatalog.vue';
</script>

# Z Hex Track 220

Hex TRAK in Z scale, with Rokuhan track on a smaller 220 mm hex. Choose it under **New** in the designer.

::: warning Not yet tried on real track
The tile sizes and the flex-track curves come from Rokuhan's published figures and still need a test fit with real track.
You can help: see [Test fit](/test-fit).
:::

<SystemFacts :facts="data.facts" />

## Track

- **Straights:** the hex is one 220 mm straight (Rokuhan S220) across.
- **Curves:** Rokuhan's stock curves don't fit a 60° turn on a 220 mm hex, so curves are flex track (R016) bent on a
  printed guide and pinned to the tile. One guide of each shape is enough; the parts list says which guides a layout needs. Flex track is
  drawn in its own colour in the designer; the palette's **Flex track** switch hides them.
- **Turnouts and the double crossover** are stock Rokuhan pieces.
- **Tile joints:** the tile edges are bare. Each joint where track crosses takes 2 metal rail joiners and 1 plastic
  roadbed joiner, which the parts list counts.

## Tiles

Every tile the designer offers, grouped as in its palette. The pieces are those for one tile; the parts list adds them up
for a layout and rounds them up to Rokuhan's packs.

<TileCatalog :catalog="data.catalog" />
