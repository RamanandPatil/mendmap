import { expect, it } from 'vitest'
import { documentSuggestions, reviewDocumentText } from './documentSuggestions'

it('separates joined labels and keeps each source excerpt local to its value', () => {
  const { suggestions, notes } = reviewDocumentText('Seller: Sample Market Model number: 0007-A')
  expect(notes).toBe('')
  expect(suggestions).toEqual([
    { key: 'seller', label: 'Seller', value: 'Sample Market', source: 'Seller: Sample Market' },
    { key: 'model', label: 'Model number', value: '0007-A', source: 'Model number: 0007-A' },
  ])
})

it('handles OCR spacing, aliases and valid colons without splitting URLs or times', () => {
  const url = 'https://example.invalid:8443/support/Model:8?ref=a:b'
  const { suggestions, notes } = reviewDocumentText([
    'Merchant: Market 10:30 | MODEL  NO.: 001/02\tDate of purchase : 2026-01-15',
    'Support web site: ' + url + ' Service URL: https://example.invalid/ticket:7',
    'Service e-mail: sample@example.invalid; Support tel: +1 202 555 0100',
    'Whole-item warranty end date: 2028-02-29',
  ].join('\r\n'))
  expect(notes).toBe('')
  expect(suggestions.map(row => row.value)).toEqual([
    'Market 10:30', '001/02', '2026-01-15', url, 'https://example.invalid/ticket:7',
    'sample@example.invalid', '+1 202 555 0100', '2028-02-29',
  ])
})

it('combines equivalent dates and keeps the first printed source for each distinct field', () => {
  const { suggestions, notes } = reviewDocumentText([
    'Purchase date: December 14, 2026 | Entire product warranty expires: 29 Feb 2028',
    'Date of purchase: 14/12/2026', 'Whole-item warranty end date: 2028-02-29',
    'Warranty expires: 14 December 2036', 'Purchase date: 15 Dec 2026 Payment details: PRIVATE',
  ].join('\n'))
  expect(notes).toBe('')
  expect(suggestions).toMatchObject([
    { key: 'purchaseDate', value: '2026-12-14', source: 'Purchase date: December 14, 2026' },
    { key: 'warrantyEnd', value: '2028-02-29', source: 'Entire product warranty expires: 29 Feb 2028' },
  ])
})

it.each(['03/04/2026', '31 Apr 2026', '15 Dec 2026'])('skips a purchase date repeated with %s', date => {
  const review = reviewDocumentText([
    'Purchase date: 2026-12-14', 'Date of purchase: ' + date, 'Whole-item warranty end date: 14-12-2028',
  ].join('\n'), 'Could not read pages 2.')
  expect(review.suggestions).toMatchObject([{ key: 'warrantyEnd', value: '2028-12-14' }])
  expect(review.notes).toMatch(/^Could not read pages 2\..*purchase date.*manually/)
  expect(JSON.stringify(review)).not.toContain('2026')
})

it('keeps clear fields, suppresses conflicting aliases and unknown boundaries, and preserves existing notes', () => {
  const { suggestions, notes } = reviewDocumentText([
    'Seller: Sample outlet Merchant: Other outlet Brand: Sample',
    'Product name: Sample mixer Serial number: HIDDEN Model: 0001',
    'Brand: Sample',
  ].join('\n'), 'Could not read pages 2.')
  expect(suggestions.map(row => row.value)).toEqual(['Sample', '0001'])
  expect(notes).toMatch(/^Could not read pages 2\..*unclear.*manually/)
  expect(JSON.stringify({ suggestions, notes })).not.toMatch(/HIDDEN|outlet|mixer/)
})

it.each([
  'Warranty term: 10 years Warranty term: 3 years',
  'Applies to: Motor Applies to: Board Warranty term: 3 years',
  'Warranty scope: Motor Seller: Sample Warranty term: 10 years',
  'Applies to: Motor Warranty term: 10 years Other term: 2 years',
])('skips ambiguous component details and never guesses a parent for %s', line => {
  const { suggestions, notes } = reviewDocumentText('Applies to: Drum\n' + line + '\nModel: 0002')
  expect(suggestions.some(row => row.key === 'warranties')).toBe(false)
  expect(suggestions.at(-1)?.value).toBe('0002')
  expect(notes).toContain('unclear')
  expect(JSON.stringify({ suggestions, notes })).not.toMatch(/Drum|Motor|Board|years/)
})

