import { Fragment, useMemo, useState } from 'react';
import { billOfMaterials, bomText, guidesText } from '../bom/aggregate';
import { jointsLines, tileJoints } from '../bom/joints';
import { tightestCurveText } from '../catalog/radius';
import { contentsText, sparesText } from '../bom/packs';
import { levelSupports, levelSupportsLines, type LevelSupports } from '../bom/levelSupports';
import { moduleCount, moduleHeading, moduleLines, type ModuleCount } from '../bom/modules';
import { formatGrade, formatMm, rampParts, type RampParts } from '../bom/rampParts';
import { MAX_GRADE_LIMIT } from '../state/document';
import { useEditor } from '../state/editorStore';
import { rampHeights, rampStates } from '../state/ramps';
import { jointLines, offJoints } from '../state/jointFit';
import { systemOf } from '../state/document';

/**
 * The ramp grade limit, in percent. Stored when the field loses focus or on Enter, so typing "4.5" is one undo step;
 * a value out of range puts the stored one back.
 */
function GradeLimit() {
  const stored = useEditor((s) => s.doc.gradeLimit);
  const [text, setText] = useState<string | null>(null);
  const store = () => {
    const value = Number(text);
    if (text !== null && value > 0 && value <= MAX_GRADE_LIMIT) useEditor.getState().setGradeLimit(value);
    setText(null);
  };
  return (
    <label>
      <span>Warn above this grade, with curve drag (%)</span>
      <input
        type="number"
        min={0.5}
        max={MAX_GRADE_LIMIT}
        step={0.5}
        value={text ?? String(stored)}
        onChange={(e) => setText(e.target.value)}
        onBlur={store}
        onKeyDown={(e) => {
          if (e.key === 'Enter') store();
          if (e.key === 'Escape') setText(null);
        }}
      />
    </label>
  );
}

/**
 * What to make for the ramps: per ramp, each tile as a base tile and a made-to-measure spacer per track, with the
 * spacer's heights at its low and high end (its base height and top height); or why the ramp doesn't work yet.
 */
function RampPartsList({ parts }: { parts: RampParts }) {
  return (
    <section className="ramp-parts">
      <h3>Ramp parts</h3>
      <p className="parts-note">
        {parts.baseTiles} base {parts.baseTiles === 1 ? 'tile' : 'tiles'} (scenery tiles) and {parts.spacers}{' '}
        {parts.spacers === 1 ? 'spacer' : 'spacers'}, made to measure. Heights are the track's above the base tile.
      </p>
      {parts.ramps.map((r) =>
        r.problem !== undefined ? (
          <p key={r.letter} className="ramp-parts-problem">
            <strong>Ramp {r.letter}</strong> doesn't work yet: {r.problem}
          </p>
        ) : (
          <table key={r.letter} className="ramp-parts-table">
            <caption>
              Ramp {r.letter} · grade {formatGrade(r.grade)}
            </caption>
            <thead>
              <tr>
                <th>Tile</th>
                <th>Spacer</th>
                <th className="num">Base</th>
                <th className="num">Top</th>
              </tr>
            </thead>
            <tbody>
              {r.tiles.flatMap((spacers, i) =>
                spacers.map((s, j) => (
                  <tr key={`${i}:${j}`} className={j === 0 ? 'ramp-tile-first' : undefined}>
                    <td>{j === 0 ? `${r.letter}${i + 1}${r.shared[i] ? ` (on ${r.shared[i]})` : ''}` : ''}</td>
                    <td>{s.name}</td>
                    <td className="num">{formatMm(s.baseHeight)}</td>
                    <td className="num">{formatMm(s.topHeight)}</td>
                  </tr>
                )),
              )}
            </tbody>
          </table>
        ),
      )}
    </section>
  );
}

/** The posts raised tiles stand on, and a warning for raised tiles with no tile under them. */
function LevelSupportsList({ supports }: { supports: LevelSupports }) {
  const [posts, missing] = levelSupportsLines(supports);
  return (
    <section className="ramp-parts">
      <h3>Level supports</h3>
      <p className="level-posts">{posts}</p>
      {missing && <p className="ramp-parts-problem">{missing}</p>}
    </section>
  );
}

/** The maker's ready-made modules to buy instead of printing the tiles. */
function ModuleList({ count }: { count: ModuleCount }) {
  return (
    <section className="ramp-parts modules">
      <h3>{moduleHeading(count)}</h3>
      {moduleLines(count).map((line) => (
        <p key={line} className="parts-note">
          {line}
        </p>
      ))}
    </section>
  );
}

/**
 * Live list of the layout system's pieces to buy for the current layout, the parts to make for its ramps and raised tiles,
 * and the ready-made modules to buy instead of printing the tiles, where a maker sells them.
 */
