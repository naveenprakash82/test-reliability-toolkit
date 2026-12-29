const { validateId, composeTestId } = require('./identity');

const ATTEMPT_STATUSES = ['passed', 'failed', 'timedOut', 'interrupted', 'skipped'];

function attemptOutcome(status, expected) {
  if (status === 'skipped' || status === 'interrupted') return 'skipped';
  // A retry can change expectedStatus to skipped after an earlier pass.
  if (expected === 'skipped' && status === 'passed') return 'passed';
  return status === expected ? 'passed' : 'failed';
}

/**
 * Convert Playwright's built-in JSON reporter output to analyzeRuns records.
 * Any completed attempt matching the expected status counts as a pass;
 * mixed completed outcomes count as flaky regardless of attempt order.
 * Retries remain within one execution.
 */
function playwrightJsonToRecords(report, runId) {
  validateId(runId, 'runId');
  if (!report || !Array.isArray(report.suites)) throw new TypeError('Expected a Playwright JSON report with suites');
  const records = [];
  const seen = new Set();

  function visit(suite, titles = []) {
    if (!suite || typeof suite !== 'object' || Array.isArray(suite)) throw new TypeError('Invalid suite');
    // Playwright omits "suites" when a suite contains no nested describe blocks.
    const { specs, suites = [] } = suite;
    if (!Array.isArray(specs) || !Array.isArray(suites)) {
      throw new TypeError('Each suite needs a specs array; specs and suites must be arrays');
    }
    if (suite.title !== undefined && typeof suite.title !== 'string') throw new TypeError('Invalid suite title');
    if (suite.file !== undefined && typeof suite.file !== 'string') throw new TypeError('Invalid suite file');
    const nextTitles = suite.title ? [...titles, suite.title] : titles;
    for (const spec of specs) {
      if (!spec || typeof spec.title !== 'string' || !spec.title.trim() || !Array.isArray(spec.tests)) {
        throw new TypeError('Each spec needs a title and tests array');
      }
      for (const test of spec.tests) {
        if (!test || typeof test.projectName !== 'string' || !Array.isArray(test.results)) {
          throw new TypeError('Each test needs projectName and results array');
        }
        if (spec.file !== undefined && typeof spec.file !== 'string') throw new TypeError('Invalid spec file');
        const id = composeTestId([spec.file || suite.file || '', ...nextTitles, spec.title, test.projectName]);
        if (seen.has(id)) throw new Error('Duplicate test identifier in report: ' + id);
        seen.add(id);
        // test.fail() makes "failed" the expected status. Older hand-written
        // reports may omit the field, which means an ordinary passing test.
        const expected = test.expectedStatus === undefined ? 'passed' : test.expectedStatus;
        if (!ATTEMPT_STATUSES.includes(expected)) {
          throw new TypeError('Unsupported Playwright expected status: ' + String(expected));
        }
        for (const attempt of test.results) {
          if (!attempt || !ATTEMPT_STATUSES.includes(attempt.status)) {
            throw new TypeError('Unsupported Playwright attempt status: ' + String(attempt?.status));
          }
        }
        // Serial-group reruns can fail after an earlier pass. Keep any
        // completed expected outcome, but never turn a skipped retry into a pass.
        const outcomes = test.results.map(attempt => attemptOutcome(attempt.status, expected));
        const deciding = outcomes.includes('passed') ? 'passed' : 'failed';
        const final = test.results[outcomes.lastIndexOf(deciding)];
        const outcome = final ? deciding
          : test.results.length > 0 || test.status === 'skipped' ? 'skipped' : null;
        if (!outcome) throw new TypeError('Unsupported Playwright status: ' + String(test.status));
        const flaky = outcome === 'passed' && outcomes.includes('failed');
        // Playwright labels a completed pass or failure followed by an expected
        // skip as flaky; preserve the completed outcome, not a synthetic failure/pass.
        const expectedSkip = final && expected === 'skipped' &&
          test.results.some(attempt => attempt.status === 'skipped');
        if (test.status === 'flaky' && !flaky && !expectedSkip) {
          throw new TypeError('Playwright flaky status requires mixed completed outcomes or a completed attempt and an expected skip');
        }
        const record = { testId: id, runId, outcome, attemptCount: test.results.length, retryCount: Math.max(0, test.results.length - 1), flaky };
        if (outcome !== 'skipped' && final && final.duration != null) {
          if (!Number.isFinite(final.duration) || final.duration < 0) throw new TypeError('Invalid test duration');
          record.durationMs = final.duration;
        }
        records.push(record);
      }
    }
    for (const child of suites) visit(child, nextTitles);
  }
  for (const suite of report.suites) visit(suite);
  return records;
}
module.exports = { playwrightJsonToRecords };
