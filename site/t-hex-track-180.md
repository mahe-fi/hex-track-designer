<script setup>
import { data } from './data/t-hex-track-180.data';
import SystemFacts from './.vitepress/theme/components/SystemFacts.vue';
import TileCatalog from './.vitepress/theme/components/TileCatalog.vue';
</script>

# T Hex Track 180

Hex TRAK in T gauge (1:450), with Eishindo's stock track on a 180 mm hex: nothing is bent or printed for the track.
Choose it under **New** in the designer.

::: warning Not yet tried on real track
The tile sizes come from the published figures for Eishindo's track and still need a test fit with real track. You can
help: see [Test fit](/test-fit).
:::

<SystemFacts :facts="data.facts" />

## Track

- **Straights:** the hex is a 120 mm and a 60 mm straight (S120 + S60) across. The parts list can lay the S120 from
  2 × S60 or 4 × S30 instead (Build options).
- **Curves:** a 60° curve is two 30° curves: R157.5 on the middle lane, R145 on the inner lane. The outer lane's curve is
  R132.5 + S30 + R145, so it can't run beside the others. The curves end up to 1.7 mm off the tile edge.
- **Lane changes:** an S-curve moves the track one lane over, two of them two lanes. A curve can also change lane, with
  curves down to R120.
- **Turnouts** are stock Eishindo pieces, with S60 + S30 or an S-curve to fill the hex. There is no crossover.
- **Crossings:** the 30° and 90° crossings sit at 15° to the hex, with R120 curves on each end. The lane swap takes two
  tracks across each other on the 30° crossing.
- **Tile joints:** each track end carries its own joiner, so the tile edges need no loose parts.

## Tiles

Every tile the designer offers, grouped as in its palette. The pieces are those for one tile; the parts list adds them up
for a layout and rounds them up to Eishindo's packs.

<TileCatalog :catalog="data.catalog" />
