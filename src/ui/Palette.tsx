import { useState } from 'react';
import { paletteTabs } from '../catalog/tiles';
import { useEditor } from '../state/editorStore';
import { TileThumbnail } from './HexTile';

const TABS = paletteTabs();

export function Palette() {
  const startDrag = useEditor((s) => s.startDrag);
  const [active, setActive] = useState(TABS[0].category);
  const tiles = TABS.find((tab) => tab.category === active)?.tiles ?? [];

  return (
    <nav className="palette" aria-label="Tile palette">
      <div className="palette-tabs" role="tablist">
        {TABS.map((tab) => (
          <button
            key={tab.category}
            role="tab"
            id={`tab-${tab.category}`}
            aria-selected={tab.category === active}
            aria-controls="palette-panel"
            className="palette-tab"
            onClick={() => setActive(tab.category)}
          >
            {tab.label} <span className="count">{tab.tiles.length}</span>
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
