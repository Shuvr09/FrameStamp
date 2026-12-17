import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:5174'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  // Bound concurrent Chrome instances while exercising full-size canvases.
  workers: 2,
  use: {
    baseURL,
    channel: process.env.PLAYWRIGHT_CHANNEL ?? 'chrome',
  },
  webServer: {
    command:
      'npm run dev -- --host 127.0.0.1 --port 5174 --strictPort --mode e2e --bypass-lock',
    url: baseURL,
  },
})
