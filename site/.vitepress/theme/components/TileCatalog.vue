<script setup lang="ts">
import type { CatalogGroup } from '../../../../src/site/catalog';

/** A tile catalog: a card per tile with its picture and pieces, under the palette's headings (src/site/catalog.ts). */
defineProps<{ catalog: CatalogGroup[] }>();
</script>

<template>
  <section v-for="group in catalog" :key="group.heading" class="tile-group">
    <h3 :id="group.heading.toLowerCase().replace(/[^a-z0-9]+/g, '-')">{{ group.heading }}</h3>
    <div class="tile-cards">
      <figure v-for="tile in group.tiles" :key="tile.id" class="tile-card">
        <div class="tile-picture" v-html="tile.svg" />
        <figcaption>
          <strong>{{ tile.name }}</strong>
          <span v-if="tile.mirrorName" class="tile-mirror">Mirror image: {{ tile.mirrorName }}</span>
          <ul v-if="tile.pieces.length">
            <li v-for="p in tile.pieces" :key="p.item + p.description">{{ p.qty }} × {{ p.item }} {{ p.description }}</li>
          </ul>
          <span v-else class="tile-mirror">No track</span>
          <span v-if="tile.guides.length" class="tile-mirror">Printed guides: {{ tile.guides.join(', ') }}</span>
        </figcaption>
      </figure>
    </div>
  </section>
</template>

<style scoped>
.tile-cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
  gap: 16px;
}
.tile-card {
  margin: 0;
  font-size: 13px;
  line-height: 1.4;
}
.tile-picture {
  max-width: 120px;
  margin: 0 auto 6px;
}
.tile-card strong {
  display: block;
}
.tile-card ul {
  margin: 4px 0 0;
  padding-left: 1.1em;
}
.tile-card li {
  margin: 0;
}
.tile-mirror {
  display: block;
  color: var(--vp-c-text-2);
}
</style>
