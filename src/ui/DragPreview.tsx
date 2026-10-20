import { tileType } from '../catalog/tiles';
import { useEditor } from '../state/editorStore';
import { TileThumbnail } from './HexTile';

/** Follows the pointer while a dragged tile is off the canvas (over the canvas, the snapped ghost takes over). */
export function DragPreview() {
  const drag = useEditor((s) => s.drag);
  if (!drag || drag.hex) return null;
  return (
    <div className="drag-preview" style={{ left: drag.pointer.x, top: drag.pointer.y }}>
      <TileThumbnail tile={tileType(drag.typeId)} rotation={drag.rotation} />
    </div>
  );
}
