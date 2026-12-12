import { vi } from 'vitest'

// jsdom has no Web Locks implementation. Browser-lock behavior is checked separately.
if (typeof navigator !== 'undefined' && !navigator.locks) {
  Object.defineProperty(navigator, 'locks', { configurable: true, value: {
    request: vi.fn(async (_name: string, _options: LockOptions, callback: () => unknown) => callback()),
  } })
}
