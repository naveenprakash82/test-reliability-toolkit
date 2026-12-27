const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { playwrightJsonToRecords } = require('../../src/reliability/playwrightJsonAdapter');

const load = version => {
  const file = path.resolve(__dirname, '../fixtures/playwright-json/playwright-' + version + '.json');
  return { file, report: JSON.parse(fs.readFileSync(file, 'utf8')) };
};

// title: [outcome, flaky, attemptCount]
const expected = {
  'one passing test': ['passed', false, 1],
  'top-level pass': ['passed', false, 1],
  'clean pass': ['passed', false, 1],
  'recovered pass': ['passed', true, 2],
  'exhausted failure': ['failed', false, 2],
  timeout: ['failed', false, 2],
  skipped: ['skipped', false, 1],
  'expected failure': ['passed', false, 1],
  'unexpected pass': ['failed', false, 2],
  'recovered expected failure': ['passed', true, 2]
};

for (const version of ['1.66.1', '1.40.0']) {
  test('real Playwright ' + version + ' report preserves outcomes and retries', () => {
    const { file, report } = load(version);
    assert.ok(report.suites.some(suite => !Object.hasOwn(suite, 'suites')), 'fixture must omit "suites"');
    const records = playwrightJsonToRecords(report, 'controlled');
    const cli = path.resolve(__dirname, '../../src/reliability/playwrightJsonCli.js');
    assert.deepEqual(JSON.parse(execFileSync(process.execPath, [cli, 'controlled', file])), records);
    assert.equal(records.length, 20);
    for (const project of ['project-a', 'project-b']) {
      for (const [title, values] of Object.entries(expected)) {
        const row = records.find(r => r.testId.endsWith(' :: ' + title + ' :: ' + project));
        assert.ok(row, title);
        assert.deepEqual([row.outcome, row.flaky, row.attemptCount], values, title);
      }
    }
    // Playwright's own totals are an independent check on the conversion.
    const count = filter => records.filter(filter).length;
    assert.equal(count(r => r.outcome === 'passed' && !r.flaky), report.stats.expected);
    assert.equal(count(r => r.flaky), report.stats.flaky);
    assert.equal(count(r => r.outcome === 'failed'), report.stats.unexpected);
    assert.equal(count(r => r.outcome === 'skipped'), report.stats.skipped);
  });
}

test('only an omitted suites property is treated as empty', () => {
  const report = suites => ({ suites: [{ title: 'a.spec.js', specs: [], ...suites }] });
  assert.deepEqual(playwrightJsonToRecords(report({}), 'r'), []);
  for (const suites of [null, {}, 'none']) {
    assert.throws(() => playwrightJsonToRecords(report({ suites }), 'r'), /arrays/);
  }
});

test('unknown expected statuses are rejected', () => {
  const report = { suites: [{ title: 'a.spec.js', specs: [{ title: 't', tests: [
    { projectName: '', expectedStatus: 'maybe', results: [{ status: 'passed' }] }] }] }] };
  assert.throws(() => playwrightJsonToRecords(report, 'r'), /expected status/);
});

test('actual Playwright 1.50.0 and browser demo reports agree with native totals', () => {
  for (const name of ['independent-playwright-1.50.0.json', 'browser-demo-1.66.1.json']) {
    const file = path.resolve(__dirname, '../fixtures/playwright-json', name);
    const report = JSON.parse(fs.readFileSync(file, 'utf8'));
    const records = playwrightJsonToRecords(report, 'native');
    const totals = { expected: 0, unexpected: 0, flaky: 0, skipped: 0 };
    for (const row of records) {
      totals[row.flaky ? 'flaky' : row.outcome === 'passed' ? 'expected' : row.outcome === 'failed' ? 'unexpected' : 'skipped']++;
    }
    for (const key of Object.keys(totals)) assert.equal(totals[key], report.stats[key], name + ' ' + key);
    assert.deepEqual(JSON.parse(execFileSync(process.execPath, [
      path.resolve(__dirname, '../../bin/test-reliability-toolkit.js'), 'playwright:convert', 'native', file
    ])), records);
  }
});

test('native canceled and unstarted runs are skipped without partial durations', () => {
  for (const name of ['interrupted.json', 'interrupted-with-unstarted.json']) {
    const report = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../fixtures/playwright-json', name), 'utf8'));
    const rows = playwrightJsonToRecords(report, 'canceled');
    assert.equal(rows.length, report.stats.skipped);
    assert.ok(rows.every(row => row.outcome === 'skipped' && !row.flaky && !Object.hasOwn(row, 'durationMs')));
    const interrupted = rows.find(row => row.attemptCount === 1);
    assert.equal(interrupted.testId, 'interrupted.spec.js :: interrupted.spec.js :: running when CI cancels :: project-a');
    assert.equal(interrupted.retryCount, 0);
  }
});

test('native cancellation after a completed failure preserves failure and completed duration', () => {
  const report = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../fixtures/playwright-json/retry-interrupted.json'), 'utf8'));
  const [row] = playwrightJsonToRecords(report, 'canceled-retry');
  const result = report.suites[0].specs[0].tests[0];
  assert.deepEqual(result.results.map(attempt => attempt.status), ['failed', 'interrupted']);
  assert.deepEqual([row.outcome, row.attemptCount, row.retryCount, row.flaky], ['failed', 2, 1, false]);
  assert.equal(row.durationMs, result.results[0].duration);
  assert.equal(report.stats.unexpected, 1);
});

test('cancellation and expected-failure semantics flow through analysis and ranking', () => {
  const { analyzeRuns } = require('../../src/reliability/analyzeRuns');
  const { prioritizeTests } = require('../../src/reliability/priorityFromDependencies');
  const report = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../fixtures/playwright-json/interrupted.json'), 'utf8'));
  const [canceled] = playwrightJsonToRecords(report, 'canceled');
  const [summary] = analyzeRuns([canceled]);
  assert.deepEqual([summary.executed, summary.skipped, summary.failureRate, summary.classification], [0, 1, null, 'no-executions']);
  const [canceledRank] = prioritizeTests([canceled], [{ testId: canceled.testId, components: ['shared'] }], { changedComponents: ['shared'] });
  assert.equal(canceledRank.priorityScore, 32);
  assert.equal(canceledRank.observedFailureRate, null);
  const { report: native } = load('1.66.1');
  const outcomes = playwrightJsonToRecords(native, 'r');
  const expected = outcomes.find(row => row.testId.endsWith(' :: expected failure :: project-a'));
  const unexpected = outcomes.find(row => row.testId.endsWith(' :: unexpected pass :: project-a'));
  const ranked = prioritizeTests([expected, unexpected], [expected, unexpected].map(row => ({ testId: row.testId, components: ['shared'] })), { changedComponents: ['shared'] });
  assert.deepEqual(ranked.map(row => [row.testId, row.priorityScore]), [[unexpected.testId, 72], [expected.testId, 32]]);
});

test('explicit null expected status is malformed, not an omitted legacy field', () => {
  const report = { suites: [{ title: 'a.spec.js', specs: [{ title: 't', tests: [
    { projectName: '', expectedStatus: null, results: [{ status: 'passed' }] }
  ] }] }] };
  assert.throws(() => playwrightJsonToRecords(report, 'r'), /expected status/);
});
