const { defineConfig } = require('@playwright/test');

const port = Number(process.env.MATHLANDS_TEST_PORT || 4188);
const baseURL = 'http://127.0.0.1:' + port;

module.exports = defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.cjs',
  timeout: 60_000,
  use: {
    browserName: 'chromium',
    baseURL,
    reducedMotion: 'reduce',
    ...(process.env.MATHLANDS_BROWSER ? { channel: process.env.MATHLANDS_BROWSER } : {})
  },
  webServer: {
    command: 'python3 -m http.server ' + port + ' --bind 127.0.0.1 --directory dist',
    url: baseURL,
    timeout: 15_000
  }
});
