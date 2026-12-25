const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { jestJsonToRecords } = require('../../src/reliability/jestJsonAdapter');
const { analyzeRuns } = require('../../src/reliability/analyzeRuns');

for (const filename of ['logged.json', 'unlogged.json']) {
  test('real Jest 30.4.2 retry report: ' + filename, () => {
    const file = path.resolve(__dirname, '../fixtures/jest-retries', filename);
    const report = JSON.parse(fs.readFileSync(file, 'utf8'));
    const records = jestJsonToRecords(report, 'controlled');
    const cli = path.resolve(__dirname, '../../src/reliability/jestJsonCli.js');
    assert.deepEqual(JSON.parse(execFileSync(process.execPath, [cli, 'controlled', file])), records);
    assert.equal(records.length, 4);
    const [recovered, exhausted, clean, skipped] = records;
    assert.equal(recovered.outcome, 'passed');
    assert.equal(recovered.attemptCount, 2);
    assert.equal(recovered.retryCount, 1);
    assert.equal(recovered.flaky, true);
    assert.equal(exhausted.outcome, 'failed');
    assert.equal(exhausted.attemptCount, 3);
    assert.equal(exhausted.retryCount, 2);
    assert.equal(exhausted.flaky, undefined);
    assert.equal(clean.outcome, 'passed');
    assert.equal(clean.retryCount, undefined);
    assert.equal(skipped.outcome, 'skipped');
    assert.equal(skipped.durationMs, undefined);
    const summary = analyzeRuns(records);
    const retryPass = summary.find(s => s.testId === recovered.testId);
    assert.equal(retryPass.flakyPasses, 1);
    assert.equal(retryPass.observedInstability, true);
    assert.equal(retryPass.insufficientEvidence, true);
    assert.equal(retryPass.executed, 1);
    const retryFail = summary.find(s => s.testId === exhausted.testId);
    assert.equal(retryFail.failed, 1);
    assert.equal(retryFail.retryCount, 2);
    assert.equal(retryFail.executed, 1);
  });
}
