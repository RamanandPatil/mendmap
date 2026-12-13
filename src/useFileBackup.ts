import { useCallback, useEffect, useState } from 'react'
import { serializeRecord } from './collection'
import { checkFile, connect, connection, connectionKey, disconnect, failedMessage, picker, type BackupHandle, type FileStatus } from './fileBackup'
import { collectionKey, householdSaved, readCollection } from './repository'

function latest() {
  return serializeRecord(readCollection())
}

type Action = 'check' | 'save' | { connect: BackupHandle } | { disconnect: string } | { retry: string }

export function useFileBackup(suspended: boolean) {
  const [status, setStatus] = useState<FileStatus>({})
  const supported = Boolean(picker())
  const run = useCallback(async (action: Action) => {
    try {
      if (typeof action === 'string' && localStorage.getItem(connectionKey) === null) {
        setStatus({})
        return
      }
      if (action !== 'check') setStatus(previous => ({ ...previous, busy: true }))
      // File I/O is serialized across tabs independently of browser saves.
      return await navigator.locks.request(connectionKey, async () => {
        let write = action === 'save'
        let message: string | undefined
        if (typeof action === 'object') {
          if ('connect' in action) {
            message = await connect(action.connect, latest())
            write = !message
          } else if ('disconnect' in action) {
            message = await disconnect(action.disconnect)
          } else {
            write = connection()?.id === action.retry
          }
        }
        setStatus(await checkFile(latest, write))
        return message
      })
    } catch {
      setStatus(previous => ({ ...previous, busy: false, problem: failedMessage }))
      return failedMessage
    }
  }, [])

  useEffect(() => {
    if (!supported) return
    // A real household submission may finish after the user enters the demo.
    // The repository emits no event for demo writes.
    const save = () => { void run('save') }
    window.addEventListener(householdSaved, save)
    return () => window.removeEventListener(householdSaved, save)
  }, [run, supported])

  useEffect(() => {
    if (!supported || suspended) return
    const refresh = () => { void run('check') }
    function changed(event: StorageEvent) {
      if (!event.key || event.key === connectionKey || event.key === collectionKey) refresh()
    }
    refresh()
    window.addEventListener('focus', refresh)
    window.addEventListener('storage', changed)
    return () => {
      window.removeEventListener('focus', refresh)
      window.removeEventListener('storage', changed)
    }
  }, [suspended, supported, run])
  return { status, supported, run }
}
