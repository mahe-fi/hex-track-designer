import { tileType } from '../catalog/tiles';
import { useMemo } from 'react';
import { checkConnections, countEnds } from '../state/connections';
import { useEditor } from '../state/editorStore';

export function Toolbar() {
  const tiles = useEditor((s) => s.doc.tiles);
  const count = tiles.length;
  const ends = useMemo(() => countEnds(checkConnections(tiles)), [tiles]);
  const hasSelection = useEditor((s) => s.selectedId !== null);
  const canMirror = useEditor((s) => {
    const tile = s.doc.tiles.find((t) => t.id === s.selectedId);
    return !!tile && !!tileType(tile.typeId).companionId;
  });
  const { rotate, mirror, deleteSelected, zoomBy, fitToLayout, toggleParts } = useEditor.getState();

  return (
    <header className="toolbar">
      <h1>HEX TRAK Planner</h1>
      <div className="toolbar-group" role="group" aria-label="Selected tile">
        <button onClick={() => rotate(-1)} disabled={!hasSelection} title="Rotate anticlockwise (Shift+R)">
          ⟲
        </button>
        <button onClick={() => rotate(1)} disabled={!hasSelection} title="Rotate clockwise (R)">
          ⟳
        </button>
        <button onClick={mirror} disabled={!canMirror} title="Mirror: swap left/right version (F)">
          Mirror
        </button>
        <button onClick={deleteSelected} disabled={!hasSelection} title="Delete (Del)">
          Delete
        </button>
      </div>
      <div className="toolbar-group" role="group" aria-label="View">
        <button onClick={() => zoomBy(1 / 1.25)} title="Zoom out">
          −
        </button>
        <button onClick={() => zoomBy(1.25)} title="Zoom in">
          +
        </button>
        <button onClick={fitToLayout} title="Fit layout to window">
          Fit
        </button>
      </div>
      <button className="parts-toggle" onClick={toggleParts}>
        Parts list
      </button>
      <span className="status">
        {count} {count === 1 ? 'hex' : 'hexes'}
        {ends.open > 0 && (
          <span className="status-open" title="Track ends with no tile beyond them (orange marks)">
            {' · '}
            {ends.open} open {ends.open === 1 ? 'end' : 'ends'}
          </span>
        )}
        {ends.mismatch > 0 && (
          <span className="status-mismatch" title="Track that doesn't line up with the next tile (red marks)">
            {' · '}
            {ends.mismatch} {ends.mismatch === 1 ? 'mismatch' : 'mismatches'}
          </span>
        )}
      </span>
      <span className="hint">Drag tiles onto the grid · R / Shift+R rotate · F mirror · Del delete · drag empty space to pan · wheel zooms</span>
    </header>
  );
}
