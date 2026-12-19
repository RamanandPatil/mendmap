import { decodeCollection, maxBytes, serializeRecord, type Collection } from './collection'
import { localDay } from './items'
import { HouseholdReadError, readCollection } from './repository'

// Both snapshots have already passed validation, so IDs are unique.
function compareRecords<T extends { id: string }>(current: T[], incoming: T[], equal: (a: T, b: T) => boolean) {
  const remaining = new Map(current.map(record => [record.id, record]))
  const counts = { added: 0, changed: 0, removed: 0, unchanged: 0 }
  const records: { status: keyof typeof counts; before?: T; after?: T }[] = []
  for (const next of incoming) {
    const previous = remaining.get(next.id)
    const status = !previous ? 'added' : equal(previous, next) ? 'unchanged' : 'changed'
    counts[status]++
    records.push({ status, before: previous, after: next })
    remaining.delete(next.id)
  }
  counts.removed = remaining.size
  for (const before of remaining.values()) records.push({ status: 'removed', before })
  return { counts, records }
}

function sameFields<T extends Record<string, string | boolean | number>>(a: T, b: T) {
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every(key => a[key] === b[key])
}

function sameRows<T extends Record<string, string | boolean | number> & { id: string }>(current: T[] = [], incoming: T[] = []) {
  const byId = new Map(incoming.map(entry => [entry.id, entry]))
  return current.length === incoming.length && current.every(entry => byId.has(entry.id) && sameFields(entry, byId.get(entry.id)!))
}

export function compareBackup(current: Collection, incoming: Collection) {
  const items = compareRecords(current.items, incoming.items,
    ({ warranties: before, maintenance: tasks, maintenanceHistory: history, ...a },
      { warranties: after, maintenance: next, maintenanceHistory: incomingHistory, ...b }) => {
      if (!sameFields(a, b) || before.length !== after.length || !before.every((row, i) => sameFields(row, after[i]))) return false
      return sameRows(tasks, next) && sameRows(history, incomingHistory)
    })
  const repairs = compareRecords(current.repairs, incoming.repairs, sameFields)
  return {
    counts: { items: items.counts, repairs: repairs.counts },
    records: { items: items.records, repairs: repairs.records },
  }
}

export class BackupReadError extends Error {}

async function readBackupFile(file: File) {
  if (file.size > maxBytes) throw new Error('Choose a JSON backup of 2 MiB or less.')
  const reader = new FileReader()
  const raw = await new Promise<string>((resolve, reject) => {
    reader.onload = () => resolve(String(reader.result))
    const failed = () => reject(new BackupReadError('Could not read the selected file. Choose it again.'))
    reader.onerror = failed
    reader.onabort = failed
    try { reader.readAsText(file, 'UTF-8') } catch { failed() }
  })
  let value: unknown
  try { value = JSON.parse(raw) } catch { throw new Error('Choose a valid MendMap JSON backup.') }
  const collection = decodeCollection(value)
  // The decoder normalizes older files to the current household format.
  return { collection, version: (value as { version: number }).version }
}

export async function inspectBackup(file: File): Promise<Collection> {
  return (await readBackupFile(file)).collection
}

export async function verifyBackup(file: File, demo?: Storage) {
  const { collection, version } = await readBackupFile(file)
  const summary = { version, items: collection.items.length, repairs: collection.repairs.length }
  try {
    const { counts: changes, records } = compareBackup(readCollection(demo), collection)
    const matches = [changes.items, changes.repairs].every(row => !row.added && !row.changed && !row.removed)
    return { ...summary, changes, matches, records: matches ? undefined : records }
  } catch (cause) {
    // A storage failure does not make a validated file invalid.
    if (!(cause instanceof HouseholdReadError)) throw cause
    return { ...summary, problem: cause.message }
  }
}

export function downloadBackup(demo?: Storage) {
  downloadCollection(readCollection(demo), (demo ? 'mendmap-demo-' : 'mendmap-') + localDay() + '.json')
}

export function downloadCollection(collection: Collection, filename: string) {
  const data = serializeRecord(collection)
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json;charset=utf-8' }))
  const link = document.createElement('a')
  try {
    link.href = url
    link.download = filename
    document.body.append(link)
    link.click()
  } finally {
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
}
