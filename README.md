# Test Reliability Analysis Toolkit

Turn CI test reports into a history of passes, failures, skips and retries. Use that history to decide which tests to investigate, especially after a component changes.

## Why I started this

A test fails, passes on retry, and the CI job turns green. What happened on the first attempt? Is this a one-off, or are other tests that exercise the same component showing similar behavior?

That is the kind of problem I want this toolkit to help answer. It builds on the questions I have explored in my research on runtime test analytics and dependency mapping, and in [my article on self-healing tests](https://www.stickyminds.com/article/when-self-healing-test-turns-green-wrong-reason). I want to keep the evidence visible and make it easy for engineers to inspect the result themselves.

## Try it in five minutes

You'll need Node.js 22.19 or later and npm. No browser, emulator or CI account is needed.

```sh
git clone https://github.com/naveenprakash82/test-reliability-toolkit.git
cd test-reliability-toolkit
npm ci
f=test/fixtures/maestro-android
node bin/test-reliability-toolkit.js analyze:batch junit maestro-pass "$f/pass.xml" maestro-fail "$f/fail.xml"
```

The input is two actual Maestro JUnit reports from [an Android API 34 emulator run](https://github.com/naveenprakash82/test-reliability-toolkit/actions/runs/50358998397), with one successful flow and one deliberately failing flow. Both contain the same testcase identity. The second report includes this failure element:

```xml
<failure>Assertion is false: "MAESTRO_CONTROLLED_FAILURE_63991" is visible</failure>
```

Output excerpt (from the CLI's [full JSON](test/fixtures/maestro-android/expected-batch.json)):

```json
{
  "testId": "Test Suite :: Android Settings validation :: Android Settings validation",
  "passed": 1,
  "failed": 1,
  "executed": 2,
  "failureRate": 0.5,
  "classification": "mixed-outcomes",
  "insufficientEvidence": true,
  "missingRuns": []
}
```

The CLI found different outcomes for the same test. It does not know why the flow failed, and two executions are not enough to infer a future failure rate.

## What it supports

- Import [Jest JSON](docs/jest-json-adapter.md), [Playwright JSON](docs/playwright-json-adapter.md) and selected [JUnit XML](docs/junit-xml-adapter.md), including [Maestro](docs/maestro-junit.md).
- Compare [multiple runs](docs/batch-analysis.md) or load a [report manifest](docs/ci-report-manifest.md). Tests missing from a run are distinguished from skipped tests.
- Rank tests for investigation based on run history and explicit [component dependencies](docs/dependency-prioritization.md).

For CLI commands and installation from a local npm tarball, see the [getting started guide](docs/GETTING_STARTED.md). The package is not yet published to npm.

## Design

Report adapters convert runner-specific inputs into a common test/run record. The analyzer works on those records rather than on a particular framework. A separate ranking step uses explicitly supplied component mappings.

Read the [architecture notes](docs/ARCHITECTURE.md) for the identity, validation, retry and scoring decisions. The current ranking is a heuristic; it is not a trained prediction model.

## Try it on your own reports

Follow the [evaluation checklist](docs/EXTERNAL_EVALUATOR_CHECKLIST.md). I'd like to know where the importer fails, whether its output is useful and what would make it easier to use in an existing CI pipeline. Please share a minimal non-confidential reproduction using the [feedback issue template](https://github.com/naveenprakash82/test-reliability-toolkit/issues/new?template=pilot-feedback.md).

## Development

```sh
npm run check
npm test
npm run test:package
```

[Contributor guide](CONTRIBUTING.md) · [Security](SECURITY.md) · [Release notes](docs/releases/v1.1.0.md) · [MIT License](LICENSE)

Maintained by Naveen Prakash. AI tools have assisted with code, tests and documentation; contributions follow the review and disclosure guidance in [CONTRIBUTING.md](CONTRIBUTING.md).
