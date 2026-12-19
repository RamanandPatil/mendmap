import { defineConfig } from '@playwright/test'

const browser = process.env.MENDMAP_BROWSER
const webkit = browser === 'webkit'

export default defineConfig({
  testDir: './tests/browser',
  testMatch: '**/*.e2e.ts',
  workers: 1,
  retries: 0,
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4317',
    browserName: webkit ? 'webkit' : 'chromium',
    channel: webkit || browser === 'chromium' ? undefined : process.platform === 'win32' ? 'msedge' : 'chromium',
    viewport: { width: 320, height: 700 },
    isMobile: webkit,
    hasTouch: webkit,
    reducedMotion: 'reduce',
    timezoneId: 'Asia/Kolkata',
    locale: 'en-US',
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4317 --strictPort',
    url: 'http://127.0.0.1:4317',
  },
})
