const { test, expect } = require('@playwright/test');
const fs = require('node:fs');
test('failed before CI cancels retry', async ({}, info) => {
  if (info.retry === 0) expect(1).toBe(2);
  fs.writeFileSync('started.marker', 'retry started');
  await new Promise(resolve => setTimeout(resolve, 30000));
});
