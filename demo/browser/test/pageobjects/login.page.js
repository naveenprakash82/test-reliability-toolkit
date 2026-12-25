const { fixtureUrl } = require('../fixtures/loginFixture');

class LoginPage {
  constructor(page) {
    this.page = page;
    this.username = page.locator('#username');
    this.password = page.locator('#password');
    this.submitButton = page.locator('button[type="submit"]');
    this.message = page.locator('#message');
  }

  async open() {
    await this.page.goto(fixtureUrl());
    await this.username.waitFor({ state: 'visible' });
  }

  async signIn(username, password) {
    await this.username.fill(username);
    await this.password.fill(password);
    await this.submitButton.click();
  }
}

module.exports = LoginPage;
