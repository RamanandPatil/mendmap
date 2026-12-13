import { useLayoutEffect, useRef, useState } from 'react'
import { BackupReadError, verifyBackup } from './backup'
import BackupComparison from './BackupComparison'
import { collectionKey, householdSaved } from './repository'

type Result = Awaited<ReturnType<typeof verifyBackup>>
type Check = { status: string; result?: Result; error?: string; reset?: boolean }

export default function VerifyBackup({ storage, disabled }: { storage?: Storage; disabled: boolean }) {
  const trigger = useRef<HTMLButtonElement>(null)
  const [open, setOpen] = useState(false)
  return <>
    <button className="secondary" ref={trigger} aria-haspopup="dialog" disabled={disabled}
      onClick={() => setOpen(true)}>Verify backup</button>
    {open && <VerificationDialog storage={storage} close={() => {
      setOpen(false)
      trigger.current?.focus()
    }} />}
  </>
}

function VerificationDialog({ storage, close }: { storage?: Storage; close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const chooser = useRef<HTMLInputElement>(null)
  const selection = useRef(0)
  const [check, setCheck] = useState<Check>({ status: '' })
  const { status, result, error } = check

  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    chooser.current?.focus()
    if (storage) return () => element.close()
    function invalidate() {
      setCheck(previous => previous.result
        ? { status: 'Household changed. Choose the file again to compare with the latest records.', reset: true }
        : previous)
    }
    function changed(event: StorageEvent) {
      if (!event.key || event.key === collectionKey || event.key.startsWith('mendmap.item.')) invalidate()
    }
    window.addEventListener('storage', changed)
    window.addEventListener(householdSaved, invalidate)
    return () => {
      window.removeEventListener('storage', changed)
      window.removeEventListener(householdSaved, invalidate)
      element.close()
    }
  }, [storage])

  useLayoutEffect(() => {
    if (chooser.current && (check.reset || error || (result && 'problem' in result))) {
      chooser.current.value = ''
      if (error) chooser.current.focus()
    }
  }, [check, error, result])

  async function select(file?: File) {
    const token = ++selection.current
    if (!file) { setCheck({ status: '' }); return }
    setCheck({ status: 'Checking backup…' })
    try {
      const result = await verifyBackup(file, storage)
      if (token !== selection.current) return
      const status = 'problem' in result ? 'Valid backup · Comparison unavailable'
        : result.matches ? 'Verified and up to date' : 'Valid but different'
      setCheck({ status, result })
    } catch (cause) {
      if (token !== selection.current) return
      const message = cause instanceof BackupReadError ? cause.message
        : 'Invalid backup. ' + (cause instanceof Error ? cause.message : 'Choose a MendMap JSON file.')
      setCheck({ status: '', error: message })
    }
  }
  function dismiss() {
    selection.current++
    dialog.current?.close()
    close()
  }
  return <dialog className="verify-dialog" ref={dialog} aria-labelledby="verify-title" aria-describedby="verify-hint"
    onCancel={event => { event.preventDefault(); dismiss() }}>
    <h2 id="verify-title">Verify backup</h2>
    <p id="verify-hint" className="hint">Check a MendMap JSON file against {storage ? 'the fictional demo' : 'this household'}.
      This check stays on this device and changes nothing.</p>
    <label>Choose file to verify
      <input type="file" ref={chooser} accept=".json,application/json" aria-invalid={error ? true : undefined}
        aria-describedby={error ? 'verify-error' : undefined} onChange={event => void select(event.target.files?.[0])} />
    </label>
    <p className="notice" role="status" aria-label="Verification result">{status}</p>
    {error && <p className="error" id="verify-error" role="alert">{error}</p>}
    {result && <>
      <dl>
        <div><dt>Backup format</dt><dd>MendMap {result.version} · Supported</dd></div>
        <div><dt>Repair links</dt><dd>{result.repairs ? 'All intact' : 'No repairs to check'}</dd></div>
        <div><dt>Items in file, including archived</dt><dd>{result.items}</dd></div>
        <div><dt>Repairs in file</dt><dd>{result.repairs}</dd></div>
      </dl>
      {'problem' in result ? <p className="error">{result.problem}</p> : result.matches
        ? <p className="hint">All saved items and repairs match this file at the time of this check.</p>
        : <>
          <BackupComparison {...result.changes} records={result.records} verifying />
          <p className="hint">Records match by ID. Differences alone cannot tell you which copy is newer.</p>
        </>}
    </>}
    <div className="actions"><button onClick={dismiss}>Close</button></div>
  </dialog>
}
