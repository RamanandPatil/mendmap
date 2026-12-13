import { decodeCollection, serializeRecord, type Collection } from './collection'

export const historyKey = 'mendmap.history'
export const historyLimit = 5
export const historyUnavailable = 'Could not access backup history. Check browser storage permissions and available space, then retry.'
const snapshotMissing = 'This snapshot is no longer available. Review backup history again.'
export class SnapshotUnavailable extends Error {}

type Entry = { id: string; created: number; data: string }
export type Snapshot = { id: string; created: number; counts?: { items: number; repairs: number } }

export function snapshotTime(snapshot: Snapshot) {
  return new Date(snapshot.created).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'medium' })
}

export function historyMode() {
  try {
    const mode = localStorage.getItem(historyKey)
    if (mode === null || mode === 'on' || mode === 'off') return mode
  } catch { /* Never report a browser storage exception verbatim. */ }
  throw new Error(historyUnavailable)
}

export function historyEnabled() {
  return historyMode() === 'on'
}

// The preference is separate so a browser without IndexedDB can still
// restore files with history off. Never open the database in the demo.
async function openHistory() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open(historyKey, 1)
    request.onupgradeneeded = () => request.result.createObjectStore('snapshots')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject()
  })
}

// One bounded list. Insertion and eviction commit together or neither does.
// All mutations also hold the household lock in repository.ts.
async function entries(update?: (existing: Entry[]) => Entry[], signal?: AbortSignal) {
  let db: IDBDatabase | undefined
  try {
    db = await openHistory()
    signal?.throwIfAborted()
    const store = db
    return await new Promise<Entry[]>((resolve, reject) => {
      const tx = store.transaction('snapshots', update ? 'readwrite' : 'readonly')
      const snapshots = tx.objectStore('snapshots')
      const request = snapshots.get('latest')
      const abort = () => {
        try { tx.abort() } catch { /* Already committed. The household write still checks cancellation. */ }
      }
      signal?.addEventListener('abort', abort)
      let result: Entry[]
      let problem: unknown
      request.onsuccess = () => {
        try {
          const list = request.result === undefined ? [] : request.result
          if (!Array.isArray(list) || list.length > historyLimit ||
              new Set(list.map(row => row.id)).size !== list.length ||
              list.some(row => typeof row.id !== 'string' || !row.id || typeof row.data !== 'string' ||
                !Number.isSafeInteger(row.created) || !Number.isFinite(new Date(row.created).getTime()))) {
            throw new Error(historyUnavailable)
          }
          result = update ? update(list) : list
          if (result !== list) snapshots.put(result, 'latest')
        } catch (cause) {
          problem = cause
          tx.abort()
        }
      }
      tx.oncomplete = () => {
        signal?.removeEventListener('abort', abort)
        resolve(result)
      }
      tx.onabort = () => {
        signal?.removeEventListener('abort', abort)
        reject(problem)
      }
    })
  } catch (cause) {
    if (cause instanceof SnapshotUnavailable) throw cause
    throw new Error(historyUnavailable)
  } finally {
    db?.close()
  }
}

function decode(entry: Entry) {
  return decodeCollection(JSON.parse(entry.data))
}

export async function listSnapshots(): Promise<Snapshot[]> {
  return (await entries()).map(entry => {
    const { id, created } = entry
    try {
      const { items, repairs } = decode(entry)
      return { id, created, counts: { items: items.length, repairs: repairs.length } }
    } catch {
      // A damaged snapshot can still be deleted without exposing raw data.
      return { id, created }
    }
  })
}

export async function historyState() {
  const mode = historyMode()
  const enabled = mode === 'on'
  try {
    return { enabled, copies: mode === null ? [] : await listSnapshots(), unavailable: false }
  } catch {
    return { enabled, copies: [], unavailable: true }
  }
}

export async function readSnapshot(id: string) {
  const entry = (await entries()).find(row => row.id === id)
  if (!entry) throw new SnapshotUnavailable(snapshotMissing)
  try { return decode(entry) }
  catch { throw new SnapshotUnavailable('This snapshot is unreadable. Choose another snapshot or a JSON backup.') }
}

export async function removeSnapshot(id: string) {
  await entries(list => {
    const remaining = list.filter(row => row.id !== id)
    if (remaining.length === list.length) throw new SnapshotUnavailable(snapshotMissing)
    return remaining
  })
}

export async function captureSnapshot(current: Collection, signal?: AbortSignal) {
  const data = serializeRecord(current)
  let previous: Entry[] | undefined
  await entries(list => {
    if (list[0]?.data === data) return list
    previous = list
    return [{ id: crypto.randomUUID(), created: Date.now(), data }, ...list].slice(0, historyLimit)
  }, signal)
  // IndexedDB and localStorage cannot share a transaction. Keep the old
  // list until the household write succeeds, including any evicted entry.
  if (previous) {
    const before = previous
    return async () => { await entries(() => before) }
  }
}
