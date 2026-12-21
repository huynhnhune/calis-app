// End-to-end tests drive trial mode (real migrations in PGlite inside the page): knowledge/decisions/e2e-trial-mode.md.
import { defineConfig, devices } from '@playwright/test';

const PORT = 5179;

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    ...devices['Pixel 7'],
    viewport: { width: 390, height: 844 },
    baseURL: `http://localhost:${PORT}`,
    locale: 'vi-VN',
    timezoneId: 'Asia/Ho_Chi_Minh',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'phone', use: { browserName: 'chromium' } }],
  webServer: [{
    command: `npx vite --port ${PORT} --strictPort --bypass-lock`,
    env: { VITE_LOCAL_DB: '1' },
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  }, {
    command: 'npm run build -w @calis/chakra-prototype && npm exec -w @calis/chakra-prototype -- vite preview --host 127.0.0.1 --port 5183 --strictPort',
    url: 'http://127.0.0.1:5183/',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  }, {
    command: 'npx vite build --outDir dist-e2e --emptyOutDir --logLevel warn && npx vite preview --outDir dist-e2e --port 5181 --strictPort',
    url: 'http://localhost:5181/manifest.webmanifest',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
  }],
});
