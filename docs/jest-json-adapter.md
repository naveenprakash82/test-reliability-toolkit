# Importing a subset of Jest JSON results

This adapter converts Jest JSON `testResults[].assertionResults[]` into the input format used by `analyzeRuns`. It has no Jest dependency. The example report contains invented data.

## Convert a report

```bash
node bin/test-reliability-toolkit.js jest:convert run-001 examples/sample-jest-results.json > jest-records.json
node bin/test-reliability-toolkit.js analyze jest-records.json
```

Use a different run ID for each actual execution. Use [`analyze:batch`](batch-analysis.md) to compare several runs.

## Supported fields

Each suite must have a nonempty `name` and `assertionResults` array. Each assertion requires `fullName` and `status`. The adapter preserves `passed` and `failed`, and converts `pending`, `todo`, `disabled`, and `skipped` to `skipped`. Optional `duration` values are milliseconds. Suite names and assertion names together form the test identifier. Names containing ` :: ` (including the spaces) are reserved and reject the entire report. Literal `::` without those spaces is supported when the derived identity is unambiguous.

## Retry evidence

Verified against actual Jest 30.4.2 JSON reporters using controlled tests with retry reason logging on and off. An executed assertion with integer `invocations > 1` becomes one final outcome record with `attemptCount` and `retryCount`; a recovered pass additionally has `flaky: true`. Exhausted retries remain failed. `retryReasons` is optional and may be empty even for multiple invocations. Nonempty reasons without a sufficient invocation count, malformed metadata, and retries on skipped assertions are rejected. These retries occur within one execution, not separate CI runs. See the [fixture generation and limitations](https://github.com/naveenprakash82/test-reliability-toolkit/tree/main/test/fixtures/jest-retries).

## Limitations and privacy

This adapter imports assertion outcomes only. It rejects reports that indicate suite runtime errors, failed suites without failed assertions, or failed reports without failed assertion outcomes, rather than silently counting those executions as missing. When Jest supplies `numTotalTests`, `numPassedTests`, or `numFailedTests`, those counts must agree with the parsed assertions; absent summary fields remain optional. It does not convert suite-level errors, stack traces, attachments, or other reporter metadata into separate test records. Reports without invocation metadata cannot be assumed to contain complete retry history. Reports with incomplete or unsupported failure information must be investigated using the original reporter output.

Test names can contain internal file paths. Only publish synthetic or approved data. Do not commit confidential test reports, company source code, credentials, or customer information.

