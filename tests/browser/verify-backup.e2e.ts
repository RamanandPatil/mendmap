import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { emptyCollection, serializeRecord } from '../../src/collection'
import { emptyFields } from '../../src/items'
import { repairFields } from '../../src/repairs'

const sample = {
  ...emptyCollection(),
  items: [{ ...emptyFields, name: 'Sample mixer', id: 'mixer', serial: '002', archived: false, warranties: [] }],
  repairs: [{ ...repairFields, id: 'repair', itemId: 'mixer', eventDate: '2026-09-15', issue: 'Worn gear' }],
}

function file(data: unknown) {
  return { name: 'fictional.json', mimeType: 'application/json', buffer: Buffer.from(serializeRecord(data)) }
}

async function setup(page: Page) {
  await page.goto('/#backup')
  await page.evaluate(raw => localStorage.setItem('mendmap.collection', raw), serializeRecord(sample))
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Household backup' })).toBeFocused()
}

test('verification checks an exported file, detects equal-sized differences and never writes history or household data', async ({ page }) => {
  await setup(page)
  await page.getByRole('button', { name: 'Turn on history' }).click()
  await expect(page.getByText('No snapshots yet.')).toBeVisible()
  const before = await page.evaluate(() => ({ ...localStorage }))
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download JSON backup' }).click()
  const exported = await download
  const trigger = page.getByRole('button', { name: 'Verify backup' })
  await trigger.press('Enter')
  const dialog = page.getByRole('dialog', { name: 'Verify backup' })
  const choose = dialog.getByLabel('Choose file to verify')
  await expect(choose).toBeFocused()
  const picker = page.waitForEvent('filechooser')
  await page.keyboard.press('Space')
  await (await picker).setFiles(await exported.path())
  await expect(dialog.getByRole('status')).toHaveText('Verified and up to date')
  await expect(dialog.getByText('All intact')).toBeVisible()
  await expect(dialog.getByText('MendMap 5 · Supported')).toBeVisible()
  await expect(dialog.getByRole('button', { name: 'Replace household' })).toHaveCount(0)
  await choose.setInputFiles(file({ ...sample, items: [{ ...sample.items[0], serial: '003' }] }))
  await expect(dialog.getByRole('status')).toHaveText('Valid but different')
  await expect(dialog.getByRole('row', { name: 'Different 1 0' })).toBeVisible()
  await expect(dialog.getByRole('row', { name: 'Identical 0 1' })).toBeVisible()
  await expect(dialog.getByText('Sample mixer')).toHaveCount(0)
  await dialog.getByRole('button', { name: 'View differences' }).press('Enter')
  await expect(dialog.getByText('002')).toHaveCount(0)
  await dialog.getByRole('button', { name: /Item · Different.*Sample mixer/ }).press('Enter')
  await expect(dialog.getByRole('row', { name: 'Serial number 002 003' })).toBeVisible()
  await expect(dialog.getByText('Item name')).toHaveCount(0)
  expect(await dialog.evaluate(element => element.scrollWidth <= element.clientWidth)).toBe(true)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  const audit = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(audit.violations.map(rule => rule.id)).toEqual([])
  await dialog.getByLabel('Show records').selectOption('unchanged')
  await expect(dialog.getByText('002')).toHaveCount(0)
  await expect(dialog.getByRole('button', { name: /Repair · Identical.*Worn gear/ })).toBeVisible()

  await choose.setInputFiles(file({ ...sample, items: [] }))
  await expect(dialog.getByRole('alert')).toContainText('Invalid backup. Repair references a missing item.')
  await expect(dialog.getByRole('table')).toHaveCount(0)
  await expect(choose).toBeFocused()
  await expect(choose).toHaveAccessibleDescription(/missing item/)
  await choose.setInputFiles(await exported.path())
  await expect(dialog.getByRole('status')).toHaveText('Verified and up to date')
  await expect(dialog.getByRole('alert')).toHaveCount(0)
  await page.keyboard.press('Escape')
  await expect(trigger).toBeFocused()
  await expect(page.getByText('No snapshots yet.')).toBeVisible()
  expect(await page.evaluate(() => ({ ...localStorage }))).toEqual(before)
  await page.reload()
  await expect(page.getByText('No snapshots yet.')).toBeVisible()
})

