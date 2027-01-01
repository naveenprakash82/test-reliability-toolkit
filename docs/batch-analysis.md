# Compare separate CI reports

Use `node bin/test-reliability-toolkit.js analyze:batch jest <runId> <report.json> [<runId> <report.json> ...]`, replacing `jest` with `playwright` for Playwright JSON output or `junit` for the restricted JUnit XML subset. Each invocation accepts one reporter format.

For example, compare two synthetic JUnit XML reports:

```bash
node bin/test-reliability-toolkit.js analyze:batch junit ci-001 examples/sample-junit-report.xml ci-002 examples/sample-junit-report-run2.xml
```

JUnit XML reports must conform to the [supported XML subset](junit-xml-adapter.md).

Run IDs are preserved verbatim and must be nonblank and exactly unique. Leading/trailing whitespace, case and Unicode representation remain significant. The CLI rejects repeated report file paths, including symbolic links and hard links to the same file (where file identities are available). Distinct byte-identical reports under different run IDs produce a warning but are still counted separately. The warning does not establish their origin. Use independently generated CI artifacts. Do not mix reporter formats in one invocation.

The batch CLI accepts at most 100 runs, requires regular report files, limits JSON reports to 20 MiB each (JUnit XML to 1 MiB each), and limits the combined input to 32 MiB. It checks file sizes before reading them. For a local manifest with path containment, use [multi-run report manifest](ci-report-manifest.md). These limits reduce memory use; they do not verify where a report came from or make it safe to share.

Each test summary includes `totalRuns`, `observedRuns`, `runsSeen`, and `missingRuns`. Missing tests are not counted as skipped. Failure rates use executed outcomes only, so compare rates together with observation coverage and `insufficientEvidence`. The Playwright adapter counts a pass when a completed attempt meets the expected outcome, flags mixed completed outcomes, and keeps a failure if all completed attempts were unexpected; retries do not count as independent executions.

This analysis is descriptive, not predictive. Only use synthetic or authorized test reports.
