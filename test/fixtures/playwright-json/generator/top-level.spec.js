const { test } = require('@playwright/test');

// A file without test.describe produces a suite with no "suites" property.
test('one passing test', async () => {});
