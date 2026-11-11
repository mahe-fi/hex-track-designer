<script setup>
import { withBase } from 'vitepress';
import { data as kits } from './data/test-fit.data';
</script>

# Test fit

Many tiles in the designer are worked out from the track makers' published figures and have never been laid with real
track: all the Rokuhan and Eishindo tiles, and the Hex TRAK tiles the designer adds to the deck's own, such as the #6 turnout. A test
fit checks them on paper before anyone prints a tile: full-size sheets with a tile's track drawn on them, to lay real
track on.

## What a test fit checks

- **Do the track ends meet the tile edges?** Each sheet is one tile from the designer's catalog at full size. Laid on
  it, the track should end on the tick marks at the edges, where the next tile's track begins. The designer allows a
  track end to miss by up to 3 mm for KATO, whose Unijoiners take some play, 1 mm for Rokuhan, whose joiners have
  little, and 2 mm for Eishindo; the sheet says how much each track is expected to miss.
- **Do the pieces measure what the maker publishes?** Curves and turnouts that come out longer or shorter show up as a
  larger miss.
- **Is Rokuhan's double crossover track spacing 25 mm?** Rokuhan doesn't publish it.
- **Do Eishindo's crossings cross at the middle of their 60 mm legs?** The sellers don't say where they cross.
- **Do your trains run through?** Try your longest models through the tightest curve and the turnouts.

## The kits

One kit per hex system. Hex TRAK's, Z Hex Track 275's and T Hex Track 180's are paper only; Z Hex Track 220 adds the
printed guides its flex-track curves are bent on.

<div v-for="kit in kits" :key="kit.id">
  <h3 :id="kit.id">{{ kit.system }}</h3>
  <table>
    <thead><tr><th>File</th><th>What it is</th><th>Size</th></tr></thead>
    <tbody>
      <tr v-for="f in kit.files" :key="f.name">
        <td><a :href="withBase(f.href)" download target="_self">{{ f.name }}</a></td>
        <td>{{ f.description }}</td>
        <td>{{ f.size }}</td>
      </tr>
    </tbody>
  </table>
  <table>
    <thead><tr><th>Sheet</th><th>Tile</th><th>Track, pieces in laying order</th><th>Expected miss</th></tr></thead>
    <tbody>
      <template v-for="s in kit.sheets" :key="s.id">
        <tr v-for="(t, i) in s.tracks" :key="s.id + i">
          <td>{{ i === 0 ? s.id : '' }}</td>
          <td>{{ i === 0 ? s.tile : '' }}</td>
          <td>{{ t.label }}</td>
          <td>{{ t.expected }}</td>
        </tr>
      </template>
    </tbody>
  </table>
</div>

## Printing

- **Sheets:** print at **100% / actual size**, never "fit to page". Each sheet has a 100 mm bar: measure it first. If it
  isn't 100 mm, the printer scaled the sheet and it can't check fits.
- **On A4:** each sheet is two landscape pages that overlap by 25 mm. Lay the bottom page over the top one so the dashed
  lines meet, and tape them. T Hex Track 180's sheets are one A4 page each.
- **Guides (Z Hex Track 220):** print flat side down, without supports; they are 4.1 mm tall. The channel is 16.4 mm wide, for
  Rokuhan's 16 mm roadbed. Measure the flex track's roadbed pieces first; for another width, make the guide from the
  [OpenSCAD model](https://github.com/mahe-fi/hex-track-designer/tree/main/models/curve-guide) (its `roadbed` and `play`
  settings).

## Laying the track

1. Lay the pieces on their lines, joined as usual, starting at one edge with the end of the first piece on the edge's
   tick. The ticks across the track mark where pieces should join.
2. At the far end, measure how far the track end is from its tick, **along** the track and **across** it.
3. For a flex-track curve, put the guide on its line, bend the flex track (R016) in it, cut it and join it to stock track
   at both ends as its manual describes. Pin it, take the guide off, and check it keeps its curve.
4. Also try a joiner on one rail only at a tile edge, and two long coaches side by side on a double curve.

## Sending your results

Every result helps, a perfect fit as much as a miss. Open a
[test fit report](https://github.com/mahe-fi/hex-track-designer/issues/new?template=test_fit.yml) on GitHub (a free
account is needed) and fill in the form: the kit and sheets, what you measured, and photos if you can.

Results are checked and written into the kit's results table. Where a track misses by more than the designer allows, the
catalog changes: the tile is built from other pieces or taken out, so nobody prints a tile that doesn't fit.
