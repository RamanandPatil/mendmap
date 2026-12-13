import { decodeCollection, maxBytes, serializeRecord } from './collection'

export const connectionKey = 'mendmap.file'
const access = { mode: 'readwrite' } as const
export type BackupHandle = FileSystemFileHandle & {
  queryPermission(options: typeof access): Promise<PermissionState>
  requestPermission(options: typeof access): Promise<PermissionState>
}
type Picker = (options: {
  types: { description: string; accept: Record<string, string[]> }[]
  excludeAcceptAllOption: boolean
}) => Promise<BackupHandle[]>

export function picker() {
  if (!navigator.locks || !window.crypto?.subtle || !('indexedDB' in window)) return
  return (window as Window & { showOpenFilePicker?: Picker }).showOpenFilePicker
}

export async function chooseFile() {
  const open = picker()
  if (!open) throw new Error()
  // A Save As picker can truncate an existing file before we can inspect it.
  const [handle] = await open.call(window, {
    types: [{ description: 'MendMap JSON', accept: { 'application/json': ['.json'] } }],
    excludeAcceptAllOption: true,
  })
  // Opening a file only guarantees read access. Ask for write access while
  // the picker still has user activation, never during a background save.
  if (handle.name.toLowerCase().endsWith('.json') && await handle.queryPermission(access) === 'prompt') {
    await handle.requestPermission(access)
  }
  return handle
}

type Connection = { id: string; hash: string; written?: number }
export type FileStatus = {
  connection?: Connection
  handle?: BackupHandle
  problem?: string
  busy?: boolean
}
const permissionMessage = 'File access needs permission. Choose Retry backup to allow access.'
export const failedMessage = 'Could not verify the backup. Check file access and available space, then retry or connect another file.'
const changedMessage = 'The file changed outside MendMap. Automatic updates have stopped. Keep that file and connect a new copy, or restore it after disconnecting.'

// Only the user-selected file handle goes in IndexedDB. The separate opt-in
// marker disappears with localStorage so a reset cannot reuse an old handle.
async function storedHandle(id: string, value?: BackupHandle | null) {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(connectionKey, 1)
    request.onupgradeneeded = () => request.result.createObjectStore('files')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
  try {
    return await new Promise<BackupHandle | undefined>((resolve, reject) => {
      const tx = db.transaction('files', value === undefined ? 'readonly' : 'readwrite')
      const files = tx.objectStore('files')
      const read = value === undefined ? files.get(id) : undefined
      if (value === null) files.delete(id)
      else if (value) files.put(value, id)
      tx.oncomplete = () => resolve(read?.result)
      tx.onabort = () => reject(tx.error)
    })
  } finally {
    db.close()
  }
}

async function fingerprint(file: File) {
  if (file.size > maxBytes) return ''
  const digest = await crypto.subtle.digest('SHA-256', await file.arrayBuffer())
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('')
}

async function matches(file: File, household: string) {
  if (!file.size || file.size > maxBytes) return false
  try {
    return serializeRecord(decodeCollection(JSON.parse(await file.text()))) === household
  } catch {
    return false
  }
}

// A damaged opt-in marker must never authorize a write. Let the user
// explicitly connect a matching file again without resetting the household.
export function connection(): Connection | null | undefined {
  const raw = localStorage.getItem(connectionKey)
  if (raw === null) return
  let link
  try { link = JSON.parse(raw) } catch { return null }
  if (typeof link?.id !== 'string' || !link.id || typeof link.hash !== 'string' || !/^[0-9a-f]{64}$/.test(link.hash)) return null
  if (link.written !== undefined && (!Number.isSafeInteger(link.written) || link.written <= 0 || !Number.isFinite(new Date(link.written).getTime()))) return null
  return link
}

export async function connect(handle: BackupHandle, household: string) {
  if (connection()) return 'A file is already connected. Disconnect it first.'
  if (!handle.name.toLowerCase().endsWith('.json')) return 'Choose a JSON file.'
  if (await handle.queryPermission(access) !== 'granted') return 'Allow read and write access when connecting the file.'
  const file = await handle.getFile()
  if (file.size && !await matches(file, household)) {
    return 'This file does not match your household. It was left unchanged. To load it, use Choose backup file below, review and confirm, then connect it again.'
  }
  const link: Connection = { id: crypto.randomUUID(), hash: await fingerprint(file) }
  await storedHandle(link.id, handle)
  try {
    localStorage.setItem(connectionKey, JSON.stringify(link))
  } catch (cause) {
    await storedHandle(link.id, null)
    throw cause
  }
}

export async function disconnect(id: string) {
  if (connection()?.id !== id) return 'The connection changed in another tab. Check the current file.'
  localStorage.removeItem(connectionKey)
  await storedHandle(id, null)
  return 'File disconnected. The file stays on your device.'
}

// Call inside the file lock. Read the latest household there, never a stale
// React snapshot from the screen that launched a save.
export async function checkFile(latest: () => string, write: boolean): Promise<FileStatus> {
  const link = connection()
  if (link === null) return { problem: 'The saved file connection is unreadable. Connect your backup file again.' }
  if (!link) return {}
  const state: FileStatus = { connection: link }
  try {
    const handle = await storedHandle(link.id)
    if (!handle) return { ...state, problem: 'File connection unavailable. Disconnect and choose the file again.' }
    state.handle = handle
    if (await handle.queryPermission(access) !== 'granted') return { ...state, problem: permissionMessage }
    const file = await handle.getFile()
    if (await fingerprint(file) !== link.hash) return { ...state, problem: changedMessage }
    const household = latest()
    if (await matches(file, household)) return state
    if (!write) return { ...state, problem: 'Backup out of date. Choose Retry backup to save the browser’s current household.' }

    const options = { keepExistingData: false, mode: 'exclusive' }
    const stream = await handle.createWritable(options)
    try {
      await stream.write(household)
      // The stream stages the replacement until close. Recheck the original
      // bytes after staging, including edits made while the write was waiting.
      if (await fingerprint(await handle.getFile()) !== link.hash || connection()?.id !== link.id) {
        await stream.abort()
        return { ...state, problem: changedMessage }
      }
      if (latest() !== household) {
        await stream.abort()
        return { ...state, problem: 'The household changed during backup. Check for a newer save or retry.' }
      }
      await stream.close()
    } catch (cause) {
      await stream.abort().catch(() => {})
      throw cause
    }
    const saved = await handle.getFile()
    if (saved.size > maxBytes || await saved.text() !== household || connection()?.id !== link.id) throw new Error()
    const hash = await fingerprint(saved)
    if (!hash || connection()?.id !== link.id) throw new Error()
    const updated = { id: link.id, hash, written: Date.now() }
    localStorage.setItem(connectionKey, JSON.stringify(updated))
    return { ...state, connection: updated }
  } catch {
    return { ...state, problem: failedMessage }
  }
}
