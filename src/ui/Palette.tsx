import { useState } from 'react';
import { TILE_TYPES, type TileType } from '../catalog/tiles';
import { useEditor } from '../state/editorStore';
import { TileThumbnail } from './HexTile';

const CATEGORY_NAMES: Record<TileType['category'], string> = {
  straight: 'Straight',
  curve: 'Curves',
  turnout: 'Compact',
  's-track': 'S-track',
  'wide-s': 'Wide S',
  turnout4: '#4',
  'turnout4-combo': '#4 combos',
  turnout6: '#6',
  'turnout6-combo': '#6 combos',
  crossover: 'Crossover',
};

/** Every tile in the catalog, grouped by category, in catalog order. */
function groups(): [TileType['category'], TileType[]][] {
  const byCategory = new Map<TileType['category'], TileType[]>();
  for (const t of TILE_TYPES) byCategory.set(t.category, [...(byCategory.get(t.category) ?? []), t]);
  return [...byCategory];
}

const GROUPS = groups();

export function Palette() {
  const startDrag = useEditor((s) => s.startDrag);
  const [active, setActive] = useState(GROUPS[0][0]);
  const tiles = GROUPS.find(([c]) => c === active)?.[1] ?? [];

  return (
    <nav className="palette" aria-label="Tile palette">
      <div className="palette-tabs" role="tablist">
        {GROUPS.map(([category, list]) => (
          <button
            key={category}
            role="tab"
            id={`tab-${category}`}
            aria-selected={category === active}
            aria-controls="palette-panel"
            className="palette-tab"
            onClick={() => setActive(category)}
          >
            {CATEGORY_NAMES[category] ?? category} <span className="count">{list.length}</span>
          </button>
        ))}
      </div>
      <ul id="palette-panel" role="tabpanel" aria-labelledby={`tab-${active}`}>
        {tiles.map((t) => (
          <li
            key={t.id}
            className="palette-item"
            title={`${t.name}: drag onto the layout`}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.preventDefault();
              startDrag({ typeId: t.id, rotation: 0, pointer: { x: e.clientX, y: e.clientY } });
            }}
          >
            <TileThumbnail tile={t} />
            <span>{t.name}</span>
          </li>
        ))}
      </ul>
    </nav>
  );
}
