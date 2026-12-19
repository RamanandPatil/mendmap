import { useLayoutEffect, useRef, useState } from 'react'
import { useDraftForm } from './DraftGuard'
import { useFormError } from './formError'
import {
  completionIssue, displayDate, localDay, reminderAfterCorrection, validDay,
  type Item, type MaintenanceCompletion,
} from './items'
import { correctCompletion } from './repository'

type Selection = { item: Item; row: MaintenanceCompletion; deleting: boolean }
type Context = { today: string; storage?: Storage }

function CorrectionDialog({ selection, today, storage, close }: Context & {
  selection: Selection; close: (message?: string) => void
}) {
  const { item, row, deleting } = selection
  const dialog = useRef<HTMLDialogElement>(null)
  const form = useRef<HTMLFormElement>(null)
  const cancelButton = useRef<HTMLButtonElement>(null)
  const [pending, setPending] = useState<AbortController>()
  const confirm = useDraftForm(form, Boolean(pending))
  const [date, setDate] = useState(row.completed)
  const showPreview = deleting || (validDay(date) && date <= today)
  const reminder = showPreview ? reminderAfterCorrection(item, row, deleting ? null : date) : undefined
  const action = deleting ? 'Delete completion' : 'Edit completion'
  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    if (deleting) cancelButton.current?.focus()
    return () => element.close()
  }, [deleting])

  function read(element: HTMLFormElement) {
    const data = new FormData(element)
    const edit = deleting ? null : { completed: String(data.get('completed')), notes: String(data.get('notes')).trim() }
    return { edit, due: data.has('due') ? String(data.get('due')) : undefined }
  }
  function check(element: HTMLFormElement) {
    const { edit, due } = read(element)
    if (edit) return completionIssue(edit.completed, edit.notes, localDay())
    if (due !== undefined && !validDay(due)) return { field: 'due', message: 'Enter a valid next due date.' }
  }
  const error = useFormError(form, (element, submitted) => submitted ? check(element) : undefined)
  function cancel() {
    if (pending) pending.abort()
    else if (confirm?.(() => close())) return
    close()
  }
  async function save() {
    if (pending || !form.current) return
    const issue = check(form.current)
    error.report(issue)
    if (issue) return
    const { edit, due } = read(form.current)
    const request = new AbortController()
    setPending(request)
    try {
      await correctCompletion(item, row, edit, due, storage, request.signal)
      if (!request.signal.aborted) close((deleting ? 'Completion deleted.' : 'Completion updated.') +
        (due ? ' Next due ' + displayDate(due) + '.' : ''))
    } catch (cause) {
      if (request.signal.aborted) return
      setPending(undefined)
      error.report({ message: cause instanceof Error ? cause.message : 'Could not update maintenance history.' })
    }
  }
  return <dialog ref={dialog} className="quick-repair" aria-labelledby="correction-title" aria-describedby="correction-context"
    onCancel={event => { event.preventDefault(); cancel() }}>
    <h2 id="correction-title">{action}</h2>
    <p id="correction-context"><strong>{row.task}</strong> · {displayDate(row.completed)} · {item.name}</p>
    {deleting && <>
      {row.notes && <p className="maintenance-notes">{row.notes}</p>}
      <p>This permanently deletes this history entry.</p>
    </>}
    <form noValidate ref={form} onChange={error.recheck} onSubmit={event => {
      event.preventDefault()
      // Enter in the due date can implicitly submit. Only the delete button confirms deletion.
      if (!deleting) void save()
    }}>
      <div className="fields" inert={Boolean(pending)}>
        {!deleting && <>
          <div><label>Completion date<input name="completed" type="date" required max={today} defaultValue={row.completed}
            onChange={event => setDate(event.target.value)} {...error.attributes('completed')} /></label>
            {error.message('completed')}</div>
          <div><label>Completion notes (optional)<textarea name="notes" defaultValue={row.notes}
            {...error.attributes('notes')} /></label>{error.message('notes')}</div>
        </>}
        <div className="correction-preview" aria-live="polite">
          {reminder ? <>
            {(reminder.entry.task !== row.task || reminder.entry.paused) &&
              <strong>{reminder.entry.task}{reminder.entry.paused && ' (paused)'}</strong>}
            {!reminder.latest ? <>
              <p>This is the only completion. The schedule stays. Keep or change its next due date.</p>
              <label>Next due date<input name="due" type="date" required defaultValue={reminder.entry.due}
                {...error.attributes('due')} /></label>{error.message('due')}
            </> : reminder.suggested && reminder.suggested !== reminder.entry.due ? <>
              <p>Counting from {displayDate(reminder.latest)}, the next date would be <strong>{displayDate(reminder.suggested)}</strong>.</p>
              <label>Next reminder<select name="due" key={date} defaultValue={reminder.entry.due}>
                <option value={reminder.entry.due}>Keep {displayDate(reminder.entry.due)}</option>
                <option value={reminder.suggested}>Use {displayDate(reminder.suggested)}</option>
              </select></label>
            </> : <p>Next due date stays {displayDate(reminder.entry.due)}.</p>}
          </> : showPreview && <p>The schedule was removed. It will stay removed.</p>}
        </div>
      </div>
      {error.message()}
      <div className="actions">
        {deleting ? <button type="button" disabled={Boolean(pending)} onClick={save}>{action}</button>
          : <button type="submit" disabled={Boolean(pending)}>Save changes</button>}
        <button ref={cancelButton} className="secondary" type="button" onClick={cancel}>Cancel</button>
      </div>
    </form>
  </dialog>
}

export default function MaintenanceHistory({ item, disabled, today, storage, refresh }: Context & {
  item: Item; disabled?: boolean; refresh: () => void
}) {
  const [selection, setSelection] = useState<Selection>()
  const [message, setMessage] = useState('')
  const trigger = useRef<HTMLButtonElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => {
    if (!selection && trigger.current) {
      const target = trigger.current.isConnected ? trigger.current : heading.current
      target?.focus()
      trigger.current = null
    }
  }, [selection])
  const history = [...(item.maintenanceHistory ?? [])].reverse().sort((a, b) => b.completed.localeCompare(a.completed))
  function button(row: MaintenanceCompletion, index: number, deleting: boolean) {
    const label = deleting ? 'Delete' : 'Edit'
    return <button className="secondary" disabled={disabled}
      aria-label={label + ' completion ' + (index + 1) + ': ' + row.task + ' · ' + displayDate(row.completed)}
      onClick={event => {
        trigger.current = event.currentTarget
        setMessage('')
        setSelection({ item, row, deleting })
      }}>{label}</button>
  }
  return <section className="sheet maintenance" aria-labelledby="maintenance-history">
    <h2 id="maintenance-history" ref={heading} tabIndex={-1}>Maintenance history</h2>
    <p role="status" className="repair-result">{message}</p>
    {history.length ? <ul>{history.map((row, index) => <li key={row.id}>
      <strong>{row.task}</strong>
      <time dateTime={row.completed}>Completed {displayDate(row.completed)}</time>
      {row.notes && <p className="maintenance-notes">{row.notes}</p>}
      <div className="repair-actions">{button(row, index, false)}{button(row, index, true)}</div>
    </li>)}</ul> : <p className="hint">Mark a task done to record it here.</p>}
    {selection && <CorrectionDialog selection={selection} today={today} storage={storage} close={result => {
      if (result) { refresh(); setMessage(result) }
      setSelection(undefined)
    }} />}
  </section>
}
