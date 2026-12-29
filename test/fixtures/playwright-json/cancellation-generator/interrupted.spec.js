const { test } = require('@playwright/test');
const fs = require('node:fs');
test('running when CI cancels', async () => {
  fs.writeFileSync('started.marker', 'started');
  await new Promise(resolve => setTimeout(resolve, 20000));
});
