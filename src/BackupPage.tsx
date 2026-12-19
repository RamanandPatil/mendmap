import Link from './Link'
import { useEffect, useRef, useState } from 'react'
import { compareBackup, downloadBackup, inspectBackup } from './backup'
import type { Collection } from './collection'
import { HouseholdReadError, readCollection, restoreCollection, StalePreviewError } from './repository'
import FileBackupPanel from './FileBackupPanel'
import VerifyBackup from './VerifyBackup'
import BackupComparison, { type RecoveryAction } from './BackupComparison'
import RecoverRecord, { type Recovered } from './RecoverRecord'
import BackupHistoryPanel from './BackupHistoryPanel'
import { historyEnabled, readSnapshot, SnapshotUnavailable, snapshotTime, type Snapshot } from './backupHistory'
import type { useFileBackup } from './useFileBackup'

function counts(collection: Collection) {
  const { items, repairs } = collection
  const tasks = items.reduce((sum, item) => sum + (item.maintenance?.length ?? 0), 0)
  const completed = items.reduce((sum, item) => sum + (item.maintenanceHistory?.length ?? 0), 0)
  return items.length + (items.length === 1 ? ' item, ' : ' items, ') +
    repairs.length + (repairs.length === 1 ? ' repair' : ' repairs') +
    (tasks ? ', ' + tasks + (tasks === 1 ? ' maintenance task' : ' maintenance tasks') : '') +
    (completed ? ', ' + completed + (completed === 1 ? ' maintenance completion' : ' maintenance completions') : '')
}

type Preview = {
  incoming: Collection; current: Collection; changes: ReturnType<typeof compareBackup>
  snapshot?: Snapshot; history: boolean
}

function RestoreChanges({ current, incoming, changes: { counts, records }, recovery }: Preview & {
  recovery: RecoveryAction
}) {
  const before = current.items.filter(item => item.archived).length
  const after = incoming.items.filter(item => item.archived).length
  const removed = (key: 'maintenance' | 'maintenanceHistory') => records.items.reduce((count, pair) => {
    if (!pair.before?.[key] || pair.status === 'unchanged') return count
    const retained = new Set(pair.after?.[key]?.map(entry => entry.id))
    return count + pair.before[key].filter(entry => !retained.has(entry.id)).length
  }, 0)
  const lostTasks = removed('maintenance')
  const lostHistory = removed('maintenanceHistory')
  return <>
    {counts.items.added + counts.repairs.added > 0 && <p className="hint">To keep your current records,
      choose <strong>View differences</strong> and open an added item or repair to review recovery options.</p>}
    <BackupComparison {...counts} records={records} recovery={recovery} />
    {records.items.some(({ before, after }) => before?.maintenance || after?.maintenance) &&
      <p className="hint">Maintenance schedules are included with their items. Review item differences before replacing schedules.</p>}
    {lostTasks > 0 && <p className="error">Replacement will remove {lostTasks} maintenance {lostTasks === 1 ? 'task' : 'tasks'}.</p>}
    {lostHistory > 0 && <p className="error">Replacement will remove {lostHistory} maintenance {lostHistory === 1 ? 'completion' : 'completions'}.</p>}
    <p className="hint">Records match by ID, even if their names change. Item counts include archived items
      {' '}({before} now, {after} after replacement).</p>
    {counts.items.removed + counts.repairs.removed > 0 && incoming.items.length > 0 &&
      <p className="error">If you replace the household, <strong>records marked Removed will be lost.</strong> Download a separate copy first.</p>}
  </>
}

export default function Backup({ storage, onRestore, fileBackup }: {
  storage?: Storage; onRestore: (result?: Recovered) => void; fileBackup: ReturnType<typeof useFileBackup>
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
      const removed = changes.counts.items.removed + changes.counts.repairs.removed
      setStatus(removed ? 'Backup ready for review. Replacement will remove records.' : 'Backup ready for review.')
    } catch (cause) {
      if (selection.current !== token) return
      setChooseAgain(true)
      setError(cause instanceof Error ? cause.message : 'Could not inspect backup.')
      setStatus('')
    }
  }
  function invalidate(message: string) {
    setPreview(undefined)
    setChooseAgain(true)
    setError(message)
    setStatus('')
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
        return invalidate(cause.message)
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
        <p className="hint">Download a readable JSON file with your items, archived passports, maintenance schedules, completed work and repair history. Keep it somewhere private.</p>
        <div className="file-actions">
          <button className="secondary" onClick={() => {
            try { downloadBackup(storage); setStatus('Backup download requested.'); setError('') }
            catch (cause) {
              setError(cause instanceof HouseholdReadError ? cause.message : 'Could not download the backup. Try exporting again.')
              setStatus('')
            }
          }}>Download JSON backup</button>
          <VerifyBackup storage={storage} disabled={Boolean(pending)} />
        </div>
      </section>
      <section className="sheet"><h2>Restore a backup</h2>
        <p className="hint">Select a MendMap JSON file from this device. Recover a missing item or repair, or review a full replacement.</p>
        <label>Choose backup file<input ref={chooser} type="file" accept=".json,application/json" disabled={Boolean(pending)}
          aria-describedby={chooseAgain && error ? 'backup-error' : undefined}
          onChange={event => void select(event.target.files?.[0])} /></label>
        {preview && <div className="restore-review"><h3 tabIndex={-1} ref={reviewTitle}>Review replacement</h3>
          {preview.snapshot && <p className="hint">Snapshot from {snapshotTime(preview.snapshot)}</p>}
          <dl><div><dt>Current household</dt><dd>{counts(preview.current)}</dd></div>
            <div><dt>Incoming backup</dt><dd>{counts(preview.incoming)}</dd></div></dl>
          <RestoreChanges {...preview} recovery={target => <RecoverRecord target={target} current={preview.current}
            incoming={preview.incoming} history={preview.history} snapshotId={preview.snapshot?.id} storage={storage}
            disabled={Boolean(pending)} invalidate={invalidate} onRestore={onRestore} />} />
          <p>Choose <strong>Replace household</strong> only if you want to overwrite all current items and repairs.</p>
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
