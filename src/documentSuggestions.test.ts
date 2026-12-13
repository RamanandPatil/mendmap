import { expect, it } from 'vitest'
import { documentSuggestions } from './documentSuggestions'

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
