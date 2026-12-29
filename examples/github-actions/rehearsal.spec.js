const { test, expect } = require('@playwright/test');

// Reproduce a test module that cannot load, before any test is registered.
if (process.env.DEMO_IMPORT_FAIL === '1') require('./missing-rehearsal-module');

// Use only in an isolated example project; the DEMO_FAIL case is deliberate.
test('stable checkout assertion', () => {
  expect(process.env.DEMO_FAIL === '1' ? 2 : 1).toBe(1);
});
