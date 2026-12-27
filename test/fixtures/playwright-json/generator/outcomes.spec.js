const { test, expect } = require('@playwright/test');

// Controlled outcomes only. No browser is launched and no network is used.
test('top-level pass', async () => {});

test.describe('outcomes', () => {
  test('clean pass', async () => {});

  test('recovered pass', async ({}, testInfo) => {
    expect(testInfo.retry).toBe(1);
  });

  test('exhausted failure', async () => {
    expect(1).toBe(2);
  });

  test('timeout', async () => {
    test.setTimeout(50);
    await new Promise(resolve => setTimeout(resolve, 5000));
  });

  test.skip('skipped', async () => {});

  test('expected failure', async () => {
    test.fail();
    expect(1).toBe(2);
  });

  test('unexpected pass', async () => {
    test.fail();
  });

  test('recovered expected failure', async ({}, testInfo) => {
    test.fail();
    if (testInfo.retry === 1) expect(1).toBe(2);
  });
});
