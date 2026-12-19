import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { displayDate, localDay, type Item } from './items'
import MaintenancePanel from './MaintenancePanel'
import { currencies, formatMoney } from './money'
import { repairFields, repairIssue, repairSpending, repairStatuses, type Repair, type RepairFields } from './repairs'
import { saveRepair } from './repository'
import { useFormError } from './formError'
import { useDraftForm } from './DraftGuard'
import { lengthIssue } from './limits'

export type QuickAction = 'Reschedule' | 'Mark completed'

function readDraft(form: HTMLFormElement, original?: Repair, action?: QuickAction) {
  const data = new FormData(form)
  const fields: RepairFields = { ...repairFields }
  for (const key of Object.keys(repairFields) as (keyof typeof repairFields)[]) {
    fields[key] = data.has(key) ? String(data.get(key)).trim() : original?.[key] ?? ''
  }
  const status = action === 'Reschedule' ? 'Scheduled' : action === 'Mark completed' ? 'Completed' : String(data.get('status') ?? '')
  if (status) fields.status = status
  return fields
}

export function RepairEditor({ original, itemId, storage, close, quick }: {
  original?: Repair; itemId: string; storage?: Storage; close: (saved: boolean) => void
  quick?: { action: QuickAction; name: string }
}) {
  const action = quick?.action
  const dialog = useRef<HTMLDialogElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const error = useFormError(form, (element, submitted) => {
    const fields = readDraft(element, original, action)
    return submitted ? repairIssue(fields, action === 'Reschedule' ? localDay() : undefined) : lengthIssue(fields)
  })
  const [pending, setPending] = useState<AbortController>()
  const confirm = useDraftForm(form, Boolean(pending))
  const [defaults] = useState<RepairFields>(() => original ?? { ...repairFields, eventDate: localDay() })
  useLayoutEffect(() => {
    const element = dialog.current
    if (!element) return
    element.showModal()
    return () => element.close()
  }, [])
  function cancel(trigger?: HTMLElement) {
    if (pending) pending.abort()
    else if (confirm?.(() => close(false), trigger)) return
    close(false)
  }
  function field(key: keyof RepairFields, label: string, type = 'text') {
    const scheduling = key === 'serviceDate' && action === 'Reschedule'
    return <div><label>{label}<input type={type} name={key} defaultValue={defaults[key]}
      required={key === 'eventDate' || key === 'issue' || scheduling} min={scheduling ? localDay() : undefined}
      autoFocus={key === 'issue'} inputMode={key === 'cost' ? 'decimal' : undefined} {...error.attributes(key)} /></label>
      {error.message(key)}</div>
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const fields = readDraft(event.currentTarget, original, action)
    const issue = repairIssue(fields, action === 'Reschedule' ? localDay() : undefined)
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
  const editor = <form ref={form} noValidate={Boolean(quick)} onSubmit={submit} onChange={error.recheck} className="repair-editor">
    {!quick && <h3>{original ? 'Update repair' : 'Log a repair'}</h3>}
    <div className="fields" inert={Boolean(pending)}>
      {!quick && <>{field('issue', 'Issue or event (required)')}{field('eventDate', 'Event date (required)', 'date')}
      {field('part', 'Affected part number')}{field('contact', 'Contact route used')}
      {field('ticket', 'Ticket reference')}</>}
      {action !== 'Mark completed' && field('serviceDate', 'Service date', 'date')}
      {!quick && <div><label>Repair status<select name="status" defaultValue={defaults.status ?? ''} aria-describedby="status-help" {...error.attributes('status')}>
        <option value="">Not recorded</option>
        {repairStatuses.map(status => <option key={status}>{status}</option>)}
      </select></label>{error.message('status')}
        <p className="hint" id="status-help">Open repairs need attention. Choose Scheduled and enter a service date to track a visit.</p>
      </div>}
      {action !== 'Reschedule' && <><div><label>Outcome<textarea name="outcome" defaultValue={defaults.outcome} {...error.attributes('outcome')} /></label>
        {error.message('outcome')}</div>
      {field('cost', 'Actual cost')}<div><label>Cost currency<select name="currency" defaultValue={defaults.currency} {...error.attributes('currency')}>
        {currencies.map(code => <option key={code}>{code}</option>)}</select></label>{error.message('currency')}</div></>}
    </div>{error.message()}
    <div className="actions"><button disabled={Boolean(pending)}>{action === 'Reschedule' ? 'Save date' : action ?? 'Save repair'}</button>
      <button type="button" className="secondary" onClick={event => cancel(event.currentTarget)}>Cancel</button></div>
  </form>
  if (!quick) return editor
  return <dialog className="quick-repair" ref={dialog} aria-labelledby="quick-heading" aria-describedby="quick-context"
    onCancel={event => { event.preventDefault(); cancel() }}>
    <h2 id="quick-heading">{action === 'Reschedule' ? 'Reschedule repair' : 'Complete repair'}</h2>
    <p id="quick-context"><strong>{quick.name}</strong> · {defaults.issue}{defaults.ticket && ' · Ticket ' + defaults.ticket}
      {action === 'Mark completed' && defaults.serviceDate && ' · Service date ' + displayDate(defaults.serviceDate)}</p>
    <p className="hint">{action === 'Reschedule'
      ? 'Choose today or a later date. Saving sets the repair status to Scheduled.'
      : 'Outcome and cost are optional. Dates stay unchanged. This reminder will close.'}</p>
    {editor}
  </dialog>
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

export default function Timeline({ item, today, entries, storage, refresh }: {
  item: Item; today: string; entries: Repair[]; storage?: Storage; refresh: () => void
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
  return <><section className="sheet timeline"><div className="section-head"><h2>Repair timeline</h2>
    <button className="secondary" disabled={editor !== null} onClick={e => open(e.currentTarget, 'new')}>Log repair</button></div>
    <p role="status">{message}</p>
    {editor && <RepairEditor original={editor === 'new' ? undefined : editor} itemId={item.id} storage={storage} close={close} />}
    {entries.length ? <ol className="events">{entries.map(entry => <li key={entry.id}>
      <time dateTime={entry.eventDate}>{displayDate(entry.eventDate)}</time><h3 id={'repair-' + entry.id} tabIndex={-1}>{entry.issue}</h3>
      <dl>{[['Repair status', entry.status], ['Affected part', entry.part], ['Contact route', entry.contact], ['Ticket reference', entry.ticket],
        ['Service date', entry.serviceDate && displayDate(entry.serviceDate)], ['Outcome', entry.outcome],
        ['Actual cost', entry.cost && entry.currency + ' ' + entry.cost]].filter(([, value]) => value)
        .map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
      <button className="secondary" disabled={editor !== null} aria-label={'Edit repair: ' + entry.issue}
        onClick={e => open(e.currentTarget, entry)}>Edit repair</button>
    </li>)}</ol> : !editor && <p className="hint">Log a fault or service call. You can add the outcome later.</p>}
  </section>
    <MaintenancePanel items={[item]} detail={item} disabled={editor !== null} today={today} storage={storage} refresh={refresh} />
  </>
}