export function BomPanel() {
  const doc = useEditor((s) => s.doc);
  const system = useEditor((s) => systemOf(s.doc));
  const { tiles, bomPrefs: prefs } = doc;
  const hasRamps = doc.ramps.length > 0;
  const open = useEditor((s) => s.partsOpen);
  const { setBomPref, toggleParts } = useEditor.getState();
  const bom = useMemo(() => billOfMaterials(system, tiles, prefs), [system, tiles, prefs]);
  const ramps = useMemo(() => rampParts(rampStates(system, doc)), [system, doc]);
  const supports = useMemo(() => levelSupports(system, doc), [system, doc]);
  const joints = useMemo(() => tileJoints(system, doc), [system, doc]);
  const modules = useMemo(() => moduleCount(system, doc), [system, doc]);
  const jointsOff = useMemo(() => {
    const states = rampStates(system, doc);
    return jointLines(system, doc.tiles, offJoints(system, doc.tiles, rampHeights(system, doc, states)));
  }, [system, doc]);
  const [jointsLine] = joints ? jointsLines(joints) : [];
  const [copied, setCopied] = useState<'ok' | 'failed' | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(bomText(bom, { ramps, supports, joints, modules, jointsOff }));
      setCopied('ok');
    } catch {
      setCopied('failed');
    }
    setTimeout(() => setCopied(null), 1500);
  };

  const pieces = bom.lines.reduce((n, l) => n + l.qty, 0);
  const packCount = bom.packs.reduce((n, p) => n + p.packs, 0);

  return (
    <aside className={open ? 'parts open' : 'parts'} aria-label="Parts list">
      <div className="parts-header">
        <h2>Parts list</h2>
        <button className="parts-close" onClick={toggleParts} aria-label="Close parts list">
          ×
        </button>
      </div>
      <p className="parts-summary">
        <strong>{bom.hexes}</strong> {bom.hexes === 1 ? 'hex' : 'hexes'} · <strong>{pieces}</strong> track{' '}
        {pieces === 1 ? 'piece' : 'pieces'} · <strong>{packCount}</strong> {packCount === 1 ? 'pack' : 'packs'}
        {ramps.baseTiles > 0 && (
          <>
            {' · '}
            <strong>{ramps.baseTiles}</strong> ramp {ramps.baseTiles === 1 ? 'tile' : 'tiles'}
          </>
        )}
      </p>

      {bom.lines.length === 0 ? (
        <p className="parts-empty">
          {tiles.length === 0 ? `Place tiles to see the ${system.vendor} pieces they need.` : 'These tiles have no track, so they need no pieces.'}
        </p>
      ) : (
        <>
          <h3 className="parts-subhead">Packs to buy</h3>
          <table className="parts-table" aria-label="Packs to buy">
            <thead>
              <tr>
                <th className="num">Qty</th>
                <th>Pack</th>
                <th>{system.vendor}</th>
              </tr>
            </thead>
            <tbody>
              {bom.packs.map((p) => (
                <tr key={p.item}>
                  <td className="num">{p.packs}</td>
                  <td>
                    <span className="code">{p.name}</span>
                    <span className="desc">{contentsText(p.contents)}</span>
                  </td>
                  <td className="item">{p.item}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {bom.spares.length > 0 && <p className="parts-note parts-spares">Spare pieces: {sparesText(bom.spares)}</p>}

          <h3 className="parts-subhead">Pieces used</h3>
          <table className="parts-table" aria-label="Pieces used">
            <thead>
              <tr>
                <th className="num">Qty</th>
                <th>Piece</th>
                <th>{system.vendor}</th>
              </tr>
            </thead>
            <tbody>
              {bom.lines.map((l, i) => (
                <Fragment key={l.code}>
                  {(i === 0 || bom.lines[i - 1].group !== l.group) && (
                    <tr className="group-row">
                      <th colSpan={3}>{l.group}</th>
                    </tr>
                  )}
                  <tr title={l.description}>
                    <td className="num">{l.qty}</td>
                    <td>
                      <span className="code">{l.code}</span>
                      <span className="desc">{l.description}</span>
                    </td>
                    <td className="item">{l.item}</td>
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
          {bom.included.length > 0 && (
            <div className="parts-included">
              <h3>Included in turnout packs</h3>
              <ul>
                {bom.included.map((l) => (
                  <li key={l.code}>
                    {l.qty} × {l.code}: comes with {l.includedWith}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {bom.guides.length > 0 && (
            <section className="ramp-parts">
              <h3>Printed bending guides</h3>
              <p className="parts-note">One of each, to bend the flex track on: {guidesText(bom.guides)}</p>
            </section>
          )}
          {bom.tightest && (
            <section className="ramp-parts">
              <h3>Curves</h3>
              <p className={bom.tightest.belowSafe ? 'parts-note parts-caution' : 'parts-note'}>{tightestCurveText(bom.tightest)}</p>
            </section>
          )}
          {jointsOff.length > 0 && (
            <section className="ramp-parts">
              <h3>Joints to check</h3>
              <p className="parts-note parts-caution">{jointsOff[0]}</p>
              {jointsOff.slice(1).map((line, i) => (
                // Two joints can read the same.
                <p key={i} className="parts-note">
                  {line}
                </p>
              ))}
            </section>
          )}
          {jointsLine && (
            <section className="ramp-parts">
              <h3>Tile joints</h3>
              <p className="parts-note">{jointsLine}</p>
            </section>
          )}
          <button className="copy" onClick={copy}>
            {copied === 'ok' ? 'Copied' : copied === 'failed' ? 'Copy failed' : 'Copy as text'}
          </button>
          <p className="parts-note">Packs are rounded up from the pieces used; the spares are what is left over.</p>
        </>
      )}

      {ramps.ramps.length > 0 && <RampPartsList parts={ramps} />}
      {supports.posts > 0 && <LevelSupportsList supports={supports} />}
      {modules && <ModuleList count={modules} />}

      {bom.recipes.length > 0 && (
        <section className="recipes">
          <h3>Build options</h3>
          {bom.recipes.map((r) => (
            <label key={r.code}>
              <span>{r.name}</span>
              <select value={prefs[r.code] ?? r.options[0].id} onChange={(e) => setBomPref(r.code, e.target.value)}>
                {r.options.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </section>
      )}

      {hasRamps && (
        <section className="recipes">
          <h3>Ramps</h3>
          <GradeLimit />
        </section>
      )}
    </aside>
  );
}
