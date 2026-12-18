import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { emptyCollection } from '../../src/collection'
import { emptyFields } from '../../src/items'
import { repairFields } from '../../src/repairs'

const washer = {
  ...emptyFields, id: 'sample-washer', name: 'Sample washer', model: '007-W', serial: '00073-AX-9281',
  phone: '+1 202 555 0100', serviceUrl: 'https://example.invalid/' + 's'.repeat(96),
  archived: false, warranties: [{ scope: 'Motor only', term: '10 years' }],
}
const sample = {
  ...emptyCollection(), items: [washer], repairs: [{
    ...repairFields, id: 'sample-repair', itemId: washer.id, issue: 'Sample fault', eventDate: '2026-11-30',
  }],
}

async function seed(page: Page, route: string, household = sample) {
  await page.goto('/')
  await page.evaluate(data => localStorage.setItem('mendmap.collection', JSON.stringify(data)), household)
  await page.goto('/#' + route)
  await page.reload()
}

async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible()
  for (let tabs = 0; tabs < 90; tabs++) {
    if (await target.evaluate(el => el === document.activeElement)) return
    await page.keyboard.press('Tab')
  }
  throw new Error('Tab could not reach ' + target)
}

async function activate(page: Page, target: Locator) {
  await tabTo(page, target)
  await page.keyboard.press('Enter')
}

async function typeAt(page: Page, label: string, text: string) {
  await tabTo(page, page.getByLabel(label, { exact: true }))
  await page.keyboard.type(text)
}

async function holdHouseholdLock(page: Page) {
  await page.evaluate(() => {
    void navigator.locks.request('mendmap.collection', () => new Promise<void>(resolve => {
      window.addEventListener('release-test-lock', () => resolve(), { once: true })
    }))
  })
  await expect.poll(() => page.evaluate(async () => (await navigator.locks.query()).held?.length)).toBe(1)
}

async function releaseHouseholdLock(page: Page) {
  await page.evaluate(async () => {
    window.dispatchEvent(new Event('release-test-lock'))
    // Wait behind any writes that were still queued when the lock was released.
    await navigator.locks.request('mendmap.collection', () => {})
  })
}

test('file recovery cancels a queued write, rejects a stale preview and adds only the selected item and its repairs', async ({ page, context }) => {
  await seed(page, 'backup')
  const dryer = { ...washer, id: 'dryer', name: 'Sample dryer' }
  const repairs = ['first', 'second'].map(id => ({ ...sample.repairs[0], id, itemId: dryer.id }))
  const incoming = { ...sample, items: [dryer, { ...washer, id: 'other' }], repairs: [
    ...repairs, { ...sample.repairs[0], id: 'unrelated', itemId: 'other' },
  ] }
  const choose = page.getByLabel('Choose backup file')
  const recover = page.getByRole('button', { name: 'Recover this item' })
  async function review() {
    await choose.setInputFiles({ name: 'backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(incoming)) })
    await page.getByRole('button', { name: 'View differences' }).click()
    await page.getByRole('button', { name: /Item · Added.*Sample dryer/ }).click()
    await recover.click()
    await expect(page.getByRole('dialog')).toContainText('2 linked repairs')
  }
  await review()
  const confirm = page.getByRole('button', { name: 'Confirm recovery' })
  await holdHouseholdLock(page)
  await confirm.click()
  await expect(page.getByText('Recovering item…')).toBeVisible()
  await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
  await expect(recover).toBeFocused()
  await releaseHouseholdLock(page)
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))
  expect(await saved()).toEqual(sample)
  await recover.click()
  const sibling = await context.newPage()
  await sibling.goto('/#edit/' + washer.id)
  await sibling.getByLabel('Serial number').fill('NEW-SERIAL')
  await sibling.getByRole('button', { name: 'Save item' }).click()
  await expect(sibling.getByText('Item saved.')).toBeVisible()
  await confirm.click()
  await expect(page.getByRole('alert')).toContainText('Household changed since preview')
  await expect(choose).toBeFocused()
  await expect(recover).toHaveCount(0)
  const updated = { ...washer, serial: 'NEW-SERIAL' }
  expect(await saved()).toEqual({ ...sample, items: [updated] })
  await review()
  await confirm.click()
  await expect(page.getByText('Item recovered with all linked repairs.')).toBeVisible()
  await page.reload()
  expect(await saved()).toEqual({ ...sample, items: [updated, dryer], repairs: [...sample.repairs, ...repairs] })
})

test('single repair recovery cancels behind a lock, blocks stale data and restores only the reviewed visit', async ({ page, context }) => {
  await seed(page, 'backup')
  const visit = { ...sample.repairs[0], id: 'visit', issue: 'Motor replacement', eventDate: '2026-08-12',
    serviceDate: '2026-08-14', cost: '2500.00', ticket: 'SR-00124', part: '0008' }
  const incoming = { ...sample, items: [{ ...washer, name: 'Old name' }],
    repairs: [visit, { ...visit, id: 'different', issue: 'Other fault' }] }
  const choose = page.getByLabel('Choose backup file')
  const trigger = page.getByRole('button', { name: 'Recover this repair' })
  const dialog = page.getByRole('dialog')
  const confirm = dialog.getByRole('button', { name: 'Confirm recovery' })
  async function review() {
    await choose.setInputFiles({ name: 'visits.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(incoming)) })
    await page.getByRole('button', { name: 'View differences' }).click()
    await page.getByRole('button', { name: /Repair · Added.*Motor replacement/ }).click()
    await trigger.click()
  }
  await review()
  await expect(dialog).toContainText('Sample washer · Active')
  await expect(dialog).toContainText('Motor replacement')
  await expect(dialog.locator('dd')).toHaveText(['Aug 12, 2026', 'Aug 14, 2026', 'INR 2500.00', 'SR-00124'])
  await holdHouseholdLock(page)
  await confirm.click()
  await expect(dialog.getByRole('status')).toHaveText('Recovering repair…')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await releaseHouseholdLock(page)
  await expect(trigger).toBeFocused()
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))
  expect(await saved()).toEqual(sample)
  await trigger.click()
  const sibling = await context.newPage()
  await sibling.goto('/#edit/' + washer.id)
  await sibling.getByLabel('Serial number').fill('0012')
  await sibling.getByRole('button', { name: 'Save item' }).click()
  await expect(sibling.getByText('Item saved.')).toBeVisible()
  await confirm.click()
  await expect(page.getByRole('alert')).toContainText('Household changed since preview')
  await expect(choose).toBeFocused()
  const updated = { ...sample, items: [{ ...washer, serial: '0012' }] }
  expect(await saved()).toEqual(updated)
  await review()
  await confirm.click()
  await expect(page.getByText('Repair recovered.')).toBeVisible()
  await page.reload()
  await expect(page.locator('.timeline h3')).toHaveText(['Sample fault', 'Motor replacement'])
  await expect(page.getByRole('region', { name: 'Repair spending' }).locator('dd')).toHaveText(['INR 2,500.00', '2', '1', '1'])
  expect(await saved()).toEqual({ ...updated, repairs: [...sample.repairs, visit] })
})

