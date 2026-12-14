import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

function pdf(content: Buffer, objects: Buffer[]) {
  const entries = [
    Buffer.from('<< /Type /Catalog /Pages 2 0 R >>'),
    Buffer.from('<< /Type /Pages /Kids [3 0 R] /Count 1 >>'),
    Buffer.from('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 600 400] /Contents 4 0 R /Resources ' +
      (objects[0]?.includes('/Subtype /Image') ? '<< /XObject << /Im1 5 0 R >> >>' : '<< /Font << /F1 5 0 R >> >>') + ' >>'),
    stream('', content), ...objects,
  ]
  let data = Buffer.from('%PDF-1.4\n')
  const offsets = ['0000000000 65535 f \n']
  for (const [i, entry] of entries.entries()) {
    offsets.push(String(data.length).padStart(10, '0') + ' 00000 n \n')
    data = Buffer.concat([data, Buffer.from((i + 1) + ' 0 obj\n'), entry, Buffer.from('\nendobj\n')])
  }
  return Buffer.concat([data, Buffer.from('xref\n0 ' + offsets.length + '\n' + offsets.join('') +
    'trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + data.length + '\n%%EOF\n')])
}

function stream(dictionary: string, bytes: Buffer) {
  return Buffer.concat([Buffer.from('<< ' + dictionary + ' /Length ' + bytes.length + ' >>\nstream\n'), bytes, Buffer.from('\nendstream')])
}

function textPdf(lines: string[]) {
  return pdf(Buffer.from('BT /F1 22 Tf 28 TL 28 355 Td ' + lines.map(line => '(' + line + ') Tj T*').join(' ') + ' ET'),
    [Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')])
}

test('a reader load failure gives recovery instructions and keeps the draft private', async ({ page }) => {
  await page.route('**/assets/readDocument-*.js', route => route.abort())
  await page.goto('/#add')
  await page.getByLabel('Model number').fill('008-DRAFT')
  const input = page.getByLabel('Upload receipt')
  await input.setInputFiles('tests/browser/fixtures/fictional-phone-receipt.png')
  await expect(page.getByRole('alert')).toHaveText(/reader.*manual/i)
  await expect(page.getByRole('alert')).not.toContainText('http')
  await expect(input).toBeFocused()
  await expect(page.getByLabel('Model number')).toHaveValue('008-DRAFT')
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
})

test('the reading deadline returns focus even if a reader asset is still loading', async ({ page }) => {
  await page.clock.install()
  let release!: () => void
  const held = new Promise<void>(resolve => { release = resolve })
  await page.route('**/assets/readDocument-*.js', async route => {
    await held
    await route.continue()
  })
  await page.goto('/#add')
  const input = page.getByLabel('Upload receipt')
  const loading = page.waitForRequest('**/assets/readDocument-*.js')
  await input.setInputFiles('tests/browser/fixtures/fictional-phone-receipt.png')
  await loading
  try {
    await page.clock.fastForward(46_000)
    await expect(page.getByRole('alert')).toContainText('Reading took too long')
    await expect(input).toBeFocused()
  } finally {
    release()
  }
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

async function image(page: Page, format: 'jpeg' | 'png', lines: string[]) {
  const url = await page.evaluate(({ format, lines }) => {
    const canvas = document.createElement('canvas')
    canvas.width = 1200
    canvas.height = 800
    const ctx = canvas.getContext('2d')!
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.fillStyle = 'black'
    ctx.font = '54px Arial'
    for (const [i, line] of lines.entries()) ctx.fillText(line, 65, 100 + i * 90)
    return canvas.toDataURL('image/' + format, .95)
  }, { format, lines })
  return Buffer.from(url.split(',')[1], 'base64')
}

async function downloadedBackup(page: Page) {
  await page.getByRole('link', { name: '← Dashboard' }).click()
  await page.getByRole('link', { name: 'Household backup' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download JSON backup' }).click()
  const chunks: Buffer[] = []
  for await (const chunk of await (await download).createReadStream()) chunks.push(chunk)
  return Buffer.concat(chunks).toString()
}

test('reviews a text PDF by keyboard, requires explicit replacement and saves only approved fields', async ({ page, context }) => {
  const requests: Array<{ url: string; method: string; data: string | null }> = []
  context.on('request', request => requests.push({ url: request.url(), method: request.method(), data: request.postData() }))
  await page.goto('/#add')
  const name = page.getByLabel('Item name (required)')
  const model = page.getByLabel('Model number', { exact: true })
  await name.pressSequentially('Sample appliance')
  await expect(name).toHaveValue('Sample appliance')
  await model.fill('007-OLD')
  const input = page.getByLabel('Upload receipt')
  await page.getByRole('link', { name: 'Cancel', exact: true }).focus()
  await page.keyboard.press('Tab')
  await expect(input).toBeFocused()
  const chooser = page.waitForEvent('filechooser', { timeout: 5000 })
  await page.keyboard.press('Space')
  await (await chooser).setFiles({ name: 'sample.pdf', mimeType: 'application/pdf', buffer: textPdf([
    'Model number: 0008-NEW', 'Seller: Fictional outlet', 'Brand: Unselected Brand',
    'Billing address: PRIVATE FIXTURE TOKEN', 'Payment details: DO NOT STORE',
  ]) })
  const dialog = page.getByRole('dialog', { name: 'Review document suggestions' })
  await expect(dialog.getByRole('heading')).toBeFocused()
  await expect(dialog.getByText('007-OLD')).toBeVisible()
  await expect(dialog.getByText('Model number: 0008-NEW')).toBeVisible()
  await expect(dialog.getByText(/PRIVATE FIXTURE/)).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(rule => rule.id)).toEqual([])
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  await page.keyboard.press('Tab')
  await expect(dialog.getByLabel('Suggested model number')).toBeFocused()
  await page.keyboard.press('Tab')
  const replace = dialog.getByRole('checkbox', { name: 'Replace current model number' })
  await expect(replace).toBeFocused()
  await expect(replace).not.toBeChecked()
  await page.keyboard.press('Space')
  await page.keyboard.press('Tab')
  await expect(dialog.getByLabel('Suggested seller')).toBeFocused()
  await page.keyboard.press('Control+a')
  await page.keyboard.type('Corrected outlet')
  await page.keyboard.press('Tab')
  await page.keyboard.press('Space')
  for (let i = 0; i < 3; i++) await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Apply selected details' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(input).toBeFocused()
  await expect(model).toHaveValue('0008-NEW')
  await expect(page.getByLabel('Seller')).toHaveValue('Corrected outlet')
  await page.getByRole('button', { name: 'Save item' }).click()
  await expect(page.getByText('0008-NEW')).toBeVisible()
  const origin = new URL(page.url()).origin
  expect(requests.filter(request => new URL(request.url).origin !== origin ||
    request.method !== 'GET' || request.data !== null || request.url.includes('0008-NEW'))).toEqual([])
  const raw = await page.evaluate(() => localStorage.getItem('mendmap.collection'))
  expect(raw).not.toMatch(/PRIVATE FIXTURE TOKEN|Unselected Brand|DO NOT STORE|007-OLD/)
  expect(await downloadedBackup(page)).toBe(raw)
})

test('document dates retain their printed source until the user applies and saves a selection', async ({ page }) => {
  await page.goto('/#add')
  await page.getByLabel('Item name (required)').fill('Sample washer')
  const purchase = page.getByLabel('Purchase date', { exact: true })
  await purchase.fill('2026-01-02')
  const upload = page.getByLabel('Upload receipt')
  await upload.setInputFiles({ name: 'dates.pdf', mimeType: 'application/pdf', buffer: textPdf([
    'Purchase date: December 14, 2026', 'Whole-item warranty end date: 29/02/2028',
  ]) })
  const dialog = page.getByRole('dialog', { name: 'Review document suggestions' })
  await expect(dialog.getByText('Purchase date: December 14, 2026')).toBeVisible()
  await expect(dialog.getByLabel('Suggested purchase date')).toHaveValue('2026-12-14')
  await expect(dialog.getByLabel('Replace current purchase date')).not.toBeChecked()
  const end = dialog.getByLabel('Suggested whole-item warranty end date')
  await expect(end).toHaveValue('2028-02-29')
  await end.fill('2028-02-28')
  await dialog.getByLabel('Use whole-item warranty end date').press('Space')
  await dialog.getByRole('button', { name: 'Apply selected details' }).press('Enter')
  await expect(upload).toBeFocused()
  await expect(purchase).toHaveValue('2026-01-02')
  await expect(page.getByLabel('Whole-item warranty end date')).toHaveValue('2028-02-28')
  await page.getByRole('button', { name: 'Save item' }).click()
  await expect(page.getByRole('heading', { name: 'Sample washer' })).toBeVisible()
  await page.reload()
  const raw = await downloadedBackup(page)
  expect(JSON.parse(raw).items[0]).toMatchObject({ purchaseDate: '2026-01-02', warrantyEnd: '2028-02-28' })
  expect(raw).not.toMatch(/December|2026-12-14|29\/02\/2028|2028-02-29|dates\.pdf/)
  expect(await page.evaluate(() => localStorage.getItem('mendmap.collection'))).toBe(raw)
})

test('ambiguous dates leave the draft intact and allow other details and a clearer file', async ({ page }) => {
  await page.goto('/#add')
  const purchase = page.getByLabel('Purchase date', { exact: true })
  await purchase.fill('2026-01-02')
  const upload = page.getByLabel('Upload warranty')
  const unclear = ['Purchase date: 03/04/2026', 'Whole-item warranty end date: 29 Feb 2027']
  await upload.setInputFiles({ name: 'dates.pdf', mimeType: 'application/pdf', buffer: textPdf(unclear) })
  const guidance = /purchase date.*whole-item warranty end date.*manually/i
  await expect(page.getByRole('alert')).toHaveText(guidance)
  await expect(upload).toBeFocused()
  await expect(purchase).toHaveValue('2026-01-02')
  await upload.setInputFiles({ name: 'mixed.pdf', mimeType: 'application/pdf', buffer: textPdf([...unclear, 'Seller: Sample shop']) })
  const dialog = page.getByRole('dialog', { name: 'Review document suggestions' })
  await expect(dialog.getByRole('heading')).toHaveAccessibleDescription(guidance)
  await expect(dialog.getByRole('checkbox')).toHaveCount(1)
  await expect(dialog).not.toContainText(/03\/04|29 Feb/)
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(rule => rule.id)).toEqual([])
  await dialog.getByLabel('Use seller').check()
  await dialog.getByRole('button', { name: 'Apply selected details' }).click()
  await expect(purchase).toHaveValue('2026-01-02')
  await expect(page.getByLabel('Whole-item warranty end date')).toHaveValue('')
  await upload.setInputFiles({ name: 'clear.pdf', mimeType: 'application/pdf', buffer: textPdf(['Purchase date: 14 Dec 2026']) })
  await expect(dialog.getByLabel('Suggested purchase date')).toHaveValue('2026-12-14')
  await expect(dialog).not.toContainText('manually')
  await dialog.getByLabel('Replace current purchase date').check()
  await dialog.getByRole('button', { name: 'Apply selected details' }).click()
  await expect(purchase).toHaveValue('2026-12-14')
  await expect(page.getByLabel('Seller', { exact: true })).toHaveValue('Sample shop')
})

test('two-column PDF separates clean fields and excludes conflicting and private details from review and export', async ({ page }) => {
  await page.goto('/#add')
  await page.getByLabel('Item name (required)').fill('Sample washer')
  await page.getByText('More details', { exact: true }).click()
  await page.getByLabel('Brand', { exact: true }).fill('Typed brand')
  const rows = [
    ['Seller: Sample Market', 'Model number: 0007-A'],
    ['Brand: Conflicting A', 'Brand: Conflicting B'],
    ['Applies to: Motor', 'Warranty term: 10 years'],
    ['Warranty term: 3 years', 'Warranty term: 5 years'],
    ['Support phone: 2025550100', 'Payment method: PRIVATE'],
  ]
  const columns = rows.map(([left, right], i) =>
    'BT /F1 14 Tf 28 ' + (355 - i * 30) + ' Td (' + left + ') Tj 290 0 Td (' + right + ') Tj ET').join('\n')
  const buffer = pdf(Buffer.from(columns), [Buffer.from('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')])
  const upload = page.getByLabel('Upload receipt')
  await upload.setInputFiles({ name: 'columns.pdf', mimeType: 'application/pdf', buffer })
  const dialog = page.getByRole('dialog', { name: 'Review document suggestions' })
  await expect(dialog.getByRole('heading')).toBeFocused()
  await expect(dialog.getByRole('heading')).toHaveAccessibleDescription(/unclear.*manually/)
  await expect(dialog.getByRole('checkbox')).toHaveCount(3)
  await expect(dialog.getByLabel('Suggested seller')).toHaveValue('Sample Market')
  await expect(dialog.getByLabel('Suggested model number')).toHaveValue('0007-A')
  await expect(dialog.getByRole('group', { name: 'Seller' })).not.toContainText('0007-A')
  await expect(dialog.getByLabel('Suggested scope 1')).toHaveValue('Motor')
  await expect(dialog.getByLabel('Suggested warranty term 1')).toHaveValue('10 years')
  const excluded = /Conflicting|3 years|5 years|PRIVATE|2025550100/
  await expect(dialog).not.toContainText(excluded)
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(rule => rule.id)).toEqual([])
  await dialog.getByLabel('Use model number').check()
  await dialog.getByLabel('Use warranty term 1').check()
  await dialog.getByRole('button', { name: 'Apply selected details' }).press('Enter')
  await expect(upload).toBeFocused()
  await expect(page.getByLabel('Seller', { exact: true })).toHaveValue('')
  await expect(page.getByLabel('Brand', { exact: true })).toHaveValue('Typed brand')
  await page.getByRole('button', { name: 'Save item' }).click()
  await expect(page.getByText('0007-A')).toBeVisible()
  const raw = await downloadedBackup(page)
  expect(raw).not.toMatch(excluded)
  expect(raw).not.toMatch(/Sample Market|Applies to:|unclear/)
  expect(JSON.parse(raw).items[0]).toMatchObject({ model: '0007-A', brand: 'Typed brand',
    warranties: [{ scope: 'Motor', term: '10 years' }], warrantyEnd: '' })
  expect(await page.evaluate(() => localStorage.getItem('mendmap.collection'))).toBe(raw)
})

test('ambiguous-only PDF returns to manual entry without reinterpreting conflicting terms through OCR', async ({ page }) => {
  await page.goto('/#add')
  await page.getByLabel('Model number').fill('007-MANUAL')
  const upload = page.getByLabel('Upload warranty')
  await page.route('**/assets/documentOcr-*.js', route => route.abort())
  await upload.setInputFiles({ name: 'unclear.pdf', mimeType: 'application/pdf',
    buffer: textPdf(['Warranty term: 10 years Warranty term: 3 years']) })
  await expect(page.getByRole('alert')).toContainText(/unclear.*manually/)
  await expect(page.getByRole('alert')).not.toContainText('years')
  await expect(upload).toBeFocused()
  await expect(page.getByLabel('Model number')).toHaveValue('007-MANUAL')
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
  await upload.setInputFiles({ name: 'clear.pdf', mimeType: 'application/pdf',
    buffer: textPdf(['Seller: Sample Market Model number: 0007-A']) })
  const dialog = page.getByRole('dialog', { name: 'Review document suggestions' })
  await expect(dialog.getByLabel('Suggested model number')).toHaveValue('0007-A')
  await expect(dialog.getByLabel('Suggested seller')).toHaveValue('Sample Market')
  await expect(dialog).not.toContainText('unclear')
  await page.keyboard.press('Escape')
  await expect(upload).toBeFocused()
  await expect(page.getByLabel('Model number')).toHaveValue('007-MANUAL')
})

test('mixed warranty review keeps edits together and blocks selected blank terms before applying anything', async ({ page }) => {
  await page.goto('/#add')
  await page.getByLabel('Item name (required)').fill('Sample washer')
  const model = page.getByLabel('Model number', { exact: true })
  await model.fill('0007-KEPT')
  const upload = page.getByLabel('Upload warranty')
  await upload.setInputFiles({ name: 'components.pdf', mimeType: 'application/pdf', buffer: textPdf([
    'Model: 0099-UNSELECTED', 'Seller: Sample outlet',
    'Applies to: Motor', 'Warranty term: 10 years',
    'Applies to: Control board', 'Warranty term: 3 years',
    'Applies to: Drum', 'Warranty term: 5 years',
  ]) })
  const dialog = page.getByRole('dialog', { name: 'Review document suggestions' })
  await expect(dialog.getByRole('group', { name: 'Component warranty 1' })).toContainText('Motor')
  await expect(dialog.getByRole('group', { name: 'Component warranty 2' })).toContainText('Control board')
  await expect(dialog.getByRole('group', { name: 'Component warranty 3' })).toContainText('Drum')
  await dialog.getByLabel('Use seller').check()
  await dialog.getByLabel('Use warranty term 1').check()
  await dialog.getByLabel('Suggested scope 2').fill('Main board')
  const term = dialog.getByLabel('Suggested warranty term 2')
  await term.fill('   ')
  await page.keyboard.press('Tab')
  const select = dialog.getByRole('checkbox', { name: 'Use warranty term 2' })
  await expect(select).toBeFocused()
  await page.keyboard.press('Space')
  const submit = dialog.getByRole('button', { name: 'Apply selected details' })
  await submit.press('Enter')
  await expect(term).toBeFocused()
  await expect(term).toHaveAccessibleDescription('Enter warranty term 2 or deselect it.')
  await expect(select).toBeChecked()
  await expect(dialog.getByLabel('Suggested scope 2')).toHaveValue('Main board')
  await expect(page.getByLabel('Seller', { exact: true })).toHaveValue('')
  await expect(model).toHaveValue('0007-KEPT')
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(rule => rule.id)).toEqual([])
  await page.keyboard.type('4 years')
  await expect(dialog.getByRole('alert')).toHaveCount(0)
  await submit.press('Enter')
  await expect(upload).toBeFocused()
  await expect(page.getByLabel('Seller', { exact: true })).toHaveValue('Sample outlet')
  await expect(model).toHaveValue('0007-KEPT')
  await page.getByRole('button', { name: 'Save item' }).click()
  await expect(page.getByText('Unknown', { exact: true })).toBeVisible()
  const raw = await downloadedBackup(page)
  expect(JSON.parse(raw).items[0].warranties).toEqual([
    { scope: 'Motor', term: '10 years' }, { scope: 'Main board', term: '4 years' },
  ])
  expect(raw).not.toMatch(/0099-UNSELECTED|Control board|Drum|5 years|Applies to:/)
  expect(await page.evaluate(() => localStorage.getItem('mendmap.collection'))).toBe(raw)
})

test('warranty length limit preserves a reviewed edit for correction without clipping it', async ({ page }) => {
  await page.goto('/#add')
  await page.getByLabel('Item name (required)').fill('Sample washer')
  await page.getByLabel('Upload warranty').setInputFiles({
    name: 'terms.pdf', mimeType: 'application/pdf', buffer: textPdf(['Applies to: Motor', 'Warranty term: 10 years']),
  })
  const dialog = page.getByRole('dialog', { name: 'Review document suggestions' })
  const long = 'x'.repeat(8193)
  await dialog.getByLabel('Suggested warranty term 1').fill(long)
  await dialog.getByRole('checkbox', { name: 'Use warranty term 1' }).check()
  await dialog.getByRole('button', { name: 'Apply selected details' }).click()
  const save = page.getByRole('button', { name: 'Save item' })
  await save.click()
  const term = page.getByLabel('Warranty term 2', { exact: true })
  await expect(term).toBeFocused()
  await expect(term).toHaveValue(long)
  await expect(term).toHaveAccessibleDescription(/8,192/)
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
  await term.fill('10 years')
  await save.click()
  await expect(page.getByRole('heading', { name: 'Sample washer' })).toBeFocused()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!).items[0].warranties))
    .toEqual([{ scope: 'Motor', term: '10 years' }])
})

test('applying a document field alone protects the unsaved item', async ({ page }) => {
  await page.goto('/#add')
  await page.getByLabel('Upload receipt').setInputFiles({
    name: 'sample.pdf', mimeType: 'application/pdf', buffer: textPdf(['Model number: 0008-NEW']),
  })
  await page.getByRole('checkbox', { name: 'Use model number' }).check()
  await page.getByRole('button', { name: 'Apply selected details' }).click()
  await page.getByRole('link', { name: 'Cancel', exact: true }).click()
  await page.getByRole('button', { name: 'Keep editing' }).click()
  const model = page.getByLabel('Model number', { exact: true })
  await expect(model).toHaveValue('0008-NEW')
  await model.clear()
  await page.getByRole('link', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Household items' })).toBeFocused()
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
})

test('mixed payment and billing lines stay out of review, storage and backup', async ({ page }) => {
  await page.goto('/#add')
  await page.getByLabel('Item name (required)').pressSequentially('Sample appliance')
  await page.getByLabel('Seller').fill('Typed seller')
  await page.getByLabel('Serial number').fill('0007-MANUAL')
  await page.getByLabel('Upload receipt').setInputFiles({
    name: 'combined.pdf', mimeType: 'application/pdf', buffer: textPdf([
      'Seller: Fictional Market Payment details: SAMPLE',
      'Brand: Sample Billing address: SAMPLE',
      'Serial number: SAMPLE-FROM-PDF',
      'Model number: 008-CLEAN',
    ]),
  })
  const dialog = page.getByRole('dialog', { name: 'Review document suggestions' })
  await expect(dialog.getByLabel('Suggested model number')).toHaveValue('008-CLEAN')
  await expect(dialog.getByRole('checkbox')).toHaveCount(1)
  await expect(dialog).not.toContainText('SAMPLE')
  await dialog.getByRole('checkbox', { name: 'Use model number' }).check()
  await dialog.getByRole('button', { name: 'Apply selected details' }).click()
  await expect(page.getByLabel('Seller')).toHaveValue('Typed seller')
  await expect(page.getByLabel('Serial number')).toHaveValue('0007-MANUAL')
  await page.getByRole('button', { name: 'Save item' }).click()
  await expect(page.getByText('008-CLEAN')).toBeVisible()
  await expect(page.getByText('0007-MANUAL')).toBeVisible()
  const raw = await page.evaluate(() => localStorage.getItem('mendmap.collection')!)
  expect(raw).not.toContain('SAMPLE')
  expect(await downloadedBackup(page)).toBe(raw)
})

test('JPEG, PNG and scanned PDF use bundled OCR assets and preserve manual and component data', async ({ page, context }) => {
  test.setTimeout(100_000)
  const requests: Array<{ url: string; method: string; body: string | null }> = []
  context.on('request', request => requests.push({ url: request.url(), method: request.method(), body: request.postData() }))
  await page.goto('/#add')
  const name = page.getByLabel('Item name (required)')
  await name.pressSequentially('Sample washer')
  await expect(name).toHaveValue('Sample washer')
  await page.getByLabel('Model number').fill('009-KEPT')
  await page.getByRole('button', { name: 'Save item' }).click()
  await expect(page.getByRole('heading', { name: 'Sample washer', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Edit item' }).click()
  const jpeg = await image(page, 'jpeg', ['Seller: Fictional Market', 'Model number: ???'])
  const png = await image(page, 'png', ['Brand: Sample Brand'])
  const scan = await image(page, 'jpeg', ['Applies to: Motor only', 'Warranty term: 10 years', 'Warranty expires: 2036-01-01'])
  const scannedPdf = pdf(Buffer.from('q 600 0 0 400 0 0 cm /Im1 Do Q'), [
    stream('/Type /XObject /Subtype /Image /Width 1200 /Height 800 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode', scan),
  ])
  const cases = [
    { name: 'sample.jpg', mimeType: 'image/jpeg', buffer: jpeg, choice: 'Use seller', label: 'Upload receipt' },
    { name: 'sample.png', mimeType: 'image/png', buffer: png, choice: 'Use brand', label: 'Upload receipt' },
    { name: 'scan.pdf', mimeType: 'application/pdf', buffer: scannedPdf, choice: 'Use warranty term 1', label: 'Upload warranty' },
  ]
  for (const { label, choice, ...file } of cases) {
    const start = Date.now()
    await page.getByLabel(label).setInputFiles(file)
    const dialog = page.getByRole('dialog', { name: 'Review document suggestions' })
    await expect(dialog.getByRole('checkbox', { name: choice })).toBeVisible({ timeout: 48_000 })
    console.log(file.name, 'review ready in', Date.now() - start, 'ms')
    await dialog.getByRole('checkbox', { name: choice }).check()
    await dialog.getByRole('button', { name: 'Apply selected details' }).click()
  }
  await expect(page.getByLabel('Model number')).toHaveValue('009-KEPT')
  await expect(page.getByLabel('Whole-item warranty end date')).toHaveValue('')
  await expect(page.getByLabel('Seller')).toHaveValue('Fictional Market')
  await page.getByRole('button', { name: 'Save item' }).click()
  await expect(page.getByText('Motor only')).toBeVisible()
  await expect(page.getByText('10 years')).toBeVisible()
  await expect(page.getByText('Unknown')).toBeVisible()
  const origin = new URL(page.url()).origin
  expect(requests.filter(request => new URL(request.url).origin !== origin ||
    request.method !== 'GET' || request.body !== null)).toEqual([])
})

test('cancel during processing or review, reject bad files, and keep the manual draft', async ({ page }) => {
  test.setTimeout(65_000)
  await page.goto('/#add')
  const name = page.getByLabel('Item name (required)')
  await name.pressSequentially('Unsaved sample item')
  await expect(name).toHaveValue('Unsaved sample item')
  const model = page.getByLabel('Model number', { exact: true })
  await model.fill('008-DRAFT')
  const input = page.getByLabel('Upload receipt')
  const receipt = { name: 'sample.pdf', mimeType: 'application/pdf', buffer: textPdf(['Model number: 0008-NEW']) }
  await page.route('**/assets/readDocument-*.js', route => new Promise(resolve => {
    setTimeout(() => { void route.continue().then(resolve, resolve) }, 800)
  }))
  await input.setInputFiles(receipt)
  await page.getByRole('dialog', { name: 'Reading document' }).getByRole('button', { name: 'Cancel import' }).click()
  await expect(input).toBeFocused()
  await expect(name).toHaveValue('Unsaved sample item')
  await input.setInputFiles(receipt)
  await expect(page.getByRole('dialog', { name: 'Review document suggestions' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(input).toBeFocused()
  await expect(name).toHaveValue('Unsaved sample item')
  await input.setInputFiles({ name: 'other.txt', mimeType: 'text/plain', buffer: Buffer.from('Unsupported') })
  await expect(page.getByRole('alert')).toContainText('Choose a readable PDF, JPEG or PNG')
  await input.setInputFiles({ name: 'broken.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\ntruncated') })
  await expect(page.getByRole('alert')).toContainText('Could not read this PDF')
  await input.setInputFiles('tests/browser/fixtures/locked-fictional.pdf')
  await expect(page.getByRole('alert')).toContainText('This PDF is password protected')
  await input.setInputFiles({ name: 'blank.png', mimeType: 'image/png', buffer: await image(page, 'png', []) })
  await expect(page.getByRole('alert')).toContainText('No recognizable fields', { timeout: 48_000 })
  await expect(model).toHaveValue('008-DRAFT')
  await expect(name).toHaveValue('Unsaved sample item')
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
})
