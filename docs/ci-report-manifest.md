# Analyze repeated CI runs

The toolkit analyzes local reports from separate executions. It does not download artifacts, infer whether executions are comparable, or maintain a history database.

## 1. Copy the report workflow and script

Start with a Playwright project whose dependencies and tests are already working. Copy [the workflow](../examples/github-actions/playwright-report.yml) to `.github/workflows/playwright-report.yml` and [the report script](../examples/github-actions/run-playwright-report.sh) to `scripts/run-playwright-report.sh` in that project. It uses Ubuntu, Node.js 22, the project's locked Playwright version and Chromium. Adjust the browser installation, workflow branch and project settings to match your suite. Do not add a second CI workflow if your existing test job can use the same report and upload steps.

The workflow keeps failed test steps red and uploads a native JSON report and provenance when available.

## 2. Download reports

In the **test project** directory, with GitHub CLI authenticated for the repository:

```sh
gh run list --workflow playwright-report.yml --branch main --status completed --limit 10 --json databaseId,attempt,headSha,conclusion,event,url
```

Choose a bounded set of compatible completed executions from the same workflow, branch and event, keeping failures as well as successes. Check the test job actually ran, the reporter version and configuration are comparable, and which attempt produced each artifact. For example, if runs 1001 and 1002 used the sample workflow and each produced attempt 1:

```sh
gh run download 1001 --name playwright-1001-1-playwright --dir history/1001-1
gh run download 1002 --name playwright-1002-1-playwright --dir history/1002-1
```

Replace these illustrative IDs with your actual IDs. Keep the download directories separate, inspect the provenance files, and verify the report hash (compare the printed hash with `provenance.json`):

```sh
node -e "console.log(require('node:crypto').createHash('sha256').update(require('node:fs').readFileSync('history/1001-1/results.json')).digest('hex'))"
```

Do not download confidential artifacts into a public repository.

## 3. Write the manifest

Create `history/manifest.json`:

```json
{
  "format": "playwright",
  "runs": [
    { "runId": "1001", "file": "1001-1/results.json" },
    { "runId": "1002", "file": "1002-1/results.json" }
  ]
}
```

The manifest uses paths relative to its location.

## 4. Analyze

Run the analysis from the test project with a [locally installed toolkit CLI](GETTING_STARTED.md), or pass the manifest's absolute path to the executable in the toolkit checkout:

```sh
npm exec --offline -- test-reliability-toolkit analyze:manifest history/manifest.json
```

Keep the source reports, provenance, manifest and analysis together. A test with one pass and one failure has a failure rate of 0.5 and insufficient evidence; this is not a prediction.

## Reruns and troubleshooting

### Reporter configuration and provenance

The script runs the native JSON reporter and writes `reliability-report/results.json` with a companion `provenance.json` containing the workflow run ID, originating attempt, job, commit, branch, reporter version, test command exit code and report hash. A failed test step stays failed; the conditional upload retains its nonempty report and provenance unless the workflow was canceled. Both JSON output environment variables are set for compatibility with older Playwright versions. The `--reporter=json` option replaces the project's configured reporters (for example, HTML). If you need those reports too, adapt the reporter configuration and verify the JSON path before using the upload step. Set retention and access according to your project's requirements; reports may contain sensitive test details.

### Reruns and gaps

GitHub keeps the run ID on a rerun and increments the attempt number. For partial reruns, check the producing job and original artifact rather than assuming the newest workflow attempt produced a fresh report. In the test project's directory, inspect the jobs for the specific attempt (replace the IDs):

```sh
gh api 'repos/{owner}/{repo}/actions/runs/1002/attempts/2/jobs' --jq '.jobs[] | {name, conclusion, started_at, completed_at}'
```

Compare the actual reporter job's attempt and execution times with the report provenance. The artifact names include all three identifiers. For the default comparable history, keep at most one actual report per logical run ID; if the reporter genuinely runs again, choose according to a documented rule (for example, the latest completed reporter attempt) and keep the original failure evidence separately. An unrelated job rerun must not relabel a previous report as a new observation. A distinct attempt may be analyzed separately only if the reporter actually executed and the analysis explicitly accounts for reruns.

If an artifact is missing, expired, canceled, or incompatible, record the gap with its run ID and reason; do not count it as a success, skip, or additional observation. The toolkit cannot infer missing entire reports or verify that run IDs match underlying CI executions. Distinct byte-identical files under different run IDs produce a warning but are still counted separately. Compare the producing job, run ID, attempt and hash before adding a report; the toolkit does not automatically prevent duplicate observations.

A broken test import or a run that discovers no tests can produce valid JSON with no test records. If that report is included in the manifest, it contributes to `runCount`; tests present in other runs list its run ID in `missingRuns`, not as failures or skips. If no report contains a test, there is no test summary for it. Check `exitCode` in the companion `provenance.json` and the native report's errors and suite contents. A nonzero exit code with no executed tests may indicate a setup, discovery or import failure, not an assertion failure. Investigate and record such gaps; the toolkit does not interpret the provenance or infer a missing entire report.

GitHub references: [run history](https://cli.github.com/manual/gh_run_list), [artifact downloads](https://cli.github.com/manual/gh_run_download), [run ID and attempt variables](https://docs.github.com/en/actions/reference/workflows-and-actions/variables), and [rerunning jobs](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs).

## Rehearse before applying to your own project

In the toolkit checkout (Linux/macOS with Bash, Node.js and npm):

```sh
npm ci
npm ci --prefix demo/browser
bash scripts/rehearseCiReport.sh
```

The rehearsal uses temporary projects with real Playwright 1.40.0, 1.43.0, 1.44.0 and the version locked by the browser demo (currently 1.66.1). It requires npm registry access for the three historical versions, which are used only for controlled browserless tests, not shipped dependencies. For each version it checks native JSON and provenance for a pass, deliberate assertion failure, broken import and empty test discovery. The pass/fail manifest produces one pass and one failure; adding a copy of the failing report under a different run ID emits the byte-identical warning and produces two failures. Including the two no-test reports instead records two missing runs without changing the failure rate. The copied provenance still identifies the original attempt. This checks the script and collection convention; artifact upload/download and actual partial reruns in a separate GitHub repository remain release validation, not results of this rehearsal.

## Other reporter formats and bounds

The [synthetic Jest manifest](../examples/report-manifest.json) and [synthetic JUnit manifest](../examples/junit-report-manifest.json) can be run from the toolkit checkout:

```sh
node bin/test-reliability-toolkit.js analyze:manifest examples/report-manifest.json
node bin/test-reliability-toolkit.js analyze:manifest examples/junit-report-manifest.json
```

- One format per manifest (`jest`, `playwright` or `junit`); distinct run IDs and relative paths within the manifest directory; 1–100 runs.
- A missing test within a supplied report is different from an explicitly skipped test. The tool cannot infer a missing entire report.
- Manifest size limit 1 MiB, each report 20 MiB, total 32 MiB; JUnit report limit 1 MiB and [documented XML subset](junit-xml-adapter.md).
- Review [scope and data safety](LIMITATIONS.md) before sharing any data or using the output in a release decision.
