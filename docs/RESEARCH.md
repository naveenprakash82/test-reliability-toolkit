# Research behind this toolkit

The project addresses a practical question in test automation: how can evidence from prior executions inform the next investigation? The connections below distinguish what the current code does from broader published research.

| Reference | Relationship to the code |
| --- | --- |
| Naveen Prakash, [Predictive Flakiness Mitigation Using Runtime Test Analytics and Dependency Mapping](https://ieeexplore.ieee.org/abstract/document/11735484/) (IEEE, 2026) | `analyzeRuns` summarizes observed outcomes, timings and retry evidence; `priorityFromDependencies` uses an explicitly supplied component map. These are descriptive building blocks related to the research themes. No trained risk model, telemetry collector, inferred dependency graph or empirical validation of predictive mitigation is implemented. |
| Naveen Prakash, [When a Self-Healing Test Turns Green for the Wrong Reason](https://www.stickyminds.com/article/when-self-healing-test-turns-green-wrong-reason) (StickyMinds, Nov 20, 2026) | The article discusses why a green result after automated repair is not sufficient evidence of correct behavior. The adapters preserve failure and retry evidence rather than equating recovered passes with clean passes. The toolkit does not modify locators, validate business behavior or perform self-healing. |
| Naveen Prakash, [API Contract Testing: Catch Breaking Changes Before They Break Consumers](https://dzone.com/articles/api-contract-testing) (DZone, Dec 8, 2026) | The separate synthetic API contract example illustrates type and enum compatibility. It is a related engineering demonstration, not part of the reliability scorer or a reproduction of the production results reported in the article. |
| Naveen Prakash, *LLM-Assisted Root Cause Analysis of Flaky Tests Using Runtime Analytics and Dependency Mapping* (PNSQC 2026, accepted paper; final proceedings record to be confirmed) | The manuscript proposes combining telemetry, dependency relationships, historical evidence and LLM-assisted diagnosis. This is a possible future direction, not a current toolkit feature or validated diagnosis result. |

The IEEE connection is based on the publication reference and available author material rather than the full publisher copy. The PNSQC description is based on the available author manuscript, not a verified proceedings edition. No results or performance figures from these works are attributed to the toolkit.

## Current scope and future evaluation

The current implementation reads local test reports, summarizes evidence and orders investigations with a deterministic heuristic. The [public RAFT dataset evaluation](https://github.com/naveenprakash82/test-reliability-toolkit/tree/main/evaluation) checks aggregate count preservation and compares rankings across resource conditions, without a component map or chronological execution history. A future predictive study would need a public dataset with chronological execution history, a defined target outcome, a leakage-free evaluation split, comparable baselines, and independently reviewed results. The LLM-assisted diagnosis direction would additionally need labeled failure evidence and expert validation.

See [architecture](ARCHITECTURE.md) for decisions, [dependency scoring](dependency-prioritization.md) for the implemented weights, and the [evaluation checklist](EXTERNAL_EVALUATOR_CHECKLIST.md) for how to try the tool.
