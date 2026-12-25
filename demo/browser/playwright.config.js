const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './test/specs',
  testMatch: '**/*.e2e.js',
  workers: 1,
  retries: 0,
  timeout: 30000,
  expect: { timeout: 5000 },
  reporter: 'list',
  use: {
    browserName: 'chromium',
    headless: true,
    viewport: { width: 1280, height: 800 },
    ...(process.env.CHROME_BINARY
      ? { launchOptions: { executablePath: process.env.CHROME_BINARY } }
      : {})
  }
});
