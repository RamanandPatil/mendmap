import { emptyFields, validate, type Item } from './items'
import { repairFields, validateRepair, type Repair } from './repairs'
import { maxFieldLength, maxWarrantyRows } from './limits'

export const collectionVersion = 4
export type Collection = { format: 'MendMap'; version: typeof collectionVersion; items: Item[]; repairs: Repair[] }
export const emptyCollection = (): Collection => ({ format: 'MendMap', version: collectionVersion, items: [], repairs: [] })
export const maxBytes = 2 * 1024 * 1024
const maxItems = 2000

function object(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function shape(value: unknown, keys: string[], category: string): asserts value is Record<string, unknown> {
  if (!object(value) || Object.keys(value).length !== keys.length || keys.some(key => !Object.hasOwn(value, key))) {
    throw new Error('Invalid fields in ' + category + '.')
  }
}
function strings(value: Record<string, unknown>, keys: string[], category: string) {
  for (const key of keys) {
    const field = value[key]
    if (typeof field !== 'string' || field.length > maxFieldLength) throw new Error('Invalid ' + category + ' field (' + key + ').')
  }
}
function uniqueId(value: unknown, ids: Set<string>, category: string) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(value) || ids.has(value)) {
    throw new Error('Invalid or duplicate ' + category + ' ID.')
  }
  ids.add(value)
}

// Omit blank serials in storage, exports and snapshot comparisons. Migration
// must not grow a full household or make an unchanged item look stale.
export function serializeRecord(record: unknown) {
  return JSON.stringify(record, (key, value) => key === 'serial' && value === '' ? undefined : value)
}

export function decodeCollection(value: unknown): Collection {
  if (object(value) && (value.version === 2 || value.version === 3 || value.version === collectionVersion) && Array.isArray(value.items)) {
    if (value.version !== collectionVersion && Array.isArray(value.repairs) &&
      value.repairs.some(repair => object(repair) && Object.hasOwn(repair, 'status'))) {
      throw new Error('Invalid fields in repair.')
    }
    const previous = value.version === 2
    if (value.items.length > maxItems) throw new Error('Invalid item list or item limit exceeded.')
    const items = value.items.map(item => {
      if (!object(item) || (previous && Object.hasOwn(item, 'serial'))) throw new Error('Invalid fields in item.')
      return Object.hasOwn(item, 'serial') ? item : { ...item, serial: '' }
    })
    value = { ...value, version: collectionVersion, items }
  }
  validateCollection(value)
  return value
}

export function validateCollection(value: unknown): asserts value is Collection {
  shape(value, ['format', 'version', 'items', 'repairs'], 'collection')
  if (value.format !== 'MendMap' || value.version !== collectionVersion) throw new Error('Unsupported MendMap format or version.')
  if (!Array.isArray(value.items) || value.items.length > maxItems) throw new Error('Invalid item list or item limit exceeded.')
  if (!Array.isArray(value.repairs) || value.repairs.length > 10000) throw new Error('Invalid repair list or repair limit exceeded.')
  const itemIds = new Set<string>()
  const ids = new Set<string>()
  const itemFields = Object.keys(emptyFields)
  for (const item of value.items) {
    shape(item, [...itemFields, 'id', 'archived', 'warranties'], 'item')
    uniqueId(item.id, ids, 'item')
    itemIds.add(item.id as string)
    strings(item, itemFields, 'item')
    if (typeof item.archived !== 'boolean') throw new Error('Invalid archive status.')
    if (!Array.isArray(item.warranties) || item.warranties.length > maxWarrantyRows) throw new Error('Invalid warranty rows.')
    for (const row of item.warranties) {
      shape(row, ['scope', 'term'], 'warranty row')
      strings(row, ['scope', 'term'], 'warranty')
      if (!(row.scope as string).trim() && !(row.term as string).trim()) throw new Error('Empty warranty row.')
    }
    const problem = validate(item as Item)
    if (problem) throw new Error(problem)
  }
  const fields = Object.keys(repairFields)
  for (const repair of value.repairs) {
    const keys = object(repair) && Object.hasOwn(repair, 'status') ? [...fields, 'status'] : fields
    shape(repair, [...keys, 'id', 'itemId'], 'repair')
    uniqueId(repair.id, ids, 'repair')
    if (!itemIds.has(repair.itemId as string)) throw new Error('Repair references a missing item.')
    strings(repair, keys, 'repair')
    const problem = validateRepair(repair as Repair)
    if (problem) throw new Error(problem)
  }
  if (new Blob([serializeRecord(value)]).size > maxBytes) throw new Error('Collection exceeds the 2 MiB limit.')
}
