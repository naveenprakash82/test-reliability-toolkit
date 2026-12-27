const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { junitXmlToRecords } = require('../../src/reliability/junitXmlAdapter');
const { analyzeRuns } = require('../../src/reliability/analyzeRuns');
const fixture = ver => path.resolve(__dirname, '../fixtures/surefire-retries/surefire-' + ver + '.xml');

test('real Surefire 3.5.6 preserves final outcomes and retry counts', () => {
  const input = fs.readFileSync(fixture('3.5.6'), 'utf8');
  const records = junitXmlToRecords(input, 'controlled');
  const cli = path.resolve(__dirname, '../../src/reliability/junitXmlCli.js');
  assert.deepEqual(JSON.parse(execFileSync(process.execPath, [cli, 'controlled', fixture('3.5.6')])), records);
  assert.equal(records.length, 4);
  const byName = name => records.find(r => r.testId.endsWith(' :: ' + name));
  const recovered = byName('recoveredPass');
  assert.deepEqual([recovered.outcome, recovered.flaky, recovered.attemptCount, recovered.retryCount], ['passed', true, 2, 1]);
  const exhausted = byName('exhaustedFailure');
  assert.deepEqual([exhausted.outcome, exhausted.flaky, exhausted.attemptCount, exhausted.retryCount], ['failed', undefined, 3, 2]);
  assert.equal(byName('cleanPass').outcome, 'passed');
  assert.equal(byName('skipped').outcome, 'skipped');
  const summary = analyzeRuns(records).find(s => s.testId === recovered.testId);
  assert.equal(summary.flakyPasses, 1);
  assert.equal(summary.executed, 1);
  assert.equal(summary.observedInstability, true);
  assert.throws(() => junitXmlToRecords(input.replace('flakes="1"', 'flakes="0"'), 'r'), /flakes count/);
});

test('real Surefire 3.5.4 retry summary is rejected when counts disagree', () => {
  assert.throws(() => junitXmlToRecords(fs.readFileSync(fixture('3.5.4'), 'utf8'), 'controlled'), /tests count/);
});

test('only the exact Surefire root schema metadata is accepted', () => {
  const input = fs.readFileSync(fixture('3.5.6'), 'utf8');
  assert.throws(() => junitXmlToRecords(input.replace('https://maven.apache.org/surefire/maven-surefire-plugin/xsd/surefire-test-report.xsd', 'https://example.invalid/injected.xsd'), 'r'), /namespaces/);
  assert.throws(() => junitXmlToRecords(input.replace('xmlns:xsi=', 'xmlns:evil="urn:evil" xmlns:xsi='), 'r'), /namespaces/);
  assert.throws(() => junitXmlToRecords(input.replace('classname=', 'xsi:type="unsafe" classname='), 'r'), /namespaces/);
});
