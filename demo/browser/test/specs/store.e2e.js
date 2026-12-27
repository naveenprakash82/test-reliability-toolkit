const { test, expect } = require('@playwright/test');
const { storeUrl } = require('../fixtures/storeFixture');

test.describe('Synthetic store checkout', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(storeUrl());
    await expect(page.locator('#add-notebook')).toBeEnabled();
  });

  test('smoke: adds products and calculates total in cents', async ({ page }) => {
    await page.locator('#add-notebook').click();
    await page.locator('#add-pen').click();
    await expect(page.locator('#cart-count')).toHaveText('2');
    await expect(page.locator('#cart-total')).toHaveText('$15.00');
  });

  test('removes product without negative quantity', async ({ page }) => {
    await page.locator('#remove-notebook').click();
    await expect(page.locator('#cart-count')).toHaveText('0');
    await page.locator('#add-notebook').click();
    await page.locator('#remove-notebook').click();
    await expect(page.locator('#cart-total')).toHaveText('$0.00');
  });

  test('checks out a nonempty cart', async ({ page }) => {
    await page.locator('#add-notebook').click();
    await page.locator('#email').fill('buyer@example.test');
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('#order-result')).toHaveText('Order placed for $12.00');
  });

  test('rejects checkout with an empty cart', async ({ page }) => {
    await page.locator('#email').fill('buyer@example.test');
    await page.locator('button[type="submit"]').click();
    await expect(page.locator('#order-result')).toHaveText('Cart is empty');
  });
});
