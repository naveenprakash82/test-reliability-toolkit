const { test, expect } = require('@playwright/test');

test.describe.serial('serial group', () => {
  test('earlier test skips on retry', ({}, info) => {
    test.skip(info.retry > 0, 'controlled skipped retry');
    expect(1).toBe(1);
  });
  test('later test', () => expect(1).toBe(2));
});