test('a sibling edit clears a previous match and verification never substitutes a restore file', async ({ page, context }) => {
  await setup(page)
  await page.getByLabel('Choose backup file').setInputFiles(file(emptyCollection()))
  await expect(page.getByText('This backup will empty the household.')).toBeVisible()
  await page.getByRole('button', { name: 'Verify backup' }).click()
  const dialog = page.getByRole('dialog')
  const choose = dialog.getByLabel('Choose file to verify')
  await choose.setInputFiles(file(sample))
  await expect(dialog.getByRole('status')).toHaveText('Verified and up to date')
  const sibling = await context.newPage()
  await sibling.goto('/#edit/mixer')
  await sibling.getByLabel('Serial number').fill('003')
  await sibling.getByRole('button', { name: 'Save item' }).click()
  await expect(dialog.getByRole('status', { name: 'Verification result' })).toContainText('Household changed')
  await expect(dialog.getByText('All intact')).toHaveCount(0)
  await choose.setInputFiles(file(sample))
  await expect(dialog.getByRole('status')).toHaveText('Valid but different')
  await dialog.getByRole('button', { name: 'View differences' }).click()
  await dialog.getByRole('button', { name: /Sample mixer/ }).click()
  await expect(dialog.getByRole('row', { name: 'Serial number 003 002' })).toBeVisible()
  await sibling.goto('/#edit/mixer')
  await sibling.getByLabel('Serial number').fill('004')
  await sibling.getByRole('button', { name: 'Save item' }).click()
  await expect(dialog.getByRole('status', { name: 'Verification result' })).toContainText('Household changed')
  await expect(dialog.getByText('003')).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Close' }).click()
  await expect(page.getByText('This backup will empty the household.')).toBeVisible()
  await page.getByRole('link', { name: 'Cancel' }).click()
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('mendmap.collection')!).items[0].serial)).toBe('004')
})

