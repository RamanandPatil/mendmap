import Link from './Link'
import { useRef, useState, type FormEvent } from 'react'
import { channels, emptyFields, filledWarranty, itemIssue, warrantyIssue, type Fields, type Item, type Warranty } from './items'
import { lengthIssue } from './limits'
import WarrantyFields from './WarrantyFields'
import { saveItem } from './repository'
import { useFormError } from './formError'
import DocumentImport from './DocumentImport'
import { useDraftForm } from './DraftGuard'

function readDraft(form: HTMLFormElement) {
  const data = new FormData(form)
  const fields = { ...emptyFields }
  for (const key of Object.keys(fields) as (keyof Fields)[]) {
    const value = String(data.get(key) ?? '')
    fields[key] = key === 'model' || key === 'part' || key === 'serial' ? value : value.trim()
  }
  const terms = data.getAll('term')
  const rows = data.getAll('scope').map((value, index) => ({ scope: String(value), term: String(terms[index]) }))
  return { fields, rows }
}

function checkDraft(form: HTMLFormElement, submitted: boolean) {
  const { fields, rows } = readDraft(form)
  return (submitted ? itemIssue(fields) : lengthIssue(fields)) ?? warrantyIssue(rows)
}

export default function ItemForm({ item, onSave, storage, editing }: { item?: Item; editing: boolean; storage?: Storage; onSave: (id: string) => void }) {
  // Keep the record as it was when editing began, including across storage events.
  const [original] = useState(item)
  const form = useRef<HTMLFormElement>(null)
  const warrantyFields = useRef<{ append: (rows: Warranty[]) => void }>(null)
  const error = useFormError(form, checkDraft)
  const [pending, setPending] = useState<AbortController>()
  useDraftForm(form, Boolean(pending))
  const cancel = original ? '#item/' + original.id : '#home'

  function field(key: keyof Fields, label: string, type = 'text') {
    return <div><label>{label}<input name={key} type={type} required={key === 'name'}
      defaultValue={original?.[key] ?? ''} {...error.attributes(key)} /></label>{error.message(key)}</div>
  }
  function note(key: keyof Fields, label: string) {
    return <div><label>{label}<textarea name={key} rows={2} defaultValue={original?.[key] ?? ''}
      {...error.attributes(key)} /></label>{error.message(key)}</div>
  }
  function control(key: string) {
    const field = form.current?.elements.namedItem(key)
    return field instanceof HTMLInputElement ? field : undefined
  }
  function apply(fields: Partial<Fields>, warranties: Warranty[]) {
    for (const [key, value] of Object.entries(fields)) {
      const field = control(key)
      if (field) field.value = value
    }
    if (warranties.length) warrantyFields.current?.append(warranties)
    error.recheck()
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const { fields, rows } = readDraft(event.currentTarget)
    const issue = itemIssue(fields) ?? warrantyIssue(rows)
    error.report(issue)
    if (issue) return
    const request = new AbortController()
    setPending(request)
    try {
      const id = await saveItem(fields, original, storage, original?.archived, rows.filter(filledWarranty), request.signal)
      if (!request.signal.aborted) onSave(id)
    } catch (cause) {
      // Cancel is already navigating away. Only failed saves resume editing.
      if (request.signal.aborted) return
      setPending(undefined)
      error.report({ message: cause instanceof Error ? cause.message : 'Could not save this item.' })
    }
  }

  if (editing && !original) return <><h1 tabIndex={-1}>Page unavailable</h1><Link href="#home">Return to dashboard</Link></>
  return <>
    <Link className="back" href={cancel}>← {original ? 'Item details' : 'Dashboard'}</Link>
    <h1 tabIndex={-1}>{original ? 'Edit item' : 'Add item'}</h1>
    <form ref={form} className="sheet" onSubmit={submit} onChange={error.recheck} onInvalid={event => {
      const details = (event.target as HTMLElement).closest('details')
      if (details) details.open = true
    }}>
      <h2>Enter details manually</h2>
      <p className="hint">Only the item name is required. You can add the rest later.</p>
      <div className="fields" inert={Boolean(pending)}>
        {field('name', 'Item name (required)')}{field('model', 'Model number')}
        {field('serial', 'Serial number')}
        {field('purchaseDate', 'Purchase date', 'date')}
        <div><label>Purchase channel<select name="channel" defaultValue={original?.channel} {...error.attributes('channel')}>
          <option value="">Not recorded</option>{channels.map(c => <option key={c}>{c}</option>)}
        </select></label>{error.message('channel')}</div>
        {field('seller', 'Seller')}{field('warrantyEnd', 'Whole-item warranty end date', 'date')}
        {field('phone', 'Support phone', 'tel')}
      </div>
      <details className="more" inert={Boolean(pending)}><summary>More details</summary><div className="fields">
        {field('brand', 'Brand')}{field('part', 'Part number')}
        {note('coverage', 'Coverage notes')}
        {field('email', 'Support email', 'email')}{field('website', 'Support website', 'url')}
        {field('serviceUrl', 'Direct service link', 'url')}{note('note', 'Support note')}
      </div><WarrantyFields ref={warrantyFields} initial={original?.warranties ?? []} error={error} /></details>
      {error.message()}
      <div className="actions"><button type="submit" disabled={Boolean(pending)}>Save item</button>
        <Link href={cancel} onClick={() => pending?.abort()}>Cancel</Link></div>
      <p role="status" className="notice">{pending && 'Saving item… Use Cancel to stop the save while it’s waiting. Other links won’t cancel it.'}</p>
    </form>
    <DocumentImport disabled={Boolean(pending)} current={key => control(key)?.value ?? ''} apply={apply} />
  </>
}
