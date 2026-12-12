import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { emptyCollection } from '../../src/collection'
import { emptyFields } from '../../src/items'
import { repairFields } from '../../src/repairs'

const washer = {
  ...emptyFields, id: 'sample-washer', name: 'Sample washer', model: '007-W',
  phone: '+1 202 555 0100', serviceUrl: 'https://example.invalid/' + 's'.repeat(96),
  archived: false, warranties: [{ scope: 'Motor only', term: '10 years' }],
}
const sample = {
  ...emptyCollection(), items: [washer], repairs: [{
    ...repairFields, id: 'sample-repair', itemId: washer.id, issue: 'Sample fault', eventDate: '2026-11-30',
  }],
}

async function seed(page: Page, route: string) {
  await page.goto('/')
  await page.evaluate(data => localStorage.setItem('mendmap.collection', JSON.stringify(data)), sample)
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
  await typeAt(page, 'Support phone', washer.phone)
  await activate(page, page.getByText('More details', { exact: true }))
  await typeAt(page, 'Applies to 1', 'Motor only')
  await typeAt(page, 'Warranty term 1', '10 years')
  await activate(page, button('Save item'))
  await expect(heading('Sample washer')).toBeFocused()
  await page.reload()
  await expect(page.getByText('007-W')).toBeVisible()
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
    name: 'Sample washer', model: '007-W', purchaseDate: '2026-02-01', channel: 'Online',
    seller: 'Sample shop', warrantyEnd: '2028-02-29', phone: washer.phone, brand: 'Sample brand',
    part: '001-P', coverage: 'See component terms', email: 'support@example.invalid',
    website: 'https://example.invalid', serviceUrl: washer.serviceUrl, note: 'Label on back',
  }
  const second = {
    name: 'Sample dryer', model: '008-D', purchaseDate: '2026-03-01', channel: 'In store',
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

test('uses local leap-day midnight even while UTC is still February 29', async ({ page }) => {
  await page.clock.install({ time: new Date('2028-02-29T23:59:55+05:30') })
  await page.clock.pauseAt(new Date('2028-02-29T23:59:59+05:30'))
  await page.goto('/')
  await page.evaluate(data => localStorage.setItem('mendmap.collection', JSON.stringify(data)), {
    ...sample, items: [{ ...washer, warrantyEnd: '2028-02-29' }],
  })
  await page.reload()
  await expect(page.getByText('Within recorded period')).toBeVisible()
  await expect(page.getByRole('link', { name: washer.name })).toHaveCount(2)
  await page.clock.runFor(1100)
  await expect(page.getByText('Recorded period elapsed')).toBeVisible()
  await expect(page.getByRole('link', { name: washer.name })).toHaveCount(1)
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

for (const form of ['item', 'repair']) {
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
