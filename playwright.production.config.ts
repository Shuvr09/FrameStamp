import { defineConfig } from '@playwright/test'
import config from './playwright.config.ts'

const baseURL = 'http://127.0.0.1:4174'

export default defineConfig({
  ...config,
  testMatch: '**/*.production.ts',
  use: { baseURL },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium', channel: config.use?.channel },
    },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4174 --strictPort',
    url: baseURL,
  },
})
