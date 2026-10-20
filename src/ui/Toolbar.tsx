import { hexToPixel } from '../geometry/hex';
import { useEditor } from '../state/editorStore';
import { fitView, zoomAt } from './view';

function canvasSize() {
  const el = document.querySelector('.canvas');
  return el ? { width: el.clientWidth, height: el.clientHeight } : { width: 800, height: 600 };
}

export function Toolbar() {
  const count = useEditor((s) => s.layout.tiles.length);
  const hasSelection = useEditor((s) => s.selectedId !== null);
  const { rotate, deleteSelected, setView, toggleParts } = useEditor.getState();

  const zoom = (factor: number) => {
    const size = canvasSize();
    setView(zoomAt(useEditor.getState().view, size, { x: size.width / 2, y: size.height / 2 }, factor));
  };
  const fit = () => setView(fitView(useEditor.getState().layout.tiles.map(hexToPixel), canvasSize()));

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
        <button onClick={deleteSelected} disabled={!hasSelection} title="Delete (Del)">
          Delete
        </button>
      </div>
      <div className="toolbar-group" role="group" aria-label="View">
        <button onClick={() => zoom(1 / 1.25)} title="Zoom out">
          −
        </button>
        <button onClick={() => zoom(1.25)} title="Zoom in">
          +
        </button>
        <button onClick={fit} title="Fit layout to window">
          Fit
        </button>
      </div>
      <button className="parts-toggle" onClick={toggleParts}>
        Parts list
      </button>
      <span className="status">
        {count} {count === 1 ? 'hex' : 'hexes'}
      </span>
      <span className="hint">Drag tiles onto the grid · R / Shift+R rotate · Del delete · drag empty space to pan · wheel zooms</span>
    </header>
  );
}
