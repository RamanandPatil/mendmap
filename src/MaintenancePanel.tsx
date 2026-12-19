import { useLayoutEffect, useRef, useState, type FormEvent } from 'react'
import { displayDate, localDay, maintenanceIssue, nextMaintenanceDay, upcomingMaintenance, type Item, type Maintenance } from './items'
import { useDraftForm } from './DraftGuard'
import { useFormError } from './formError'
import { saveMaintenance } from './repository'
import Link from './Link'

type Action = 'Add task' | 'Edit task' | 'Mark done' | 'Reschedule' | 'Pause' | 'Resume' | 'Remove'
type Selection = { item: Item; entry?: Maintenance; action: Action }
type Context = { today: string; storage?: Storage; refresh: () => void }

function interval(months: number) {
  return months === 1 ? 'Every month' : 'Every ' + months + ' months'
}

function MaintenanceDialog({ selection, today, storage, close }: Omit<Context, 'refresh'> & {
  selection: Selection; close: (message?: string) => void
}) {
  const { item, entry, action } = selection
  const editing = action === 'Add task' || action === 'Edit task'
  const dialog = useRef<HTMLDialogElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const [pending, setPending] = useState<AbortController>()
  const confirm = useDraftForm(form, Boolean(pending))
  const next = action === 'Mark done' && entry ? nextMaintenanceDay(today, entry.months) : ''

  function read(element: HTMLFormElement) {
    const data = new FormData(element)
    const value = (key: string) => String(data.get(key) ?? '').trim()
    if (editing) return {
      task: value('task'), due: value('due'), notes: value('notes'), paused: entry?.paused ?? false,
      months: /^\d+$/.test(value('months')) ? Number(value('months')) : 0,
    }
    if (!entry || action === 'Remove') return null
    if (action === 'Reschedule') return { ...entry, due: value('due') }
    if (action === 'Mark done') return { ...entry, due: next }
    return { ...entry, paused: action === 'Pause' }
  }
  function check(element: HTMLFormElement) {
    const fields = read(element)
    if (!fields) return
    if (action === 'Mark done' && !next) return { message: 'Edit the interval to keep the next date within year 9999.' }
    if (action === 'Reschedule' && fields.due < localDay()) return { field: 'due', message: 'Choose today or a later date.' }
    const issue = maintenanceIssue(fields)
    if (issue) return issue
    if (editing && !nextMaintenanceDay(today, fields.months)) {
      return { field: 'months', message: 'Choose a shorter interval so the next date falls within year 9999.' }
    }
  }
  const error = useFormError(form, (element, submitted) => submitted ? check(element) : undefined)
  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    if (action === 'Remove') element.querySelector<HTMLButtonElement>('button[type=button]')?.focus()
    return () => element.close()
  }, [action])
  function cancel(trigger?: HTMLElement) {
    if (pending) pending.abort()
    else if (confirm?.(() => close(), trigger)) return
    close()
  }
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (pending) return
    const issue = check(event.currentTarget)
    error.report(issue)
    if (issue) return
    const fields = read(event.currentTarget)
    const request = new AbortController()
    setPending(request)
    try {
      await saveMaintenance(item, entry, fields, storage, request.signal)
      if (!request.signal.aborted) close(action === 'Mark done' ? 'Done. Next due ' + displayDate(next) + '.'
        : action === 'Remove' ? 'Maintenance task removed.' : 'Maintenance schedule saved.')
    } catch (cause) {
      if (request.signal.aborted) return
      setPending(undefined)
      error.report({ message: cause instanceof Error ? cause.message : 'Could not save maintenance.' })
    }
  }
  return <dialog ref={dialog} className="quick-repair" aria-labelledby="maintenance-title" aria-describedby="maintenance-context"
    onCancel={event => { event.preventDefault(); cancel() }}>
    <h2 id="maintenance-title">{action}</h2>
    <p id="maintenance-context"><strong>{item.name}</strong>{entry && ' · ' + entry.task}</p>
    {action === 'Mark done' && next && <p>Done today, {displayDate(today)}. The next reminder will be due on <strong>{displayDate(next)}</strong>.</p>}
    {action === 'Remove' && <p>This permanently removes this task and its reminder from the item.</p>}
    {action === 'Pause' && <p>Hide this reminder until you resume it. The due date stays the same.</p>}
    {action === 'Resume' && entry && <p>Resume reminders with the saved due date of {displayDate(entry.due)}.</p>}
    <form noValidate ref={form} onChange={error.recheck} onSubmit={submit}>
      {(editing || action === 'Reschedule') && <div className="fields" inert={Boolean(pending)}>
        {editing && <div><label>Task name<input required name="task" defaultValue={entry?.task} {...error.attributes('task')} /></label>
          {error.message('task')}</div>}
        <div><label>Next due date<input type="date" name="due" required min={editing ? undefined : today}
          defaultValue={entry?.due} {...error.attributes('due')} /></label>{error.message('due')}</div>
        {editing && <>
          <div><label>Repeat every (months)<input name="months" inputMode="numeric" required
            defaultValue={entry?.months ?? 1} {...error.attributes('months')} /></label>{error.message('months')}
            <p className="hint">After you mark it done, the next date counts from that day.</p></div>
          <div><label>Notes (optional)<textarea name="notes" defaultValue={entry?.notes} {...error.attributes('notes')} /></label>
            {error.message('notes')}</div>
        </>}
      </div>}
      {error.message()}
      <div className="actions"><button disabled={Boolean(pending)}>{editing ? 'Save task' : action === 'Reschedule' ? 'Save date' : action}</button>
        <button type="button" className="secondary" onClick={event => cancel(event.currentTarget)}>Cancel</button></div>
    </form>
  </dialog>
}

