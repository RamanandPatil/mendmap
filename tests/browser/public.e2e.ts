import { expect, test } from '@playwright/test'

test('public entry keeps household access local and explains backup risks', async ({ page, baseURL }) => {
  const unexpected: string[] = []
  page.on('request', request => {
    const url = new URL(request.url())
    if (url.origin !== baseURL || url.pathname.startsWith('/api/') || request.method() !== 'GET') {
      unexpected.push(url.pathname)
    }
  })
  await page.goto('/')
  await expect(page.getByText('Stored in this browser', { exact: true })).toBeVisible()
  await page.getByText('Where are my records stored?').click()
  await expect(page.getByText(/Clearing site data can erase/)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.getByRole('link', { name: 'Household backup', exact: true }).click()
  await expect(page).toHaveURL(/#backup$/)
  await page.reload()
  await expect(page.getByText('Stored in this browser', { exact: true })).toBeVisible()
  expect(unexpected).toEqual([])
})
