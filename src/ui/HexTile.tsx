import { memo, useMemo } from 'react';
import type { TileType } from '../catalog/tiles';
import { tileDrawing } from '../export/drawing';
import { hexOutlinePath } from '../geometry/svg';
import { useEditor } from '../state/editorStore';

interface Props {
  tile: TileType;
  rotation?: number;
  className?: string;
}

/** One HEX TRAK module, drawn in mm around the origin. Place it with a parent <g transform>. */
export const HexTile = memo(function HexTile({ tile, rotation = 0, className }: Props) {
  const system = useEditor((s) => s.system);
  const outline = useMemo(() => hexOutlinePath(system.grid), [system]);
  const { tracks: paths, joints } = useMemo(() => tileDrawing(system, tile, rotation), [system, tile, rotation]);
  return (
    <g className={className ? `hex-tile ${className}` : 'hex-tile'}>
      <path className="hex-base" d={outline} />
      {paths.map((d, i) => (
        <path key={`b${i}`} className="track-bed" d={d} />
      ))}
      {paths.map((d, i) => (
        <path key={`r${i}`} className="track-rail" d={d} />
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

/** A tile drawn on its own, scaled to fit its container. */
export function TileThumbnail({ tile, rotation = 0 }: { tile: TileType; rotation?: number }) {
  return (
    <svg className="tile-thumb" viewBox="-130 -146 260 292" aria-hidden="true">
      <HexTile tile={tile} rotation={rotation} />
    </svg>
  );
}
