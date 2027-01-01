# Test Reliability Analysis Toolkit

A local CLI for investigating inconsistent test results in CI. Compare repeated test runs, retain retry evidence, and prioritize investigation using the components that changed.

**Use it when:** builds are green after retries, tests fail inconsistently across runs, or you need to decide where to investigate after a code change. The toolkit does not run tests, predict failures or automatically diagnose root causes.

## Try it in five minutes

Requires Node.js 22.19 or later and npm. No browser, emulator or CI account is needed.

```sh
git clone https://github.com/naveenprakash82/test-reliability-toolkit.git
cd test-reliability-toolkit
npm ci
node bin/test-reliability-toolkit.js analyze:batch junit maestro-pass test/fixtures/maestro-android/pass.xml maestro-fail test/fixtures/maestro-android/fail.xml
```

These are real Maestro JUnit reports from a [controlled Android API 34 emulator run](https://github.com/naveenprakash82/test-reliability-toolkit/actions/runs/50358998397), with one successful flow and one deliberately failing flow. The same test appears in both reports. The output includes:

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

Excerpt from the [full result](test/fixtures/maestro-android/expected-batch.json). Two observations establish mixed outcomes, not why the flow failed or what will happen next.

## Investigate a changed component

Use a synthetic example with checkout failing twice and login failing once across three runs:

```sh
node bin/test-reliability-toolkit.js compare:priorities examples/ranking-demo-runs.json examples/sample-dependencies.json examples/sample-changed-components.json
```

| Test | Observed failure rate | Failure-rate rank | Dependency-aware rank |
|---|---:|---:|---:|
| Checkout | 2/3 | 1 | 2 |
| Login | 1/3 | 2 | 1 |

Checkout has the higher failure rate, but the example maps login to the changed authentication component, so the heuristic puts login first. See the [before-and-after comparison](docs/BASELINE_COMPARISON.md) for the scores and the commands without the change. This is an investigation ordering, not evidence of predictive accuracy or permission to skip tests.

## Use your own reports

- [Jest JSON](docs/jest-json-adapter.md), [Playwright JSON](docs/playwright-json-adapter.md), and [JUnit XML](docs/junit-xml-adapter.md) (including [Maestro](docs/maestro-junit.md)).
- [Collect reports from CI](docs/ci-report-manifest.md) and analyze them with a manifest. The example GitHub Actions workflow preserves native reports from failed test runs and records their provenance.
- [Install the local tarball](docs/GETTING_STARTED.md), run the CLI in your own project and follow the [evaluation checklist](docs/EXTERNAL_EVALUATOR_CHECKLIST.md). The npm package is not yet published.

## Research and design

Naveen Prakash's [IEEE research on predictive flakiness mitigation](https://ieeexplore.ieee.org/abstract/document/11735484/) considers runtime evidence and dependency mapping. The current implementation is narrower: report adapters produce a common test/run record, the analyzer summarizes observed results, and the ranking uses explicitly supplied component mappings. See [research references](docs/RESEARCH.md), [architecture and design decisions](docs/ARCHITECTURE.md), the [public dataset evaluation](https://github.com/naveenprakash82/test-reliability-toolkit/tree/main/evaluation), and [scope and data safety](docs/LIMITATIONS.md).

## Contribute

```sh
npm run check
npm run lint
npm test
npm run test:package
```

[Contributor guide](CONTRIBUTING.md) · [Security](SECURITY.md) · [Release notes](docs/releases/v1.1.0.md) · [MIT License](LICENSE)

Maintained by Naveen Prakash. AI tools have assisted with code, tests and documentation; contributions follow the review and disclosure guidance in [CONTRIBUTING.md](CONTRIBUTING.md).
