import { memo, useMemo } from 'react';
import type { TileType } from '../catalog/tiles';
import { tileDrawing } from '../export/drawing';
import { apothem, hexSize } from '../geometry/grid';
import { hexOutlinePath } from '../geometry/svg';
import { useEditor } from '../state/editorStore';
import { systemOf } from '../state/document';

interface Props {
  tile: TileType;
  rotation?: number;
  className?: string;
}

/** One HEX TRAK module, drawn in mm around the origin. Place it with a parent <g transform>. */
export const HexTile = memo(function HexTile({ tile, rotation = 0, className }: Props) {
  const system = useEditor((s) => systemOf(s.doc));
  const outline = useMemo(() => hexOutlinePath(system.grid), [system]);
  const { tracks: paths, flex, joints } = useMemo(() => tileDrawing(system, tile, rotation), [system, tile, rotation]);
  const kind = (i: number) => (flex[i] ? ' flex' : '');
  return (
    <g className={className ? `hex-tile ${className}` : 'hex-tile'}>
      <path className="hex-base" d={outline} />
      {paths.map((d, i) => (
        <path key={`b${i}`} className={`track-bed${kind(i)}`} d={d} />
      ))}
      {paths.map((d, i) => (
        <path key={`r${i}`} className={`track-rail${kind(i)}`} d={d} />
      ))}
      {joints.map((d, i) => (
        <path key={`j${i}`} className="track-joint" d={d} />
      ))}
      {tile.label && (
        <text className="hex-label" textAnchor="middle" y={-30}>
          {tile.label}
        </text>
      )}
    </g>
  );
});

/** A tile drawn on its own, scaled to fit its container, with a little room for the outline. */
export function TileThumbnail({ tile, rotation = 0 }: { tile: TileType; rotation?: number }) {
  const grid = useEditor((s) => systemOf(s.doc).grid);
  const w = apothem(grid) + 6;
  const h = hexSize(grid) + 3;
  return (
    <svg className="tile-thumb" viewBox={`${-w} ${-h} ${2 * w} ${2 * h}`} aria-hidden="true">
      <HexTile tile={tile} rotation={rotation} />
    </svg>
  );
}
