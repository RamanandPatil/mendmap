import { useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from 'react'
import type { Warranty } from './items'
import type { useFormError } from './formError'

export default function WarrantyFields({ initial, ref, error }: {
  initial: Warranty[]; ref: Ref<{ append: (rows: Warranty[]) => void }>
  error: ReturnType<typeof useFormError>
}) {
  const nextKey = useRef(Math.max(initial.length, 1))
  const [rows, setRows] = useState(() => (initial.length ? initial : [{ scope: '', term: '' }])
    .map((row, key) => ({ ...row, key })))
  function append(entries: Warranty[]) {
    const additions = entries.map(row => ({ ...row, key: nextKey.current++ }))
    setRows(current => [...current, ...additions])
  }
  useImperativeHandle(ref, () => ({ append }))
  // Removing or importing rows changes the displayed numbers without an input event.
  const { recheck } = error
  useLayoutEffect(() => { recheck() }, [rows, recheck])
  return <fieldset className="terms"><legend>Component warranty terms</legend>
    {rows.map((row, index) => <div className="term-row" key={row.key}>
      <div><label>Applies to {index + 1}<input name="scope" defaultValue={row.scope}
        {...error.attributes('scope', index)} /></label>{error.message('scope', index)}</div>
      <div><label>Warranty term {index + 1}<input name="term" defaultValue={row.term}
        {...error.attributes('term', index)} /></label>{error.message('term', index)}</div>
      <button type="button" className="secondary" aria-label={'Remove warranty row ' + (index + 1)}
        onClick={() => setRows(rows.filter(entry => entry.key !== row.key))}>Remove</button>
    </div>)}
    <button type="button" className="secondary" onClick={() => append([{ scope: '', term: '' }])}>Add warranty row</button>
  </fieldset>
}
