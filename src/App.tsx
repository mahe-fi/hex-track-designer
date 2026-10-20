import { billOfMaterials, TILE_TYPES } from './catalog/tiles';
import { HEX_SIZE } from './geometry/hex';
import { HexTile } from './ui/HexTile';

const ROTATIONS = [0, 1, 2, 3, 4, 5];
const CELL = 2 * HEX_SIZE + 20;

// Milestone 1 dev view: every catalog tile in all six rotations, with its parts list.
export default function App() {
  return (
    <main className="gallery">
      <h1>HEX TRAK tiles</h1>
      {TILE_TYPES.map((t) => (
        <section key={t.id} className="gallery-row">
          <h2>{t.name}</h2>
          <svg viewBox={`${-CELL / 2} ${-CELL / 2} ${CELL * 6} ${CELL}`} className="gallery-strip">
            {ROTATIONS.map((r) => (
              <g key={r} transform={`translate(${r * CELL} 0)`}>
                <HexTile tile={t} rotation={r} />
              </g>
            ))}
          </svg>
          <ul className="bom">
            {billOfMaterials([t]).map((l) => (
              <li key={l.code}>
                {l.qty} × {l.code} — {l.description} ({l.item})
              </li>
            ))}
          </ul>
        </section>
      ))}
    </main>
  );
}
