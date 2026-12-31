#!/usr/bin/env bash
# Run from a Playwright project root, after npm ci and browser installation.
set -euo pipefail

# Only these two generated files are replaced.
mkdir -p reliability-report
rm -f reliability-report/results.json reliability-report/provenance.json

# The report is useful even when an assertion fails.
status=0
# Older Playwright releases use OUTPUT_NAME instead of OUTPUT_FILE.
PLAYWRIGHT_JSON_OUTPUT_FILE=reliability-report/results.json \
PLAYWRIGHT_JSON_OUTPUT_NAME=reliability-report/results.json \
  npm exec --offline -- playwright test --reporter=json || status=$?

if [[ -s reliability-report/results.json ]]; then
  REPORT_EXIT_CODE="$status" node <<'NODE'
const fs = require('node:fs');
const crypto = require('node:crypto');
const report = fs.readFileSync('reliability-report/results.json');
const provenance = {
  repository: process.env.GITHUB_REPOSITORY,
  workflow: process.env.GITHUB_WORKFLOW_REF,
  runId: process.env.GITHUB_RUN_ID,
  attempt: process.env.GITHUB_RUN_ATTEMPT,
  job: process.env.GITHUB_JOB,
  revision: process.env.GITHUB_SHA,
  branch: process.env.GITHUB_REF_NAME,
  reporterVersion: require('@playwright/test/package.json').version,
  exitCode: Number(process.env.REPORT_EXIT_CODE),
  sha256: crypto.createHash('sha256').update(report).digest('hex')
};
fs.writeFileSync('reliability-report/provenance.json', JSON.stringify(provenance, null, 2) + '\n');
NODE
else
  echo 'No nonempty Playwright JSON report was produced.' >&2
  if [[ "$status" -eq 0 ]]; then
    exit 1
  fi
fi

# Do not turn a failed test step green just to upload its report.
exit "$status"
