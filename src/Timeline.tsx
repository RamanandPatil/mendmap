import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { displayDate, localDay } from './items'
import { currencies } from './money'
import { repairFields, repairIssue, type Repair, type RepairFields } from './repairs'
import { saveRepair } from './repository'
import { useFormError } from './formError'

function RepairEditor({ original, itemId, storage, close }: {
  original?: Repair; itemId: string; storage?: Storage; close: (saved: boolean) => void
}) {
  const form = useRef<HTMLFormElement>(null)
  const error = useFormError(form)
  const [pending, setPending] = useState<AbortController>()
  const defaults = original ?? { ...repairFields, eventDate: localDay() }
  function field(key: keyof RepairFields, label: string, type = 'text') {
    return <label>{label}<input type={type} name={key} defaultValue={defaults[key]} required={key === 'eventDate' || key === 'issue'}
      autoFocus={key === 'issue'} inputMode={key === 'cost' ? 'decimal' : undefined} {...error.attributes(key)} /></label>
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const fields = { ...repairFields }
    for (const key of Object.keys(fields) as (keyof RepairFields)[]) fields[key] = String(data.get(key) ?? '').trim()
    const issue = repairIssue(fields)
    error.setIssue(issue)
    if (issue) return
    const request = new AbortController()
    setPending(request)
    try {
      await saveRepair(itemId, fields, original, storage, request.signal)
      if (!request.signal.aborted) close(true)
    } catch (cause) {
      if (request.signal.aborted) return
      error.setIssue({ message: cause instanceof Error ? cause.message : 'Could not save repair.' })
      setPending(undefined)
    }
  }
  return <form ref={form} onSubmit={submit} className="repair-editor"><h3>{original ? 'Update repair' : 'Log a repair'}</h3>
    <div className="fields">{field('issue', 'Issue or event (required)')}{field('eventDate', 'Event date (required)', 'date')}
      {field('part', 'Affected part number')}{field('contact', 'Contact route used')}
      {field('ticket', 'Ticket reference')}{field('serviceDate', 'Service date', 'date')}
      <label>Outcome<textarea name="outcome" defaultValue={defaults.outcome} /></label>
      {field('cost', 'Actual cost')}<label>Cost currency<select name="currency" defaultValue={defaults.currency} {...error.attributes('currency')}>
        {currencies.map(code => <option key={code}>{code}</option>)}</select></label>
    </div>{error.issue && <p id={error.id} tabIndex={-1} className="error" role="alert">{error.issue.message}</p>}
    <div className="actions"><button disabled={Boolean(pending)}>Save repair</button>
      <button type="button" className="secondary" onClick={() => { pending?.abort(); close(false) }}>Cancel</button></div>
  </form>
}

export default function Timeline({ itemId, repairs, storage, refresh }: {
  itemId: string; repairs: Repair[]; storage?: Storage; refresh: () => void
}) {
  const [editor, setEditor] = useState<Repair | 'new' | null>(null)
  const [message, setMessage] = useState('')
  const trigger = useRef<HTMLButtonElement | null>(null)
  useLayoutEffect(() => {
    if (editor === null && trigger.current) {
      trigger.current.focus()
      trigger.current = null
    }
  }, [editor])
  const entries = repairs.filter(entry => entry.itemId === itemId).sort((a, b) => b.eventDate.localeCompare(a.eventDate))
  function open(target: HTMLButtonElement, entry: Repair | 'new') {
    trigger.current = target
    setMessage('')
    setEditor(entry)
  }
  function close(saved: boolean) {
    if (saved) { refresh(); setMessage('Repair saved.') }
    setEditor(null)
  }
  return <section className="sheet timeline"><div className="section-head"><h2>Repair timeline</h2>
    <button className="secondary" disabled={editor !== null} onClick={e => open(e.currentTarget, 'new')}>Log repair</button></div>
    <p role="status">{message}</p>
    {editor && <RepairEditor original={editor === 'new' ? undefined : editor} itemId={itemId} storage={storage} close={close} />}
    {entries.length ? <ol className="events">{entries.map(entry => <li key={entry.id}>
      <time dateTime={entry.eventDate}>{displayDate(entry.eventDate)}</time><h3>{entry.issue}</h3>
      <dl>{[['Affected part', entry.part], ['Contact route', entry.contact], ['Ticket reference', entry.ticket],
        ['Service date', entry.serviceDate && displayDate(entry.serviceDate)], ['Outcome', entry.outcome],
        ['Actual cost', entry.cost && entry.currency + ' ' + entry.cost]].filter(([, value]) => value)
        .map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <button className="secondary" disabled={editor !== null} aria-label={'Edit repair: ' + entry.issue}
        onClick={e => open(e.currentTarget, entry)}>Edit repair</button>
    </li>)}</ol> : !editor && <p className="hint">Log a fault or service call. You can add the outcome later.</p>}
  </section>
}
