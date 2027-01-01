# Maestro JUnit XML interoperability

Maestro's CLI can export JUnit XML. The toolkit's restricted JUnit converter can analyze multiple executions if each produces a compatible XML report. Regression tests include real reports from the controlled Android run below, as well as synthetic cases.

## Verified Android configuration

In the [Android emulator validation](https://github.com/naveenprakash82/test-reliability-toolkit/actions/runs/50358998397), Maestro 2.14.0 ran the same Settings flow on an Android API 34 emulator twice: once successfully and once with a deliberately failing assertion. Batch analysis matched the same test ID across both reports, counted one pass and one failure, reported `mixed-outcomes`, and found no missing runs. The deliberate failure checks outcome handling; it does not show that the flow is flaky. iOS, physical devices, and other Android or Maestro versions were not tested.

The [reviewed XML fixtures](../test/fixtures/maestro-android/README.md) and expected batch output are included for repeatable regression testing. From a fresh checkout, run `npm ci` then `npm run test:unit`.

## Try a report from your own project

Run [Maestro CLI](https://docs.maestro.dev/maestro-flows/workspace-management/test-reports-and-artifacts) against a permitted sample application and collect the report:

```bash
maestro test --format junit --output reports/maestro-001.xml .maestro/
```

Run the toolkit from a checkout:

```bash
npm ci
node bin/test-reliability-toolkit.js junit:convert maestro-run-001 reports/maestro-001.xml > maestro-001.json
node bin/test-reliability-toolkit.js analyze maestro-001.json
```

Repeat in a separate CI execution with a distinct run ID and report path. Then compare runs:

```bash
node bin/test-reliability-toolkit.js analyze:batch junit \
  maestro-run-001 reports/maestro-001.xml \
  maestro-run-002 reports/maestro-002.xml
```

## Supported shape and limitations

- The JUnit adapter accepts a single `<testsuite>` or a `<testsuites>` root containing direct named suites, with named `<testcase>` entries.
- Optional `<properties><property ... /></properties>` blocks are accepted at suite or testcase level and ignored for scoring, as are `file` and `id` attributes.
- Only a direct `<failure>`, `<error>`, or `<skipped>` determines a nonpassing result. If a testcase's `status` attribute explicitly indicates `failed`, `failure`, `error`, or `skipped` but contradicts these elements, conversion fails rather than silently calling the test passed. Other status values are not used for outcome.
- A test's identity is built from suite name, classname (or suite name), and testcase name. These values must remain stable across runs. Two tests with identical derived IDs in the same report are rejected.
- The parser does not reconstruct Maestro retry attempts from report metadata and does not inspect Maestro screenshots, videos, or debug traces.
- For comprehensive supported fields, security restrictions, and input limits, see [JUnit XML adapter](junit-xml-adapter.md).
- Distinct run IDs must represent distinct real executions. Sample data is not evidence of real test execution or independent adoption.

If your real Maestro JUnit XML is rejected, open a GitHub issue with a *minimal, fully anonymized* excerpt and the Maestro CLI version. Remove any device IDs, application secrets, internal paths, and personal data.
