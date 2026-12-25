# Getting started

Requires Node.js 22.19 or later and npm. Start with the real Maestro example in the [README](../README.md).

## Install the CLI from a local tarball

From a fresh checkout:

```sh
npm pack --pack-destination /tmp
mkdir -p /tmp/reliability-evaluation
cd /tmp/reliability-evaluation
npm init -y
npm install /tmp/test-reliability-toolkit-1.1.0.tgz
npm exec --offline -- test-reliability-toolkit --help
```

Run the same Maestro example from that fresh consumer directory:

```sh
f=node_modules/test-reliability-toolkit/test/fixtures/maestro-android
npm exec --offline -- test-reliability-toolkit analyze:batch junit maestro-pass "$f/pass.xml" maestro-fail "$f/fail.xml"
```

The runtime contains only its report parser dependencies. No npm publication is needed to test this tarball.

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
node bin/test-reliability-toolkit.js compare:priorities examples/sample-runs.json examples/sample-dependencies.json examples/sample-changed-components.json
```

The CLI writes JSON to stdout and warnings or errors to stderr. Assign a separate run ID to every actual execution. The examples other than the labeled reporter fixtures are synthetic.

Read [example results](EXAMPLE_OUTPUT.md), the [report format guides](junit-xml-adapter.md), or the [architecture notes](ARCHITECTURE.md) as needed.

For a first evaluation or troubleshooting report, use the [evaluation checklist](EXTERNAL_EVALUATOR_CHECKLIST.md) and [data safety guidance](LIMITATIONS.md).