test('itemized comparison is keyboard accessible, exact and temporary', async ({ page }) => {
  await seed(page, 'compare/' + washer.id)
  const toggle = page.getByLabel('Detailed cost breakdown')
  await expect(toggle).not.toBeChecked()
  await tabTo(page, toggle)
  await page.keyboard.press('Space')
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: /Add another repair quote/ })).toBeFocused()
  for (const [label, value] of [
    ['Spare parts', '3500'], ['Labour', '800'], ['Technician visit', '300'],
    ['Product price (required)', '18000'], ['Delivery', '500'], ['Installation', '1000'],
  ]) {
    await page.keyboard.press('Tab')
    await expect(page.getByLabel(label)).toBeFocused()
    await page.keyboard.type(value)
  }
  await expect(page.locator('.subtotal strong')).toHaveText(['INR 4,600.00', 'INR 19,500.00'])
  const result = page.locator('.cost-result')
  await expect(result).toContainText('Repair has the lower estimated upfront cost by INR 14,900.00')
  const product = page.getByLabel('Product price (required)')
  await product.clear()
  await expect(product).toHaveAccessibleDescription(/Enter the product price/)
  await expect(result).not.toContainText('14,900')
  await product.fill('18000')
  await expect(product).toHaveAttribute('aria-invalid', 'false')
  await expect(result).toContainText('INR 14,900.00')
  await page.getByLabel('Installation').fill('-1')
  await expect(page.getByLabel('Installation')).toHaveAccessibleDescription(/nonnegative amount/)
  await expect(result).not.toContainText('14,900')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(rule => rule.id)).toEqual([])
  await page.getByLabel('Installation').clear()
  await expect(result).toContainText('INR 13,900.00')
  await page.getByRole('link', { name: '← Sample washer' }).click()
  await expect(page.getByRole('region', { name: 'Repair spending' })).toContainText('No costs recorded')
  await page.getByRole('link', { name: 'Compare repair and replacement' }).click()
  await expect(toggle).not.toBeChecked()
  await toggle.check()
  await expect(page.getByLabel('Spare parts')).toHaveValue('')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))).toEqual(sample)
})

test('two repair quotes share one replacement and clear on exit', async ({ page }) => {
  await seed(page, 'compare/' + washer.id)
  const add = page.getByRole('button', { name: /Add another repair quote/ })
  const result = page.locator('.cost-result')
  await page.getByLabel('Detailed cost breakdown').check()
  await page.getByLabel('Spare parts').fill('3500')
  await page.getByLabel('Labour').fill('800')
  await page.getByLabel('Technician visit').fill('300')
  await page.getByLabel('Product price (required)').fill('19500')
  await add.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('Quote B · Spare parts')).toBeFocused()
  await page.keyboard.type('3000')
  await page.keyboard.press('Tab')
  await page.keyboard.type('600')
  await page.keyboard.press('Tab')
  await page.keyboard.type('200')
  await expect(page.locator('.subtotal strong')).toHaveText(['INR 4,600.00', 'INR 3,800.00', 'INR 19,500.00'])
  await expect(result.locator('.equation strong')).toHaveText(['INR 800.00', 'INR 14,900.00', 'INR 15,700.00'])
  await expect(result).toContainText('Quote B has the lower estimated upfront cost by INR 800.00')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(rule => rule.id)).toEqual([])
  await page.getByLabel('Quote B · Labour').fill('-1')
  await expect(result.locator('.equation strong')).toHaveText(['INR 14,900.00'])
  await page.getByLabel('Quote B · Labour').fill('600')
  await page.getByLabel('Quote A · Labour').fill('-1')
  await expect(result.locator('.equation strong')).toHaveText(['INR 15,700.00'])
  await page.getByLabel('Quote A · Labour').fill('800')
  const product = page.getByLabel('Product price')
  await product.clear()
  await expect(product).toHaveJSProperty('required', false)
  await expect(result.locator('.equation strong')).toHaveText(['INR 800.00'])
  await page.getByLabel('Delivery').fill('500')
  await expect(product).toHaveAccessibleDescription(/Enter the product price/)
  await expect(result.locator('.equation strong')).toHaveText(['INR 800.00'])
  await product.fill('19000')
  await expect(product).toHaveJSProperty('required', true)
  await expect(product).toHaveAccessibleName('Product price (required)')
  await expect(result.locator('.equation strong')).toHaveText(['INR 800.00', 'INR 14,900.00', 'INR 15,700.00'])
  await page.getByLabel('Delivery').clear()
  await expect(product).toHaveJSProperty('required', false)
  await page.getByRole('link', { name: '← Sample washer' }).click()
  await page.getByRole('link', { name: 'Compare repair and replacement' }).click()
  await expect(add).toBeVisible()
  await add.click()
  await page.getByLabel('Detailed cost breakdown').check()
  await expect(page.getByLabel('Quote B · Spare parts')).toHaveValue('')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))).toEqual(sample)
})

test('repair spending follows saved costs across tabs and ignores calculator inputs', async ({ page, context }) => {
  const repair = sample.repairs[0]
  await seed(page, 'item/' + washer.id, { ...sample, repairs: [
    { ...repair, cost: '0' },
    { ...repair, id: 'second', issue: 'Seal replaced', currency: 'KWD', cost: '1.005' },
  ] })
  const summary = page.getByRole('region', { name: 'Repair spending' })
  const amounts = summary.locator('dd')
  await expect(amounts).toHaveText(['INR 0.00', 'KWD 1.005', '2', '2', '0'])
  await page.getByRole('link', { name: 'Compare repair and replacement' }).click()
  await page.getByLabel('Repair quote').fill('500')
  await page.getByLabel('Replacement price').fill('900')
  await page.getByRole('link', { name: /Sample washer/ }).click()
  await expect(amounts).toHaveText(['INR 0.00', 'KWD 1.005', '2', '2', '0'])
  const sibling = await context.newPage()
  await sibling.goto('/#item/' + washer.id)
  await sibling.getByRole('button', { name: 'Edit repair: Sample fault' }).click()
  await sibling.getByLabel('Cost currency').selectOption('KWD')
  await sibling.getByLabel('Actual cost').fill('0.995')
  await sibling.getByRole('button', { name: 'Save repair' }).click()
  await expect(amounts).toHaveText(['KWD 2.000', '2', '2', '0'])
  await page.bringToFront()
  await page.reload()
  await expect(amounts).toHaveText(['KWD 2.000', '2', '2', '0'])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const audit = await new AxeBuilder({ page }).include('.spending')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations).toEqual([])
})

test('household spending filters, ranks and opens linked items without changing household data', async ({ page, context }) => {
  const oven = { ...washer, id: 'oven', name: 'Sample oven' }
  const fan = { ...washer, id: 'fan', name: 'Archived fan', archived: true }
  const visit = { ...sample.repairs[0], cost: '20.50' }
  const data = { ...sample, items: [washer, oven, fan], repairs: [
    visit, { ...visit, id: 'second', itemId: oven.id, cost: '0' },
    { ...visit, id: 'third', currency: 'USD', cost: '15' },
    { ...visit, id: 'old', itemId: fan.id, cost: '', eventDate: '2025-01-01' },
  ] }
  await seed(page, 'home', data)
  const overview = page.getByRole('region', { name: 'Household spending' })
  await expect(overview.locator('dd span')).toHaveText(['INR 20.50', 'USD 15.00'])
  await overview.getByRole('link').press('Enter')
  await expect(page.getByRole('heading', { name: 'Household spending' })).toBeFocused()
  const summary = page.getByRole('region', { name: 'Summary' })
  const rows = page.getByRole('region', { name: 'Spending by item' })
  const year = page.getByLabel('Event year')
  const sort = page.getByLabel('Sort items by')
  await expect(rows.getByRole('link')).toHaveText([oven.name, washer.name])
  await year.selectOption('2025')
  await expect(rows).toContainText('No repairs match')
  await page.getByLabel('Include archived items').press('Space')
  await expect(summary.locator('dd')).toHaveText(['No costs recorded', '1', '1', '1'])
  await expect(rows.getByRole('link')).toHaveText([fan.name])
  await year.selectOption('2026')
  await sort.selectOption('INR')
  await expect(rows.getByRole('link')).toHaveText([washer.name, oven.name])
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(rule => rule.id)).toEqual([])
  await rows.getByRole('link', { name: washer.name }).press('Enter')
  await expect(page.getByRole('heading', { name: washer.name })).toBeFocused()
  await page.getByRole('link', { name: 'Compare repair and replacement' }).click()
  await page.getByRole('link', { name: '← Sample washer' }).click()
  await expect(page.getByRole('link', { name: '← Household spending' })).toBeVisible()
  await page.getByRole('link', { name: 'Edit item' }).click()
  await page.getByRole('link', { name: 'Cancel', exact: true }).click()
  await expect(page.getByRole('link', { name: '← Household spending' })).toBeVisible()
  await page.getByRole('link', { name: 'Edit item' }).click()
  await page.getByRole('button', { name: 'Save item' }).click()
  await page.getByRole('link', { name: '← Household spending' }).click()
  await expect(year).toHaveValue('2026')
  await expect(sort).toHaveValue('INR')
  await expect(page.getByLabel('Include archived items')).toBeChecked()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))).toEqual(data)
  const sibling = await context.newPage()
  await sibling.goto('/#item/oven')
  await sibling.getByRole('button', { name: 'Edit repair: Sample fault' }).click()
  await sibling.getByLabel('Actual cost').fill('50')
  await sibling.getByRole('button', { name: 'Save repair' }).click()
  await expect(summary.locator('dd span')).toHaveText(['INR 70.50', 'USD 15.00'])
  await expect(rows.getByRole('link')).toHaveText([oven.name, washer.name])
  await year.selectOption('2025')
  await sibling.goto('/#item/fan')
  await sibling.getByRole('button', { name: 'Edit repair: Sample fault' }).click()
  await sibling.getByLabel('Event date (required)').fill('2026-01-01')
  await sibling.getByRole('button', { name: 'Save repair' }).click()
  await expect(rows).toContainText('No repairs match')
  await expect(year).toHaveValue('2025')
  await year.selectOption('')
  await expect(rows.getByRole('link')).toHaveCount(3)
})

