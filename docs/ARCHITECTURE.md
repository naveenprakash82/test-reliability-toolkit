# Architecture and design choices

The boundary is a normalized result. Each adapter reads a runner-specific report and returns records that the rest of the toolkit can use without depending on that runner.

```text
Local reports              Common records                  Outputs
Jest JSON --------+
Playwright JSON --+--> adapter --> testId, runId, outcome --> run summary
JUnit XML ------/                  timing, retry metadata    |--> missing-run coverage
                                                            |
                              explicit component map ------+--> investigation ranking
```

## Decisions

### One record per test per run

A retry is part of the same execution, not another CI run. A recovered pass contributes a pass with retry evidence; an exhausted retry remains a failure. This keeps the run denominator meaningful and lets engineers distinguish pass-on-retry from a clean pass.

The adapter constructs test identity using reporter-provided suite/class/name or file/title fields. Run identity is supplied by the caller. Both identities preserve their original text, including surrounding whitespace, case and Unicode representation. Blank and non-string IDs are rejected. Composite identifiers that cannot be unambiguously split at the reserved ` :: ` separator are rejected with their exact components, report and run rather than rewritten. Unspaced `::` is supported when the resulting tuple is unambiguous. Duplicate pairs are rejected. The toolkit does not guess when a renamed test or relocated suite represents the same test.

### Separate missing, skipped and unavailable evidence

A skipped test has a recorded outcome; an absent test has no recorded outcome for that run. Batch analysis tracks both. The summary includes duration coverage, retry counts and an insufficient-evidence flag (fewer than three executed runs). That threshold is a reporting convention, not a statistical confidence interval.

### Parse narrowly and reject contradictions

The adapters implement only documented reporter structures. They reject contradictory outcomes or declared counts. The JUnit parser rejects DTDs, processing instructions and unsupported namespaces; the exact Surefire schema hint is accepted only as inert metadata. No external schema is fetched. JUnit reports are capped at 1 MiB, 100 suites and 5,000 testcases; batch and manifest paths have additional byte and run limits.

The manifest resolves relative paths under its own directory, rejects duplicate resolved paths, and warns about byte-identical reports (using raw bytes) and checks potential hard-link aliases using precise BigInt device/inode metadata, link counts and matching raw-byte digests. Physical alias detection is best-effort on filesystems with unreliable metadata. It cannot prove that those reports came from separate CI executions. Keep the original artifacts and use stable run IDs.

### Keep scoring inspectable

A component map is explicit input, not inferred from source code. The priority score combines observed failure rate (up to 40 points), mixed outcomes (20), changed-component impact (30) and mapped component breadth (up to 10). The sorting rules and limitations are in [dependency prioritization](dependency-prioritization.md); compare with [a simple baseline](BASELINE_COMPARISON.md).

### Keep installation small

The core package contains the CLI, adapters, analyzer and ranking logic. Its XML parser is the only direct runtime dependency. The optional browser demonstration remains separately installed; PR #16 proposes migrating it from WebdriverIO to Playwright to resolve transitive advisories. The package smoke test packs and installs the tarball in a clean consumer directory, then runs the CLI on known inputs.

## Source layout

- [CLI dispatcher](../bin/test-reliability-toolkit.js)
- [Run analyzer](../src/reliability/analyzeRuns.js)
- [Batch analysis](../src/reliability/batchAnalysis.js) and [manifest reader](../src/reliability/manifestAnalysis.js)
- [Jest](../src/reliability/jestJsonAdapter.js), [Playwright](../src/reliability/playwrightJsonAdapter.js) and [JUnit](../src/reliability/junitXmlAdapter.js) adapters
- [Priority ranking](../src/reliability/priorityFromDependencies.js)

The toolkit is a local analysis utility. It does not retrieve CI artifacts, maintain a database, establish root causes or predict defects. See the [evaluation checklist](EXTERNAL_EVALUATOR_CHECKLIST.md) to test the current scope before integrating it.

## Decision records

- [Exact identity handling](adr/0001-identities.md)
- [Bounded file loading and errors](adr/0002-report-loading.md)
- [Outcome and ranking semantics](adr/0003-outcomes-and-ranking.md)
- [Package boundary](adr/0004-package-boundary.md)

See also [scope and data safety](LIMITATIONS.md).
