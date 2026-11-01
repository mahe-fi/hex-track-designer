import { useMemo, useState } from 'react';
import { paletteTabs, TRACK_FILTERS, usesFlex, type PaletteTabId, type TrackFilter } from '../catalog/palette';
import { tileType, type TileType } from '../catalog/tiles';
import { entryFit, fitsFor, hexNeeds, type Fit } from '../state/fitsHere';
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
  // "Fits here": with an empty hex picked, the usual tabs show only the tiles that connect to the track ends around it.
  const fits = useMemo(
    () => (targetHex ? fitsFor(system, hexNeeds(system, doc, targetHex, activeLevel)) : null),
    [system, doc, targetHex, activeLevel],
  );
  const hasFlex = useMemo(() => system.tiles.some((t) => usesFlex(system, t)), [system]);
  const tabs = useMemo(
    () =>
      paletteTabs(system, {
        tracks: trackFilter,
        flex: flexTrack,
        only: fits ? new Set(fits.map((f) => f.typeId)) : undefined,
      }),
    [system, trackFilter, flexTrack, fits],
  );
  const [chosen, setChosen] = useState<PaletteTabId>('straight');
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
          <label className="palette-flex" title="Show tiles whose curves are flex track, bent on a printed guide (placed tiles stay)">
            <input type="checkbox" checked={flexTrack} onChange={(e) => setFlexTrack(e.target.checked)} />
            Flex track
          </label>
        )}
      </div>
      {fits && (
        <div className="palette-fits-header" role="status">
          <span>
            Fits here <span className="count">{tabs.reduce((n, tab) => n + tab.count, 0)}</span>
          </span>
          <button onClick={() => pickHex(null)} title="Back to every tile (or click elsewhere on the layout)">
            Show all
          </button>
        </div>
      )}
      {active ? (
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
                    <PaletteItem
                      key={t.id}
                      tile={t}
                      fit={fits ? entryFit(fits, t) : undefined}
                      onPlace={placeFit}
                      startDrag={startPaletteDrag}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      ) : (
        <p className="palette-empty">
          No tile joins the track here with these filters (try All tracks or flex track on, or the ends can't be met at
          once).
        </p>
      )}
    </nav>
  );
}

/**
 * A palette entry. Normally a drag puts the tile on the layout. With a hex picked ("fits here") it shows the hand and
 * rotation that fits there: a click puts it on the hex, a drag starts turned that way.
 */
function PaletteItem({
  tile,
  fit,
  onPlace,
  startDrag,
}: {
  tile: TileType;
  fit: Fit | undefined;
  onPlace: (fit: Fit) => void;
  startDrag: (typeId: string, pointer: { x: number; y: number }, rotation?: number) => void;
}) {
  const system = useEditor((s) => systemOf(s.doc));
  const shown = fit ? tileType(system, fit.typeId) : tile;
  const mirror = shown.companionId ? ' (F mirrors it)' : '';
  return (
    <li
      className="palette-item"
      title={fit ? `${shown.name}: click to put it here${mirror}` : `${shown.name}: drag onto the layout${mirror}`}
      onPointerDown={(e) => {
        if (e.button !== 0) return;
        e.preventDefault();
        startDrag(shown.id, { x: e.clientX, y: e.clientY }, fit?.rotation);
      }}
      onClick={fit ? () => onPlace(fit) : undefined}
    >
      <TileThumbnail tile={shown} rotation={fit?.rotation} />
      <span>{shown.name}</span>
    </li>
  );
}
