const { test, expect } = require('@playwright/test');

test.describe.serial('serial group', () => {
  test('earlier test', ({}, info) => {
    expect(info.retry).toBe(0);
  });
  test('later test', () => expect(1).toBe(2));
});

test('skipped on retry', ({}, info) => {
  test.skip(info.retry > 0, 'controlled skipped retry');
  expect(1).toBe(2);
});
