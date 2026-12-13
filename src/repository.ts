import { decodeCollection, emptyCollection, serializeRecord, validateCollection, type Collection } from './collection'
import { emptyFields, type Fields, type Item, type Warranty } from './items'
import type { Repair, RepairFields } from './repairs'

export const collectionKey = 'mendmap.collection'
export const householdSaved = 'mendmap:household-saved'
const prefix = 'mendmap.item.'
const staleMessage = 'This record changed in another tab. Reopen it to review the latest details.'

export class HouseholdReadError extends Error {
  readonly reason: 'access' | 'records'
  constructor(reason: 'access' | 'records') {
    super(reason === 'access'
      ? 'Could not access browser storage. Check site data permissions for MendMap and try again.'
      : 'Could not read saved items. The records may be damaged or use a format this version cannot open.')
    this.reason = reason
  }
}

// Keep storage access separate from parsing. Even obtaining localStorage can throw.
function readSource(demo?: Storage) {
  try {
    const storage = demo ?? localStorage
    const raw = storage.getItem(collectionKey)
    const legacy: [string, string][] = []
    if (raw === null) {
      for (let index = 0; index < storage.length; index++) {
        const key = storage.key(index)
        if (key === null) throw new HouseholdReadError('access')
        if (!key.startsWith(prefix)) continue
        const value = storage.getItem(key)
        if (value === null) throw new HouseholdReadError('access')
        legacy.push([key, value])
      }
    }
    return { storage, raw, legacy }
  } catch {
    throw new HouseholdReadError('access')
  }
}

function legacyCollection(entries: [string, string][]) {
  const collection = emptyCollection()
  for (const [key, raw] of entries) {
    const record = JSON.parse(raw)
    if (record?.version !== 1 || !record.fields || typeof record.fields !== 'object' || Array.isArray(record.fields)) {
      throw new Error('Unsupported legacy item.')
    }
    const fields = { ...emptyFields }
    for (const field of Object.keys(fields) as (keyof Fields)[]) {
      if (field !== 'serial' && Object.hasOwn(record.fields, field)) fields[field] = record.fields[field]
    }
    const term = record.fields.terms
    if (term !== undefined && typeof term !== 'string') throw new Error('Invalid legacy warranty term.')
    collection.items.push({ ...fields, id: key.slice(prefix.length), archived: record.archived ?? false,
      warranties: term?.trim() ? [{ scope: '', term }] : [] })
  }
  return collection
}

function decodeHousehold({ raw, legacy }: ReturnType<typeof readSource>) {
  try {
    if (raw === null) {
      const collection = legacyCollection(legacy)
      validateCollection(collection)
      return { collection, legacy: collection.items.length > 0 }
    }
    const value = JSON.parse(raw)
    return { collection: decodeCollection(value), legacy: value.version === 2 }
  } catch {
    // Parser messages can include excerpts from a household record.
    throw new HouseholdReadError('records')
  }
}

export function readHousehold(storage?: Storage) {
  return decodeHousehold(readSource(storage))
}

export function readCollection(storage?: Storage): Collection {
  return readHousehold(storage).collection
}

export function readItems(storage?: Storage) {
  return readCollection(storage).items.sort((a, b) => a.name.localeCompare(b.name))
}

async function change(update: (current: Collection) => Collection, demo?: Storage, signal?: AbortSignal) {
  function write() {
    const source = readSource(demo)
    const { storage, legacy } = source
    const next = update(decodeHousehold(source).collection)
    validateCollection(next)
    const raw = serializeRecord(next)
    try {
      storage.setItem(collectionKey, raw)
    } catch {
      throw new Error('Could not save to this browser. Check available space and site data permissions, then try again. Do not clear MendMap site data.')
    }
    // Only remove verified legacy copies. A cleanup failure cannot undo a committed save.
    if (legacy.length) {
      try {
        if (storage.getItem(collectionKey) === raw) {
          for (const [key, previous] of legacy) if (storage.getItem(key) === previous) storage.removeItem(key)
        }
      } catch { /* The new collection remains authoritative. */ }
    }
    if (!demo) window.dispatchEvent(new Event(householdSaved))
  }
  if (demo) return write()
  if (!navigator.locks) throw new Error('Saving requires browser locks. Open MendMap on HTTPS or localhost. You can still export your records.')
  await navigator.locks.request(collectionKey, { signal }, () => {
    // Cancel can race with lock acquisition. Once started, the write is synchronous.
    signal?.throwIfAborted()
    write()
  })
}

function upsert<T extends { id: string }>(entries: T[], next: T, original?: T) {
  if (!original) { entries.push(next); return }
  const index = entries.findIndex(entry => entry.id === original.id)
  if (serializeRecord(entries[index]) !== serializeRecord(original)) throw new Error(staleMessage)
  entries[index] = next
}

export class StalePreviewError extends Error {}

export function restoreCollection(incoming: Collection, previewed: Collection, demo?: Storage, signal?: AbortSignal) {
  return change(current => {
    if (serializeRecord(current) !== serializeRecord(previewed)) {
      throw new StalePreviewError('Household changed since preview. Choose the file again to review the latest changes.')
    }
    return incoming
  }, demo, signal)
}

export async function saveItem(fields: Fields, original?: Item, demo?: Storage,
  archived = original?.archived ?? false, warranties: Warranty[] = original?.warranties ?? [], signal?: AbortSignal) {
  let savedId = ''
  await change(current => {
    savedId = original?.id ?? crypto.randomUUID()
    upsert(current.items, { ...fields, id: savedId, archived, warranties }, original)
    return current
  }, demo, signal)
  return savedId
}

export function setArchived(item: Item, archived: boolean, demo?: Storage) {
  return saveItem(item, item, demo, archived)
}

export async function saveRepair(itemId: string, fields: RepairFields, original?: Repair, demo?: Storage, signal?: AbortSignal) {
  await change(current => {
    upsert(current.repairs, { ...fields, id: original?.id ?? crypto.randomUUID(), itemId }, original)
    return current
  }, demo, signal)
}
