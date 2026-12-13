import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { SnapshotUnavailable } from './backupHistory'
import { validateCollection, type Collection } from './collection'
import { displayDate } from './items'
import { prepareRecovery, restoreCollection, StalePreviewError, type RecoveryTarget } from './repository'

export type Recovered = { itemId: string; kind: RecoveryTarget['kind'] }

type Props = {
  target: RecoveryTarget; current: Collection; incoming: Collection; history: boolean; snapshotId?: string
  storage?: Storage; disabled: boolean; invalidate: (message: string) => void; onRestore: (result: Recovered) => void
}

export default function RecoverRecord({ target, current, incoming, history, snapshotId, storage, disabled, invalidate, onRestore }: Props) {
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const title = useRef<HTMLHeadingElement>(null)
  const request = useRef<AbortController | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const label = target.kind.toLowerCase()
  const review = useMemo(() => {
    try {
      const { next, item, repair } = prepareRecovery(current, incoming, target)
      validateCollection(next)
      return { item, repair, repairs: next.repairs.length - current.repairs.length }
    } catch (cause) {
      return { problem: cause instanceof Error ? cause.message : 'Cannot recover this record.' }
    }
  }, [current, incoming, target])

  useLayoutEffect(() => () => request.current?.abort(), [])

  function cancel() {
    request.current?.abort()
    dialog.current?.close()
    trigger.current?.focus()
  }
  async function confirm() {
    if (request.current || disabled || !review.item) return
    const controller = new AbortController()
    request.current = controller
    setPending(true)
    setError('')
    try {
      await restoreCollection(incoming, current, storage, controller.signal, { history, snapshotId, recovery: target })
      if (!controller.signal.aborted) onRestore({ itemId: review.item.id, kind: target.kind })
    } catch (cause) {
      if (controller.signal.aborted) return
      if (cause instanceof StalePreviewError || cause instanceof SnapshotUnavailable) {
        dialog.current?.close()
        invalidate(cause.message)
      } else {
        setError(cause instanceof Error ? cause.message : 'Could not recover this record.')
      }
    } finally {
      request.current = null
      setPending(false)
    }
  }

  if (!review.item) return <p className="error" role="alert">{review.problem}</p>
  const { item, repair, repairs } = review
  return <div className="file-actions">
    <button ref={trigger} disabled={disabled} aria-haspopup="dialog" onClick={() => {
      if (request.current) return
      setError('')
      dialog.current?.showModal()
      if (repair) title.current?.focus()
    }}>Recover this {label}</button>
    <dialog ref={dialog} className="recovery-dialog" aria-labelledby="recover-title" aria-describedby="recover-summary"
      onCancel={event => { event.preventDefault(); cancel() }}>
      <h2 id="recover-title" ref={title} tabIndex={repair ? -1 : undefined}>Recover this {label}?</h2>
      <div id="recover-summary">
        <p>{repair && 'Linked item · '}<strong>{item.name}</strong> · {item.archived ? 'Archived' : 'Active'}</p>
        <p className="hint">{repair ? 'Item ID' : 'Record ID'} {item.id}</p>
        {repair ? <>
          <p><strong>{repair.issue}</strong></p>
          <p className="hint">Repair ID {repair.id}</p>
          <dl>
            <div><dt>Event date</dt><dd>{displayDate(repair.eventDate)}</dd></div>
            <div><dt>Service date</dt><dd>{repair.serviceDate ? displayDate(repair.serviceDate) : 'Not recorded'}</dd></div>
            <div><dt>Actual cost</dt><dd>{repair.cost ? repair.currency + ' ' + repair.cost : 'Not recorded'}</dd></div>
            <div><dt>Ticket reference</dt><dd>{repair.ticket || 'Not recorded'}</dd></div>
          </dl>
          <p>Add only this repair. The item and all current repairs stay unchanged.</p>
        </> : <p>Add this item and {repairs} linked {repairs === 1 ? 'repair' : 'repairs'}. All current items and repairs stay unchanged.</p>}
        {history && <p>A recovery snapshot must be saved first.</p>}
        {!storage && <p>Any connected backup file will also be updated.</p>}
      </div>
      <p role="status">{pending && 'Recovering ' + label + '…'}</p>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="actions">
        <button className="secondary" onClick={cancel}>Cancel</button>
        <button disabled={pending} onClick={confirm}>Confirm recovery</button>
      </div>
    </dialog>
  </div>
}
