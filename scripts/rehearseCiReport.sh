#!/usr/bin/env bash
# Controlled check of the example's report producer and manifest semantics.
# Historical reporters run only browserless local assertions in temporary projects.
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
example="$root/examples/github-actions"
scratch="$(mktemp -d)"
trap 'rm -rf "$scratch"' EXIT
current="$(node -p 'require(process.argv[1]).version' "$root/demo/browser/node_modules/@playwright/test/package.json")"

export GITHUB_REPOSITORY='example/controlled'
export GITHUB_WORKFLOW_REF='example/controlled/.github/workflows/playwright-report.yml@refs/heads/main'
export GITHUB_SHA='synthetic-revision'
export GITHUB_REF_NAME=main
export GITHUB_JOB=playwright
export GITHUB_RUN_ATTEMPT=1

rehearse() (
  version="$1"
  work="$scratch/$version"
  mkdir -p "$work/project/scripts" "$work/history/"{pass,fail,copy,broken,empty}
  cp "$root/demo/browser/package.json" "$work/project/package.json"
  if [[ "$version" == "$current" ]]; then
    ln -s "$root/demo/browser/node_modules" "$work/project/node_modules"
  else
    # Keep pinned historical test dependencies out of the shipped package and lockfiles.
    npm install --prefix "$work/project" --no-save --package-lock=false --ignore-scripts \
      --no-audit --no-fund "@playwright/test@$version"
  fi
  cp "$example/run-playwright-report.sh" "$work/project/scripts/"
  cp "$example/rehearsal.spec.js" "$work/project/"
  cp "$example/rehearsal.config.js" "$work/project/playwright.config.js"
  cd "$work/project"

  collect() {
    local id="$1" folder="$2" expected="$3" status=0
    GITHUB_RUN_ID="$id" bash scripts/run-playwright-report.sh || status=$?
    test "$status" -eq "$expected"
    cp reliability-report/{results.json,provenance.json} "$work/history/$folder/"
  }

  DEMO_FAIL=0 DEMO_IMPORT_FAIL=0 DEMO_EMPTY=0 collect 1001 pass 0
  DEMO_FAIL=1 DEMO_IMPORT_FAIL=0 DEMO_EMPTY=0 collect 1002 fail 1
  DEMO_FAIL=0 DEMO_IMPORT_FAIL=1 DEMO_EMPTY=0 collect 1004 broken 1
  DEMO_FAIL=0 DEMO_IMPORT_FAIL=0 DEMO_EMPTY=1 collect 1005 empty 1

  # Simulate retrieval of an earlier artifact after an unrelated partial rerun.
  # A distinct file with the same bytes and a different manifest run ID is warned
  # about, not automatically deduplicated.
  cp "$work/history/fail/"{results.json,provenance.json} "$work/history/copy/"
  printf '{"format":"playwright","runs":[{"runId":"1001","file":"pass/results.json"},{"runId":"1002","file":"fail/results.json"}]}\n' > "$work/history/manifest.json"
  node "$root/bin/test-reliability-toolkit.js" analyze:manifest "$work/history/manifest.json" > "$work/normal.json"
  printf '{"format":"playwright","runs":[{"runId":"1001","file":"pass/results.json"},{"runId":"1002","file":"fail/results.json"},{"runId":"1003","file":"copy/results.json"}]}\n' > "$work/history/copied.json"
  node "$root/bin/test-reliability-toolkit.js" analyze:manifest "$work/history/copied.json" > "$work/copied.json" 2> "$work/copied.err"
  printf '{"format":"playwright","runs":[{"runId":"1001","file":"pass/results.json"},{"runId":"1002","file":"fail/results.json"},{"runId":"1004","file":"broken/results.json"},{"runId":"1005","file":"empty/results.json"}]}\n' > "$work/history/gaps.json"
  node "$root/bin/test-reliability-toolkit.js" analyze:manifest "$work/history/gaps.json" > "$work/gaps.json"

  node - "$work" "$version" <<'NODE'
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');
const [root, version] = process.argv.slice(2);
const read = file => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
for (const [folder, id, exitCode] of [['pass', '1001', 0], ['fail', '1002', 1], ['broken', '1004', 1], ['empty', '1005', 1]]) {
  const provenance = read('history/' + folder + '/provenance.json');
  const report = fs.readFileSync(path.join(root, 'history', folder, 'results.json'));
  assert.equal(provenance.runId, id);
  assert.equal(provenance.attempt, '1');
  assert.equal(provenance.job, 'playwright');
  assert.equal(provenance.exitCode, exitCode);
  assert.equal(provenance.reporterVersion, version);
  assert.equal(provenance.sha256, crypto.createHash('sha256').update(report).digest('hex'));
}
const normal = read('normal.json');
assert.equal(normal.runCount, 2);
assert.equal(normal.tests.length, 1);
assert.deepEqual([normal.tests[0].passed, normal.tests[0].failed, normal.tests[0].failureRate], [1, 1, 0.5]);
assert.equal(normal.tests[0].insufficientEvidence, true);
assert.deepEqual(read('history/copy/provenance.json'), read('history/fail/provenance.json'));
assert.match(fs.readFileSync(path.join(root, 'copied.err'), 'utf8'), /runs "1002" and "1003" are byte-identical/);
const copied = read('copied.json');
assert.equal(copied.runCount, 3);
assert.equal(copied.tests.length, 1);
assert.deepEqual([copied.tests[0].passed, copied.tests[0].failed, copied.tests[0].failureRate], [1, 2, 2 / 3]);
const gaps = read('gaps.json');
assert.equal(gaps.runCount, 4);
assert.equal(gaps.tests.length, 1);
assert.deepEqual(gaps.tests[0].missingRuns, ['1004', '1005']);
assert.deepEqual([gaps.tests[0].passed, gaps.tests[0].failed, gaps.tests[0].skipped, gaps.tests[0].failureRate], [1, 1, 0, 0.5]);
console.log('Playwright ' + version + ': pass/fail reports and exit codes; copied report warns and counts again; broken import and empty run are missing observations.');
NODE
)

for version in 1.40.0 1.43.0 1.44.0 "$current"; do
  rehearse "$version"
done
