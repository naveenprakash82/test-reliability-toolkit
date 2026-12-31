module.exports = {
  testDir: '.',
  testMatch: process.env.DEMO_EMPTY === '1' ? 'no-matching-test.spec.js' : 'rehearsal.spec.js',
  reporter: 'list',
  workers: 1,
  retries: 0,
  projects: [{ name: 'chromium' }]
};
