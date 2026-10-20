import { memo, useMemo } from 'react';
import { tileAssembly, type TileType } from '../catalog/tiles';
import { assemblyPaths, hexOutlinePath, jointPoses, jointTick } from '../geometry/svg';

interface Props {
  tile: TileType;
  rotation?: number;
  className?: string;
}

const OUTLINE = hexOutlinePath();

/** One HEX TRAK module, drawn in mm around the origin. Place it with a parent <g transform>. */
export const HexTile = memo(function HexTile({ tile, rotation = 0, className }: Props) {
  const { paths, joints } = useMemo(() => {
    const asm = tileAssembly(tile, rotation);
    return { paths: assemblyPaths(asm), joints: jointPoses(asm).map((p) => jointTick(p)) };
  }, [tile, rotation]);
  return (
    <g className={className ? `hex-tile ${className}` : 'hex-tile'}>
      <path className="hex-base" d={OUTLINE} />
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
