import { useEffect, useMemo, useRef } from 'react';
import { tileType } from '../catalog/tiles';
import { hexToPixel, pixelToHex, visibleHexes, type Axial } from '../geometry/hex';
import { portPose } from '../geometry/ports';
import { gridPath, hexOutlinePath, jointTick } from '../geometry/svg';
import { checkConnections } from '../state/connections';
import { canDrop, useEditor } from '../state/editorStore';
import { HexTile } from './HexTile';
import { pan, screenToWorld, viewBox } from '../state/view';
import { rotationFromWheel, wheelAction, wheelPixels } from '../state/wheel';

/** Pointer travel (px) before a press on a tile turns into a drag. */
const DRAG_THRESHOLD = 4;
/** Above this many hexes on screen, the grid is not drawn. */
const MAX_GRID_HEXES = 6000;

const OUTLINE = hexOutlinePath();

/** Keep the store's canvasSize in step with an element's size on screen. */
function useCanvasSize(ref: React.RefObject<Element | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      useEditor.getState().setCanvasSize({ width: Math.max(1, width), height: Math.max(1, height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
}


export function Canvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  useCanvasSize(containerRef);
  const size = useEditor((s) => s.canvasSize);
  const layout = useEditor((s) => s.doc);
  const view = useEditor((s) => s.view);
  const drag = useEditor((s) => s.drag);
  const selectedId = useEditor((s) => s.selectedId);

  // Panning the view (drag on empty space, or middle button anywhere).
  const panRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  // A press on a tile that may become a drag (a copy when Alt was held).
  const pressRef = useRef<{ id: string; x: number; y: number; copy: boolean } | null>(null);

  const clientToHex = (clientX: number, clientY: number): Axial | null => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
      return null;
    }
    const s = useEditor.getState();
    return pixelToHex(screenToWorld(s.view, s.canvasSize, { x: clientX - rect.left, y: clientY - rect.top }));
  };

  // While dragging a tile, follow the pointer anywhere in the window.
  const dragging = drag !== null;
  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) =>
      useEditor.getState().updateDrag({ x: e.clientX, y: e.clientY }, clientToHex(e.clientX, e.clientY));
    const up = (e: PointerEvent) => {
      move(e);
      useEditor.getState().endDrag();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', useEditor.getState().cancelDrag);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', useEditor.getState().cancelDrag);
    };
    // clientToHex reads fresh state, so only (re)subscribe when a drag starts or ends.
  }, [dragging]);

  // The wheel rotates (see wheelAction) or zooms. It needs a non-passive listener to stop the page from scrolling.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    let collected = 0;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const s = useEditor.getState();
      if (wheelAction(s.doc, s.drag, s.selectedId, clientToHex(e.clientX, e.clientY)) === 'rotate') {
        const result = rotationFromWheel(collected, wheelPixels(e.deltaY, e.deltaMode));
        collected = result.collected;
        if (result.step) s.rotate(result.step);
        return;
      }
      collected = 0;
      const rect = svg.getBoundingClientRect();
      s.zoomBy(Math.exp(-e.deltaY * 0.0015), { x: e.clientX - rect.left, y: e.clientY - rect.top });
    };
    svg.addEventListener('wheel', wheel, { passive: false });
    return () => svg.removeEventListener('wheel', wheel);
  }, []);

  const onPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.button !== 0 && e.button !== 1) return;
    e.preventDefault();
    panRef.current = { x: e.clientX, y: e.clientY, moved: false };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const press = pressRef.current;
    if (press && Math.hypot(e.clientX - press.x, e.clientY - press.y) > DRAG_THRESHOLD) {
      pressRef.current = null;
      useEditor.getState().startTileDrag(press.id, { x: e.clientX, y: e.clientY }, press.copy);
      return;
    }
    const p = panRef.current;
    if (!p) return;
    const dx = e.clientX - p.x;
    const dy = e.clientY - p.y;
    if (!p.moved && Math.hypot(dx, dy) <= DRAG_THRESHOLD) return;
    p.moved = true;
    const s = useEditor.getState();
    s.setView(pan(s.view, dx, dy));
    p.x = e.clientX;
    p.y = e.clientY;
  };

  const onPointerUp = () => {
    if (panRef.current && !panRef.current.moved) useEditor.getState().select(null);
    panRef.current = null;
    pressRef.current = null;
  };

  const onTilePointerDown = (id: string) => (e: React.PointerEvent) => {
    if (e.button !== 0) return; // middle button falls through to panning
    e.stopPropagation();
    e.preventDefault();
    useEditor.getState().select(id);
    pressRef.current = { id, x: e.clientX, y: e.clientY, copy: e.altKey };
  };

  const grid = useMemo(() => {
    const w = size.width / view.scale;
    const h = size.height / view.scale;
    const bounds = { minX: view.cx - w / 2, minY: view.cy - h / 2, maxX: view.cx + w / 2, maxY: view.cy + h / 2 };
    return gridPath(visibleHexes(bounds, MAX_GRID_HEXES));
  }, [view, size]);

  // Track ends that don't connect; the tile being moved is checked where it lands, not where it was.
  const movingId = drag?.movingId;
  const looseEnds = useMemo(
    () => checkConnections(layout.tiles.filter((t) => t.id !== movingId)).filter((e) => e.status !== 'connected'),
    [layout.tiles, movingId],
  );

  const selected = layout.tiles.find((t) => t.id === selectedId);
  const ghostOk = canDrop(layout, drag);

  return (
    <div ref={containerRef} className="canvas">
      <svg
        ref={svgRef}
        viewBox={viewBox(view, size)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onContextMenu={(e) => e.preventDefault()}
        role="application"
        aria-label="Layout canvas"
      >
        <path className="grid" d={grid} />
        {layout.tiles.map((t) => {
          if (t.id === drag?.movingId) return null;
          const c = hexToPixel(t);
          return (
            <g key={t.id} transform={`translate(${c.x} ${c.y})`} onPointerDown={onTilePointerDown(t.id)} className="placed">
              <HexTile tile={tileType(t.typeId)} rotation={t.rotation} />
            </g>
          );
        })}
        {selected && !drag && (
          <path className="selection" transform={`translate(${hexToPixel(selected).x} ${hexToPixel(selected).y})`} d={OUTLINE} />
        )}
        {/* Drawn over the selection outline so ends on a selected tile stay visible. */}
        <g pointerEvents="none">
          {looseEnds.map((e) => {
            const c = hexToPixel(e.hex);
            const p = portPose(e.port);
            return (
              <path
                key={`${e.tileId}:${e.port.edge}:${e.port.offset}`}
                className={`end-${e.status}`}
                d={jointTick({ ...p, x: p.x + c.x, y: p.y + c.y }, 16)}
              />
            );
          })}
        </g>
        {drag?.hex && (
          <g transform={`translate(${hexToPixel(drag.hex).x} ${hexToPixel(drag.hex).y})`} pointerEvents="none">
            <HexTile tile={tileType(drag.typeId)} rotation={drag.rotation} className={ghostOk ? 'ghost' : 'ghost blocked'} />
          </g>
        )}
      </svg>
    </div>
  );
}
