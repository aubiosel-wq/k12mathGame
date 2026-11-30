const { defineConfig } = require('@playwright/test');

const port = Number(process.env.MATHLANDS_TEST_PORT || 4188);
const externalURL = process.env.MATHLANDS_BASE_URL;
const baseURL = externalURL || 'http://127.0.0.1:' + port;

module.exports = defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.cjs',
  timeout: 60_000,
  globalTimeout: 180_000,
  workers: 2,
  use: {
    browserName: 'chromium',
    baseURL,
    reducedMotion: 'reduce',
    ...(process.env.MATHLANDS_BROWSER ? { channel: process.env.MATHLANDS_BROWSER } : {})
  },
  webServer: externalURL ? undefined : {
    command: 'python3 -m http.server ' + port + ' --bind 127.0.0.1 --directory dist',
    url: baseURL,
    timeout: 15_000
  }
});
