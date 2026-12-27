# Actual Playwright JSON reporter fixtures

Generated December 26, 2026 (US Pacific) with `@playwright/test` **1.66.1** and **1.40.0**, Node.js 22.24.0, on Linux. These are controlled test cases run through the real JSON reporter, not employer data or naturally flaky tests. They launch no browser and use no network.

To regenerate, copy `generator/` into a separate scratch directory, then:

```sh
npm init -y
npm install --save-dev --save-exact @playwright/test@1.66.1
PLAYWRIGHT_JSON_OUTPUT_NAME=report.json npx playwright test --reporter=json
```

Exit 1 is expected because some tests deliberately fail. Each report contains ten tests in two projects: per project, four expected results, one skip, three unexpected results and two recovered on retry. `top-level.spec.js` has no `test.describe`, so its suite has no `suites` property.

The only edits replace the scratch directory with `/workspace` and, where present, the Node.js executable path with `node`. IDs, timings, statuses and error text are otherwise unmodified and will vary between runs.

## Independent reporter and cancellation checks

The additional `independent-playwright-1.50.0.json` was generated with Node.js 24.24.0, Playwright 1.50.0 and two configured browser projects (the tests are browserless). Copy `independent-generator/` to scratch, install `@playwright/test@1.50.0` and run the JSON reporter; intentional test failures yield exit 1. The existing demo generated `browser-demo-1.66.1.json` with the demo's locked Playwright 1.66.1 and Chromium 158.0.8127.0 via its supported `CHROME_BINARY` option. All seven browser tests passed (exit 0).

`interrupted.json` is the supplied SIGINT reproduction (exit 130). Independently generated `interrupted-with-unstarted.json` contains an interrupted test and an unstarted project; both are skipped by the native reporter. `retry-interrupted.json` contains a failed attempt followed by an interrupted retry, reported as unexpected (exit 130). These were generated through Playwright 1.66.1, Node.js 24.24.0 on Linux. For either cancellation-generator spec, copy the directory to scratch and install Playwright 1.66.1, then run:

```sh
rm -f started.marker
PLAYWRIGHT_JSON_OUTPUT_FILE=interrupted.json node node_modules/playwright/cli.js test interrupted.spec.js --project=project-a --reporter=json &
pid=$!
while [ ! -f started.marker ]; do sleep 0.1; done
kill -INT "$pid"
wait "$pid"
```

The retry spec writes the marker on retry only. Expect exit 130. Local scratch and executable paths were replaced with portable placeholders in saved fixtures; statuses, timings and test identities are unchanged.