async function queueItemSave(page: Page) {
  await page.goto('/#add')
  await holdHouseholdLock(page)
  await page.getByLabel('Item name (required)').fill('Private sample kettle')
  await page.getByRole('button', { name: 'Save item' }).click()
  await expect(page.getByRole('button', { name: 'Save item' })).toBeDisabled()
  await page.getByRole('link', { name: '← Dashboard' }).click()
}

async function releaseItemSave(page: Page) {
  await releaseHouseholdLock(page)
  await expect.poll(() => page.evaluate(() => localStorage.getItem('mendmap.collection'))).toContain('Private sample kettle')
}

test('unsaved warranty removal supports keyboard escape, keep and discard at 320 px', async ({ page }) => {
  await seed(page, 'edit/' + washer.id)
  await page.getByText('More details').click()
  await page.getByRole('button', { name: 'Remove warranty row 1' }).click()
  const cancel = page.getByRole('link', { name: 'Cancel', exact: true })
  await cancel.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Discard unsaved changes?' })
  await expect(dialog.getByRole('button', { name: 'Keep editing' })).toBeFocused()
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth && el.clientWidth <= innerWidth)).toBe(true)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(rule => rule.id)).toEqual([])
  await page.keyboard.press('Escape')
  await expect(cancel).toBeFocused()
  await expect(page.getByLabel('Warranty term 1')).toHaveCount(0)
  await cancel.press('Enter')
  await page.keyboard.press('Tab')
  await expect(dialog.getByRole('button', { name: 'Discard changes' })).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: washer.name })).toBeFocused()
  await expect(page.getByText('Motor only')).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))).toEqual(sample)
})

test('unsaved Add survives Back and Forward until discard without adding history entries', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'Add item', exact: true }).click()
  const name = page.getByLabel('Item name (required)')
  await name.fill('Sample toaster')
  const keep = page.getByRole('button', { name: 'Keep editing' })
  const discard = page.getByRole('button', { name: 'Discard changes' })
  await page.goBack()
  await keep.click()
  await expect(page).toHaveURL(/#add$/)
  await expect(name).toHaveValue('Sample toaster')
  await page.goBack()
  await discard.click()
  await expect(page.getByRole('heading', { name: 'Household items' })).toBeFocused()
  await page.goForward()
  await expect(name).toHaveValue('')
  await page.getByRole('link', { name: 'Cancel', exact: true }).click()
  await expect(page).toHaveURL(/#home$/)
  await page.goBack()
  await name.fill('Second sample')
  await page.goForward()
  await keep.click()
  await expect(page).toHaveURL(/#add$/)
  await expect(name).toHaveValue('Second sample')
  await page.goForward()
  await discard.click()
  await expect(page.getByRole('heading', { name: 'Household items' })).toBeFocused()
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
})

test('unsaved item requests a browser warning before leaving the document', async ({ page, browserName }) => {
  await page.goto('/#add')
  const name = page.getByLabel('Item name (required)')
  await name.pressSequentially('Sample oven')
  if (browserName === 'chromium') {
    const warning = page.waitForEvent('dialog', { timeout: 5000 })
    await page.close({ runBeforeUnload: true })
    const dialog = await warning
    expect(dialog.type()).toBe('beforeunload')
    await dialog.dismiss()
  } else {
    // Mobile browsers can suppress the native prompt even after user activation.
    expect(await page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })))).toBe(true)
  }
  await expect(name).toHaveValue('Sample oven')
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
})

test('a queued archive preserves an unsaved repair started while it waits', async ({ page }) => {
  await seed(page, 'item/' + washer.id)
  await holdHouseholdLock(page)
  await page.getByRole('button', { name: 'Archive item' }).click()
  await page.getByRole('button', { name: 'Log repair' }).click()
  const issue = page.getByLabel('Issue or event (required)')
  await issue.fill('Sample leak')
  await releaseHouseholdLock(page)
  await expect(page.getByText('Archived item', { exact: true })).toBeVisible()
  await expect(issue).toHaveValue('Sample leak')
  await page.getByRole('button', { name: 'Save repair' }).click()
  await page.getByText('Repair saved.').waitFor()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Sample leak' })).toBeVisible()
})

test('unsaved repairs are protected on Cancel, links and archive', async ({ page }) => {
  await seed(page, 'item/' + washer.id)
  const log = page.getByRole('button', { name: 'Log repair' })
  const cancel = page.getByRole('button', { name: 'Cancel' })
  const keep = page.getByRole('button', { name: 'Keep editing' })
  const discard = page.getByRole('button', { name: 'Discard changes' })
  await log.click()
  await cancel.click()
  await expect(log).toBeFocused()
  await log.click()
  await page.getByLabel('Issue or event (required)').fill('Sample leak')
  await cancel.click()
  await keep.click()
  await expect(cancel).toBeFocused()
  await expect(page.getByLabel('Issue or event (required)')).toHaveValue('Sample leak')
  await cancel.click()
  await discard.click()
  await expect(log).toBeFocused()
  await page.getByRole('button', { name: /Edit repair:/ }).click()
  await page.getByLabel('Outcome').fill('New outcome')
  await page.getByRole('link', { name: 'Edit item' }).click()
  await keep.click()
  await expect(page.getByLabel('Outcome')).toHaveValue('New outcome')
  const archive = page.getByRole('button', { name: 'Archive item' })
  await archive.click()
  await keep.click()
  await expect(archive).toBeFocused()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))).toEqual(sample)
  await archive.click()
  await discard.click()
  await expect(page.getByRole('heading', { name: 'Household items' })).toBeFocused()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))).toEqual({
    ...sample, items: [{ ...washer, archived: true }],
  })
})

test('an unsaved demo item can be kept or discarded on Exit demo', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Explore fictional demo' }).click()
  await page.getByRole('link', { name: 'Add item', exact: true }).click()
  await page.getByLabel('Item name (required)').fill('Demo oven')
  const exit = page.getByRole('button', { name: 'Exit demo' })
  await exit.click()
  await page.getByRole('button', { name: 'Keep editing' }).click()
  await expect(exit).toBeFocused()
  await expect(page.getByLabel('Item name (required)')).toHaveValue('Demo oven')
  await exit.click()
  await page.getByRole('button', { name: 'Discard changes' }).click()
  await expect(page.getByRole('button', { name: 'Explore fictional demo' })).toBeVisible()
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
})

test('a delayed household save cannot show personal records in the fictional demo', async ({ page }) => {
  await queueItemSave(page)
  await page.getByRole('button', { name: 'Explore fictional demo' }).click()
  await releaseItemSave(page)
  await expect(page.getByText('Kitchen kettle', { exact: true })).toBeVisible()
  await expect(page.getByText('Private sample kettle')).toHaveCount(0)
  await page.getByRole('button', { name: 'Exit demo' }).click()
  await page.getByRole('link', { name: 'Private sample kettle' }).click()
  await expect(page.getByRole('heading', { name: 'Private sample kettle' })).toBeVisible()
  await expect(page).toHaveTitle('Item details · MendMap')
})

