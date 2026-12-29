const { test, expect } = require('@playwright/test');

// Use only in an isolated example project; the DEMO_FAIL case is deliberate.
test('stable checkout assertion', () => {
  expect(process.env.DEMO_FAIL === '1' ? 2 : 1).toBe(1);
});
