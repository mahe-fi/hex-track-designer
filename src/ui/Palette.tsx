import { useMemo, useState } from 'react';
import { paletteTabs } from '../catalog/tiles';
import { useEditor } from '../state/editorStore';
import { TileThumbnail } from './HexTile';
import { systemOf } from '../state/document';

export function Palette() {
  const startPaletteDrag = useEditor((s) => s.startPaletteDrag);
  const system = useEditor((s) => systemOf(s.doc));
  const tabs = useMemo(() => paletteTabs(system), [system]);
  const [active, setActive] = useState(tabs[0].category);
  const tiles = tabs.find((tab) => tab.category === active)?.tiles ?? [];

  return (
    <nav className="palette" aria-label="Tile palette">
      <div className="palette-tabs" role="tablist">
        {tabs.map((tab) => (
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
              startPaletteDrag(t.id, { x: e.clientX, y: e.clientY });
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
