import { defineConfig } from '@playwright/test'

const baseURL = 'http://127.0.0.1:47824'
export default defineConfig({
  testDir: './tests',
  workers: 3,
  timeout: 20000,
  use: { baseURL, serviceWorkers: 'block', screenshot: 'only-on-failure' },
  projects: ['chromium', 'firefox', 'webkit'].map(browserName => ({
    name: browserName,
    use: { browserName },
  })),
  webServer: {
    command: 'node tools/serve.mjs',
    env: { PORT: '47824' },
    url: baseURL,
  },
})