test('a delayed save preserves a new draft on a second visit to Add item', async ({ page }) => {
  await queueItemSave(page)
  await page.getByRole('link', { name: 'Add item', exact: true }).click()
  await page.getByLabel('Item name (required)').fill('Second fictional item')
  await releaseItemSave(page)
  await expect(page.getByLabel('Item name (required)')).toHaveValue('Second fictional item')
})

for (const action of ['Add item', 'Edit item']) {
  test('canceling a queued save on ' + action + ' preserves the household and next draft', async ({ page, context }) => {
    const editing = action === 'Edit item'
    await seed(page, editing ? 'edit/' + washer.id : 'add')
    const sibling = await context.newPage()
    await sibling.goto('/')
    await holdHouseholdLock(sibling)
    const name = page.getByLabel('Item name (required)')
    const save = page.getByRole('button', { name: 'Save item' })
    await name.fill('Canceled washer')
    await save.click()
    await expect(save).toBeDisabled()
    await expect(page.getByRole('status').filter({ hasText: 'Saving item' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.getByRole('link', { name: 'Cancel', exact: true }).press('Enter')
    await expect(page.getByRole('heading', { name: editing ? washer.name : 'Household items' })).toBeFocused()

    await page.getByRole('link', { name: action, exact: true }).click()
    await name.fill('Second washer')
    await releaseHouseholdLock(sibling)
    await sibling.reload()
    expect(await sibling.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))).toEqual(sample)
    await expect(name).toHaveValue('Second washer')
    await save.click()
    await expect(page.getByRole('heading', { name: 'Second washer' })).toBeFocused()
    await expect(sibling.getByRole('link', { name: 'Second washer' })).toBeVisible()
    await page.reload()
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))
    expect(saved.items).toHaveLength(editing ? 1 : 2)
    expect(saved.items[0]).toEqual(editing ? { ...washer, name: 'Second washer' } : washer)
    expect(saved.repairs).toEqual(sample.repairs)
  })
}

test('canceling a queued restore preserves the household through reload', async ({ page }) => {
  await seed(page, 'backup')
  await holdHouseholdLock(page)
  await page.getByLabel('Choose backup file').setInputFiles({
    name: 'empty.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(emptyCollection())),
  })
  const replace = page.getByRole('button', { name: 'Replace household' })
  await replace.click()
  await expect(replace).toBeDisabled()
  await page.getByRole('link', { name: 'Cancel', exact: true }).press('Enter')
  await expect(page.getByRole('heading', { name: 'Household items' })).toBeFocused()
  await releaseHouseholdLock(page)
  await page.reload()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))).toEqual(sample)
  await expect(page.getByRole('link', { name: washer.name })).toBeVisible()
})

test('canceling a queued repair preserves the next draft and lets it save', async ({ page }) => {
  await seed(page, 'item/' + washer.id)
  await holdHouseholdLock(page)
  const log = page.getByRole('button', { name: 'Log repair' })
  const issue = page.getByLabel('Issue or event (required)')
  const save = page.getByRole('button', { name: 'Save repair' })
  await log.click()
  await issue.fill('Canceled repair')
  await save.click()
  await expect(save).toBeDisabled()
  await page.getByRole('button', { name: 'Cancel' }).press('Enter')
  await expect(log).toBeFocused()
  await log.click()
  await issue.fill('New repair')
  await releaseHouseholdLock(page)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))).toEqual(sample)
  await expect(issue).toHaveValue('New repair')
  await save.click()
  await expect(log).toBeFocused()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'New repair' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Canceled repair' })).toHaveCount(0)
})

test('editing a demo warranty updates its reminder and leaves the saved household intact', async ({ page }) => {
  await seed(page, 'home')
  await page.getByRole('button', { name: 'Explore fictional demo' }).click()
  const warranties = page.locator('section').filter({ has: page.getByRole('heading', { name: 'Upcoming warranty dates' }) })
  const dishwasher = warranties.getByRole('link', { name: 'Drawer dishwasher' })
  await expect(warranties.locator('li').first()).toContainText('Today')
  await dishwasher.click()
  await page.getByRole('link', { name: 'Edit item' }).click()
  await page.getByLabel('Whole-item warranty end date').fill('')
  await page.getByRole('button', { name: 'Save item' }).click()
  await page.getByRole('link', { name: '← Dashboard' }).click()
  await expect(dishwasher).toHaveCount(0)
  await expect(page.getByText('Water collecting below the door')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('link', { name: 'Sample washer', exact: true }).first()).toBeVisible()
  await expect(page.getByText('Drawer dishwasher')).toHaveCount(0)
})

test('prepare and copy an edited repair request by keyboard without changing household data', async ({ page }) => {
  // Isolate clipboard writes from the machine running the tests.
  const copies: string[] = []
  await page.exposeFunction('recordTestCopy', (text: string) => { copies.push(text) })
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      writeText: (text: string) => (window as typeof window & { recordTestCopy: (text: string) => Promise<void> }).recordTestCopy(text),
    } })
  })
  await seed(page, 'item/' + washer.id)
  const trigger = page.getByRole('button', { name: 'Prepare repair request' })
  await activate(page, trigger)
  const dialog = page.getByRole('dialog', { name: 'Prepare repair request' })
  await expect(dialog.getByRole('heading')).toBeFocused()
  const message = dialog.getByRole('textbox', { name: 'Message' })
  await expect(message).toHaveValue(/Sample washer/)
  await expect(message).not.toHaveValue(/007-W|00073|Sample fault|555/)
  await tabTo(page, dialog.getByRole('combobox', { name: 'Saved issue' }))
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await tabTo(page, dialog.getByRole('checkbox', { name: /Model number/ }))
  await page.keyboard.press('Space')
  await expect(message).toHaveValue(/Model number: 007-W/)
  await expect(message).toHaveValue(/Issue: Sample fault/)
  await expect(message).not.toHaveValue(/00073|555/)
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations).toEqual([])
  await tabTo(page, message)
  await page.keyboard.press('Control+End')
  await page.keyboard.type(' Thank you.')
  const edited = await message.inputValue()
  expect(edited).toContain('Thank you.')
  expect(copies).toEqual([])
  await activate(page, dialog.getByRole('button', { name: 'Copy message' }))
  await expect(dialog.getByRole('status')).toContainText('Message copied')
  expect(copies).toEqual([edited])
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(message).not.toHaveValue(/Thank you|007-W|Sample fault/)
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(trigger).toBeFocused()
  await page.reload()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))).toEqual(sample)
  expect(copies).toEqual([edited])
})

test('a blocked clipboard keeps the reviewed draft intact through a sibling edit', async ({ page, context }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }))
  await seed(page, 'item/' + washer.id)
  const trigger = page.getByRole('button', { name: 'Prepare repair request' })
  await trigger.click()
  const dialog = page.getByRole('dialog')
  const message = dialog.getByRole('textbox', { name: 'Message' })
  await dialog.getByRole('checkbox', { name: /Serial number/ }).check()
  await expect(message).toHaveValue(/00073-AX-9281/)
  const sibling = await context.newPage()
  await sibling.goto('/#edit/' + washer.id)
  await sibling.getByLabel('Serial number').fill('NEW-SERIAL')
  await sibling.getByRole('button', { name: 'Save item' }).click()
  await expect(sibling.getByText('NEW-SERIAL')).toBeVisible()
  await page.bringToFront()
  await expect(page.getByText('NEW-SERIAL', { exact: true })).toBeVisible()
  await expect(message).toHaveValue(/00073-AX-9281/)
  await dialog.getByRole('button', { name: 'Copy message' }).click()
  await expect(dialog.getByRole('status')).toContainText('Could not copy automatically')
  await expect(message).toBeFocused()
  expect(await message.evaluate((el: HTMLTextAreaElement) => el.selectionStart === 0 && el.selectionEnd === el.value.length)).toBe(true)
  await dialog.getByRole('button', { name: 'Close' }).click()
  await trigger.click()
  await expect(dialog.getByRole('checkbox', { name: /NEW-SERIAL/ })).not.toBeChecked()
  await expect(message).not.toHaveValue(/00073-AX|NEW-SERIAL/)
})

