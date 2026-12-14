import { documentDay, emptyFields, itemIssue, type Fields, type Warranty } from './items'

const labels = {
  name: 'Product name', brand: 'Brand', model: 'Model number', purchaseDate: 'Purchase date',
  seller: 'Seller', warrantyEnd: 'Whole-item warranty end date', phone: 'Support phone',
  email: 'Support email', website: 'Support website', serviceUrl: 'Direct service link',
} as const satisfies Partial<Record<keyof Fields, string>>

type FieldKey = keyof typeof labels
export type Suggestion =
  | { key: FieldKey; label: string; value: string; source: string }
  | { key: 'warranties'; label: string; value: Warranty; source: string }

type Key = FieldKey | 'scope' | 'term'
type Part = { key: Key; value: string; source: string }
const maxWarranties = 10

const fieldLabels: Record<Key, RegExp> = {
  name: /(?:product|item)(?:\s+name)?/,
  brand: /brand/,
  model: /model(?:\s+number|\s+no\.?)?/,
  purchaseDate: /(?:purchase\s+date|date\s+of\s+purchase)/,
  seller: /(?:seller|retailer|merchant)/,
  warrantyEnd: /(?:whole(?:-|\s+)item|whole\s+product|entire\s+product)\s+warranty\s+(?:end\s+date|expires)/,
  phone: /(?:support|service)\s+(?:phone|telephone|tel)/,
  email: /(?:support|service)\s+e-?mail/,
  website: /support\s+(?:website|web\s+site)/,
  serviceUrl: /(?:direct\s+service\s+link|service\s+url|support\s+ticket\s+url)/,
  scope: /applies\s+to|warranty\s+scope/,
  term: /warranty\s+term/,
}

// Require a complete label at the start or after whitespace. A colon alone
// (including a scheme, port, time or path segment) never starts a new field.
const patterns = Object.entries(fieldLabels).map(([key, pattern]) => '(?<' + key + '>' + pattern.source + ')')
const boundary = new RegExp('(?:^|\\s)(?:' + patterns.join('|') + ')\\s*:', 'gi')
const maxLabelsPerLine = Object.keys(labels).length + maxWarranties * 2

// PDF text and OCR can join columns. Skip the whole line, including its review excerpt.
const privateLabel = /\b(?:billing\s+address|bill\s+to|payment\s+(?:details|method|info(?:rmation)?)|(?:credit|debit)\s+card|card\s+(?:number|no|details))\b|\b(?:billing|payment|cvv|cvc)\s*:/i

