# ADR 0003: Descriptive outcomes and separate ranking

**Status:** Recorded implementation; rationale pending maintainer review.

**Decision:** Store one final result per test/run, with retries as additional evidence. Count skips and absent tests separately. Keep investigation ranking separate from descriptive statistics and expose its fixed weights.

**Alternatives:** Counting retries as independent executions inflates the history denominator. A black-box classifier would require labeled training data and validation. Automatic dependency discovery would require instrumentation or source analysis.

**Trade-off:** The summary does not attribute cause or estimate a calibrated future probability. The heuristic may miss flaky tests; the public aggregate evaluation compares it with a simple baseline and reports the limitation.
