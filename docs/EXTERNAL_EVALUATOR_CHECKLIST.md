# Independent evaluation checklist

1. Run the [five-minute example](../README.md#try-it-in-five-minutes) or [install the local tarball](GETTING_STARTED.md#install-the-cli-from-a-local-tarball) into a fresh directory.
2. Inspect the JSON. Does the tool preserve test identity, outcomes, retries, skips and missing-run coverage?
3. Try a permitted sample from your own runner using the [CLI commands](GETTING_STARTED.md#commands). Record the runner/reporter version and compare results with its original report.
4. If you use explicit component mappings, compare the investigation ranking with failure-frequency sorting using the [baseline example](BASELINE_COMPARISON.md).
5. Tell us which step was confusing and what would stop you from using it in CI.

## Share a result

Open an [independent evaluation issue](https://github.com/naveenprakash82/test-reliability-toolkit/issues/new?template=pilot-feedback.md). Include the OS, Node and reporter versions, command, expected and actual result, and a small invented reproduction. Distinguish between running the supplied demo, trying your own reports and integrating into a project.

Do not publish internal reports, credentials, customer details or other data you are not permitted to share. See the [contributor guide](../CONTRIBUTING.md) and [security policy](../SECURITY.md).

The Maestro example uses actual reports from deliberate pass/fail validation, not evidence of naturally flaky tests. The results and priority scores are descriptive investigation aids; the scope is described in [architecture](ARCHITECTURE.md).
