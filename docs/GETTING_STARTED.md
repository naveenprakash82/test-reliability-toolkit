# Getting started

Requires Node.js 22.19 or later and npm. Start with the real Maestro example in the [README](../README.md).

## Install the CLI from a local tarball

From a fresh checkout in a directory named `test-reliability-toolkit` (record the candidate commit with `git rev-parse HEAD`):

```sh
npm pack --ignore-scripts
node -e "console.log(require('node:crypto').createHash('sha256').update(require('node:fs').readFileSync('test-reliability-toolkit-1.1.0.tgz')).digest('hex'))"
mkdir ../reliability-evaluation
cd ../reliability-evaluation
npm init -y
npm install --ignore-scripts ../test-reliability-toolkit/test-reliability-toolkit-1.1.0.tgz
npm exec --offline -- test-reliability-toolkit --help
```

Run the same Maestro example from that fresh consumer directory:

```sh
npm exec --offline -- test-reliability-toolkit analyze:batch junit maestro-pass node_modules/test-reliability-toolkit/test/fixtures/maestro-android/pass.xml maestro-fail node_modules/test-reliability-toolkit/test/fixtures/maestro-android/fail.xml
```

Record the candidate commit and tarball SHA-256 with evaluation results. Repacking the same unchanged checkout is checked by `npm run test:package`. Byte-for-byte reproduction across different checkout line endings or npm versions is not guaranteed. The runtime contains only its report parser dependencies; the first install needs registry access or a populated cache for those dependencies. The installed CLI runs locally without network access. No npm publication is needed.

## Commands

From the repository root, after `npm ci` (or use the installed executable in place of `node bin/test-reliability-toolkit.js`):

```sh
node bin/test-reliability-toolkit.js analyze examples/sample-runs.json
node bin/test-reliability-toolkit.js jest:convert ci-001 examples/sample-jest-results.json > records.json
node bin/test-reliability-toolkit.js playwright:convert ci-001 examples/sample-playwright-report.json > records.json
node bin/test-reliability-toolkit.js junit:convert ci-001 examples/sample-junit-report.xml > records.json
node bin/test-reliability-toolkit.js analyze:batch jest ci-001 examples/sample-jest-results.json ci-002 examples/sample-jest-results-run2.json
node bin/test-reliability-toolkit.js analyze:manifest examples/junit-report-manifest.json
node bin/test-reliability-toolkit.js prioritize examples/sample-runs.json examples/sample-dependencies.json examples/sample-changed-components.json
node bin/test-reliability-toolkit.js compare:priorities examples/ranking-demo-runs.json examples/sample-dependencies.json examples/sample-changed-components.json
```

The CLI writes JSON to stdout and warnings or errors to stderr. Assign a separate run ID to every actual execution. The examples other than the labeled reporter fixtures are synthetic.

Try the [ranking comparison](BASELINE_COMPARISON.md) with and without the changed component. Read [example results](EXAMPLE_OUTPUT.md), the [report format guides](junit-xml-adapter.md), or the [architecture notes](ARCHITECTURE.md) as needed.

For a first evaluation or troubleshooting report, use the [evaluation checklist](EXTERNAL_EVALUATOR_CHECKLIST.md) and [data safety guidance](LIMITATIONS.md).
