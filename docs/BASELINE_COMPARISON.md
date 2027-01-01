# Compare the priority heuristic with a minimal baseline

The dependency-aware score is a transparent **investigation ordering**, not a validated predictor. This command compares its ranking with a simpler one that sorts observed tests by their historical failure rate.

## Example: change the investigation order

Use the same six synthetic test results and dependency map in both commands. Checkout failed twice in three executions; login failed once. Login maps to `authentication` and `session`, while checkout maps to `cart` and `payments`.

Without a component change:

```sh
node bin/test-reliability-toolkit.js compare:priorities examples/ranking-demo-runs.json examples/sample-dependencies.json
```

After an authentication change:

```sh
node bin/test-reliability-toolkit.js compare:priorities examples/ranking-demo-runs.json examples/sample-dependencies.json examples/sample-changed-components.json
```

| Test | Observed failures | Failure-rate rank (both runs) | Score before change | Score after change | Rank after change |
|---|---:|---:|---:|---:|---:|
| Login | 1/3 (33.3%) | 2 | 37 | 67 | 1 |
| Checkout | 2/3 (66.7%) | 1 | 51 | 51 | 2 |

Without changed components, both methods put checkout first. Adding `authentication` changes only the login score: it gains 30 points for matching a changed component. The observed failure rates and baseline order remain unchanged. The heuristic now puts login first so the engineer can investigate a test touching the changed component before a historically less reliable test not mapped to that change.

The output includes both ranks, observed failure rates, execution counts, changed components, and rank differences. A positive rank difference means the heuristic placed a test earlier, not that it performed better. For login, the second command returns `heuristicRank: 1`, `failureRateRank: 2`, `rankDifference: 1` and `priorityScore: 67`.

These invented results demonstrate the scoring rule, not predictive accuracy, causality, or the effect of using it in production. All tests should still run according to the team's release policy.

An unobserved test is placed last by the failure-rate baseline; the heuristic may rank it earlier if its dependency map matches a changed component. This makes the difference visible, but neither strategy can be called more accurate without independently labelled future outcomes.

## Public dataset evaluation

The [public RAFT dataset evaluation](https://github.com/naveenprakash82/test-reliability-toolkit/tree/main/evaluation) compared both rankings using aggregate test outcomes under two resource conditions. Both retrieved 3 of 22 held-out mixed-outcome tests within the top 10 per project. The dataset has no component map, so the dependency signal could not be evaluated. This is not evidence of predictive superiority.

## What a predictive evaluation would need

1. Clearly specified CI runs with fixed time ordering; use only history available **before** a target run to rank tests.
2. A reproducible, permitted dataset and documented missing/skip behavior.
3. Ground-truth outcomes on held-out runs, comparable investigation budget (such as first 5 or 10 tests), and meaningful top-k retrieval or effort measures.
4. Baselines beyond failure frequency where justified, including random or changed-component-only sorting.
5. Cases where the heuristic loses, plus uncertainty from small histories, mapping errors and dataset selection.

Do not derive predictive-accuracy claims from this diagnostic comparison.
