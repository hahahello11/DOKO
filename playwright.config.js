import { defineConfig } from '@playwright/test'

// Runs against the built site (npm run build first) with a throwaway database.
const PORT = 8797
export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 30_000,
  fullyParallel: true,
  workers: 2, // more than two browsers can fill the memory of a small computer
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: {
    contextOptions: { reducedMotion: 'reduce' },
    baseURL: `http://localhost:${PORT}`,
    channel: process.env.CI ? undefined : process.env.BROWSER_CHANNEL || 'msedge', // the browser already on this computer
    trace: 'on-first-retry', // recording every run makes pages several times slower
  },
  webServer: { command: 'node --disable-warning=ExperimentalWarning tests/e2e/serve.js --prod', url: `http://localhost:${PORT}/api/health`, env: { PORT: String(PORT) }, reuseExistingServer: false },
})
