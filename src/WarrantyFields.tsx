import { useImperativeHandle, useRef, useState, type Ref } from 'react'
import type { Warranty } from './items'

export default function WarrantyFields({ initial, ref }: {
  initial: Warranty[]; ref: Ref<{ append: (rows: Warranty[]) => void }>
}) {
  const nextKey = useRef(Math.max(initial.length, 1))
  const [rows, setRows] = useState(() => (initial.length ? initial : [{ scope: '', term: '' }])
    .map((row, key) => ({ ...row, key })))
  function append(entries: Warranty[]) {
    const additions = entries.map(row => ({ ...row, key: nextKey.current++ }))
    setRows(current => [...current, ...additions])
  }
  useImperativeHandle(ref, () => ({ append }))
  return <fieldset className="terms"><legend>Component warranty terms</legend>
    {rows.map((row, index) => <div className="term-row" key={row.key}>
      <label>Applies to {index + 1}<input name="scope" defaultValue={row.scope} /></label>
      <label>Warranty term {index + 1}<input name="term" defaultValue={row.term} /></label>
      <button type="button" className="secondary" aria-label={'Remove warranty row ' + (index + 1)}
        onClick={() => setRows(rows.filter(entry => entry.key !== row.key))}>Remove</button>
    </div>)}
    <button type="button" className="secondary" onClick={() => append([{ scope: '', term: '' }])}>Add warranty row</button>
  </fieldset>
}