test('keyboard add, edit, repair and comparison survive a real reload', async ({ page }) => {
  await page.goto('/')
  const heading = (name: string) => page.getByRole('heading', { name, exact: true })
  const link = (name: string) => page.getByRole('link', { name, exact: true })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await expect(heading('Your first repair passport')).toBeVisible()
  await tabTo(page, link('Skip to content'))
  await expect(link('Skip to content')).toBeInViewport()
  await expect(link('Skip to content')).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('main')).toBeFocused()
  await activate(page, link('Add item'))
  await expect(heading('Add item')).toBeFocused()
  await activate(page, button('Save item'))
  await expect(page.getByLabel('Item name (required)')).toBeFocused()
  await page.keyboard.type('Sample washer')
  await activate(page, button('Save item'))
  await expect(heading('Sample washer')).toBeFocused()
  await expect(page.getByRole('status').filter({ hasText: 'Item saved.' })).toBeVisible()
  await expect(page.getByText('Unknown', { exact: true })).toBeVisible()
  await expect(page.getByText('Log a fault or service call.', { exact: false })).toBeVisible()
  await activate(page, link('Edit item'))
  await typeAt(page, 'Model number', '007-W')
  await typeAt(page, 'Serial number', '0007-A/02')
  await typeAt(page, 'Support phone', washer.phone)
  await activate(page, page.getByText('More details', { exact: true }))
  await typeAt(page, 'Applies to 1', 'Motor only')
  await typeAt(page, 'Warranty term 1', '10 years')
  await activate(page, button('Save item'))
  await expect(heading('Sample washer')).toBeFocused()
  await page.reload()
  await expect(page.getByText('007-W')).toBeVisible()
  await expect(page.getByText('0007-A/02')).toBeVisible()
  await tabTo(page, link(washer.phone))
  await expect(link(washer.phone)).toHaveAttribute('href', /^tel:/)
  await expect(page.getByRole('listitem').filter({ hasText: 'Motor only' })).toContainText('10 years')
  await activate(page, button('Log repair'))
  await expect(page.getByLabel('Issue or event (required)')).toBeFocused()
  await page.keyboard.type('Loose handle')
  await activate(page, button('Save repair'))
  await expect(button('Log repair')).toBeFocused()
  await activate(page, button('Edit repair: Loose handle'))
  await typeAt(page, 'Outcome', 'Handle secured')
  await activate(page, button('Save repair'))
  await expect(button('Edit repair: Loose handle')).toBeFocused()
  await expect(page.getByRole('status').filter({ hasText: 'Repair saved.' })).toBeVisible()
  await activate(page, link('Compare repair and replacement'))
  await expect(heading('Repair versus replace')).toBeFocused()
  await typeAt(page, 'Repair quote', '80')
  await typeAt(page, 'Replacement price', '300')
  await expect(page.locator('[aria-live=polite]')).toContainText(/lower estimated upfront cost by INR\s220.00/)
  await activate(page, link('← Sample washer'))
  await expect(page.getByText('Handle secured')).toBeVisible()
})

test('restore rechecks an equal-sized preview after a queued sibling edit and allows fresh review', async ({ page, context }) => {
  await seed(page, 'backup')
  const incoming = { ...sample, repairs: [{ ...sample.repairs[0], outcome: 'Seal replaced' }] }
  const choose = page.getByLabel('Choose backup file')
  const replace = page.getByRole('button', { name: 'Replace household' })
  const select = () => choose.setInputFiles({
    name: 'previous.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(incoming)),
  })
  await select()
  await expect(page.getByRole('row', { name: 'Unchanged 1 0' })).toBeVisible()
  await expect(page.getByRole('row', { name: 'Changed 0 1' })).toBeVisible()

  const sibling = await context.newPage()
  await sibling.goto('/#edit/' + washer.id)
  await sibling.getByLabel('Serial number').fill('NEW-SERIAL')
  await holdHouseholdLock(page)
  await sibling.getByRole('button', { name: 'Save item' }).click()
  await expect.poll(() => page.evaluate(async () => (await navigator.locks.query()).pending?.length)).toBe(1)
  await replace.click()
  await expect(replace).toBeDisabled()
  await releaseHouseholdLock(page)
  await expect(page.getByRole('alert')).toContainText('Household changed since preview')
  await expect(choose).toBeFocused()
  await expect(replace).toHaveCount(0)
  await expect(page.getByRole('table')).toHaveCount(0)
  await expect(sibling.getByText('NEW-SERIAL')).toBeVisible()

  await select()
  await expect(page.getByRole('row', { name: 'Changed 1 1' })).toBeVisible()
  await activate(page, replace)
  await expect(page.getByText('Household backup restored.')).toBeVisible()
  await page.reload()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))).toEqual(incoming)
})

test('cancel and confirm deletion by empty backup, then reload and open the old item link', async ({ page }) => {
  await seed(page, 'backup')
  const choose = page.getByLabel('Choose backup file')
  async function preview() {
    await expect(page.getByRole('heading', { name: 'Household backup' })).toBeFocused()
    const chooser = page.waitForEvent('filechooser', { timeout: 8000 })
    await tabTo(page, choose)
    await page.keyboard.press('Space')
    await (await chooser).setFiles({
      name: 'empty.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(emptyCollection())),
    })
    await expect(page.getByText('1 item, 1 repair')).toBeVisible()
    await expect(page.getByText('0 items, 0 repairs')).toBeVisible()
    await expect(page.getByRole('row', { name: 'Removed 1 1' })).toBeVisible()
    await expect(page.getByText('This backup will empty the household.')).toBeVisible()
  }
  await preview()
  await activate(page, page.getByRole('link', { name: 'Cancel' }))
  await expect(page.getByRole('link', { name: washer.name })).toBeVisible()
  await activate(page, page.getByRole('link', { name: 'Household backup' }))
  await preview()
  await activate(page, page.getByRole('button', { name: 'Replace household' }))
  await expect(page.getByRole('status').filter({ hasText: 'Household backup restored.' })).toBeVisible()
  await page.reload()
  await expect(page.getByText('Your first repair passport')).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))).toEqual(emptyCollection())
  await page.goto('/#item/' + washer.id)
  await expect(page.getByRole('heading', { name: 'Page unavailable' })).toBeFocused()
  await activate(page, page.getByRole('link', { name: 'Return to dashboard' }))
  await expect(page.getByRole('heading', { name: 'Household items' })).toBeFocused()
})

test('all manual item fields can be added, reopened and changed with component terms kept separate', async ({ page }) => {
  await page.goto('/#add')
  const first = {
    name: 'Sample washer', model: '007-W', serial: '0007-A', purchaseDate: '2026-02-01', channel: 'Online',
    seller: 'Sample shop', warrantyEnd: '2028-02-29', phone: washer.phone, brand: 'Sample brand',
    part: '001-P', coverage: 'See component terms', email: 'support@example.invalid',
    website: 'https://example.invalid', serviceUrl: washer.serviceUrl, note: 'Label on back',
  }
  const second = {
    name: 'Sample dryer', model: '008-D', serial: '0008-D/01', purchaseDate: '2026-03-01', channel: 'In store',
    seller: 'Sample outlet', warrantyEnd: '', phone: '+1 202 555 0101', brand: 'Example brand',
    part: '002-D', coverage: 'Updated coverage', email: 'service@example.invalid',
    website: 'https://example.invalid/help', serviceUrl: 'https://example.invalid/contact', note: 'Label inside door',
  }
  const row = (scope: string, term: string) => ({ scope, term })
  const initialRows = [row('Motor only', '10 years'), row('All other parts', '1 year')]
  for (const fields of [first, second]) {
    await page.getByText('More details', { exact: true }).click()
    for (const [name, value] of Object.entries(fields)) {
      const field = page.locator('form [name="' + name + '"]')
      if (fields === second) await expect(field).toHaveValue(first[name as keyof typeof first])
      if (name === 'channel') await field.selectOption(value)
      else await field.fill(value)
    }
    if (fields === first) {
      await page.getByRole('button', { name: 'Add warranty row' }).click()
      for (const [index, warranty] of initialRows.entries()) {
        await page.getByLabel('Applies to ' + (index + 1)).fill(warranty.scope)
        await page.getByLabel('Warranty term ' + (index + 1)).fill(warranty.term)
      }
    } else {
      await page.getByLabel('Applies to 1').fill('Drive motor')
    }
    await page.getByRole('button', { name: 'Save item' }).click()
    await expect(page.getByRole('heading', { name: fields.name })).toBeVisible()
    await page.reload()
    const expectedRows = fields === first ? initialRows : [row('Drive motor', '10 years'), initialRows[1]]
    const records = await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!).items)
    expect(records).toHaveLength(1)
    expect(records[0]).toMatchObject({ ...fields, warranties: expectedRows })
    await expect(page.getByText(fields.serial, { exact: true })).toBeVisible()
    for (const contact of [fields.phone, fields.email, fields.website, fields.serviceUrl]) {
      await expect(page.getByRole('link', { name: contact, exact: true })).toBeVisible()
    }
    await expect(page.getByRole('listitem').filter({ hasText: 'All other parts' })).toContainText('1 year')
    if (fields === first) await page.getByRole('link', { name: 'Edit item' }).click()
  }
  await expect(page.getByText('Unknown', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: '← Dashboard' }).click()
  await expect(page.getByText('Items with a warranty end date of today or later will appear here.')).toBeVisible()
})

