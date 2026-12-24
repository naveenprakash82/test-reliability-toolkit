const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const fixtures = path.join(__dirname, '../fixtures/maestro-android');
const cli = path.join(__dirname, '../../src/reliability/batchCli.js');

test('real Maestro Android pass and deliberate failure retain one identity', () => {
  const output = execFileSync(process.execPath, [
    cli, 'junit',
    'maestro-pass', path.join(fixtures, 'pass.xml'),
    'maestro-fail', path.join(fixtures, 'fail.xml')
  ], { encoding: 'utf8' });
  const actual = JSON.parse(output);
  const expected = JSON.parse(fs.readFileSync(path.join(fixtures, 'expected-batch.json'), 'utf8'));
  assert.deepEqual(actual, expected);
  assert.equal(actual.length, 1);
  assert.equal(actual[0].passed, 1);
  assert.equal(actual[0].failed, 1);
  assert.equal(actual[0].classification, 'mixed-outcomes');
  assert.deepEqual(actual[0].missingRuns, []);
  assert.equal(actual[0].insufficientEvidence, true);
});
