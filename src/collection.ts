import { emptyFields, validate, type Item } from './items'
import { repairFields, validateRepair, type Repair } from './repairs'

export type Collection = { format: 'MendMap'; version: 2; items: Item[]; repairs: Repair[] }
export const emptyCollection = (): Collection => ({ format: 'MendMap', version: 2, items: [], repairs: [] })
export const maxBytes = 2 * 1024 * 1024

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
    if (typeof field !== 'string' || field.length > 8192) throw new Error('Invalid ' + category + ' field (' + key + ').')
  }
}
function uniqueId(value: unknown, ids: Set<string>, category: string) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9_-]{1,128}$/.test(value) || ids.has(value)) {
    throw new Error('Invalid or duplicate ' + category + ' ID.')
  }
  ids.add(value)
}

export function validateCollection(value: unknown): asserts value is Collection {
  shape(value, ['format', 'version', 'items', 'repairs'], 'collection')
  if (value.format !== 'MendMap' || value.version !== 2) throw new Error('Unsupported MendMap format or version.')
  if (!Array.isArray(value.items) || value.items.length > 2000) throw new Error('Invalid item list or item limit exceeded.')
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
    if (!Array.isArray(item.warranties) || item.warranties.length > 100) throw new Error('Invalid warranty rows.')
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
    shape(repair, [...fields, 'id', 'itemId'], 'repair')
    uniqueId(repair.id, ids, 'repair')
    if (!itemIds.has(repair.itemId as string)) throw new Error('Repair references a missing item.')
    strings(repair, fields, 'repair')
    const problem = validateRepair(repair as Repair)
    if (problem) throw new Error(problem)
  }
  if (new Blob([JSON.stringify(value)]).size > maxBytes) throw new Error('Collection exceeds the 2 MiB limit.')
}