test('version 2 stays untouched until saving a serial and the new backup restores it', async ({ page, context }) => {
  const previous = JSON.stringify({ ...sample, version: 2, items: [{ ...washer, serial: undefined }] })
  await page.goto('/')
  await page.evaluate(raw => localStorage.setItem('mendmap.collection', raw), previous)
  await page.goto('/#edit/' + washer.id)
  await page.reload()
  await expect(page.getByText(/Your next save upgrades/)).toBeVisible()
  await expect(page.getByLabel('Serial number')).toHaveValue('')
  expect(await page.evaluate(() => localStorage.getItem('mendmap.collection'))).toBe(previous)
  const sibling = await context.newPage()
  await sibling.goto('/#item/' + washer.id)
  await expect(sibling.getByText('Serial number')).toBeVisible()
  await page.bringToFront()
  await page.getByLabel('Serial number').fill(washer.serial)
  await page.getByRole('button', { name: 'Save item' }).click()
  await expect(sibling.getByText(washer.serial)).toBeVisible()
  await expect(sibling.getByText(/Your next save upgrades/)).toHaveCount(0)
  await expect(page).toHaveTitle('Item details · MendMap')
  await page.getByRole('link', { name: '← Dashboard' }).click()
  await page.getByRole('link', { name: 'Household backup' }).click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download JSON backup' }).click()
  const chunks: Buffer[] = []
  for await (const chunk of await (await download).createReadStream()) chunks.push(chunk)
  const buffer = Buffer.concat(chunks)
  expect(JSON.parse(buffer.toString())).toEqual(sample)
  const choose = page.getByLabel('Choose backup file')
  const replace = page.getByRole('button', { name: 'Replace household' })
  await choose.setInputFiles({ name: 'previous.json', mimeType: 'application/json', buffer: Buffer.from(previous) })
  await expect(replace).toBeVisible()
  await expect(sibling.getByText(washer.serial)).toBeVisible()
  await replace.click()
  await expect(sibling.getByText(washer.serial)).toHaveCount(0)
  await page.getByRole('link', { name: 'Household backup' }).click()
  await choose.setInputFiles({ name: 'current.json', mimeType: 'application/json', buffer })
  await replace.click()
  await expect(sibling.getByText(washer.serial)).toBeVisible()
  await page.reload()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))).toEqual(sample)
})

test('keyboard search separates same-name records and archived matches at 320 px', async ({ page }) => {
  const records = { ...sample, items: [washer,
    { ...washer, id: 'second', serial: '00074-B' },
    { ...washer, id: 'retired', serial: '00075-C', archived: true },
  ] }
  await page.goto('/')
  await page.evaluate(data => localStorage.setItem('mendmap.collection', JSON.stringify(data)), records)
  await page.reload()
  const collection = page.getByRole('region', { name: /Your collection/ })
  const search = collection.getByRole('searchbox', { name: 'Search items' })
  const links = collection.getByRole('link', { name: washer.name })
  await tabTo(page, search)
  await page.keyboard.type('0007')
  await expect(collection.getByRole('status')).toHaveText('2 active · 1 archived')
  await expect(links).toHaveCount(3)
  await expect(links.first()).toHaveAccessibleDescription(/Serial 00073-AX-9281/)
  await expect(links.nth(1)).toHaveAccessibleDescription(/Serial 00074-B/)
  await expect(collection.locator('details').getByRole('link')).toHaveAttribute('href', '#item/retired')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations).toEqual([])
  await page.keyboard.type('9')
  await expect(collection.getByRole('status')).toContainText('No matching items')
  await expect(links).toHaveCount(0)
  await activate(page, collection.getByRole('button', { name: 'Clear search' }))
  await expect(search).toBeFocused()
  await expect(search).toHaveValue('')
  await expect(collection.locator('details')).not.toHaveAttribute('open')
  await page.keyboard.type('00075-c')
  await expect(collection.getByRole('status')).toHaveText('0 active · 1 archived')
  await expect(page).toHaveURL(/\/$/)
  await expect(page).toHaveTitle('Household items · MendMap')
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))).toEqual(records)
  await activate(page, links)
  await expect(page.getByText('Archived item', { exact: true })).toBeVisible()
  await expect(page.getByText('00075-C')).toBeVisible()
  await page.getByRole('link', { name: '← Dashboard' }).click()
  await expect(search).toHaveValue('')
})

test('search handles 2,000 items and refreshes a filtered list after a sibling change', async ({ page, context }) => {
  await page.goto('/')
  await page.evaluate(({ data, item }) => {
    const items = Array.from({ length: 2000 }, (_, i) => ({
      ...item, id: 'item-' + i, serial: 'SN-' + String(i).padStart(5, '0'),
    }))
    localStorage.setItem('mendmap.collection', JSON.stringify({ ...data, items }))
  }, { data: emptyCollection(), item: washer })
  await page.reload()
  const search = page.getByRole('searchbox')
  const links = page.locator('.collection .records a')
  await expect(links).toHaveCount(2000)
  const start = Date.now()
  await search.fill('sn-01999')
  await expect(links).toHaveCount(1)
  await expect(links).toHaveAttribute('href', '#item/item-1999')
  console.log('2,000 items, fill to verified match:', Date.now() - start, 'ms')
  const sibling = await context.newPage()
  await sibling.goto('/#edit/item-1999')
  await sibling.getByLabel('Serial number').fill('SN-CHANGED')
  await sibling.getByRole('button', { name: 'Save item' }).click()
  await expect(page.getByText(/No matching items/)).toBeVisible()
  await expect(search).toHaveValue('sn-01999')
  await page.bringToFront()
  await page.getByRole('button', { name: 'Clear search' }).click()
  await expect(links).toHaveCount(2000)
})

