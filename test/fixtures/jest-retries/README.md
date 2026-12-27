# Actual Jest retry reporter fixtures

Generated December 24, 2026 using Jest **30.4.2**, Node.js 24.24.0, default jest-circus runner, on Linux. These are synthetic controlled test cases executed with the real Jest reporter, not employer data or naturally flaky tests.

To regenerate in a separate scratch directory, copy `retries.test.js` into that directory, then:

```sh
npm init -y
npm install --save-dev --save-exact jest@30.4.2
npx jest --runInBand --json --outputFile=logged.json
```

Exit 1 is expected: one test deliberately exhausts retries. For `unlogged.json`, copy the test to `retrySilent.test.js`, set `logErrorsBeforeRetry: false`, and run `npx jest retrySilent.test.js --runInBand --json --outputFile=unlogged.json` (also exits 1). Both report two passes (one retried), one exhausted failure and one skipped test. Only the scratch directory prefix was removed from each JSON string; JSON was pretty-printed. Timing and diagnostic output may vary. When logging is disabled, `retryReasons` is empty even with multiple invocations.
