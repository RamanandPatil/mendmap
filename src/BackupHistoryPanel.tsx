import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { downloadCollection } from './backup'
import { historyKey, historyLimit, historyState, historyUnavailable, readSnapshot, snapshotTime, type Snapshot } from './backupHistory'
import { deleteSnapshot, saveSnapshot, setHistoryEnabled } from './repository'

function DeleteDialog({ snapshot, decide }: { snapshot: Snapshot; decide: (remove: boolean) => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])
  return <dialog ref={dialog} aria-labelledby="delete-title" aria-describedby="delete-description"
    onCancel={() => decide(false)}>
    <h2 id="delete-title">Delete this snapshot?</h2>
    <p className="hint" id="delete-description">The copy from {snapshotTime(snapshot)} will be permanently deleted.
      Your current household and downloaded files will stay intact.</p>
    <div className="actions">
      <button onClick={() => decide(false)}>Keep snapshot</button>
      <button className="secondary" onClick={() => decide(true)}>Delete permanently</button>
    </div>
  </dialog>
}

export default function BackupHistoryPanel({ disabled, preview }: {
  disabled: boolean; preview: (snapshot: Snapshot) => void
}) {
  const [state, setState] = useState<Awaited<ReturnType<typeof historyState>>>()
  const { enabled, copies, unavailable } = state ?? { enabled: false, copies: [], unavailable: false }
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [message, setMessage] = useState('')
  const [deleting, setDeleting] = useState<Snapshot>()
  const heading = useRef<HTMLHeadingElement>(null)
  const blocked = disabled || busy || !state

  useEffect(() => {
    let revision = 0
    async function refresh() {
      const token = ++revision
      try {
        const latest = await historyState()
        if (token === revision) setState(latest)
      } catch {
        if (token === revision) setState({ enabled: false, copies: [], unavailable: true })
      }
    }
    function changed(event: StorageEvent) {
      if (!event.key || event.key === historyKey) void refresh()
    }
    let channel: BroadcastChannel | undefined
    try {
      channel = new BroadcastChannel(historyKey)
      channel.onmessage = refresh
    } catch { /* Focus and storage events remain available. */ }
    window.addEventListener('focus', refresh)
    window.addEventListener('storage', changed)
    window.addEventListener(historyKey, refresh)
    void refresh()
    return () => {
      revision++
      channel?.close()
      window.removeEventListener('focus', refresh)
      window.removeEventListener('storage', changed)
      window.removeEventListener(historyKey, refresh)
    }
  }, [])

  async function act(action: () => Promise<void>, success: string) {
    setBusy(true)
    setProblem('')
    setMessage('')
    try {
      await action()
      setMessage(success)
    } catch (cause) {
      setProblem(cause instanceof Error && !(cause instanceof DOMException) ? cause.message : historyUnavailable)
    } finally {
      setBusy(false)
      heading.current?.focus()
    }
  }
  async function download(snapshot: Snapshot) {
    const data = await readSnapshot(snapshot.id)
    const stamp = new Date(snapshot.created).toISOString().replace(/[:.]/g, '-')
    try { downloadCollection(data, 'mendmap-snapshot-' + stamp + '.json') }
    catch { throw new Error('Could not download this snapshot. Try again.') }
  }

  return <section className="sheet backup-history" aria-labelledby="history-title">
    <div className="status-line">
      <h2 id="history-title" tabIndex={-1} ref={heading}>Backup history</h2>
      <span className="count">{!state ? 'Checking…' : enabled ? 'On' : 'Off'}</span>
    </div>
    <p className="hint">Keep up to {historyLimit} snapshots in this browser. When history is on, save one here or let
      MendMap take one before each restore, including a single item or repair. The oldest copy expires when a new one takes its place.</p>
    <p className="hint">Clearing site data deletes history. Download a separate JSON copy to keep it on your device.</p>
    <div className="file-actions">
      {enabled && <button disabled={blocked} onClick={() => act(saveSnapshot, 'Snapshot up to date.')}>Save snapshot</button>}
      <button className="secondary" disabled={blocked} onClick={() => act(() => setHistoryEnabled(!enabled),
        enabled ? 'History off. Existing snapshots are still available.' : 'History on. Restores will save a recovery snapshot.')}>
        {enabled ? 'Turn off history' : 'Turn on history'}
      </button>
    </div>
    <p role="status">{message}</p>
    {(problem || unavailable) && <p className="error" role="alert">{problem || historyUnavailable}</p>}
    {enabled && !copies.length && !problem && !unavailable && <p className="hint">No snapshots yet.</p>}
    {copies.length > 0 && <ul aria-label="Snapshots, newest first">
      {copies.map((copy, index) => {
        const label = 'snapshot ' + (index + 1) + ' from ' + snapshotTime(copy)
        return <li key={copy.id}>
          <div>
            <strong><time dateTime={new Date(copy.created).toISOString()}>{snapshotTime(copy)}</time></strong>
            <p className="hint">{copy.counts
              ? copy.counts.items + (copy.counts.items === 1 ? ' item' : ' items') + ' · ' +
                copy.counts.repairs + (copy.counts.repairs === 1 ? ' repair' : ' repairs')
              : 'Unreadable snapshot'}</p>
          </div>
          <div className="file-actions">
            {copy.counts && <>
              <button className="secondary" disabled={blocked} aria-label={'Preview ' + label}
                onClick={() => preview(copy)}>Preview</button>
              <button className="secondary" disabled={blocked} aria-label={'Download ' + label}
                onClick={() => act(() => download(copy), 'Snapshot download requested.')}>Download</button>
            </>}
            <button className="secondary" disabled={blocked} aria-label={'Delete ' + label}
              onClick={() => setDeleting(copy)}>Delete</button>
          </div>
        </li>
      })}
    </ul>}
    {deleting && <DeleteDialog snapshot={deleting} decide={remove => {
      setDeleting(undefined)
      if (remove) void act(() => deleteSnapshot(deleting.id), 'Snapshot deleted.')
    }} />}
  </section>
}
