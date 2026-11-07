import { useMemo, useRef, useState } from 'react';
import { checkConnections, countEnds } from '../state/connections';
import { jointText, offJoints } from '../state/jointFit';
import { useEditor } from '../state/editorStore';
import { LEVELS } from '../state/layout';
import { conflictIds, rampHeights, rampStates } from '../state/ramps';
import { levelSupports } from '../bom/levelSupports';
import { About } from './About';
import { fileSizeError, importLayout, layoutFileName, overlapWarning, serializeDoc } from '../state/persistence';
import { downloadBlob, downloadText } from './download';
import { LayoutName } from './LayoutName';
import { NewLayoutMenu } from './NewLayoutMenu';
import { formatGrade } from '../bom/rampParts';
import { systemOf } from '../state/document';
import { systemName } from '../systems/types';
import { radiusLabel, tightestCurve } from '../catalog/radius';
import { BinIcon, MirrorIcon } from './icons';

export function Toolbar() {
  const doc = useEditor((s) => s.doc);
  const system = useEditor((s) => systemOf(s.doc));
  const count = doc.tiles.length;
  const ramps = useMemo(() => rampStates(system, doc), [system, doc]);
  const heights = useMemo(() => rampHeights(system, doc, ramps), [system, doc, ramps]);
  const ends = useMemo(() => countEnds(checkConnections(system, doc.tiles, heights)), [system, doc.tiles, heights]);
  const jointsOff = useMemo(() => offJoints(system, doc.tiles, heights), [system, doc.tiles, heights]);
  const overlapping = useMemo(() => conflictIds(doc).size, [doc]);
  const rampTiles = ramps.flatMap((r) => r.tiles);
  const steep = rampTiles.filter((t) => t.steep);
  const steepest = Math.max(0, ...rampTiles.map((t) => t.effectiveGrade));
  const broken = ramps.filter((r) => r.problem);
  const unsupported = useMemo(() => levelSupports(system, doc).unsupported.length, [system, doc]);
  const tightest = useMemo(() => tightestCurve(system, doc.tiles), [system, doc.tiles]);
  const selectedCount = useEditor((s) => s.selectedIds.length);
  const hasSelection = selectedCount > 0;

  const activeLevel = useEditor((s) => s.activeLevel);
  const canUndo = useEditor((s) => s.history.past.length > 0);
  const canRedo = useEditor((s) => s.history.future.length > 0);
  const { rotate, mirror, deleteSelected, zoomBy, fitToLayout, toggleParts, undo, redo, setActiveLevel } = useEditor.getState();
  const fileInput = useRef<HTMLInputElement>(null);
  const [printing, setPrinting] = useState(false);

  const exportFile = () => {
    const { doc } = useEditor.getState();
    downloadText(layoutFileName(new Date(), 'json', doc.name), serializeDoc(doc));
    const warning = overlapWarning(doc, 'file');
    if (warning) useEditor.getState().showNotice(warning);
  };
  const exportPdf = async () => {
    setPrinting(true);
    try {
      // Loaded on first use: the PDF libraries are larger than the rest of the app.
      const { layoutPdf } = await import('../export/pdf');
      const date = new Date();
      const { doc } = useEditor.getState();
      downloadBlob(layoutFileName(date, 'pdf', doc.name), await layoutPdf(systemOf(useEditor.getState().doc), doc, date));
      const warning = overlapWarning(doc, 'pdf');
      if (warning) useEditor.getState().showNotice(warning);
    } catch (err) {
      useEditor.getState().showNotice({ title: "The PDF couldn't be made", lines: [String(err)] });
    } finally {
      setPrinting(false);
    }
  };
  const importFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // so choosing the same file again still triggers a change
    if (!file) return;
    const tooLarge = fileSizeError(file.size);
    if (tooLarge) {
      useEditor.getState().showNotice({ title: "This file couldn't be imported", lines: [tooLarge] });
      return;
    }
    const replaced = importLayout(await file.text(), useEditor.getState(), () =>
      window.confirm('Replace the current layout with the imported one?'),
    );
    if (replaced) fitToLayout();
  };

  return (
    <header className="toolbar">
      <h1>Hex Track Designer</h1>
      <LayoutName />
      <span className="system-name" title="The hex system and track this layout is built with (choose under New)">
        {systemName(system)}
      </span>
      <div className="toolbar-group" role="group" aria-label="Layout">
        <NewLayoutMenu />
        <button onClick={() => fileInput.current?.click()} title="Open a layout file (.json)">
          Import…
        </button>
        <button onClick={exportFile} disabled={count === 0} title="Save the layout as a file (.json)">
          Export
        </button>
        <button onClick={exportPdf} disabled={count === 0 || printing} title="Save the drawing and parts list as a PDF">
          {printing ? 'PDF…' : 'PDF'}
        </button>
        <input ref={fileInput} type="file" accept=".json,application/json" onChange={importFile} hidden />
      </div>
      <div className="toolbar-group" role="group" aria-label="History">
        <button onClick={undo} disabled={!canUndo} title="Undo (Ctrl+Z)" aria-label="Undo">
          ↶
        </button>
        <button onClick={redo} disabled={!canRedo} title="Redo (Ctrl+Shift+Z or Ctrl+Y)" aria-label="Redo">
          ↷
        </button>
      </div>
      <div className="toolbar-group" role="group" aria-label="Selection">
        <button onClick={() => rotate(-1)} disabled={!hasSelection} title="Rotate anticlockwise (Shift+R)" aria-label="Rotate anticlockwise">
          ⟲
        </button>
        <button onClick={() => rotate(1)} disabled={!hasSelection} title="Rotate clockwise (R)" aria-label="Rotate clockwise">
          ⟳
        </button>
        <button onClick={mirror} disabled={!hasSelection} title="Mirror the selection (F)" aria-label="Mirror" className="icon-button">
          <MirrorIcon />
        </button>
        <button onClick={deleteSelected} disabled={!hasSelection} title="Delete (Del)" aria-label="Delete" className="icon-button">
          <BinIcon />
        </button>
      </div>
      <div className="toolbar-group" role="group" aria-label="Level">
        {LEVELS.map((level) => (
          <button
            key={level}
            aria-pressed={activeLevel === level}
            onClick={() => setActiveLevel(level)}
            title={`New tiles go on level ${level}, and clicks prefer its tiles (L switches; Page Up / Page Down move the selection)`}
          >
            <span className={`level-swatch level-${level}`} aria-hidden="true" />
            Level {level}
          </button>
        ))}
      </div>
      <div className="toolbar-group" role="group" aria-label="View">
        <button onClick={() => zoomBy(1 / 1.25)} title="Zoom out" aria-label="Zoom out">
          −
        </button>
        <button onClick={() => zoomBy(1.25)} title="Zoom in" aria-label="Zoom in">
          +
        </button>
        <button onClick={fitToLayout} title="Fit layout to window">
          Fit
        </button>
      </div>
      <button className="parts-toggle" onClick={toggleParts}>
        Parts list
      </button>
      <About />
      <span className="status">
        {count} {count === 1 ? 'hex' : 'hexes'}
        {selectedCount > 1 && ` · ${selectedCount} selected`}
        {tightest && (
          <span
            className="status-curve"
            title={`The tightest curve in the layout. ${
              tightest.belowSafe
                ? `Vehicles that don't state their own minimum radius are only sure to take ${radiusLabel(tightest.safeRadius)} or wider: check your models.`
                : `Vehicles take it unless they state a wider minimum radius.`
            }`}
          >
            {' · '}tightest curve {radiusLabel(tightest.radius)}
          </span>
        )}
        {ends.open > 0 && (
          <span className="status-open" title="Track ends with no tile beyond them (orange marks)">
            {' · '}
            {ends.open} open {ends.open === 1 ? 'end' : 'ends'}
          </span>
        )}
        {overlapping > 0 && (
          <span
            className="status-overlap"
            title="Tiles lying on top of other tiles, or above or below a ramp (drawn red). Move them to free hexes."
          >
            {' · '}
            {overlapping} overlapping
          </span>
        )}
        {steep.length > 0 && (
          <span
            className="status-steep"
            title={`Ramp tiles steeper than ${doc.gradeLimit}% with curve drag (amber); the steepest is ${formatGrade(steepest)}`}
          >
            {' · '}
            {steep.length} steep ramp {steep.length === 1 ? 'tile' : 'tiles'}
          </span>
        )}
        {unsupported > 0 && (
          <span className="status-overlap" title="Raised tiles need a tile under them for their posts to stand on (a scenery tile if nothing else)">
            {' · '}
            {unsupported} raised with nothing under
          </span>
        )}
        {broken.length > 0 && (
          <span className="status-overlap" title={broken.map((r) => `Ramp ${r.letter}: ${r.problem}`).join('\n')}>
            {' · '}
            {broken.length} broken {broken.length === 1 ? 'ramp' : 'ramps'}
          </span>
        )}
        {jointsOff.length > 0 && (
          <span
            className="status-joint"
            title={[
              `Where two tiles meet, their track ends are more than ${system.sizes.jointTolerance} mm apart (purple marks): check they join.`,
              ...jointsOff.map((j) => jointText(system, doc.tiles, j)),
            ].join('\n')}
          >
            {' · '}
            {jointsOff.length} {jointsOff.length === 1 ? 'joint' : 'joints'} off
          </span>
        )}
        {ends.mismatch > 0 && (
          <span className="status-mismatch" title="Track that doesn't line up with the next tile (red marks)">
            {' · '}
            {ends.mismatch} {ends.mismatch === 1 ? 'mismatch' : 'mismatches'}
          </span>
        )}
      </span>
      <span className="hint">Drag tiles onto the grid · Shift-click selects more · right-click for actions · R or wheel rotates · F mirror · L level · Ctrl+C / Ctrl+V</span>
    </header>
  );
}
