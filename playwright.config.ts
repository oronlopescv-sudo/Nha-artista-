import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  timeout: 90_000,
  expect: { timeout: 12_000 },
  fullyParallel: false,
  workers: 1,
  retries: 1,
  use: {
    baseURL: 'http://127.0.0.1:3008',
    viewport: { width: 1280, height: 900 },
    actionTimeout: 15_000,
  },
  outputDir: 'e2e-results',
  reporter: [['list']],
});
