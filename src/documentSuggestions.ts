import { emptyFields, itemIssue, type Fields, type Warranty } from './items'

const labels = {
  name: 'Product name', brand: 'Brand', model: 'Model number', purchaseDate: 'Purchase date',
  seller: 'Seller', warrantyEnd: 'Whole-item warranty end date', phone: 'Support phone',
  email: 'Support email', website: 'Support website', serviceUrl: 'Direct service link',
} as const satisfies Partial<Record<keyof Fields, string>>

type FieldKey = keyof typeof labels
export type Suggestion =
  | { key: FieldKey; label: string; value: string; source: string }
  | { key: 'warranties'; label: string; value: Warranty; source: string }

const fieldLabels: Record<FieldKey, RegExp> = {
  name: /^(?:product|item)(?: name)?$/i,
  brand: /^brand$/i,
  model: /^model(?: number| no\.?)?$/i,
  purchaseDate: /^(?:purchase date|date of purchase)$/i,
  seller: /^(?:seller|retailer|merchant)$/i,
  warrantyEnd: /^(?:whole[- ]item|whole product|entire product) warranty (?:end date|expires)$/i,
  phone: /^(?:support|service) (?:phone|telephone|tel)$/i,
  email: /^(?:support|service) e-?mail$/i,
  website: /^support (?:website|web site)$/i,
  serviceUrl: /^(?:direct service link|service url|support ticket url)$/i,
}

// PDF text and OCR can join columns. Skip the whole line, including its review excerpt.
const privateLabel = /\b(?:billing\s+address|bill\s+to|payment\s+(?:details|method|info(?:rmation)?)|(?:credit|debit)\s+card|card\s+(?:number|no|details))\b|\b(?:billing|payment|cvv|cvc)\s*:/i

function recognizable(key: FieldKey, value: string) {
  if (value.length > 180 || !/[\p{L}\p{N}]/u.test(value) || /^(?:unknown|unreadable|illegible|n\/a|not recorded)$/i.test(value)) return false
  if (key === 'model' && !/^[\p{L}\p{N}][\p{L}\p{N} ._/#-]*$/u.test(value)) return false
  if (key === 'phone' && (!/^\+?[\d() .-]+$/.test(value) || value.replace(/\D/g, '').length < 7)) return false
  return !itemIssue({ ...emptyFields, name: 'Item', [key]: value })
}

export function documentSuggestions(text: string): Suggestion[] {
  const fields = new Map<FieldKey, { values: Set<string>; source: string }>()
  const warranties: Suggestion[] = []
  let scope: { value: string; source: string; line: number } | undefined
  let term: { value: string; source: string; line: number } | undefined

  function warranty(scopeValue: string, termValue: string, source: string) {
    if (warranties.length < 10 && !warranties.some(row =>
      row.key === 'warranties' && row.value.scope === scopeValue && row.value.term === termValue)) {
      warranties.push({ key: 'warranties', label: 'Component warranty term', value: { scope: scopeValue, term: termValue }, source })
    }
  }

  for (const [index, source] of text.split(/\r?\n/).entries()) {
    if (term && index - term.line > 1) {
      warranty('', term.value, term.source)
      term = undefined
    }
    const match = source.trim().match(/^([^:]{1,60}):\s*(.{1,180})$/u)
    if (!match) continue
    const [, label, raw] = match
    const value = raw.trim()
    if (!value || privateLabel.test(value)) continue
    const key = (Object.keys(fieldLabels) as FieldKey[]).find(key => fieldLabels[key].test(label.trim()))
    if (key && recognizable(key, value)) {
      const entry = fields.get(key) ?? { values: new Set(), source: source.trim() }
      entry.values.add(value)
      fields.set(key, entry)
    }
    if (/^(?:applies to|warranty scope)$/i.test(label.trim())) scope = { value, source: source.trim(), line: index }
    if (/^warranty term$/i.test(label.trim()) && /\b\d+\s*(?:years?|months?|days?)\b|^lifetime$/i.test(value)) {
      if (term) warranty('', term.value, term.source)
      term = { value, source: source.trim(), line: index }
    }
    if (scope && term && Math.abs(scope.line - term.line) === 1) {
      const evidence = [scope, term].sort((a, b) => a.line - b.line)
      warranty(scope.value, term.value, evidence.map(row => row.source).join('\n'))
      scope = term = undefined
    }
  }
  if (term) warranty('', term.value, term.source)
  const suggestions: Suggestion[] = []
  for (const [key, { values, source }] of fields) {
    if (values.size === 1) suggestions.push({ key, label: labels[key], value: [...values][0], source })
  }
  return [...suggestions, ...warranties]
}
