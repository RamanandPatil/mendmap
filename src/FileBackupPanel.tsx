import { useRef, useState } from 'react'
import { chooseFile, type FileStatus } from './fileBackup'
import type { useFileBackup } from './useFileBackup'
import Link from './Link'

export function FileStatusLine({ status, shortcut }: { status: FileStatus; shortcut?: boolean }) {
  const { connection, handle, busy, problem } = status
  if (!connection && !problem) return null
  const last = connection?.written && new Date(connection.written)
  return <div className="file-status">
    <div role="status">
      <strong>{busy ? 'Updating backup…' : problem ? 'Backup needs attention' : 'Backup up to date'}</strong>
      {handle && <span> · {handle.name}</span>}
      {last && <p>Last confirmed write <time dateTime={last.toISOString()}>{last.toLocaleString()}</time></p>}
      {!busy && problem && <p className="error">{problem}</p>}
    </div>
    {shortcut && <Link href="#backup">Manage backup</Link>}
  </div>
}

export default function FileBackupPanel({ backup }: { backup: ReturnType<typeof useFileBackup> }) {
  const { status, run, supported } = backup
  const [message, setMessage] = useState('')
  const [waiting, setWaiting] = useState(false)
  const title = useRef<HTMLHeadingElement>(null)
  async function act(action: 'connect' | 'retry' | 'disconnect') {
    setWaiting(true)
    setMessage('')
    try {
      let result
      if (action === 'connect') {
        const handle = await chooseFile()
        result = await run({ connect: handle })
      } else if (status.connection) {
        if (action === 'disconnect') {
          result = await run({ disconnect: status.connection.id })
        } else {
          if (status.handle) await status.handle.requestPermission({ mode: 'readwrite' })
          result = await run({ retry: status.connection.id })
        }
      }
      setMessage(result ?? '')
    } catch (cause) {
      setMessage(cause instanceof DOMException && cause.name === 'AbortError'
        ? 'File selection canceled.' : 'Could not access the file. Check permissions or use a manual backup.')
    } finally {
      setWaiting(false)
      title.current?.focus()
    }
  }
  const disabled = waiting || status.busy
  return <section className="sheet file-backup" aria-labelledby="file-backup-heading">
    <h2 ref={title} tabIndex={-1} id="file-backup-heading">Automatic file backup</h2>
    {!supported ? <p className="hint">Direct file updates are unavailable here. Use the JSON download and restore options below.</p> : <>
      <FileStatusLine status={status} />
      {status.connection
        ? <p>Each save updates this file. Disconnect to stop updates or change files. Keep a separate copy for older versions.</p>
        : <p>Choose <strong>Download JSON backup</strong> below, then connect that copy or an empty .json file.
          MendMap will update this readable file after each save. Keep it private.</p>}
      <div className="file-actions">
        {status.connection ? <>
          <button disabled={disabled} onClick={() => act('retry')}>{status.problem ? 'Retry backup' : 'Update backup now'}</button>
          <button className="secondary" disabled={disabled} onClick={() => act('disconnect')}>Disconnect file</button>
        </> : <button disabled={disabled} onClick={() => act('connect')}>Connect JSON file</button>}
      </div>
      <p role="status">{message}</p>
    </>}
  </section>
}