test('saved visits follow rescheduling, archive, return and clearing across tabs', async ({ page, context }) => {
  await page.clock.setFixedTime(new Date('2028-03-01T10:00:00+05:30'))
  const dryer = { ...washer, id: 'sample-dryer', name: 'Sample dryer' }
  const repair = sample.repairs[0]
  await page.goto('/')
  await page.evaluate(data => localStorage.setItem('mendmap.collection', JSON.stringify(data)), {
    ...sample, items: [washer, dryer], repairs: [
      { ...repair, serviceDate: '2028-03-03' },
      { ...repair, id: 'dryer-fault', itemId: dryer.id, issue: 'Loose handle', serviceDate: '2028-03-02' },
    ],
  })
  await page.reload()
  const visits = page.getByRole('region', { name: 'Upcoming repairs' })
  const links = visits.getByRole('link')
  await expect(links).toHaveText([dryer.name, washer.name])
  await expect(visits.getByRole('listitem').first()).toContainText('Tomorrow')
  await expect(visits.getByRole('listitem').last()).toContainText('In 2 days')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const audit = await new AxeBuilder({ page }).include('[aria-labelledby="upcoming-repairs"]')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations).toEqual([])
  const sibling = await context.newPage()
  await sibling.goto('/')
  const otherLinks = sibling.getByRole('region', { name: 'Upcoming repairs' }).getByRole('link')
  await expect(otherLinks).toHaveText([dryer.name, washer.name])
  await page.bringToFront()

  async function changeVisit(day: string) {
    await activate(page, visits.getByRole('link', { name: washer.name }))
    await expect(page.getByRole('heading', { name: washer.name })).toBeFocused()
    await page.getByRole('button', { name: 'Edit repair: Sample fault' }).click()
    await page.getByLabel('Service date').fill(day)
    await page.getByRole('button', { name: 'Save repair' }).click()
    await expect(page.getByText('Repair saved.')).toBeVisible()
    await page.getByRole('link', { name: '← Dashboard' }).click()
  }
  await changeVisit('2028-03-01')
  await expect(links).toHaveText([washer.name, dryer.name])
  await expect(visits.getByRole('listitem').first()).toContainText('Today')
  await expect(otherLinks).toHaveText([washer.name, dryer.name])
  await links.first().click()
  await page.getByRole('button', { name: 'Archive item' }).click()
  await expect(links).toHaveText([dryer.name])
  await page.getByText('Archived items (1)').click()
  await page.getByRole('link', { name: washer.name }).click()
  await page.getByRole('button', { name: 'Return to collection' }).click()
  await expect(links).toHaveText([washer.name, dryer.name])
  await changeVisit('')
  await expect(otherLinks).toHaveText([dryer.name])
  await page.reload()
  await expect(links).toHaveText([dryer.name])
  await expect(visits.getByText('Loose handle')).toBeVisible()
})

test('repair status follows an existing repair across edits, tabs and reload', async ({ page, context }) => {
  await page.goto('/')
  const old = JSON.stringify({ ...sample, version: 3 })
  await page.evaluate(raw => localStorage.setItem('mendmap.collection', raw), old)
  await page.goto('/#item/' + washer.id)
  await page.reload()
  const sibling = await context.newPage()
  await sibling.goto('/')
  const attention = sibling.getByRole('region', { name: 'Needs attention' })
  const visits = sibling.getByRole('region', { name: 'Upcoming repairs' })
  await page.bringToFront()
  const edit = page.getByRole('button', { name: 'Edit repair: Sample fault' })
  const save = page.getByRole('button', { name: 'Save repair' })
  const status = page.getByLabel('Repair status')
  const date = page.getByLabel('Service date')
  await edit.click()
  await expect(status).toHaveValue('')
  await status.selectOption('Scheduled')
  await save.press('Enter')
  await expect(date).toBeFocused()
  await expect(date).toHaveAccessibleDescription(/Enter a service date/)
  expect(await page.evaluate(() => localStorage.getItem('mendmap.collection'))).toBe(old)
  await date.fill('2026-12-01')
  await save.click()
  await expect(edit).toBeFocused()
  await expect(attention).toContainText('Visit date passed')
  await expect(attention).toContainText('Sample fault')
  expect(await sibling.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const audit = await new AxeBuilder({ page: sibling }).include('.attention')
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations).toEqual([])
  await page.reload()
  await edit.click()
  await expect(status).toHaveValue('Scheduled')
  await date.fill('2099-01-01')
  await save.click()
  await expect(visits).toContainText('Sample fault')
  await expect(attention).toHaveCount(0)
  for (const choice of ['Completed', 'Open', 'Cancelled', '']) {
    await edit.click()
    await status.selectOption(choice)
    await save.click()
    await expect(page.getByText('Repair saved.')).toBeVisible()
    if (choice) await expect(page.getByText(choice, { exact: true })).toBeVisible()
    if (choice === 'Open') await expect(attention).toContainText('Open')
    else await expect(attention).toHaveCount(0)
    await expect(visits.getByRole('link')).toHaveCount(choice ? 0 : 1)
  }
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))
  expect(saved).toEqual({ ...sample, repairs: [{ ...sample.repairs[0], serviceDate: '2099-01-01' }] })
})

test('uses local leap-day midnight even while UTC is still February 29', async ({ page }) => {
  await page.clock.install({ time: new Date('2028-02-29T23:59:55+05:30') })
  await page.clock.pauseAt(new Date('2028-02-29T23:59:59+05:30'))
  await page.goto('/')
  await page.evaluate(data => localStorage.setItem('mendmap.collection', JSON.stringify(data)), {
    ...sample, items: [{ ...washer, warrantyEnd: '2028-02-29' }],
    repairs: [{ ...sample.repairs[0], serviceDate: '2028-02-29' }],
  })
  await page.reload()
  const visits = page.getByRole('region', { name: 'Upcoming repairs' })
  await expect(visits.getByText(/^Today ·/)).toBeVisible()
  await expect(page.getByText('Within recorded period')).toBeVisible()
  await expect(page.getByRole('link', { name: washer.name })).toHaveCount(3)
  await page.clock.runFor(1100)
  await expect(visits).toContainText('Set a repair’s service date')
  await expect(page.getByText('Recorded period elapsed')).toBeVisible()
  await expect(page.getByRole('link', { name: washer.name })).toHaveCount(1)
})

test('storage recovery retries blocked access on the original route without touching the household', async ({ page }) => {
  await seed(page, 'item/' + washer.id)
  await page.addInitScript(() => {
    const original = Object.getOwnPropertyDescriptor(window, 'localStorage')!
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() { throw new DOMException('Private fixture error', 'SecurityError') },
    })
    window.addEventListener('restore-test-access', () => Object.defineProperty(window, 'localStorage', original), { once: true })
  })
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Browser storage unavailable' })).toBeFocused()
  await expect(page.getByRole('alert')).toContainText('site data permissions')
  await expect(page.locator('body')).not.toContainText('Private fixture error')
  await expect(page.getByText('Do not clear MendMap site data.')).toBeVisible()
  const retry = page.getByRole('button', { name: 'Retry' })
  await activate(page, retry)
  await expect(retry).toBeFocused()
  await expect(page.getByRole('status').filter({ hasText: 'Still unable' })).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('restore-test-access')))
  await retry.press('Enter')
  await expect(page.getByRole('heading', { name: washer.name })).toBeFocused()
  await expect(page.getByRole('heading', { name: 'Sample fault' })).toBeVisible()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))).toEqual(sample)
})

test('storage recovery explains a separate restore and leaves unreadable records intact across tabs', async ({ page, context, browser }) => {
  await seed(page, 'backup')
  const source = await context.newPage()
  await source.goto('/')
  const damaged = 'PRIVATE SAMPLE incomplete JSON'
  await source.evaluate(raw => localStorage.setItem('mendmap.collection', raw), damaged)
  const heading = page.getByRole('heading', { name: 'Saved records unavailable' })
  await expect(heading).toBeFocused()
  await page.reload()
  await expect(heading).toBeFocused()
  await expect(page).toHaveTitle('Saved records unavailable · MendMap')
  await expect(page.locator('body')).not.toContainText('PRIVATE SAMPLE')
  await expect(page.getByLabel('Choose backup file')).toHaveCount(0)
  await page.getByRole('button', { name: 'Retry' }).press('Enter')
  await expect(page.getByRole('status').filter({ hasText: 'Still unable' })).toBeVisible()
  const steps = page.getByText('Recover from a JSON backup', { exact: true })
  await activate(page, steps)
  await expect(page.getByText(/separate browser profile/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Replace household' })).toHaveCount(0)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(rule => rule.id)).toEqual([])

  const destination = await browser.newContext()
  try {
    const fresh = await destination.newPage()
    await fresh.goto(new URL('/', page.url()).href)
    await fresh.getByRole('link', { name: 'Household backup' }).click()
    await fresh.getByLabel('Choose backup file').setInputFiles({
      name: 'sample.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(sample)),
    })
    await expect(fresh.getByText('0 items, 0 repairs')).toBeVisible()
    await expect(fresh.getByText('1 item, 1 repair')).toBeVisible()
    expect(await fresh.evaluate(() => localStorage.length)).toBe(0)
    await fresh.getByRole('button', { name: 'Replace household' }).click()
    await expect(fresh.getByRole('link', { name: washer.name })).toBeVisible()
    await fresh.reload()
    expect(await fresh.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))).toEqual(sample)
  } finally {
    await destination.close()
  }
  expect(await page.evaluate(() => localStorage.getItem('mendmap.collection'))).toBe(damaged)
  await source.evaluate(data => localStorage.setItem('mendmap.collection', JSON.stringify(data)), sample)
  await expect(page.getByRole('heading', { name: 'Household backup' })).toBeFocused()
})

