const { test, expect } = require('@playwright/test');
test('ordinary pass', () => expect(1).toBe(1));
test('unexpected failure', () => expect(1).toBe(2));
test('expected failure', () => { test.fail(); expect(1).toBe(2); });
test('unexpected pass', () => { test.fail(); expect(1).toBe(1); });
test('retry then pass', ({}, info) => expect(info.retry).toBe(1));
test('unexpected pass then expected failure', ({}, info) => {
  test.fail(); expect(info.retry).toBe(0);
});
test.skip('skipped', () => {});
