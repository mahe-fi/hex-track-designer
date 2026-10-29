import { tileType } from '../catalog/tiles';
import { useEditor } from '../state/editorStore';
import { TileThumbnail } from './HexTile';
import { systemOf } from '../state/document';

/**
 * Follows the pointer while dragged tiles are off the canvas (over the canvas, the snapped ghosts take over).
 * Shows the tile under the pointer, with a count when a group is dragged.
 */
export function DragPreview() {
  const drag = useEditor((s) => s.drag);
  const system = useEditor((s) => systemOf(s.doc));
  if (!drag || drag.hex) return null;
  const [anchor] = drag.tiles;
  return (
    <div className="drag-preview" style={{ left: drag.pointer.x, top: drag.pointer.y }}>
      <TileThumbnail tile={tileType(system, anchor.typeId)} rotation={anchor.rotation} />
      {drag.tiles.length > 1 && <span className="drag-count">{drag.tiles.length}</span>}
    </div>
  );
}
