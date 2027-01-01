# Example results

The examples on this page use invented inputs. The repository also includes labeled reporter fixtures from controlled test runs.

## Run-history summary

```bash
node bin/test-reliability-toolkit.js analyze examples/sample-runs.json
```

The output includes two test summaries:

| Test | Passed | Failed | Executed | Failure rate | Classification | Average duration | Duration coverage |
| --- | ---: | ---: | ---: | ---: | --- | ---: | ---: |
| sample checkout | 3 | 0 | 3 | 0 | consistently-passing | 90 ms | 100% |
| sample login | 2 | 1 | 3 | 33.3% | mixed-outcomes | 140 ms | 100% |

The utility emits JSON with additional fields, including `skipped`, `durationSampleCount`, and `insufficientEvidence`. The failure rate is a summary of the observed sample, not a forecast.

## Dependency-based priority

```bash
node bin/test-reliability-toolkit.js prioritize examples/sample-runs.json examples/sample-dependencies.json examples/sample-changed-components.json
```

The synthetic component change list contains `authentication`. The `sample login` test maps to that component and has mixed pass/fail outcomes, so the current heuristic ranks it above `sample checkout`. The score is an ordering aid only.

The component dependencies are entered manually. The tool neither scans source code nor confirms that a component change caused a failure.

## Dataset evaluation

The [public RAFT dataset evaluation](https://github.com/naveenprakash82/test-reliability-toolkit/tree/main/evaluation) compared both rankings using aggregate test outcomes under two resource conditions. Both retrieved 3 of 22 held-out mixed-outcome tests within the top 10 per project. The dataset has no component map, so the dependency signal could not be evaluated. This is not evidence of predictive superiority.
