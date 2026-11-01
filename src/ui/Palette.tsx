import { useMemo, useState } from 'react';
import { paletteTabs, simplestFirst, TRACK_FILTERS, usesFlex, type PaletteTabId, type TrackFilter } from '../catalog/palette';
import { tileType } from '../catalog/tiles';
import { fitsFor, hexNeeds, type Fit } from '../state/fitsHere';
import { useEditor } from '../state/editorStore';
import { TileThumbnail } from './HexTile';
import { systemOf } from '../state/document';

const filterLabel = (f: TrackFilter) => (f === 'all' ? 'All' : f === 3 ? '3+' : String(f));

export function Palette() {
  const startPaletteDrag = useEditor((s) => s.startPaletteDrag);
  const system = useEditor((s) => systemOf(s.doc));
  const trackFilter = useEditor((s) => s.doc.trackFilter);
  const flexTrack = useEditor((s) => s.doc.flexTrack);
  const { setTrackFilter, setFlexTrack, pickHex, placeFit } = useEditor.getState();
  const doc = useEditor((s) => s.doc);
  const targetHex = useEditor((s) => s.targetHex);
  const activeLevel = useEditor((s) => s.activeLevel);
  // "Fits here": with an empty hex picked, the tiles that connect to the track ends around it, whatever the track
  // filter says (flex track still counts), simplest first.
  const fits = useMemo(() => {
    if (!targetHex) return null;
    const all = fitsFor(system, hexNeeds(system, doc, targetHex, activeLevel));
    return all
      .filter((f) => flexTrack || !usesFlex(system, tileType(system, f.typeId)))
      .sort((a, b) => simplestFirst(system, tileType(system, a.typeId), tileType(system, b.typeId)));
  }, [system, doc, targetHex, activeLevel, flexTrack]);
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
              disabled={fits !== null}
              onClick={() => setTrackFilter(f)}
              title={
                f === 'all'
                  ? 'Show tiles with any number of tracks'
                  : `Show tiles with ${filterLabel(f)} ${f === 1 ? 'track' : 'tracks'}`
              }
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
      {fits ? (
        <FitsList fits={fits} onShowAll={() => pickHex(null)} onPlace={placeFit} startDrag={startPaletteDrag} />
      ) : (
        <>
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
        </>
      )}
    </nav>
  );
}

/** The tiles that fit the picked hex, each in the rotation it fits: a click puts it there, a drag works as usual. */
function FitsList({
  fits,
  onShowAll,
  onPlace,
  startDrag,
}: {
  fits: Fit[];
  onShowAll: () => void;
  onPlace: (fit: Fit) => void;
  startDrag: (typeId: string, pointer: { x: number; y: number }, rotation: number) => void;
}) {
  const system = useEditor((s) => systemOf(s.doc));
  return (
    <section aria-label="Fits here">
      <div className="palette-fits-header">
        <span>
          Fits here <span className="count">{fits.length}</span>
        </span>
        <button onClick={onShowAll} title="Back to every tile (or click elsewhere on the layout)">
          Show all
        </button>
      </div>
      {fits.length === 0 ? (
        <p className="palette-empty">No tile joins the track here (flex track is off, or the ends can't be met at once).</p>
      ) : (
        <ul>
          {fits.map((f) => {
            const t = tileType(system, f.typeId);
            return (
              <li
                key={`${f.typeId}:${f.rotation}`}
                className="palette-item"
                title={`${t.name}: click to put it here`}
                onPointerDown={(e) => {
                  if (e.button !== 0) return;
                  e.preventDefault();
                  startDrag(f.typeId, { x: e.clientX, y: e.clientY }, f.rotation);
                }}
                onClick={() => onPlace(f)}
              >
                <TileThumbnail tile={t} rotation={f.rotation} />
                <span>{t.name}</span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
