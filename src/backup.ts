import { decodeCollection, maxBytes, serializeRecord, type Collection } from './collection'
import { localDay } from './items'
import { readCollection } from './repository'

// Both snapshots have already passed validation, so IDs are unique and
// matching records have the same fields regardless of JSON key order.
function compareRecords<T extends { id: string }>(current: T[], incoming: T[], equal: (a: T, b: T) => boolean) {
  const remaining = new Map(current.map(record => [record.id, record]))
  let added = 0
  let changed = 0
  let unchanged = 0
  for (const next of incoming) {
    const previous = remaining.get(next.id)
    if (!previous) added++
    else if (equal(previous, next)) unchanged++
    else changed++
    remaining.delete(next.id)
  }
  return { added, changed, removed: remaining.size, unchanged }
}

function sameFields<T extends Record<string, string | boolean>>(a: T, b: T) {
  return Object.keys(a).every(key => a[key] === b[key])
}

export function compareBackup(current: Collection, incoming: Collection) {
  const items = compareRecords(current.items, incoming.items,
    ({ warranties: before, ...a }, { warranties: after, ...b }) =>
      sameFields(a, b) && before.length === after.length && before.every((row, i) => sameFields(row, after[i])))
  const repairs = compareRecords(current.repairs, incoming.repairs, sameFields)
  return { items, repairs }
}

export async function inspectBackup(file: File): Promise<Collection> {
  if (file.size > maxBytes) throw new Error('Choose a JSON backup of 2 MiB or less.')
  const reader = new FileReader()
  const raw = await new Promise<string>((resolve, reject) => {
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('Could not read the selected file. Choose it again.'))
    reader.readAsText(file, 'UTF-8')
  })
  let value: unknown
  try { value = JSON.parse(raw) } catch { throw new Error('Choose a valid MendMap JSON backup.') }
  return decodeCollection(value)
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
