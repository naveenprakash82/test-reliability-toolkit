# Contributing

This project analyzes test reports. Focused fixes, reproducible failures, and practical interoperability improvements are welcome.

## Before starting

1. Open an issue describing the problem, expected behavior, and a small reproduction. Check existing issues and pull requests to avoid duplicate work.
2. Use public or synthetic test data. Never share employer source code, internal pipelines, customer information, credentials, or proprietary test reports.
3. Keep the scope narrow and discuss larger changes before implementation.

## Development

Requirements: Node.js 22.19.0 or later, npm, and the pinned Playwright Chromium browser for optional browser tests.

```bash
npm ci
npm run check
npm run lint
npm run test:unit
npm run test:package
# Optional browser demo
npm ci --prefix demo/browser
npm exec --prefix demo/browser -- playwright install chromium --only-shell
npm run test:browser
```

The optional browser and contract examples are documented under [demo/](https://github.com/naveenprakash82/test-reliability-toolkit/tree/main/demo).

Run the analyzer with `node bin/test-reliability-toolkit.js analyze examples/sample-runs.json`. Try the dependency ranking example with `node bin/test-reliability-toolkit.js prioritize examples/sample-runs.json examples/sample-dependencies.json examples/sample-changed-components.json`.

## Pull requests

Keep the PR description short: what changed, why, and how it was tested. Include an example or limitation when it affects behavior. Include a regression test when fixing a bug. Explain whether the behavior is intentionally compatible with a public test-result format.

Keep issue titles, commit messages, and pull request descriptions factual. Support performance, accuracy, and compatibility claims with reproducible tests and clearly described environments.

If AI tools materially assisted with generating code or tests, disclose that help when submitting a contribution, and personally review and verify the result. Contributors are responsible for understanding the change.

## Licensing

The project's original code is distributed under the [MIT License](LICENSE). Third-party components retain their own licenses. Submissions must not include material that you lack permission to contribute.
