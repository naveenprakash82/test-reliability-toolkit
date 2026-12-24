# Test Reliability Analysis Toolkit

An experimental JavaScript toolkit for reviewing repeated test results from supported Jest and Playwright JSON reports, with WebdriverIO browser examples and a transparent dependency-based investigation heuristic.

The project helps answer two practical questions:
- Which tests have shown inconsistent results across repeated runs?
- Which tests may deserve attention when a particular application component changes?

It supports a simple JSON test-history format and limited conversions from Jest, Playwright JSON, and selected JUnit XML reports. WebdriverIO browser tests include login and a synthetic shopping-cart/checkout workflow.

> **Note:** Dependency-based priority scores are heuristic investigation aids, not calibrated failure probabilities.

## Quick start

Requires Node.js 22.19.0 or later and npm. Chrome or Chromium is needed only for the browser examples.

```bash
git clone https://github.com/naveenprakash82/test-reliability-toolkit.git
cd test-reliability-toolkit
npm ci
npm run test:unit
npm run analyze -- examples/sample-runs.json
```

This command reads local synthetic results and prints a JSON summary of passes, failures, skipped executions, failure rates, duration coverage and mixed outcomes.

**[See sample output and interpretation](docs/EXAMPLE_OUTPUT.md)**

## Install and evaluate the CLI from a local package (pre-release)

Build a tarball from this checkout, then install it into a fresh directory. This does not publish to npm.

```bash
npm pack --pack-destination /tmp
mkdir -p /tmp/reliability-evaluation
cd /tmp/reliability-evaluation
npm init -y
npm install /tmp/test-reliability-toolkit-1.1.0.tgz
npx --no-install test-reliability-toolkit --help
npx --no-install test-reliability-toolkit analyze node_modules/test-reliability-toolkit/examples/sample-runs.json
```

The runtime installs only the report parser dependencies; Chrome and WebdriverIO are optional demo dependencies. The CLI accepts the same report arguments as the corresponding npm scripts. Redirect its JSON output to a file if needed.

## Synthetic store and API contract checks

Browser automation includes a local shopping-cart scenario: add products, calculate totals, remove items, and complete a sample checkout. No real payments or external services are involved.

A separate consumer-side order contract validator checks required fields and compatible status values. It demonstrates how an additive field can remain compatible while changes to identifiers, item quantities or supported statuses can break a consumer. Run `npm run test:unit` to exercise the contract regressions.

## Prioritize investigations after a change

```bash
npm run prioritize -- examples/sample-runs.json examples/sample-dependencies.json examples/sample-changed-components.json
```

The dependency map and changed-component list are explicit JSON inputs. The tool does not discover source-code dependencies. See [method, weights, and limitations](docs/dependency-prioritization.md).

## Import test results

Playwright JSON reporter:

```bash
npm run --silent playwright:convert -- run-001 examples/sample-playwright-report.json > converted.json
npm run analyze -- converted.json
```

Jest JSON reporter:

```bash
npm run --silent jest:convert -- run-001 examples/sample-jest-results.json > converted.json
npm run analyze -- converted.json
```

JUnit XML (restricted subset):

```bash
npm run --silent junit:convert -- run-001 examples/sample-junit-report.xml > converted.json
npm run analyze -- converted.json
```

