import { useState, type FormEvent } from 'react'
import { channels, emptyFields, type Fields, type Item } from './items'

import WarrantyFields from './WarrantyFields'
import { saveItem } from './repository'

export default function ItemForm({ item, onSave, storage, editing }: { item?: Item; editing: boolean; storage?: Storage; onSave: (id: string) => void }) {
  // Keep the record as it was when editing began, including across storage events.
  const [original] = useState(item)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const cancel = original ? '#item/' + original.id : '#home'

  function field(key: keyof Fields, label: string, type = 'text') {
    return <label>{label}<input name={key} type={type} required={key === 'name'}
      defaultValue={original?.[key] ?? ''} /></label>
  }
  function note(key: keyof Fields, label: string) {
    return <label>{label}<textarea name={key} rows={2} defaultValue={original?.[key] ?? ''} /></label>
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const fields = { ...emptyFields }
    for (const key of Object.keys(fields) as (keyof Fields)[]) {
      const value = String(data.get(key) ?? '')
      fields[key] = key === 'model' || key === 'part' ? value : value.trim()
    }
    const terms = data.getAll('term')
    const warranties = data.getAll('scope').map((value, index) => ({ scope: String(value), term: String(terms[index]) }))
      .filter(row => row.scope.trim() || row.term.trim())
    setSaving(true)
    try {
      onSave(await saveItem(fields, original, storage, original?.archived, warranties))
    } catch (cause) {
      setSaving(false)
      setError(cause instanceof Error ? cause.message : 'Could not save this item.')
    }
  }

  if (editing && !original) return <><h1 tabIndex={-1}>Page unavailable</h1><a href="#home">Return to dashboard</a></>
  return <>
    <a className="back" href={cancel}>← {original ? 'Item details' : 'Dashboard'}</a>
    <h1 tabIndex={-1}>{original ? 'Edit item' : 'Add item'}</h1>
    <form className="sheet" onSubmit={submit} onInvalid={event => {
      const details = (event.target as HTMLElement).closest('details')
      if (details) details.open = true
    }}>
      <h2>Enter details manually</h2>
      <p className="hint">Only the item name is required. You can add the rest later.</p>
      <div className="fields">
        {field('name', 'Item name (required)')}{field('model', 'Model number')}
        {field('purchaseDate', 'Purchase date', 'date')}
        <label>Purchase channel<select name="channel" defaultValue={original?.channel}>
          <option value="">Not recorded</option>{channels.map(c => <option key={c}>{c}</option>)}
        </select></label>
        {field('seller', 'Seller')}{field('warrantyEnd', 'Whole-item warranty end date', 'date')}
        {field('phone', 'Support phone', 'tel')}
      </div>
      <details className="more"><summary>More details</summary><div className="fields">
        {field('brand', 'Brand')}{field('part', 'Part number')}
        {note('coverage', 'Coverage notes')}
        {field('email', 'Support email', 'email')}{field('website', 'Support website', 'url')}
        {field('serviceUrl', 'Direct service link', 'url')}{note('note', 'Support note')}
      </div><WarrantyFields initial={original?.warranties ?? []} /></details>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="actions"><button type="submit" disabled={saving}>Save item</button><a href={cancel}>Cancel</a></div>
    </form>
  </>
}
