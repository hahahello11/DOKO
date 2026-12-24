import { defineConfig } from '@playwright/test'

// Runs against the built site (npm run build first) with a throwaway database.
const PORT = 8797

// Edge by default. ENGINE=firefox, webkit (Safari's engine) or chromium (Chrome's) tests another one, after
// `npx playwright install firefox webkit chromium`. BROWSER_PATH runs an installed Chrome-like browser, such as Brave.
// BROWSER_CHANNEL=moz-firefox with ENGINE=firefox uses the Firefox already on this computer.
const { ENGINE, BROWSER_PATH, BROWSER_CHANNEL, CI } = process.env
const browser = ENGINE
  ? { browserName: ENGINE, channel: BROWSER_CHANNEL || (ENGINE === 'chromium' ? 'chromium' : undefined) }
  : BROWSER_PATH
    ? { launchOptions: { executablePath: BROWSER_PATH } }
    : { channel: CI ? undefined : BROWSER_CHANNEL || 'msedge' } // the browser already on this computer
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
    ...browser,
    trace: 'on-first-retry', // recording every run makes pages several times slower
  },
  webServer: { command: 'node --disable-warning=ExperimentalWarning tests/e2e/serve.js --prod', url: `http://localhost:${PORT}/api/health`, env: { PORT: String(PORT) }, reuseExistingServer: false },
})