For Maestro JUnit XML report compatibility and limitations, see the [Maestro interoperability guide](docs/maestro-junit.md). This converter was [verified on real Maestro 2.14.0 Android reports](https://github.com/naveenprakash82/test-reliability-toolkit/actions/runs/50358998397) from an API 34 emulator. Other Android configurations and iOS are not yet verified.

See the [JUnit XML format and safety guide](docs/junit-xml-adapter.md), [Playwright format guide](docs/playwright-json-adapter.md) and [Jest format guide](docs/jest-json-adapter.md). Conversions support only the documented fields and reporter structures. Do not assume compatibility with every version of either tool.

To compare multiple runs, use `npm run analyze:batch -- jest ci-001 examples/sample-jest-results.json ci-002 examples/sample-jest-results-run2.json`. For Playwright, use `playwright` and Playwright JSON reports. For restricted JUnit XML, use `npm run analyze:batch -- junit ci-001 examples/sample-junit-report.xml ci-002 examples/sample-junit-report-run2.xml`. See [batch analysis](docs/batch-analysis.md) for missing-run coverage and duplicate-report warnings.

## Tests

```bash
npm run check
npm run test:unit
# Optional browser demo
npm ci --prefix demo/browser
npm run test:browser
```

The browser tests use a local generated sign-in page and do not require any external account.

## Implementation

| Component | Purpose |
| --- | --- |
| [analyzeRuns.js](src/reliability/analyzeRuns.js) | Descriptive test-run statistics |
| [priorityFromDependencies.js](src/reliability/priorityFromDependencies.js) | Dependency-aware investigation ordering |
| [playwrightJsonAdapter.js](src/reliability/playwrightJsonAdapter.js) | Convert selected Playwright JSON test results |
| [jestJsonAdapter.js](src/reliability/jestJsonAdapter.js) | Convert selected Jest JSON assertion results |
| [junitXmlAdapter.js](src/reliability/junitXmlAdapter.js) | Convert a restricted subset of JUnit XML testcases |
| [Order contract validator](https://github.com/naveenprakash82/test-reliability-toolkit/blob/main/src/contracts/orderContract.js) | Validate a synthetic consumer response contract |
| [Checkout browser tests](https://github.com/naveenprakash82/test-reliability-toolkit/blob/main/demo/browser/test/specs/store.e2e.js) | Cart totals, removal, and checkout |
| [Unit tests](https://github.com/naveenprakash82/test-reliability-toolkit/tree/main/test/unit) | Verify supported behaviors and invalid inputs |
| [WebdriverIO examples](https://github.com/naveenprakash82/test-reliability-toolkit/blob/main/demo/browser/test/specs/login.e2e.js) | Runnable browser tests |

## Compare separate CI runs

```bash
npm run analyze:batch -- jest ci-001 examples/sample-jest-results.json ci-002 examples/sample-jest-results-run2.json
```

The batch output identifies runs where each test was observed or missing. Distinct files with identical bytes trigger a warning, not an automatic rejection. See the [batch analysis guide](docs/batch-analysis.md).

## Compare multiple CI reports

Create a manifest listing local Jest or Playwright JSON reports, or the documented restricted JUnit XML subset, from separate runs. The analyzer tracks missing tests separately from skipped tests and reports observed failure rates.

```bash
npm run analyze:manifest -- examples/report-manifest.json
npm run analyze:manifest -- examples/junit-report-manifest.json
```

See the [manifest guide](docs/ci-report-manifest.md) for input limits, run identifiers, artifact collection, and limitations. This command reads local files; it does not download CI artifacts or verify their provenance.

## Compare rankings with a simple baseline

Run `npm run compare:priorities -- examples/sample-runs.json examples/sample-dependencies.json examples/sample-changed-components.json` to compare the dependency-aware ordering with sorting by observed failure frequency. The output identifies rank differences, **not** evidence of improved predictive performance. See the [baseline comparison method](docs/BASELINE_COMPARISON.md).


## Roadmap and limitations

The next interoperability priorities are broader reporter compatibility, easier ingestion of repeated CI runs, and validation against future outcomes on a held-out dataset. Automated dependency discovery and historical storage are research/development tasks, not existing capabilities.

This project is maintained as the experimental Test Reliability Analysis Toolkit. The npm package is not yet published. See the local package installation walkthrough above.

## Usage walkthrough

See the [getting started walkthrough](docs/GETTING_STARTED.md) for additional examples and troubleshooting.

## Independent evaluation

Follow the [external evaluator checklist](docs/EXTERNAL_EVALUATOR_CHECKLIST.md) for a clean installation, reproducible synthetic examples, evaluation questions, and safe feedback instructions.

## Contributing and releases

Feedback, reproducible bug reports and focused test improvements are welcome. Read [CONTRIBUTING.md](CONTRIBUTING.md) before proposing changes.
 **No npm distribution is published by this work.** The project is available under the [MIT License](LICENSE). Third-party dependencies remain subject to their own licenses.

## Responsible use

Examples are synthetic except the labeled, permission-cleared Maestro Android regression fixtures. Do not upload employer-owned source code, internal dependency maps, private incident reports, personal information, credentials or customer data. AI-assisted code and documentation must be reviewed by their human contributors, with disclosures as required by receiving projects.
