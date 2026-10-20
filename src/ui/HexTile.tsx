import { tileAssembly, type TileType } from '../catalog/tiles';
import { assemblyPaths, hexOutlinePath, jointPoses, jointTick } from '../geometry/svg';

interface Props {
  tile: TileType;
  rotation?: number;
}

/** One HEX TRAK module, drawn in mm around the origin. Place it with a parent <g transform>. */
export function HexTile({ tile, rotation = 0 }: Props) {
  const asm = tileAssembly(tile, rotation);
  const paths = assemblyPaths(asm);
  return (
    <g className="hex-tile">
      <path className="hex-base" d={hexOutlinePath()} />
      {paths.map((d, i) => (
        <path key={`b${i}`} className="track-bed" d={d} />
      ))}
      {paths.map((d, i) => (
        <path key={`r${i}`} className="track-rail" d={d} />
      ))}
      {jointPoses(asm).map((p, i) => (
        <path key={`j${i}`} className="track-joint" d={jointTick(p)} />
      ))}
      {tile.label && (
        <text className="hex-label" textAnchor="middle" y={-30}>
          {tile.label}
        </text>
      )}
    </g>
  );
}