it('keeps adjacent pairs intact on a shared line, in reverse order and across ordinary lines', () => {
  const { suggestions, notes } = reviewDocumentText([
    'Applies to: Motor Warranty term: 10 years Applies to: Board Warranty term: 3 years',
    'Warranty term: 24 months Warranty scope: Drum',
    'Applies to: Seal', 'Warranty term: 1 year',
  ].join('\n'))
  expect(notes).toBe('')
  expect(suggestions.map(row => row.value)).toEqual([
    { scope: 'Motor', term: '10 years' }, { scope: 'Board', term: '3 years' },
    { scope: 'Drum', term: '24 months' }, { scope: 'Seal', term: '1 year' },
  ])
  expect(suggestions[0].source).toBe('Applies to: Motor\nWarranty term: 10 years')
})

it('drops a whole sensitive line before splitting and never pairs across unrelated columns or pages', () => {
  const { suggestions } = reviewDocumentText([
    'Applies to: Motor', 'Model: PRIVATE Seller: PRIVATE Payment details: PRIVATE Brand: PRIVATE',
    'Warranty term: 1 year', '', 'Applies to: Seal', '', 'Warranty term: 2 years',
    'Brand: Sample Applies to: Board', 'Warranty term: 3 years',
  ].join('\n'))
  expect(suggestions.map(row => row.value)).toEqual(['Sample',
    { scope: '', term: '1 year' }, { scope: '', term: '2 years' }, { scope: '', term: '3 years' },
  ])
  expect(JSON.stringify(suggestions)).not.toMatch(/PRIVATE|Motor|Seal|Board/)
})

it('bounds a crowded line and continues with the next clean field', () => {
  const review = reviewDocumentText('Brand: Sample '.repeat(1000) + '\nModel: 0002')
  expect(review.suggestions.map(row => row.value)).toEqual(['0002'])
  expect(review.notes).toContain('unclear')
})

it('keeps identifiers verbatim and ignores ambiguous, unrecognized and sensitive fields', () => {
  const suggestions = documentSuggestions([
    'Product name: Sample washer',
    'Model no.: 0007-A/02',
    'Serial number: 0007-MANUAL-ONLY',
    'Brand: Fictional Brand',
    'Brand: Competing Brand',
    'Purchase date: 02/03/2028',
    'Support website: ftp://example.invalid',
    'Support email: support@example.invalid',
    'Billing address: Example billing address',
    'Payment details: Example payment detail',
  ].join('\n'))
  expect(suggestions.map(({ key, value, source }) => [key, value, source])).toEqual([
    ['name', 'Sample washer', 'Product name: Sample washer'],
    ['model', '0007-A/02', 'Model no.: 0007-A/02'],
    ['email', 'support@example.invalid', 'Support email: support@example.invalid'],
  ])
})

it('skips mixed billing and payment lines without losing clean fields or pairing across a gap', () => {
  const suggestions = documentSuggestions([
    'Seller: Fictional Market Payment details: SAMPLE',
    'Product: Sample oven BILLING ADDRESS: SAMPLE',
    'Brand: Sample Bill to: SAMPLE',
    'Applies to: Motor',
    'Warranty term: 1 year Card number: SAMPLE',
    'Warranty term: 2 years',
    'Model number: 008-CLEAN',
  ].join('\n'))
  expect(suggestions.map(row => row.value)).toEqual(['008-CLEAN', { scope: '', term: '2 years' }])
  expect(JSON.stringify(suggestions)).not.toContain('SAMPLE')
})

it('keeps readable partial results and accepts only a clearly whole-item end date', () => {
  expect(documentSuggestions([
    'Model number: [illegible]', 'Seller: Sample outlet', 'Purchase date: 2028-02-30',
    'Applies to: Drive motor', 'Warranty term: 10 years', 'Warranty expires: 2038-02-28',
  ].join('\n')).map(({ key, value }) => [key, value])).toEqual([
    ['seller', 'Sample outlet'], ['warranties', { scope: 'Drive motor', term: '10 years' }],
  ])
  expect(documentSuggestions('Whole-item warranty end date: 2028-02-29\nWarranty term: 1 year')).toMatchObject([
    { key: 'warrantyEnd', value: '2028-02-29' }, { key: 'warranties', value: { scope: '', term: '1 year' } },
  ])
})
