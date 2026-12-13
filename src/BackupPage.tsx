import Link from './Link'
import { useEffect, useRef, useState } from 'react'
import { compareBackup, downloadBackup, inspectBackup } from './backup'
import type { Collection } from './collection'
import { HouseholdReadError, readCollection, restoreCollection, StalePreviewError } from './repository'
import FileBackupPanel from './FileBackupPanel'
import BackupHistoryPanel from './BackupHistoryPanel'
import { historyEnabled, readSnapshot, SnapshotUnavailable, snapshotTime, type Snapshot } from './backupHistory'
import type { useFileBackup } from './useFileBackup'

function counts(collection: Collection) {
  const { items, repairs } = collection
  return items.length + (items.length === 1 ? ' item, ' : ' items, ') +
    repairs.length + (repairs.length === 1 ? ' repair' : ' repairs')
}

type Preview = {
  incoming: Collection; current: Collection; changes: ReturnType<typeof compareBackup>
  snapshot?: Snapshot; history: boolean
}

function RestoreChanges({ current, incoming, changes: { items, repairs } }: Preview) {
  const before = current.items.filter(item => item.archived).length
  const after = incoming.items.filter(item => item.archived).length
  return <>
    <table className="restore-changes">
      <caption>What will change</caption>
      <thead><tr><th scope="col">Change</th><th scope="col">Items</th><th scope="col">Repairs</th></tr></thead>
      <tbody>
        <tr><th scope="row">Added</th><td>{items.added}</td><td>{repairs.added}</td></tr>
        <tr><th scope="row">Changed</th><td>{items.changed}</td><td>{repairs.changed}</td></tr>
        <tr><th scope="row">Removed</th><td>{items.removed}</td><td>{repairs.removed}</td></tr>
        <tr><th scope="row">Unchanged</th><td>{items.unchanged}</td><td>{repairs.unchanged}</td></tr>
      </tbody>
    </table>
    <p className="hint">Records match by ID, even if their names change. Item counts include archived items
      {' '}({before} now, {after} after replacement).</p>
    {items.removed + repairs.removed > 0 && incoming.items.length > 0 &&
      <p className="error"><strong>Removed records will be lost.</strong> Download a separate copy first to keep them.</p>}
  </>
}

export default function Backup({ storage, onRestore, fileBackup }: {
  storage?: Storage; onRestore: () => void; fileBackup: ReturnType<typeof useFileBackup>
}) {
  const [preview, setPreview] = useState<Preview>()
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [pending, setPending] = useState<AbortController>()
  const selection = useRef(0)
  const chooser = useRef<HTMLInputElement>(null)
  const reviewTitle = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (preview?.snapshot) reviewTitle.current?.focus()
  }, [preview])
  const [chooseAgain, setChooseAgain] = useState(false)
  useEffect(() => {
    if (!chooseAgain || !chooser.current) return
    // Clear rejected selections so the same file can be reviewed again.
    chooser.current.value = ''
    chooser.current.focus()
  }, [chooseAgain])
  async function select(file?: File, snapshot?: Snapshot) {
    const token = ++selection.current
    setChooseAgain(false)
    setPreview(undefined)
    setError('')
    if (snapshot && chooser.current) chooser.current.value = ''
    setStatus(snapshot ? 'Checking snapshot…' : file ? 'Checking file…' : '')
    if (!file && !snapshot) return
    try {
      const incoming = snapshot ? await readSnapshot(snapshot.id) : await inspectBackup(file!)
      if (selection.current !== token) return
      const current = readCollection(storage)
      const changes = compareBackup(current, incoming)
      setPreview({ incoming, current, changes, snapshot, history: !storage && historyEnabled() })
      const removed = changes.items.removed + changes.repairs.removed
      setStatus(removed ? 'Backup ready for review. Replacement will remove records.' : 'Backup ready for review.')
    } catch (cause) {
      if (selection.current !== token) return
      setChooseAgain(true)
      setError(cause instanceof Error ? cause.message : 'Could not inspect backup.')
      setStatus('')
    }
  }
  async function confirm() {
    if (!preview) return
    const request = new AbortController()
    setPending(request)
    setStatus('Replacing household…')
    setError('')
    try {
      await restoreCollection(preview.incoming, preview.current, storage, request.signal,
        { history: preview.history, snapshotId: preview.snapshot?.id })
      if (!request.signal.aborted) onRestore()
    } catch (cause) {
      setPending(undefined)
      if (request.signal.aborted) {
        setStatus('Replacement canceled.')
        return
      }
      if (cause instanceof StalePreviewError || cause instanceof SnapshotUnavailable) {
        setPreview(undefined)
        setChooseAgain(true)
      }
      setError(cause instanceof Error ? cause.message : 'Could not restore backup.')
      setStatus('')
    }
  }
  return <>
    <Link className="back" href="#home">← Dashboard</Link><h1 tabIndex={-1}>Household backup</h1>
    {!storage && <FileBackupPanel backup={fileBackup} />}
    <div className="backup-grid">
      <section className="sheet"><h2>Export your records</h2>
        <p className="hint">Download a readable JSON file with your items, archived passports, and repair history. Keep it somewhere private.</p>
        <button className="secondary" onClick={() => {
          try { downloadBackup(storage); setStatus('Backup download requested.'); setError('') }
          catch (cause) {
            setError(cause instanceof HouseholdReadError ? cause.message : 'Could not download the backup. Try exporting again.')
            setStatus('')
          }
        }}>Download JSON backup</button>
      </section>
      <section className="sheet"><h2>Restore a backup</h2>
        <p className="hint">Select a MendMap JSON file from this device. Review the changes before replacing this household.</p>
        <label>Choose backup file<input ref={chooser} type="file" accept=".json,application/json" disabled={Boolean(pending)}
          aria-describedby={chooseAgain && error ? 'backup-error' : undefined}
          onChange={event => void select(event.target.files?.[0])} /></label>
        {preview && <div className="restore-review"><h3 tabIndex={-1} ref={reviewTitle}>Review replacement</h3>
          {preview.snapshot && <p className="hint">Snapshot from {snapshotTime(preview.snapshot)}</p>}
          <dl><div><dt>Current household</dt><dd>{counts(preview.current)}</dd></div>
            <div><dt>Incoming backup</dt><dd>{counts(preview.incoming)}</dd></div></dl>
          <RestoreChanges {...preview} />
          <p>Confirming replaces all current items and repairs with the incoming records.</p>
          {preview.history && <p className="notice">A recovery snapshot of the current household must be saved before replacement.</p>}
          {!storage && <p>Any connected backup file will also be updated. Disconnect it first to keep its contents.</p>}
          {!preview.incoming.items.length && <p><strong>This backup will empty the household.</strong></p>}
          <div className="actions"><button disabled={Boolean(pending)} onClick={confirm}>Replace household</button>
            <Link href="#home" onClick={() => pending?.abort()}>Cancel</Link></div></div>}
      </section>
    </div>
    <p role="status" className="hint">{status}</p>{error && <p id="backup-error" className="error" role="alert">{error}</p>}
    {!storage && <BackupHistoryPanel disabled={Boolean(pending)} preview={snapshot => void select(undefined, snapshot)} />}
  </>
}
