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

The adapter walks nested `suites`, `specs` and `tests` in the Playwright JSON report. Test identifiers include the file or suite name, test title and project name. It maps `passed` to passed, `failed`, `timedOut` and `interrupted` to failed, and `skipped` to skipped.

Each test contributes one execution using its final attempt's outcome. The converter also records `attemptCount`, `retryCount`, and `flaky`. A failed, timed-out, or interrupted attempt followed by a final pass sets `flaky: true`; all attempt statuses are validated. Playwright's `flaky` status must be consistent with the attempt sequence. Retry metadata is not counted as separate runs. The analyzer reports `flakyPasses`, total `retryCount`, and `observedInstability` separately from its cross-run `classification` and `failureRate`. These observations do not establish the cause of instability. See the [Jest JSON](jest-json-adapter.md) and [JUnit XML](junit-xml-adapter.md) guides for their separately documented retry subsets.

This example intentionally excludes attachments, screenshots, errors, stdout and stderr. It does not count suite-level failures with no test results. The test fixtures are invented and do not represent a production system.

## Privacy and validation

Playwright reports can contain internal file names and error details. Use only synthetic or authorized data. Review reports before public sharing; do not publish company test results or customer information.

The adapter supports only the documented reporter structure and does not validate compatibility with every Playwright version.
