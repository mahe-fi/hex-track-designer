import { Fragment, useEffect, useMemo, useRef } from 'react';
import { tileType } from '../catalog/tiles';
import { hexToPixel, pixelToHex, visibleHexes, type Axial } from '../geometry/hex';
import type { Point } from '../geometry/pose';
import { portPose } from '../geometry/ports';
import { gridPath, hexOutlinePath, jointTick } from '../geometry/svg';
import { checkConnections } from '../state/connections';
import { jointText, offJoints } from '../state/jointFit';
import { dropOverlaps, landing, movingIds } from '../state/drag';
import { picksForFits } from '../state/fitsHere';
import { useEditor } from '../state/editorStore';
import { aboveIds, drawingOrder, tileAt } from '../state/layout';
import { conflictIds, rampHeights, rampStates, rampTilesById } from '../state/ramps';
import { RampMarks } from './RampMarks';
import { HexTile } from './HexTile';
import { pan, screenToWorld, viewBox } from '../state/view';
import { rotationFromWheel, wheelAction, wheelPixels } from '../state/wheel';
import { systemOf } from '../state/document';

/** Pointer travel (px) before a press on a tile turns into a drag. */
const DRAG_THRESHOLD = 4;
/** Above this many hexes on screen, the grid is not drawn. */
const MAX_GRID_HEXES = 6000;

/** A point in client pixels as layout mm, or null when it's off the canvas. */
function clientToWorld(svg: SVGSVGElement | null, clientX: number, clientY: number): Point | null {
  const rect = svg?.getBoundingClientRect();
  if (!rect || clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
    return null;
  }
  const s = useEditor.getState();
  return screenToWorld(s.view, s.canvasSize, { x: clientX - rect.left, y: clientY - rect.top });
}

