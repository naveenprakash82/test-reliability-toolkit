const { expect } = require('@playwright/test');

// Wait for the user-facing result instead of sleeping for a fixed interval.
async function waitForResult(element, expectedText) {
  await expect(element).toHaveText(expectedText);
}

module.exports = { waitForResult };
