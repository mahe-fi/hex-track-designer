import { useMemo, useState } from 'react';
import { paletteTabs, TRACK_FILTERS, usesFlex, type PaletteTabId, type TrackFilter } from '../catalog/palette';
import { useEditor } from '../state/editorStore';
import { TileThumbnail } from './HexTile';
import { systemOf } from '../state/document';

const filterLabel = (f: TrackFilter) => (f === 'all' ? 'All' : f === 3 ? '3+' : String(f));

export function Palette() {
  const startPaletteDrag = useEditor((s) => s.startPaletteDrag);
  const system = useEditor((s) => systemOf(s.doc));
  const trackFilter = useEditor((s) => s.doc.trackFilter);
  const flexTrack = useEditor((s) => s.doc.flexTrack);
  const { setTrackFilter, setFlexTrack } = useEditor.getState();
  const hasFlex = useMemo(() => system.tiles.some((t) => usesFlex(system, t)), [system]);
  const tabs = useMemo(() => paletteTabs(system, { tracks: trackFilter, flex: flexTrack }), [system, trackFilter, flexTrack]);
  const [chosen, setChosen] = useState<PaletteTabId>(tabs[0].id);
  // A filter can empty the chosen tab; the first one stands in until it has tiles again.
  const active = tabs.find((tab) => tab.id === chosen) ?? tabs[0];

  return (
    <nav className="palette" aria-label="Tile palette">
      <div className="palette-filters">
        <div className="palette-tracks" role="group" aria-label="Tracks per tile">
          {TRACK_FILTERS.map((f) => (
            <button
              key={f}
              aria-pressed={trackFilter === f}
              onClick={() => setTrackFilter(f)}
              title={f === 'all' ? 'Show tiles with any number of tracks' : `Show tiles with ${filterLabel(f)} ${f === 1 ? 'track' : 'tracks'}`}
            >
              {filterLabel(f)}
            </button>
          ))}
        </div>
        {hasFlex && (
          <label className="palette-flex" title="Show tiles whose curves are flex track on a printed guide (placed tiles stay)">
            <input type="checkbox" checked={flexTrack} onChange={(e) => setFlexTrack(e.target.checked)} />
            Flex track
          </label>
        )}
      </div>
      <div className="palette-tabs" role="tablist">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            id={`tab-${tab.id}`}
            aria-selected={tab.id === active.id}
            aria-controls="palette-panel"
            className="palette-tab"
            onClick={() => setChosen(tab.id)}
          >
            {tab.label} <span className="count">{tab.count}</span>
          </button>
        ))}
      </div>
      <div id="palette-panel" role="tabpanel" aria-labelledby={`tab-${active.id}`}>
        {active.groups.map((group) => (
          <section key={group.section ?? ''} aria-label={group.section}>
            {group.section && <h3 className="palette-section">{group.section}</h3>}
            <ul>
              {group.tiles.map((t) => (
                <li
                  key={t.id}
                  className="palette-item"
                  title={`${t.name}: drag onto the layout${t.companionId ? ' (F mirrors it)' : ''}`}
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
          </section>
        ))}
      </div>
    </nav>
  );
}