function recognizable(key: FieldKey, value: string) {
  if (value.length > 180 || !/[\p{L}\p{N}]/u.test(value) || /^(?:unknown|unreadable|illegible|n\/a|not recorded)$/i.test(value)) return false
  if (key === 'model' && !/^[\p{L}\p{N}][\p{L}\p{N} ._/#-]*$/u.test(value)) return false
  if (key === 'phone' && (!/^\+?[\d() .-]+$/.test(value) || value.replace(/\D/g, '').length < 7)) return false
  return !itemIssue({ ...emptyFields, name: 'Item', [key]: value })
}

function splitLine(line: string): Part[] | undefined {
  if (!line.includes(':') || privateLabel.test(line)) return []
  const matches: RegExpExecArray[] = []
  for (const match of line.matchAll(boundary)) {
    // Ignore arbitrary prose or an unknown heading before the first label.
    if (!matches.length && match.index !== 0) return []
    // Bound the work for a single merged line to the fields and pairs we can offer.
    if (matches.length >= maxLabelsPerLine) return
    matches.push(match)
  }
  return matches.map((match, i) => {
    const key = Object.keys(match.groups!).find(name => match.groups![name]) as Key
    const end = matches[i + 1]?.index
    const segment = line.slice(match.index, end).trimEnd()
    const source = end === undefined ? segment : segment.replace(/[|;]$/, '').trimEnd()
    return { key, value: source.slice(match[0].length).trim(), source: source.trimStart() }
  })
}

function component(part: Part) {
  return part.key === 'scope' || part.key === 'term'
}

// Repeated component labels on one line must form complete, adjacent
// pairs in a consistent order. A single term can stand alone.
function clearPairs(parts: Part[], components: Part[]) {
  if (components.length === 1) return components[0].key === 'term'
  for (let i = 0; i < components.length; i += 2) {
    const first = components[i]
    const second = components[i + 1]
    if (!second || first.key === second.key || first.key !== components[0].key) return false
    if (parts[parts.indexOf(first) + 1] !== second) return false
  }
  return true
}

function unclear({ key, value }: Part) {
  if (!value || value.length > 180) return true
  if (key === 'website' || key === 'serviceUrl') return /\s/.test(value)
  // A second unsupported label may still be attached to the value.
  if (/\p{L}\s*:/u.test(value)) return true
  return key === 'term' && !/\b\d+\s*(?:years?|months?|days?)\b|^lifetime$/i.test(value)
}

export function reviewDocumentText(text: string, notes = '') {
  const fields = new Map<FieldKey, { values: Set<string>; source: string }>()
  const skippedDates = new Set<FieldKey>()
  const warranties: Suggestion[] = []
  let pending: Part | undefined
  let ambiguous = false

  function warranty(parts: Part[]) {
    if (parts.some(unclear)) {
      ambiguous = true
      return
    }
    const term = parts.find(part => part.key === 'term')?.value
    if (!term) return
    const scope = parts.find(part => part.key === 'scope')?.value ?? ''
    if (warranties.length < maxWarranties && !warranties.some(row =>
      row.key === 'warranties' && row.value.scope === scope && row.value.term === term)) {
      const source = parts.map(part => part.source).join('\n')
      warranties.push({ key: 'warranties', label: 'Component warranty term', value: { scope, term }, source })
    }
  }

  for (const line of text.split(/\r?\n/)) {
    const segments = splitLine(line.trim())
    if (!segments) ambiguous = true
    const parts = segments ?? []
    // Pair across a line break only when both lines contain one component
    // field each. Even a skipped or empty line breaks adjacency.
    const single = parts.length === 1 && component(parts[0]) ? parts[0] : undefined
    if (pending) {
      const previous = pending
      pending = undefined
      if (single && previous.key !== single.key) {
        warranty([previous, single])
        continue
      }
      warranty([previous])
    }
    if (single) {
      pending = single
      continue
    }
    const components = parts.filter(component)
    if (clearPairs(parts, components)) {
      for (let i = 0; i < components.length; i += 2) warranty(components.slice(i, i + 2))
    } else {
      ambiguous = true
    }
    for (const part of parts) {
      const { key, source } = part
      if (key === 'scope' || key === 'term') continue
      let value = part.value
      if (key === 'purchaseDate' || key === 'warrantyEnd') {
        const day = value.length <= 180 && documentDay(value)
        if (!day) {
          skippedDates.add(key)
          continue
        }
        value = day
      } else if (unclear(part)) {
        ambiguous = true
        continue
      }
      if (!recognizable(key, value)) continue
      const entry = fields.get(key) ?? { values: new Set(), source }
      entry.values.add(value)
      fields.set(key, entry)
    }
  }
  if (pending) warranty([pending])
  const suggestions: Suggestion[] = []
  for (const [key, { values, source }] of fields) {
    if (skippedDates.has(key)) continue
    if (values.size === 1) suggestions.push({ key, label: labels[key], value: [...values][0], source })
    else if (key === 'purchaseDate' || key === 'warrantyEnd') skippedDates.add(key)
    else ambiguous = true
  }
  const messages = [notes]
  if (ambiguous) messages.push('Some details were unclear and were skipped. Check the original document and enter them manually.')
  if (skippedDates.size) {
    const dates = [...skippedDates].map(key => labels[key].toLowerCase()).join(' and the ')
    messages.push('Check the original document and enter the ' + dates + ' manually.')
  }
  return { suggestions: [...suggestions, ...warranties], notes: messages.filter(Boolean).join(' ') }
}

export function documentSuggestions(text: string): Suggestion[] {
  return reviewDocumentText(text).suggestions
}
