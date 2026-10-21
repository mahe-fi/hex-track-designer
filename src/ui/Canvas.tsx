import { useEffect, useMemo, useRef, useState } from 'react';
import { tileType } from '../catalog/tiles';
import { HEX_SIZE, hexCorners, hexToPixel, pixelToHex, type Axial } from '../geometry/hex';
import { hexOutlinePath } from '../geometry/svg';
import { canDrop, useEditor } from '../state/editorStore';
import { HexTile } from './HexTile';
import { pan, screenToWorld, viewBox, zoomAt, type Size } from '../state/view';

/** Pointer travel (px) before a press on a tile turns into a drag. */
const DRAG_THRESHOLD = 4;
/** Above this many hexes on screen, the grid is not drawn. */
const MAX_GRID_HEXES = 6000;

const OUTLINE = hexOutlinePath();
const CORNERS = hexCorners();

function useElementSize(ref: React.RefObject<Element | null>): Size {
  const [size, setSize] = useState<Size>({ width: 1, height: 1 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width: Math.max(1, width), height: Math.max(1, height) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return size;
}

/** One SVG path outlining every hex in the visible area. */
function gridPath(minX: number, minY: number, maxX: number, maxY: number): string {
  const rowH = HEX_SIZE * 1.5;
  const colW = HEX_SIZE * Math.sqrt(3);
  const r0 = Math.floor(minY / rowH) - 1;
  const r1 = Math.ceil(maxY / rowH) + 1;
  if ((r1 - r0) * ((maxX - minX) / colW + 2) > MAX_GRID_HEXES) return '';
  const parts: string[] = [];
  for (let r = r0; r <= r1; r++) {
    const q0 = Math.floor(minX / colW - r / 2) - 1;
    const q1 = Math.ceil(maxX / colW - r / 2) + 1;
    for (let q = q0; q <= q1; q++) {
      const c = hexToPixel({ q, r });
      parts.push(`M${CORNERS.map((p) => `${(p.x + c.x).toFixed(1)} ${(p.y + c.y).toFixed(1)}`).join('L')}Z`);
    }
  }
  return parts.join('');
}

export function Canvas() {
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const size = useElementSize(containerRef);
  const layout = useEditor((s) => s.doc);
  const view = useEditor((s) => s.view);
  const drag = useEditor((s) => s.drag);
  const selectedId = useEditor((s) => s.selectedId);

  // Panning the view (drag on empty space, or middle button anywhere).
  const panRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  // A press on a tile that may become a drag.
  const pressRef = useRef<{ id: string; x: number; y: number } | null>(null);

  const clientToHex = (clientX: number, clientY: number): Axial | null => {
    const rect = svgRef.current?.getBoundingClientRect();
    if (!rect || clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
      return null;
    }
    const s = useEditor.getState();
    return pixelToHex(screenToWorld(s.view, size, { x: clientX - rect.left, y: clientY - rect.top }));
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
    // clientToHex reads fresh state; only (re)subscribe when a drag starts or ends, or the canvas resizes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dragging, size]);

  // Wheel zoom needs a non-passive listener to stop the page from scrolling.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = svg.getBoundingClientRect();
      const s = useEditor.getState();
      s.setView(zoomAt(s.view, size, { x: e.clientX - rect.left, y: e.clientY - rect.top }, Math.exp(-e.deltaY * 0.0015)));
    };
    svg.addEventListener('wheel', wheel, { passive: false });
    return () => svg.removeEventListener('wheel', wheel);
  }, [size]);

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
      const tile = useEditor.getState().doc.tiles.find((t) => t.id === press.id);
      if (tile) {
        useEditor.getState().startDrag({
          typeId: tile.typeId,
          rotation: tile.rotation,
          movingId: tile.id,
          pointer: { x: e.clientX, y: e.clientY },
        });
      }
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
    pressRef.current = { id, x: e.clientX, y: e.clientY };
  };

  const grid = useMemo(() => {
    const w = size.width / view.scale;
    const h = size.height / view.scale;
    return gridPath(view.cx - w / 2, view.cy - h / 2, view.cx + w / 2, view.cy + h / 2);
  }, [view, size]);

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
        {drag?.hex && (
          <g transform={`translate(${hexToPixel(drag.hex).x} ${hexToPixel(drag.hex).y})`} pointerEvents="none">
            <HexTile tile={tileType(drag.typeId)} rotation={drag.rotation} className={ghostOk ? 'ghost' : 'ghost blocked'} />
          </g>
        )}
      </svg>
    </div>
  );
}
