import { useState } from 'react'
import { tableMarkdown } from '../../lib/blogEditing'

const MIN_COLS = 2
const MAX_COLS = 6

// Grid editor for a comparison table: new, or the one the cursor is in.
export default function TableDialog({ table, onSave, onCancel }) {
  const [head, setHead] = useState(() => table?.head || ['Feature', 'Option A', 'Option B'])
  const [rows, setRows] = useState(() => (table?.rows.length ? table.rows : Array.from({ length: 3 }, () => ['', '', ''])))

  const setCell = (r, c, text) => setRows((all) => all.map((row, i) => (i === r ? row.map((v, j) => (j === c ? text : v)) : row)))
  const addColumn = () => { setHead((h) => [...h, '']); setRows((all) => all.map((row) => [...row, ''])) }
  const removeColumn = (c) => {
    setHead((h) => h.filter((_, j) => j !== c))
    setRows((all) => all.map((row) => row.filter((_, j) => j !== c)))
  }

  return (
    <div className="be-dialog" role="dialog" aria-label="Comparison table">
      <div className="be-grid-wrap">
        <table className="be-grid">
          <thead>
            <tr>
              {head.map((v, c) => (
                <th key={c}>
                  <input value={v} placeholder={`Column ${c + 1}`} aria-label={`Column ${c + 1} heading`}
                    onChange={(e) => setHead((h) => h.map((x, j) => (j === c ? e.target.value : x)))} />
                  {head.length > MIN_COLS && <button type="button" className="be-x" aria-label={`Remove column ${c + 1}`} onClick={() => removeColumn(c)}>×</button>}
                </th>
              ))}
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map((row, r) => (
              <tr key={r}>
                {row.map((v, c) => (
                  <td key={c}><input value={v} aria-label={`Row ${r + 1}, column ${c + 1}`} onChange={(e) => setCell(r, c, e.target.value)} /></td>
                ))}
                <td>
                  {rows.length > 1 && <button type="button" className="be-x" aria-label={`Remove row ${r + 1}`} onClick={() => setRows((all) => all.filter((_, i) => i !== r))}>×</button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="be-hint">The first column is the row label (e.g. Royalty, Payout speed).</p>
      <div className="be-tb-actions">
        <button type="button" className="be-btn" onClick={() => setRows((all) => [...all, head.map(() => '')])}>+ Row</button>
        <button type="button" className="be-btn" disabled={head.length >= MAX_COLS} onClick={addColumn}>+ Column</button>
        <button type="button" className="be-btn be-btn--primary" onClick={() => onSave(tableMarkdown(head, rows))}>{table ? 'Update table' : 'Insert table'}</button>
        <button type="button" className="be-btn" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  )
}