export default function MaintenancePanel({ items, detail, disabled, today, storage, refresh }: Context & {
  items: Item[]; detail?: Item; disabled?: boolean
}) {
  const [selection, setSelection] = useState<Selection>()
  const [message, setMessage] = useState('')
  const trigger = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const rows = detail ? (detail.maintenance ?? []).map(entry => ({ item: detail, entry })) : upcomingMaintenance(items)
  useLayoutEffect(() => {
    if (!selection && trigger.current) {
      const target = trigger.current.isConnected ? trigger.current : heading.current
      target?.focus()
      trigger.current = null
    }
  }, [selection])
  function button(action: Action, item: Item, entry?: Maintenance) {
    return <button className="secondary" disabled={disabled}
      aria-label={entry ? action + ': ' + entry.task + ' · ' + item.name + ' · ' + displayDate(entry.due) : action}
      onClick={event => {
        trigger.current = event.currentTarget
        setMessage('')
        setSelection({ item, entry, action })
      }}>{action}</button>
  }
  if (!detail && !rows.length && !selection) return null
  return <section className={'sheet maintenance' + (detail ? '' : ' upcoming')} aria-labelledby="maintenance-heading">
    <div className="section-head"><h2 ref={heading} tabIndex={-1} id="maintenance-heading">{detail ? 'Maintenance schedule' : 'Upcoming maintenance'}</h2>
      {detail && button('Add task', detail)}</div>
    {detail && <p className="hint">{disabled ? 'Finish editing the repair before updating maintenance.'
      : detail.archived ? 'Reminders are hidden while this item is archived.' : 'Reminders appear on the dashboard when you open MendMap.'}</p>}
    <p role="status" className="repair-result">{message}</p>
    <ul>{rows.map(({ item, entry }) => <li key={item.id + '/' + entry.id}>
      <h3 id={detail ? 'maintenance-task-' + entry.id : undefined} tabIndex={-1}>{entry.task}</h3>
      {!detail && <div>{item.name}</div>}
      <time dateTime={entry.due}>{entry.paused ? 'Paused' : entry.due < today ? 'Overdue' : entry.due === today ? 'Due today' : 'Due'} · {displayDate(entry.due)}</time>
      <div>{interval(entry.months)}</div>
      {detail && entry.notes && <p className="maintenance-notes">{entry.notes}</p>}
      <div className="repair-actions">
        {!entry.paused && button('Mark done', item, entry)}
        {button('Reschedule', item, entry)}
        {detail ? <>
          {button('Edit task', item, entry)}
          {button(entry.paused ? 'Resume' : 'Pause', item, entry)}
          {button('Remove', item, entry)}
        </> : <Link href={'#item/' + item.id + '/maintenance/' + entry.id}
          aria-label={'View details: ' + entry.task + ' · ' + item.name}>View details</Link>}
      </div>
    </li>)}</ul>
    {selection && <MaintenanceDialog selection={selection} today={today} storage={storage} close={result => {
      if (result) { refresh(); setMessage(result) }
      setSelection(undefined)
    }} />}
  </section>
}
