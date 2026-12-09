export const emptyFields = {
  name: '', model: '', purchaseDate: '', channel: '', seller: '',
  warrantyEnd: '', phone: '', brand: '', part: '', terms: '', coverage: '',
  email: '', website: '', serviceUrl: '', note: '',
}

export type Fields = typeof emptyFields
export type Item = Fields & { id: string; archived: boolean }
export const channels = ['Online', 'In store', 'Other']
const prefix = 'mendmap.item.'

export function localDay(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear().toString().padStart(4, '0')}-${month}-${day}`
}

export function warrantyStatus(end: string, today = localDay()) {
  if (!end) return 'Unknown'
  return end < today ? 'Recorded period elapsed' : 'Within recorded period'
}

export function displayDate(day: string) {
  return new Date(day + 'T12:00:00').toLocaleDateString(undefined, {
    month: 'short', day: 'numeric', year: 'numeric',
  })
}

function validWebAddress(value: string) {
  try {
    const url = new URL(value)
    return ['https:', 'http:'].includes(url.protocol) && Boolean(url.hostname)
  } catch {
    return false
  }
}

export function validate(fields: Fields) {
  if (!fields.name.trim()) return 'Enter an item name.'
  for (const day of [fields.purchaseDate, fields.warrantyEnd]) {
    if (day && (!/^\d{4}-\d{2}-\d{2}$/.test(day) || day.startsWith('0000') ||
      localDay(new Date(day + 'T12:00:00')) !== day)) return 'Enter a valid calendar date.'
  }
  if (fields.channel && !channels.includes(fields.channel)) return 'Choose a listed purchase channel.'
  if ([fields.website, fields.serviceUrl].some(url => url && !validWebAddress(url))) {
    return 'Enter a support website or direct service link beginning with https:// or http://.'
  }
  if (fields.email && !/^[^\s@?#,;]+@[^\s@?#,;]+$/.test(fields.email)) return 'Enter a single support email address.'
  return ''
}

function decode(raw: string, id: string): Item {
  const record = JSON.parse(raw)
  if (record?.version !== 1 || !record.fields || typeof record.fields !== 'object') throw Error()
  const fields = { ...emptyFields }
  for (const key of Object.keys(fields) as (keyof Fields)[]) {
    const value = record.fields[key]
    if (value === undefined) continue
    if (typeof value !== 'string') throw Error()
    fields[key] = value
  }
  if (validate(fields)) throw Error()
  if (record.archived !== undefined && typeof record.archived !== 'boolean') throw Error()
  return { ...fields, id, archived: record.archived ?? false }
}

export function readItems(storage: Storage = localStorage): Item[] {
  const items: Item[] = []
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index) ?? ''
    if (!key.startsWith(prefix)) continue
    const raw = storage.getItem(key)
    if (raw !== null) items.push(decode(raw, key.slice(prefix.length)))
  }
  return items.sort((a, b) => a.name.localeCompare(b.name))
}

export function saveItem(fields: Fields, original?: Item, storage: Storage = localStorage, archived = original?.archived ?? false) {
  const problem = validate(fields)
  if (problem) throw new Error(problem)
  const id = original?.id ?? crypto.randomUUID()
  const key = prefix + id
  try {
    if (original) {
      const raw = storage.getItem(key)
      if (!raw || JSON.stringify(decode(raw, id)) !== JSON.stringify(original)) {
        throw new Error('conflict')
      }
    }
    storage.setItem(key, JSON.stringify({ version: 1, fields, archived }))
  } catch (error) {
    if (error instanceof Error && error.message === 'conflict') {
      throw new Error('This item changed in another tab. Reopen it to review the latest details.')
    }
    throw new Error('Could not save to this browser. Check available storage and try again.')
  }
  return id
}

export function setArchived(item: Item, archived: boolean, storage?: Storage) {
  const fields = { ...emptyFields }
  for (const key of Object.keys(fields) as (keyof Fields)[]) fields[key] = item[key]
  return saveItem(fields, item, storage, archived)
}
