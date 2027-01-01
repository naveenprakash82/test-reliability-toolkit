# Public dataset evaluation: RAFT

Source: Silva, Gruber, Gokhale, Arteca, Turcotte, D'Amorim, Lam, Winter and Bell, *The Effects of Computational Resources on Flaky Tests (Artifact)*, Zenodo v1 (2023), [DOI: 10.5281/zenodo.10015435](https://doi.org/10.5281/zenodo.10015435), CC BY 4.0. The original artifact remains with its authors. Only an evaluator and derived aggregate results are committed here.

## Reproduce

From the repository root, with Python 3.11+ and Node.js 22.19+:

```sh
curl --fail --location 'https://zenodo.org/records/10015435/files/Analysis%20and%20Processed%20Test%20Results.tgz?download=1' -o /tmp/raft.tgz
python3 evaluation/prepare_raft.py /tmp/raft.tgz > /tmp/raft-subset.json
node evaluation/evaluate_raft.js < /tmp/raft-subset.json > /tmp/raft-results.json
diff -u evaluation/raft-results.json /tmp/raft-results.json
```

The archive is 16.6 MB and is verified against SHA-256 `ab6ab05823c6453409832ec66aa13c1cb8e20b7c51747dfe9e849fa30d825f4c`; the publisher's listed MD5 is `9f3bfb25d0f83c5991a58fd6587e35f8`. No source project is executed and no raw logs are committed.

## Method

The artifact's `results-js.csv` provides per-test, per-resource-configuration counts of runs and errors/failures. Match the exact project, revision and test-name fields under the unthrottled configuration (`01noThrottling.sh`) and low-CPU configuration (`02CPUThrottling.sh`). Include every matched project/revision with 10–100 matched test names to bound memory. Selection uses test counts only, not failure outcomes.

The dataset provides counts rather than original per-run IDs, order, retries or separate skip records. Replay the measured failure count and the remaining non-failure count into the toolkit, treating non-failures as passes for this evaluation only. The internal observation IDs are deterministic bookkeeping, not actual CI executions or a chronology. Do not derive missing-run coverage, retry behavior or timing from them. Assert every resulting tested/pass/fail count matches the source aggregates.

For each project, rank tests using the unthrottled data only. Compare the current heuristic against descending historical failure frequency, using the toolkit's own baseline implementation. Neither ranking receives a dependency map: no such test-component mapping or changed-component list accompanies these counts. The outcome of interest is a mix of failures and non-failures in the low-CPU condition. Compute average precision (AP) per project, macro-average AP over projects with at least one positive, and number of positives among the top 10 tests per project. Use existing deterministic tie handling. This is a cross-condition descriptive ranking exercise, not chronological prediction.

## Actual result (Dec 25, 2026 UTC)

| Metric | Result |
| --- | ---: |
| Projects/revisions | 12 |
| Matched tests | 523 |
| Unthrottled observations | 155,454 |
| Low-CPU observations | 155,666 |
| Aggregate count mismatches | 0 |
| Mixed outcomes in unthrottled data | 2 |
| Mixed outcomes in low-CPU data | 22 |
| Projects with low-CPU mixed outcomes | 4 |
| Heuristic macro AP | 0.1537 |
| Failure-frequency macro AP | 0.1508 |
| Heuristic top-10 mixed hits | 3/22 |
| Failure-frequency top-10 mixed hits | 3/22 |

See the complete [machine-readable output](raft-results.json). Both rankings performed poorly at identifying mixed outcomes under the changed resource condition; both retrieved 3 of 22 held-out mixed-outcome tests in the top 10 per project. The tiny AP difference is not evidence of predictive superiority. The dependency-aware portion of the ranking could not be assessed because the dataset provides no mapping. The exercise validates descriptive count preservation and demonstrates a reproducible baseline comparison, but not independent adoption, calibrated predictions, diagnosis accuracy, or effectiveness in a production CI system.

A stronger follow-up would use individual timestamped, fixed-revision executions, independently obtained dependency/change data, and held-out projects or time periods. Predefine metrics and have the maintainer review the protocol before tuning.
