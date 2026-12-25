# Optional QA examples

These are standalone examples, not part of the toolkit's reliability analysis or npm runtime.

## Playwright

From the repository root:

```sh
npm ci --prefix demo/browser
npm exec --prefix demo/browser -- playwright install chromium --only-shell
npm run test:browser
```

The tests cover login and a local synthetic checkout flow. No real account or payment is involved. See the [browser tests](browser/test/specs/) and [investigation notes](../docs/flaky-tests.md). The proposed Playwright migration replaces the previously vulnerable WebdriverIO dependency tree while preserving all seven login and checkout scenarios. The demo remains separate from the installed reliability package. The browser audit is blocking again.

## API contract example

[Consumer-side contract validator](../src/contracts/orderContract.js) and [regression test](../test/unit/orderContract.test.js) show how field type and status changes can break a consumer. They are exercised by the repository's unit test command and intentionally excluded from the toolkit package.
