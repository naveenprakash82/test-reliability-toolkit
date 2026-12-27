# Importing Playwright JSON reporter results

This adapter converts part of Playwright's built-in JSON reporter output into records that can be analyzed by the repository's reliability utility. It uses local JSON files and does not call an external service.

## Generate a report

Configure the built-in Playwright JSON reporter or run:

```bash
PLAYWRIGHT_JSON_OUTPUT_NAME=results.json npx playwright test --reporter=json
```

Playwright may exit with a nonzero status when tests fail. That does not necessarily prevent its JSON report from being written.

## Convert and analyze

```bash
node src/reliability/playwrightJsonCli.js run-001 examples/sample-playwright-report.json > converted.json
npm run analyze -- converted.json
```

A unique run identifier must be provided for each execution. To compare repeated runs, combine the arrays of converted records from separate executions into one JSON array.

## Supported structure

The adapter walks nested `suites`, `specs` and `tests` in the Playwright JSON report. Test identifiers include the file or suite name, test title and project name. A suite without nested `describe` blocks may omit `suites`, as Playwright does.

Each completed attempt is compared with the test's `expectedStatus`, which defaults to `passed` when absent. Matching outcomes count as passes and unexpected completed outcomes count as failures. A test marked `test.fail()` that fails as intended is therefore a pass, and one that unexpectedly passes is a failure, matching Playwright's own result.

Each test contributes one execution using its final completed attempt's outcome. The converter also records `attemptCount`, `retryCount`, and `flaky`. An attempt with an unexpected result followed by a final completed attempt with the expected result sets `flaky: true`; all attempt statuses are validated. Playwright's `flaky` status must be consistent with the attempt sequence. Interrupted and skipped attempts are not completed executions. If there are no completed attempts, the run is skipped and excluded from the failure-rate denominator; an interrupted retry after a completed failure retains that failure and its completed duration. Attempt and retry counts still reflect the reporter's results array. Retry metadata is not counted as separate runs. The analyzer reports `flakyPasses`, total `retryCount`, and `observedInstability` separately from its cross-run `classification` and `failureRate`. These observations do not establish the cause of instability. See the [Jest JSON](jest-json-adapter.md) and [JUnit XML](junit-xml-adapter.md) guides for their separately documented retry subsets.

This example intentionally excludes attachments, screenshots, errors, stdout and stderr. It does not count suite-level failures with no test results. The sample report under `examples/` is invented. Regression tests also use [actual reports from Playwright 1.40.0, 1.50.0 and 1.66.1](https://github.com/naveenprakash82/test-reliability-toolkit/tree/main/test/fixtures/playwright-json), generated from controlled tests, including SIGINT cancellation and the repository's browser demo. None represents a production system.

## Privacy and validation

Playwright reports can contain internal file names and error details. Use only synthetic or authorized data. Review reports before public sharing; do not publish company test results or customer information.

The adapter supports only the documented reporter structure and does not validate compatibility with every Playwright version.
