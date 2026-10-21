import { Fragment, useMemo, useState } from 'react';
import { billOfMaterials, bomText } from '../bom/aggregate';
import { useEditor } from '../state/editorStore';

/** Live list of KATO pieces to buy for the current layout. */
export function BomPanel() {
  const tiles = useEditor((s) => s.doc.tiles);
  const prefs = useEditor((s) => s.doc.bomPrefs);
  const open = useEditor((s) => s.partsOpen);
  const { setBomPref, toggleParts } = useEditor.getState();
  const bom = useMemo(() => billOfMaterials(tiles, prefs), [tiles, prefs]);
  const [copied, setCopied] = useState<'ok' | 'failed' | null>(null);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(bomText(bom));
      setCopied('ok');
    } catch {
      setCopied('failed');
    }
    setTimeout(() => setCopied(null), 1500);
  };

  const pieces = bom.lines.reduce((n, l) => n + l.qty, 0);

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
        {pieces === 1 ? 'piece' : 'pieces'}
      </p>

      {bom.lines.length === 0 ? (
        <p className="parts-empty">Place tiles to see the KATO pieces they need.</p>
      ) : (
        <>
          <table className="parts-table">
            <thead>
              <tr>
                <th className="num">Qty</th>
                <th>Piece</th>
                <th>KATO</th>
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
          <button className="copy" onClick={copy}>
            {copied === 'ok' ? 'Copied' : copied === 'failed' ? 'Copy failed' : 'Copy as text'}
          </button>
          <p className="parts-note">Counts are individual pieces. Most KATO track is sold in packs of 4 (rounding to packs comes later).</p>
        </>
      )}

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
    </aside>
  );
}
