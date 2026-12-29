#!/usr/bin/env bash
# Controlled local check of the example's report producer and manifest semantics.
# The browser demo dependencies must already be installed; no browser is launched.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
example="$root/examples/github-actions"
scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT
mkdir -p "$scratch/project/scripts" "$scratch/history/pass" "$scratch/history/fail"
cp "$root/demo/browser/package.json" "$scratch/project/package.json"
ln -s "$root/demo/browser/node_modules" "$scratch/project/node_modules"
cp "$example/run-playwright-report.sh" "$scratch/project/scripts/"
cp "$example/rehearsal.spec.js" "$scratch/project/"
cp "$example/rehearsal.config.js" "$scratch/project/playwright.config.js"
cd "$scratch/project"

export GITHUB_REPOSITORY='example/controlled'
export GITHUB_WORKFLOW_REF='example/controlled/.github/workflows/playwright-report.yml@refs/heads/main'
export GITHUB_SHA='synthetic-revision'
export GITHUB_REF_NAME=main
export GITHUB_JOB=playwright
export GITHUB_RUN_ATTEMPT=1
GITHUB_RUN_ID=1001 DEMO_FAIL=0 bash scripts/run-playwright-report.sh
cp reliability-report/{results.json,provenance.json} "$scratch/history/pass/"
printf '{"format":"playwright","runs":[{"runId":"1001","file":"pass/results.json"}]}\n' > "$scratch/history/manifest.json"
node "$root/bin/test-reliability-toolkit.js" analyze:manifest "$scratch/history/manifest.json" > "$scratch/first.json"
status=0
GITHUB_RUN_ID=1002 DEMO_FAIL=1 bash scripts/run-playwright-report.sh || status=$?
test "$status" -eq 1
cp reliability-report/{results.json,provenance.json} "$scratch/history/fail/"
printf '{"format":"playwright","runs":[{"runId":"1001","file":"pass/results.json"},{"runId":"1002","file":"fail/results.json"}]}\n' > "$scratch/history/manifest.json"
node "$root/bin/test-reliability-toolkit.js" analyze:manifest "$scratch/history/manifest.json" > "$scratch/second.json"

# A partial rerun of another job has no NEW reporter artifact. Do not add the old
# report again under run 1002 attempt 2. The manifest contains the two actual runs.
mkdir "$scratch/history/partial-attempt-2"
test ! -e "$scratch/history/partial-attempt-2/results.json"
# A copied attempt-1 artifact still carries attempt-1 provenance.
cp "$scratch/history/fail/"{results.json,provenance.json} "$scratch/history/partial-attempt-2/"
node "$root/bin/test-reliability-toolkit.js" analyze:manifest "$scratch/history/manifest.json" > "$scratch/partial.json"
node - "$scratch" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const root = process.argv[2];
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
for (const [folder, id, exitCode] of [['pass', '1001', 0], ['fail', '1002', 1]]) {
  const provenance = read('history/' + folder + '/provenance.json');
  const report = fs.readFileSync(path.join(root, 'history', folder, 'results.json'));
  assert.equal(provenance.runId, id);
  assert.equal(provenance.attempt, '1');
  assert.equal(provenance.job, 'playwright');
  assert.equal(provenance.exitCode, exitCode);
  assert.equal(provenance.reporterVersion, '1.66.1');
  assert.equal(provenance.sha256, crypto.createHash('sha256').update(report).digest('hex'));
}
const first = read('first.json');
const second = read('second.json');
assert.equal(first.runCount, 1);
assert.equal(first.tests[0].insufficientEvidence, true);
assert.equal(second.runCount, 2);
assert.equal(second.tests.length, 1);
assert.deepEqual([second.tests[0].passed, second.tests[0].failed, second.tests[0].failureRate], [1, 1, 0.5]);
const prior = read('history/fail/provenance.json');
const copied = read('history/partial-attempt-2/provenance.json');
assert.deepEqual(copied, prior);
assert.notEqual(copied.attempt, '2');
assert.deepEqual(read('partial.json'), second);
console.log('CI report rehearsal: pass exit 0, deliberate failure exit 1; native reports retained; one pass and one failure; simulated unrelated rerun contributes no report.');
NODE