test('clearing origin storage removes items and repairs from an open sibling tab and after reload', async ({ page, context }) => {
  await seed(page, 'item/' + washer.id)
  const sibling = await context.newPage()
  await sibling.goto('/#item/' + washer.id)
  await expect(sibling.getByRole('heading', { name: 'Sample fault' })).toBeVisible()
  await page.evaluate(() => localStorage.clear())
  await expect(sibling.getByRole('heading', { name: 'Page unavailable' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Page unavailable' })).toBeVisible()
  await page.getByRole('link', { name: 'Return to dashboard' }).click()
  await expect(page.getByText('Your first repair passport')).toBeVisible()
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
})

for (const view of ['empty', 'collection', 'add', 'edit', 'detail', 'repair', 'calculator', 'restore']) {
  test(view + ' has accessible controls, contrast, reduced motion and 320px reflow', async ({ page }) => {
    const routes: Record<string, string> = {
      collection: 'home', add: 'add', edit: 'edit/' + washer.id, detail: 'item/' + washer.id,
      repair: 'item/' + washer.id, calculator: 'compare/' + washer.id, restore: 'backup',
    }
    if (view === 'empty') await page.goto('/')
    else await seed(page, routes[view])
    if (view === 'add' || view === 'edit') {
      await page.getByText('More details', { exact: true }).click()
      await page.getByRole('button', { name: 'Add warranty row' }).click()
      await expect(page.getByLabel('Warranty term 2')).toBeVisible()
    }
    if (view === 'repair') await page.getByRole('button', { name: 'Log repair' }).click()
    if (view === 'calculator') {
      await page.getByLabel('Repair quote').fill('1.001')
      await expect(page.getByLabel(/Repair quote/)).toHaveAccessibleDescription(/nonnegative amount/)
    }
    if (view === 'restore') {
      await page.getByLabel('Choose backup file').setInputFiles({
        name: 'sample.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(sample)),
      })
      await expect(page.getByRole('button', { name: 'Replace household' })).toBeVisible()
    }
    await expect(page.locator('h1')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true)
    const motion = await page.locator('body *').evaluateAll(nodes => nodes.filter(node => {
      const style = getComputedStyle(node)
      return style.animationName !== 'none' || style.transitionDuration.split(',').some(t => parseFloat(t) > 0)
        || style.scrollBehavior === 'smooth'
    }).map(node => node.tagName))
    expect(motion).toEqual([])
    const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    const findings = audit.violations.map(rule => ({ id: rule.id, targets: rule.nodes.map(n => n.target) }))
    console.log(view, 'axe incomplete:', JSON.stringify(audit.incomplete.map(rule => ({
      id: rule.id, targets: rule.nodes.map(n => n.target),
    }))))
    expect(findings).toEqual([])
  })
}

test('the warranty limit identifies the first excess filled row and saves after correction', async ({ page }) => {
  const warranties = Array.from({ length: 100 }, (_, i) => ({ scope: 'Part ' + (i + 1), term: '1 year' }))
  const household = { ...sample, items: [{ ...washer, warranties }] }
  await seed(page, 'edit/' + washer.id, household)
  const more = page.getByText('More details', { exact: true })
  await more.click()
  const add = page.getByRole('button', { name: 'Add warranty row' })
  await add.click()
  await add.click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  const term = page.getByLabel('Warranty term 102', { exact: true })
  await term.fill('Two years')
  await expect(term).toHaveAccessibleDescription(/row 102.*100 filled rows/)
  await more.click()
  const save = page.getByRole('button', { name: 'Save item' })
  await save.press('Enter')
  await expect(term).toBeFocused()
  await expect(term).toHaveValue('Two years')
  await expect(page.locator('[aria-invalid="true"]')).toHaveCount(1)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))).toEqual(household)
  await page.getByRole('button', { name: 'Remove warranty row 1', exact: true }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  await save.click()
  await expect(page.getByRole('heading', { name: washer.name })).toBeFocused()
  await page.reload()
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))
  expect(saved.items[0].warranties).toEqual([...warranties.slice(1), { scope: '', term: 'Two years' }])
  expect(saved.repairs).toEqual(sample.repairs)
})

for (const form of ['item', 'repair']) {
  test(form + ' length limit preserves pasted notes and accepts the exact boundary', async ({ page }) => {
    const item = form === 'item'
    await seed(page, (item ? 'edit/' : 'item/') + washer.id)
    const more = page.getByText('More details', { exact: true })
    if (item) await more.click()
    else await page.getByRole('button', { name: 'Edit repair: Sample fault' }).click()
    const other = page.getByLabel(item ? 'Part number' : 'Ticket reference', { exact: true })
    await other.fill('007-B')
    const field = page.getByLabel(item ? 'Coverage notes' : 'Outcome', { exact: true })
    const limit = 'x'.repeat(8192)
    await field.fill(limit + 'y')
    await expect(field).toHaveAccessibleDescription(/8,192/)
    await expect(field).toBeFocused()
    if (item) await more.click()
    const save = page.getByRole('button', { name: item ? 'Save item' : 'Save repair' })
    await holdHouseholdLock(page)
    await save.press('Enter')
    await expect(field).toBeFocused()
    await expect(field).toHaveValue(limit + 'y')
    await expect(save).toBeEnabled()
    expect(await page.evaluate(async () => (await navigator.locks.query()).pending?.length)).toBe(0)
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))).toEqual(sample)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
    const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect(audit.violations.map(rule => rule.id)).toEqual([])
    await releaseHouseholdLock(page)
    await field.fill(limit)
    await expect(page.getByRole('alert')).toHaveCount(0)
    await expect(other).toHaveValue('007-B')
    await save.click()
    await expect(page.getByText(item ? 'Item saved.' : 'Repair saved.', { exact: true })).toBeVisible()
    await page.reload()
    const data = await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))
    if (item) expect(data.items[0]).toEqual({ ...washer, coverage: limit, part: '007-B' })
    else expect(data.repairs[0]).toEqual({ ...sample.repairs[0], outcome: limit, ticket: '007-B' })
  })

  test(form + ' identifies and focuses the field after custom validation fails', async ({ page }) => {
    await seed(page, (form === 'item' ? 'edit/' : 'item/') + washer.id)
    if (form === 'item') await page.getByText('More details', { exact: true }).click()
    else await page.getByRole('button', { name: 'Edit repair: Sample fault' }).click()
    const field = page.getByLabel(form === 'item' ? 'Support website' : 'Actual cost', { exact: true })
    await field.fill(form === 'item' ? 'ftp://example.invalid' : '-1')
    await activate(page, page.getByRole('button', { name: form === 'item' ? 'Save item' : 'Save repair' }))
    const alert = page.getByRole('alert')
    await expect(alert).toContainText(form === 'item' ? 'http://' : 'nonnegative')
    await expect(field).toHaveValue(form === 'item' ? 'ftp://example.invalid' : '-1')
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!))).toEqual(sample)
    await expect.soft(field).toBeFocused({ timeout: 700 })
    await expect.soft(field).toHaveAccessibleDescription(await alert.innerText(), { timeout: 700 })
  })
}

for (const route of ['add', 'edit/' + washer.id]) {
  test('receipt and warranty import is available on ' + route, async ({ page }) => {
    await seed(page, route)
    await page.getByText('More details', { exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Enter details manually' })).toBeVisible()
    for (const document of ['receipt', 'warranty']) {
      const name = new RegExp('upload ' + document, 'i')
      const upload = page.getByRole('button', { name }).or(page.getByLabel(name)).or(page.getByRole('link', { name }))
      await expect.soft(upload.first()).toBeVisible({ timeout: 700 })
    }
  })
}
