import { emptyCollection, validateCollection, type Collection } from './collection'
import { emptyFields, type Fields, type Item, type Warranty } from './items'
import type { Repair, RepairFields } from './repairs'

export const collectionKey = 'mendmap.collection'
const prefix = 'mendmap.item.'
const staleMessage = 'This record changed in another tab. Reopen it to review the latest details.'

function legacyCollection(storage: Storage) {
  const collection = emptyCollection()
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index)
    if (!key?.startsWith(prefix)) continue
    const record = JSON.parse(storage.getItem(key)!)
    if (record?.version !== 1 || !record.fields || typeof record.fields !== 'object' || Array.isArray(record.fields)) {
      throw new Error('Unsupported legacy item.')
    }
    const fields = { ...emptyFields }
    for (const field of Object.keys(fields) as (keyof Fields)[]) {
      if (Object.hasOwn(record.fields, field)) fields[field] = record.fields[field]
    }
    const term = record.fields.terms
    if (term !== undefined && typeof term !== 'string') throw new Error('Invalid legacy warranty term.')
    collection.items.push({ ...fields, id: key.slice(prefix.length), archived: record.archived ?? false,
      warranties: term?.trim() ? [{ scope: '', term }] : [] })
  }
  return collection
}

export function readCollection(storage: Storage = localStorage): Collection {
  const raw = storage.getItem(collectionKey)
  const value: unknown = raw === null ? legacyCollection(storage) : JSON.parse(raw)
  validateCollection(value)
  return value
}

export function readItems(storage?: Storage) {
  return readCollection(storage).items.sort((a, b) => a.name.localeCompare(b.name))
}

async function change(update: (current: Collection) => Collection, demo?: Storage) {
  function write(storage: Storage) {
    const next = update(readCollection(storage))
    validateCollection(next)
    try {
      storage.setItem(collectionKey, JSON.stringify(next))
    } catch {
      throw new Error('Could not save to this browser. Check available storage and try again.')
    }
  }
  if (demo) return write(demo)
  if (!navigator.locks) throw new Error('Saving requires browser locks. Open MendMap on HTTPS or localhost. You can still export your records.')
  await navigator.locks.request(collectionKey, () => write(localStorage))
}

function upsert<T extends { id: string }>(entries: T[], next: T, original?: T) {
  if (!original) { entries.push(next); return }
  const index = entries.findIndex(entry => entry.id === original.id)
  if (JSON.stringify(entries[index]) !== JSON.stringify(original)) throw new Error(staleMessage)
  entries[index] = next
}

export async function saveItem(fields: Fields, original?: Item, demo?: Storage,
  archived = original?.archived ?? false, warranties: Warranty[] = original?.warranties ?? []) {
  const id = original?.id ?? crypto.randomUUID()
  await change(current => {
    upsert(current.items, { ...fields, id, archived, warranties }, original)
    return current
  }, demo)
  return id
}

export function setArchived(item: Item, archived: boolean, demo?: Storage) {
  return saveItem(item, item, demo, archived)
}

export async function saveRepair(itemId: string, fields: RepairFields, original?: Repair, demo?: Storage) {
  await change(current => {
    upsert(current.repairs, { ...fields, id: original?.id ?? crypto.randomUUID(), itemId }, original)
    return current
  }, demo)
}
