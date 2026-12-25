const { test, expect } = require('@playwright/test');
const LoginPage = require('../pageobjects/login.page');
const { waitForResult } = require('../helpers/waitForResult');

test.describe('Example sign in', () => {
  test.beforeEach(async ({ page }) => {
    await new LoginPage(page).open();
  });

  test('smoke: accepts known example credentials', async ({ page }) => {
    const login = new LoginPage(page);
    await login.signIn('demo', 'example-password');
    await waitForResult(login.message, 'Signed in successfully');
    await expect(login.message).toHaveText('Signed in successfully');
  });

  test('rejects incorrect credentials', async ({ page }) => {
    const login = new LoginPage(page);
    await login.signIn('demo', 'incorrect');
    await waitForResult(login.message, 'Invalid credentials');
    await expect(login.message).toHaveText('Invalid credentials');
  });

  test('requires both fields', async ({ page }) => {
    const login = new LoginPage(page);
    await login.signIn('demo', '');
    await waitForResult(login.message, 'Both fields are required');
    await expect(login.message).toHaveText('Both fields are required');
  });
});
