import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { SnapshotUnavailable } from './backupHistory'
import { validateCollection, type Collection } from './collection'
import { restoreCollection, StalePreviewError, withRecoveredItem } from './repository'

type Props = {
  itemId: string; current: Collection; incoming: Collection; history: boolean; snapshotId?: string
  storage?: Storage; disabled: boolean; invalidate: (message: string) => void; onRestore: (id: string) => void
}

export default function RecoverItem({ itemId, current, incoming, history, snapshotId, storage, disabled, invalidate, onRestore }: Props) {
  const trigger = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const request = useRef<AbortController | null>(null)
  const [pending, setPending] = useState(false)
  const [error, setError] = useState('')
  const review = useMemo(() => {
    try {
      const next = withRecoveredItem(current, incoming, itemId)
      validateCollection(next)
      return { item: next.items[current.items.length], repairs: next.repairs.length - current.repairs.length }
    } catch (cause) {
      return { problem: cause instanceof Error ? cause.message : 'Cannot recover this item.' }
    }
  }, [current, incoming, itemId])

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
      await restoreCollection(incoming, current, storage, controller.signal, { history, snapshotId, recoverItemId: itemId })
      if (!controller.signal.aborted) onRestore(itemId)
    } catch (cause) {
      if (controller.signal.aborted) return
      if (cause instanceof StalePreviewError || cause instanceof SnapshotUnavailable) {
        dialog.current?.close()
        invalidate(cause.message)
      } else {
        setError(cause instanceof Error ? cause.message : 'Could not recover this item.')
      }
    } finally {
      request.current = null
      setPending(false)
    }
  }

  if (!review.item) return <p className="error" role="alert">{review.problem}</p>
  const { item, repairs } = review
  return <div className="file-actions">
    <button ref={trigger} disabled={disabled} aria-haspopup="dialog" onClick={() => {
      if (request.current) return
      setError('')
      dialog.current?.showModal()
    }}>Recover this item</button>
    <dialog ref={dialog} className="recovery-dialog" aria-labelledby="recover-title" aria-describedby="recover-summary"
      onCancel={event => { event.preventDefault(); cancel() }}>
      <h2 id="recover-title">Recover this item?</h2>
      <div id="recover-summary">
        <p><strong>{item.name}</strong> · {item.archived ? 'Archived' : 'Active'}</p>
        <p className="hint">Record ID {item.id}</p>
        <p>Add this item and {repairs} linked {repairs === 1 ? 'repair' : 'repairs'}. All current items and repairs stay unchanged.</p>
        {history && <p>A recovery snapshot must be saved first.</p>}
        {!storage && <p>Any connected backup file will also be updated.</p>}
      </div>
      <p role="status">{pending && 'Recovering item…'}</p>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="actions">
        <button className="secondary" onClick={cancel}>Cancel</button>
        <button disabled={pending} onClick={confirm}>Confirm recovery</button>
      </div>
    </dialog>
  </div>
}
