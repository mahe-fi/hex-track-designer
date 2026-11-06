<script setup>
import { data } from './data/hex-trak-n.data';
import SystemFacts from './.vitepress/theme/components/SystemFacts.vue';
import TileCatalog from './.vitepress/theme/components/TileCatalog.vue';
</script>

# Hex TRAK

The original Hex TRAK, in N scale with KATO Unitrack, as it was designed. Every tile is built from stock Unitrack pieces; nothing is cut.

::: tip Some tiles still need a test fit
The #6 turnout, the compact turnout and the wide S-track tiles are worked out from KATO's figures, not yet laid with
real track. You can help: see [Test fit](/test-fit).
:::

<SystemFacts :facts="data.facts" />

## Track

- **Straights:** the hex is one 248 mm straight (20-000) across. The parts list can lay it from 2 × 124, 186 + 62 or
  4 × 62 instead (Build options).
- **Curves:** a 60° curve joins two edges with one edge between them: R216 on the middle lane, R249 one lane out. Each
  is a 45° and a 15° piece; the parts list can lay the 45° as 3 × 15° instead.
- **Lane changes:** an S-track is two R481 15° curves; a wide S moves two lanes.
- **Turnouts:** the compact turnout (R150), #4 and #6 turnouts, the #2 wye, and the double-track crossover.
- **Power:** feeding power is up to the builder; KATO's terminal unijoiners (24-818) fit at any tile edge.

## Tiles

Every tile the designer offers, grouped as in its palette. The pieces are those for one tile; the parts list adds them up
for a layout and rounds them up to KATO's packs.

<TileCatalog :catalog="data.catalog" />
