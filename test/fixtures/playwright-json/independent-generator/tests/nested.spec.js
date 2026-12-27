const { test, expect } = require('@playwright/test');
test.describe('outer', () => {
  test.describe('inner', () => {
    test('nested pass', () => expect(1).toBe(1));
    test('nested expected failure', () => { test.fail(); expect(1).toBe(2); });
  });
});
