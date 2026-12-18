import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { displayDate, localDay } from './items'
import { currencies, formatMoney } from './money'
import { repairFields, repairIssue, repairSpending, repairStatuses, type Repair, type RepairFields } from './repairs'
import { saveRepair } from './repository'
import { useFormError } from './formError'
import { useDraftForm } from './DraftGuard'
import { lengthIssue } from './limits'

function readDraft(form: HTMLFormElement) {
  const data = new FormData(form)
  const fields: RepairFields = { ...repairFields }
  for (const key of Object.keys(repairFields) as (keyof typeof repairFields)[]) fields[key] = String(data.get(key) ?? '').trim()
  const status = String(data.get('status') ?? '')
  if (status) fields.status = status
  return fields
}

function checkDraft(form: HTMLFormElement, submitted: boolean) {
  const fields = readDraft(form)
  return submitted ? repairIssue(fields) : lengthIssue(fields)
}

function RepairEditor({ original, itemId, storage, close }: {
  original?: Repair; itemId: string; storage?: Storage; close: (saved: boolean) => void
}) {
  const form = useRef<HTMLFormElement>(null)
  const error = useFormError(form, checkDraft)
  const [pending, setPending] = useState<AbortController>()
  const confirm = useDraftForm(form, Boolean(pending))
  const [defaults] = useState<RepairFields>(() => original ?? { ...repairFields, eventDate: localDay() })
  function field(key: keyof RepairFields, label: string, type = 'text') {
    return <div><label>{label}<input type={type} name={key} defaultValue={defaults[key]} required={key === 'eventDate' || key === 'issue'}
      autoFocus={key === 'issue'} inputMode={key === 'cost' ? 'decimal' : undefined} {...error.attributes(key)} /></label>
      {error.message(key)}</div>
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const fields = readDraft(event.currentTarget)
    const issue = repairIssue(fields)
    error.report(issue)
    if (issue) return
    const request = new AbortController()
    setPending(request)
    try {
      await saveRepair(itemId, fields, original, storage, request.signal)
      if (!request.signal.aborted) close(true)
    } catch (cause) {
      if (request.signal.aborted) return
      error.report({ message: cause instanceof Error ? cause.message : 'Could not save repair.' })
      setPending(undefined)
    }
  }
  return <form ref={form} onSubmit={submit} onChange={error.recheck} className="repair-editor"><h3>{original ? 'Update repair' : 'Log a repair'}</h3>
    <div className="fields" inert={Boolean(pending)}>{field('issue', 'Issue or event (required)')}{field('eventDate', 'Event date (required)', 'date')}
      {field('part', 'Affected part number')}{field('contact', 'Contact route used')}
      {field('ticket', 'Ticket reference')}{field('serviceDate', 'Service date', 'date')}
      <div><label>Repair status<select name="status" defaultValue={defaults.status ?? ''} aria-describedby="status-help" {...error.attributes('status')}>
        <option value="">Not recorded</option>
        {repairStatuses.map(status => <option key={status}>{status}</option>)}
      </select></label>{error.message('status')}
        <p className="hint" id="status-help">Open repairs need attention. Choose Scheduled and enter a service date to track a visit.</p>
      </div>
      <div><label>Outcome<textarea name="outcome" defaultValue={defaults.outcome} {...error.attributes('outcome')} /></label>
        {error.message('outcome')}</div>
      {field('cost', 'Actual cost')}<div><label>Cost currency<select name="currency" defaultValue={defaults.currency} {...error.attributes('currency')}>
        {currencies.map(code => <option key={code}>{code}</option>)}</select></label>{error.message('currency')}</div>
    </div>{error.message()}
    <div className="actions"><button disabled={Boolean(pending)}>Save repair</button>
      <button type="button" className="secondary" onClick={event => {
        if (pending) pending.abort()
        else if (confirm?.(() => close(false), event.currentTarget)) return
        close(false)
      }}>Cancel</button></div>
  </form>
}

export function RepairSpending({ entries }: { entries: Repair[] }) {
  const { totals, recorded, missing } = repairSpending(entries)
  return <section className="sheet spending" aria-labelledby="spending-heading">
    <h2 id="spending-heading">Repair spending</h2>
    {entries.length ? <dl>
      <div><dt>Recorded spending</dt>
        {totals.size ? Array.from(totals, ([currency, amount]) =>
          <dd key={currency}>{formatMoney(amount, currency)}</dd>) : <dd>No costs recorded</dd>}
      </div>
      <div><dt>Repairs</dt><dd>{entries.length}</dd></div>
      <div><dt>With a cost</dt><dd>{recorded}</dd></div>
      <div><dt>Missing a cost</dt><dd>{missing}</dd></div>
    </dl> : <p className="hint">No repairs logged yet. Add an actual cost to a repair to track spending here.</p>}
  </section>
}

export default function Timeline({ itemId, entries, storage, refresh }: {
  itemId: string; entries: Repair[]; storage?: Storage; refresh: () => void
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
      <dl>{[['Repair status', entry.status], ['Affected part', entry.part], ['Contact route', entry.contact], ['Ticket reference', entry.ticket],
        ['Service date', entry.serviceDate && displayDate(entry.serviceDate)], ['Outcome', entry.outcome],
        ['Actual cost', entry.cost && entry.currency + ' ' + entry.cost]].filter(([, value]) => value)
        .map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <button className="secondary" disabled={editor !== null} aria-label={'Edit repair: ' + entry.issue}
        onClick={e => open(e.currentTarget, entry)}>Edit repair</button>
    </li>)}</ol> : !editor && <p className="hint">Log a fault or service call. You can add the outcome later.</p>}
  </section>
}
