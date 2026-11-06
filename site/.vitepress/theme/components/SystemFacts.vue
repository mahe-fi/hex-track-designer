<script setup lang="ts">
import type { SystemFacts } from '../../../../src/site/catalog';

/** A hex system's main figures, with its track as a table (src/site/catalog.ts). */
defineProps<{ facts: SystemFacts }>();
</script>

<template>
  <table>
    <tbody>
      <tr><th>Scale and track</th><td>{{ facts.scale }} scale, {{ facts.trackName }}</td></tr>
      <tr><th>Hex</th><td>{{ facts.acrossFlats }} mm across the flats, edges {{ facts.hexEdge.toFixed(1) }} mm</td></tr>
      <tr><th>Lanes</th><td>{{ facts.lanes }} per edge, {{ facts.laneSpacing }} mm apart</td></tr>
      <tr><th>Tile thickness</th><td>{{ facts.tileThickness }} mm</td></tr>
      <tr><th>Levels</th><td>{{ facts.levelSpacing }} mm apart, tile top to tile top</td></tr>
      <tr><th>Ramp grade limit</th><td>{{ facts.defaultGradeLimit }}% by default, curve drag included</td></tr>
      <tr><th>Safe curve radius</th><td>R{{ facts.safeRadius }}; the designer points out tighter curves</td></tr>
      <tr v-if="facts.jointParts"><th>Tile joints</th><td>{{ facts.jointParts }} per joint</td></tr>
    </tbody>
  </table>
</template>
