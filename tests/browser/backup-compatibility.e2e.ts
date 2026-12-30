import { readFile } from 'node:fs/promises'
import { test, expect } from '@playwright/test'
import { historical } from './historicalBackup'

test('legacy formats preserve their records through review, replacement, reload and format 6 export', async ({ page }) => {
  test.setTimeout(60000)
  for (const version of [2, 3, 4, 5, 6]) {
    const source = historical(version)
    await page.goto('/#backup')
    await page.getByLabel('Choose backup file').setInputFiles({
      name: 'fixture.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(source)),
    })
    await page.getByRole('button', { name: 'Replace household' }).click()
    await expect(page.getByText('Household backup restored.')).toBeVisible()
    await page.reload()
    await page.getByRole('link', { name: 'Household backup' }).click()
    const event = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Download JSON backup' }).click()
    const actual = JSON.parse(await readFile(await (await event).path(), 'utf8'))
    expect(actual).toEqual({ ...source, version: 6 })
  }
})