test('restore differences page through items and show linked repair losses without exposing other fields', async ({ page }) => {
  await setup(page)
  const incoming = {
    ...emptyCollection(),
    items: Array.from({ length: 11 }, (_, i) => ({
      ...sample.items[0], id: 'oven' + i, name: 'Oven ' + i, note: 'x'.repeat(8192), serial: '000' + i,
    })),
  }
  await page.getByLabel('Choose backup file').setInputFiles(file(incoming))
  await page.getByRole('button', { name: 'View differences' }).click()
  await expect(page.getByText('Showing 1–10 of 13')).toBeVisible()
  await page.getByRole('button', { name: 'Next', exact: true }).click()
  await page.getByRole('button', { name: /Item · Added.*Oven 10/ }).click()
  await expect(page.getByRole('row', { name: 'Serial number Absent 00010' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
  await page.getByLabel('Show records').selectOption('removed')
  await expect(page.getByText('Showing 1–2 of 2')).toBeVisible()
  await expect(page.getByRole('button', { name: /Item · Removed.*Sample mixer.*1 linked repair/ })).toBeVisible()
  await page.getByRole('button', { name: /Repair · Removed.*Worn gear/ }).click()
  await expect(page.getByRole('row', { name: 'Event date 2026-09-15 Absent' })).toBeVisible()
  await page.getByRole('link', { name: 'Cancel' }).click()
  expect(await page.evaluate(() => localStorage.getItem('mendmap.collection'))).toBe(serializeRecord(sample))
})

test('a linked repair ID conflict blocks item recovery and leaves the original household intact', async ({ page }) => {
  await setup(page)
  const incoming = { ...sample, items: [{ ...sample.items[0], id: 'second' }],
    repairs: [{ ...sample.repairs[0], itemId: 'second' }] }
  await page.getByLabel('Choose backup file').setInputFiles(file(incoming))
  await page.getByRole('button', { name: 'View differences' }).click()
  await page.getByRole('button', { name: /Item · Added.*Sample mixer/ }).click()
  await expect(page.getByRole('alert')).toContainText('already in use')
  await expect(page.getByRole('button', { name: 'Recover this item' })).toHaveCount(0)
  await page.getByRole('button', { name: /Repair · Changed.*Worn gear/ }).click()
  await expect(page.getByRole('button', { name: /Recover this/ })).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('mendmap.collection'))).toBe(serializeRecord(sample))
})

test('repair recovery stays out of verification and needs the original item ID even when names match', async ({ page }) => {
  await setup(page)
  const incoming = { ...sample, repairs: [{ ...sample.repairs[0], id: 'missing' }] }
  await page.getByRole('button', { name: 'Verify backup' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Choose file to verify').setInputFiles(file(incoming))
  await dialog.getByRole('button', { name: 'View differences' }).click()
  await dialog.getByRole('button', { name: /Repair · Only in file.*Worn gear/ }).click()
  await expect(dialog.getByRole('button', { name: 'Recover this repair' })).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Close' }).click()
  await page.getByLabel('Choose backup file').setInputFiles(file({
    ...incoming, items: [{ ...sample.items[0], id: 'second' }], repairs: [{ ...incoming.repairs[0], itemId: 'second' }],
  }))
  await page.getByRole('button', { name: 'View differences' }).click()
  await page.getByRole('button', { name: /Repair · Added.*Worn gear/ }).click()
  await expect(page.getByRole('alert')).toContainText('linked item is missing')
  await expect(page.getByRole('button', { name: 'Recover this repair' })).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('mendmap.collection'))).toBe(serializeRecord(sample))
})

test('verification and recovery in the demo use only the fictional household', async ({ page }) => {
  await setup(page)
  await page.getByRole('link', { name: /Dashboard/ }).click()
  await page.getByRole('button', { name: 'Explore fictional demo' }).click()
  await page.getByRole('link', { name: 'Household backup' }).click()
  await page.getByRole('button', { name: 'Verify backup' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText(/the fictional demo/)).toBeVisible()
  await dialog.getByLabel('Choose file to verify').setInputFiles(file(sample))
  await expect(dialog.getByRole('status')).toHaveText('Valid but different')
  await expect(dialog.getByRole('row', { name: 'Only in household 10 6' })).toBeVisible()
  await dialog.getByRole('button', { name: 'View differences' }).click()
  await dialog.getByRole('button', { name: /Item · Only in file.*Sample mixer/ }).click()
  await expect(dialog.getByRole('button', { name: 'Recover this item' })).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Close' }).click()
  await page.getByLabel('Choose backup file').setInputFiles(file(sample))
  await page.getByRole('button', { name: 'View differences' }).click()
  await page.getByRole('button', { name: /Item · Added.*Sample mixer/ }).click()
  await page.getByRole('button', { name: 'Recover this item' }).click()
  await page.getByRole('button', { name: 'Confirm recovery' }).click()
  await expect(page.getByText('Item recovered with all linked repairs.')).toBeVisible()
  await page.goto('/#backup')
  await page.getByLabel('Choose backup file').setInputFiles(file({ ...sample,
    repairs: [{ ...sample.repairs[0], id: 'extra', issue: 'Demo only' }],
  }))
  await page.getByRole('button', { name: 'View differences' }).click()
  await page.getByLabel('Show records').selectOption('added')
  await page.getByRole('button', { name: /Repair · Added.*Demo only/ }).click()
  await page.getByRole('button', { name: 'Recover this repair' }).click()
  await page.getByRole('button', { name: 'Confirm recovery' }).click()
  await expect(page.getByText('Repair recovered.')).toBeVisible()
  await page.getByRole('button', { name: 'Exit demo' }).click()
  expect(await page.evaluate(() => localStorage.getItem('mendmap.collection'))).toBe(serializeRecord(sample))
})

test('a delayed first read cannot replace a newer result, and blocked comparison can be retried', async ({ page }) => {
  await setup(page)
  await page.getByRole('button', { name: 'Verify backup' }).click()
  const dialog = page.getByRole('dialog')
  const choose = dialog.getByLabel('Choose file to verify')
  await page.evaluate(() => {
    const read = FileReader.prototype.readAsText
    FileReader.prototype.readAsText = function (blob, encoding) {
      FileReader.prototype.readAsText = read
      window.addEventListener('resume-test-read', () => {
        this.addEventListener('loadend', () => document.body.dataset.readFinished = 'yes')
        read.call(this, blob, encoding)
      }, { once: true })
    }
  })
  await choose.setInputFiles(file(sample))
  await expect(dialog.getByRole('status')).toHaveText('Checking backup…')
  await choose.setInputFiles(file(emptyCollection()))
  await expect(dialog.getByText('No repairs to check')).toBeVisible()
  await page.evaluate(() => window.dispatchEvent(new Event('resume-test-read')))
  await expect(page.locator('body')).toHaveAttribute('data-read-finished', 'yes')
  await expect(dialog.getByRole('status')).toHaveText('Valid but different')
  await page.evaluate(() => {
    const get = Storage.prototype.getItem
    Storage.prototype.getItem = function (key) {
      if (key === 'mendmap.collection') {
        Storage.prototype.getItem = get
        throw new DOMException('Storage blocked', 'SecurityError')
      }
      return get.call(this, key)
    }
  })
  await choose.setInputFiles(file(sample))
  await expect(dialog.getByRole('status')).toHaveText('Valid backup · Comparison unavailable')
  await expect(dialog.getByText(/site data permissions/)).toBeVisible()
  await choose.setInputFiles(file(sample))
  await expect(dialog.getByRole('status')).toHaveText('Verified and up to date')
})
