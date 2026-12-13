import Link from './Link'
import { useRef, useState } from 'react'
import { downloadBackup, inspectBackup } from './backup'
import type { Collection } from './collection'
import { HouseholdReadError, readCollection, restoreCollection } from './repository'
import FileBackupPanel from './FileBackupPanel'
import type { useFileBackup } from './useFileBackup'

function counts(collection: Collection) {
  const { items, repairs } = collection
  return items.length + (items.length === 1 ? ' item, ' : ' items, ') +
    repairs.length + (repairs.length === 1 ? ' repair' : ' repairs')
}

export default function Backup({ storage, onRestore, fileBackup }: {
  storage?: Storage; onRestore: () => void; fileBackup: ReturnType<typeof useFileBackup>
}) {
  const [preview, setPreview] = useState<{ incoming: Collection; current: Collection }>()
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const [pending, setPending] = useState<AbortController>()
  const selection = useRef(0)
  async function select(file?: File) {
    const token = ++selection.current
    setPreview(undefined)
    setError('')
    setStatus(file ? 'Checking file…' : '')
    if (!file) return
    try {
      const incoming = await inspectBackup(file)
      if (selection.current !== token) return
      setPreview({ incoming, current: readCollection(storage) })
      setStatus('Backup ready for review.')
    } catch (cause) {
      if (selection.current !== token) return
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
      await restoreCollection(preview.incoming, preview.current, storage, request.signal)
      if (!request.signal.aborted) onRestore()
    } catch (cause) {
      setPending(undefined)
      if (request.signal.aborted) {
        setStatus('Replacement canceled.')
        return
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
        <p className="hint">Select a MendMap JSON file from this device. Review the counts before replacing this household.</p>
        <label>Choose backup file<input type="file" accept=".json,application/json" disabled={Boolean(pending)}
          onChange={event => { const file = event.target.files?.[0]; event.target.value = ''; void select(file) }} /></label>
        {preview && <div className="restore-review"><h3>Review replacement</h3>
          <dl><div><dt>Current household</dt><dd>{counts(preview.current)}</dd></div>
            <div><dt>Incoming backup</dt><dd>{counts(preview.incoming)}</dd></div></dl>
          <p>Confirming replaces all current items and repairs with the incoming records.</p>
          {!storage && <p>Any connected backup file will also be updated. Disconnect it first to keep its contents.</p>}
          {!preview.incoming.items.length && <p><strong>This backup will empty the household.</strong></p>}
          <div className="actions"><button disabled={Boolean(pending)} onClick={confirm}>Replace household</button>
            <Link href="#home" onClick={() => pending?.abort()}>Cancel</Link></div></div>}
      </section>
    </div>
    <p role="status" className="hint">{status}</p>{error && <p className="error" role="alert">{error}</p>}
  </>
}