/** The hex under a point in client pixels, or null when it's off the canvas. */
function clientToHex(svg: SVGSVGElement | null, clientX: number, clientY: number): Axial | null {
  const p = clientToWorld(svg, clientX, clientY);
  return p && pixelToHex(systemOf(useEditor.getState().doc).grid, p);
}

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
  const selectedIds = useEditor((s) => s.selectedIds);
  const targetHex = useEditor((s) => s.targetHex);
  const activeLevel = useEditor((s) => s.activeLevel);
  const system = useEditor((s) => systemOf(s.doc));
  const hexGrid = system.grid;
  const outline = useMemo(() => hexOutlinePath(hexGrid), [hexGrid]);

  // Panning the view (drag on empty space, or middle button anywhere).
  const panRef = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  // A press on a tile that may become a drag (a copy when Alt was held). `wasSelected`: it was already
  // selected, so a click without dragging narrows the selection to it.
  const pressRef = useRef<{ id: string; x: number; y: number; copy: boolean; wasSelected: boolean } | null>(null);

  // While dragging tiles, follow the pointer anywhere in the window. A paste starts a drag with no button held,
  // so it drops on the next click.
  const dragging = drag !== null;
  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) =>
      useEditor.getState().updateDrag({ x: e.clientX, y: e.clientY }, clientToHex(svgRef.current, e.clientX, e.clientY));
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
  }, [dragging]);

  // The wheel rotates (see wheelAction) or zooms. It needs a non-passive listener to stop the page from scrolling.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    let collected = 0;
    const wheel = (e: WheelEvent) => {
      e.preventDefault();
      const s = useEditor.getState();
      if (wheelAction(s.doc, s.drag, s.selectedIds, clientToHex(svgRef.current, e.clientX, e.clientY), s.activeLevel) === 'rotate') {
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
    if (useEditor.getState().drag) return; // the click that drops a paste
    e.currentTarget.setPointerCapture(e.pointerId);
    panRef.current = { x: e.clientX, y: e.clientY, moved: false };
  };

  const onPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const hex = clientToHex(svgRef.current, e.clientX, e.clientY);
    useEditor.getState().setHover(hex && { pointer: { x: e.clientX, y: e.clientY }, hex });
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
    const editor = useEditor.getState();
    // A click on empty space clears the selection, and on a hex next to open track ends picks it for "fits here": an
    // empty hex, or one with tiles only on other levels (their clicks come here, see onTilePointerDown).
    const p = panRef.current;
    if (p && !p.moved) {
      const hex = clientToHex(svgRef.current, p.x, p.y);
      const pick = hex && (!tileAt(editor.doc, hex, editor.activeLevel) || picksForFits(systemOf(editor.doc), editor.doc, hex, editor.activeLevel));
      editor.pickHex(pick ? hex : null);
    }
    if (pressRef.current?.wasSelected) editor.select([pressRef.current.id]);
    panRef.current = null;
    pressRef.current = null;
  };

  const onContextMenu = (e: React.MouseEvent<SVGSVGElement>) => {
    e.preventDefault();
    const editor = useEditor.getState();
    if (editor.drag) return;
    const hex = clientToHex(svgRef.current, e.clientX, e.clientY);
    const tile = hex && tileAt(editor.doc, hex, editor.activeLevel);
    editor.openMenu(e.clientX, e.clientY, tile ? tile.id : null);
  };

  const onTilePointerDown = (id: string) => (e: React.PointerEvent) => {
    if (e.button !== 0) return; // middle button falls through to panning
    // A tile on another level, on a hex that is empty on the active level with open track ends facing it: the press
    // falls through to the canvas, so a click picks the hex for "fits here" on the active level (onPointerUp).
    const editor = useEditor.getState();
    const pressed = editor.doc.tiles.find((t) => t.id === id);
    const forFits =
      !editor.drag && !e.shiftKey && pressed && pressed.level !== editor.activeLevel && picksForFits(systemOf(editor.doc), editor.doc, pressed, editor.activeLevel);
    if (forFits) return;
    e.stopPropagation();
    e.preventDefault();
    if (editor.drag) return; // the click that drops a paste
    if (e.shiftKey) {
      editor.toggleSelected(id); // Shift-click adds or removes the tile; no drag
      return;
    }
    const wasSelected = editor.selectedIds.includes(id);
    if (!wasSelected) editor.select([id]);
    pressRef.current = { id, x: e.clientX, y: e.clientY, copy: e.altKey, wasSelected };
  };

  const grid = useMemo(() => {
    const w = size.width / view.scale;
    const h = size.height / view.scale;
    const bounds = { minX: view.cx - w / 2, minY: view.cy - h / 2, maxX: view.cx + w / 2, maxY: view.cy + h / 2 };
    return gridPath(hexGrid, visibleHexes(hexGrid, bounds, MAX_GRID_HEXES));
  }, [view, size, hexGrid]);

  const ramps = useMemo(() => rampStates(system, layout), [system, layout]);
  const rampTiles = useMemo(() => rampTilesById(ramps), [ramps]);
  const heights = useMemo(() => rampHeights(system, layout, ramps), [system, layout, ramps]);
  // Track ends that don't connect; tiles being moved are checked where they land, not where they were.
  const moving = useMemo(() => movingIds(drag), [drag]);
  const looseEnds = useMemo(
    () => checkConnections(system, layout.tiles.filter((t) => !moving.has(t.id)), heights).filter((e) => e.status !== 'connected'),
    [system, layout.tiles, moving, heights],
  );

  // Joints whose two track ends meet further apart than the system allows, judged like the loose ends.
  const jointsOff = useMemo(() => {
    const tiles = layout.tiles.filter((t) => !moving.has(t.id));
    return offJoints(system, tiles, heights).map((j) => ({ ...j, text: jointText(system, tiles, j) }));
  }, [system, layout.tiles, moving, heights]);

  // Tiles lying on other tiles, or above or below a ramp, are drawn red, judged without the tiles being dragged away.
  const overlapping = useMemo(
    () => conflictIds({ ...layout, tiles: layout.tiles.filter((t) => !moving.has(t.id)) }),
    [layout, moving],
  );
  const selected = layout.tiles.filter((t) => selectedIds.includes(t.id));
  const shown = useMemo(() => drawingOrder(layout.tiles.filter((t) => !moving.has(t.id))), [layout.tiles, moving]);
  // Where both levels have a tile on a hex, clicks go to the one on the active level (see tileAt), so a tile on
  // another level drawn over it lets clicks through.
  const above = useMemo(() => aboveIds(shown), [shown]);
  const activeHexes = useMemo(
    () => new Set(shown.filter((t) => t.level === activeLevel).map((t) => `${t.q},${t.r}`)),
    [shown, activeLevel],
  );
  const ghostOverlaps = dropOverlaps(layout, drag);

  return (
    <div ref={containerRef} className="canvas">
      <svg
        ref={svgRef}
        viewBox={viewBox(view, size)}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerLeave={() => useEditor.getState().setHover(null)}
        onContextMenu={onContextMenu}
        role="application"
        aria-label="Layout canvas"
      >
        <path className="grid" d={grid} />
        {shown.map((t, i) => {
          const c = hexToPixel(hexGrid, t);
          const passThrough = t.level !== activeLevel && activeHexes.has(`${t.q},${t.r}`);
          // Ramp tiles shade from the lower level's tint to the upper one's by the height of their middle.
          const ramp = rampTiles.get(t.id);
          const mix =
            ramp &&
            (((ramp.entryHeight + ramp.exitHeight) / 2 / system.sizes.levelSpacing - ramp.lowLevel) / (ramp.highLevel - ramp.lowLevel)) * 100;
          // Upper-level tiles cast a shadow on what's below; drawn with the first tile of each level above the ground.
          // Ramp tiles don't: they come down to the level below. Nor do tiles over another tile, whose see-through base
          // would show the shadow as a dark patch on the tile below.
          const shadows =
            t.level > 0 && shown[i - 1]?.level !== t.level
              ? shown.filter((u) => u.level === t.level && !rampTiles.has(u.id) && !above.has(u.id))
              : [];
          return (
            <Fragment key={t.id}>
              {shadows.map((u) => {
                const s = hexToPixel(hexGrid, u);
                return <path key={`shadow:${u.id}`} className="level-shadow" transform={`translate(${s.x + 8} ${s.y + 10})`} d={outline} />;
              })}
              <g
                transform={`translate(${c.x} ${c.y})`}
                onPointerDown={onTilePointerDown(t.id)}
                pointerEvents={passThrough ? 'none' : undefined}
                className={`placed level-${t.level}${ramp ? ' ramp' : ''}${above.has(t.id) ? ' above' : ''}${overlapping.has(t.id) ? ' overlapping' : ''}`}
                style={ramp ? ({ '--ramp-mix': `${mix!.toFixed(1)}%` } as React.CSSProperties) : undefined}
              >
                <HexTile tile={tileType(system, t.typeId)} rotation={t.rotation} />
              </g>
            </Fragment>
          );
        })}
        {/* Under the selection outline, so a selected steep tile still shows as selected. */}
        <RampMarks ramps={ramps} tiles={layout.tiles} selectedIds={drag ? [] : selectedIds} moving={moving} />
        {!drag &&
          selected.map((t) => {
            const c = hexToPixel(hexGrid, t);
            return <path key={t.id} className="selection" transform={`translate(${c.x} ${c.y})`} d={outline} />;
          })}
        {!drag && targetHex && (
          <path
            className="fit-target"
            transform={`translate(${hexToPixel(hexGrid, targetHex).x} ${hexToPixel(hexGrid, targetHex).y})`}
            d={outline}
          />
        )}
        {/* Drawn over the selection outline so ends on a selected tile stay visible. */}
        <g pointerEvents="none">
          {looseEnds.map((e) => {
            const c = hexToPixel(hexGrid, e.hex);
            const p = portPose(hexGrid, e.port);
            return (
              <path
                key={`${e.tileId}:${e.port.edge}:${e.port.offset}`}
                className={`end-${e.status}`}
                d={jointTick({ ...p, x: p.x + c.x, y: p.y + c.y }, 16)}
              />
            );
          })}
        </g>
        {/* Off joints show what's wrong on hover, so they take the pointer (only on their stroke). */}
        <g>
          {jointsOff.map((j) => {
            const c = hexToPixel(hexGrid, j.hex);
            const p = portPose(hexGrid, j.port);
            return (
              <path key={`${j.a}:${j.b}:${j.port.edge}:${j.port.offset}`} className="joint-off" d={jointTick({ ...p, x: p.x + c.x, y: p.y + c.y }, 20)}>
                <title>{j.text}</title>
              </path>
            );
          })}
        </g>
        {drag?.hex &&
          drag.tiles.map((t, i) => {
            const c = hexToPixel(hexGrid, landing(t, drag.hex!));
            return (
              <g key={i} transform={`translate(${c.x} ${c.y})`} pointerEvents="none">
                <HexTile
                  tile={tileType(system, t.typeId)}
                  rotation={t.rotation}
                  className={`level-${t.level} ${ghostOverlaps ? 'ghost blocked' : 'ghost'}`}
                />
              </g>
            );
          })}
      </svg>
    </div>
  );
}
