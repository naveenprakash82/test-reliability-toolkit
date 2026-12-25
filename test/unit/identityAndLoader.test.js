const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { composeTestId, validateId } = require('../../src/reliability/identity');
const { jestJsonToRecords } = require('../../src/reliability/jestJsonAdapter');
const { junitXmlToRecords } = require('../../src/reliability/junitXmlAdapter');
const { playwrightJsonToRecords } = require('../../src/reliability/playwrightJsonAdapter');
const { analyzeRuns } = require('../../src/reliability/analyzeRuns');
const { analyzeManifest } = require('../../src/reliability/manifestAnalysis');
const { buildSummary } = require('../../src/reliability/batchCli');
const { InputError } = require('../../src/reliability/inputErrors');
const { loadReport, readJsonFile } = require('../../src/reliability/reportLoader');

const jest = { testResults: [{ name: 'spec', assertionResults: [{ fullName: 'test', status: 'passed' }] }] };
const junit = '<testsuite name="spec"><testcase name="test"/></testsuite>';
const playwright = { suites: [{ title: 'spec', suites: [], specs: [{ title: 'test',
  tests: [{ projectName: '', results: [{ status: 'passed' }] }] }] }] };

test('all report adapters preserve run IDs and reject blank or non-string IDs', () => {
  for (const [fn, report] of [[jestJsonToRecords, jest], [junitXmlToRecords, junit], [playwrightJsonToRecords, playwright]]) {
    assert.equal(fn(report, ' run ')[0].runId, ' run ');
    for (const value of ['', '  ', 5, null]) assert.throws(() => fn(report, value), /runId/);
  }
  assert.equal(validateId(' e\u0301 ', 'testId'), ' e\u0301 ');
});

test('test identity retains whitespace and case; ambiguous delimiter tuples are not collapsed', () => {
  const xml = '<testsuite name="spec"><testcase name="case"/><testcase name=" case "/><testcase name="Case"/></testsuite>';
  const ids = junitXmlToRecords(xml, 'r').map(r => r.testId);
  assert.equal(new Set(ids).size, 3);
  assert.equal(ids[1], 'spec :: spec ::  case ');
  assert.throws(() => composeTestId(['a :: b', 'c']), /Ambiguous/);
  assert.throws(() => composeTestId(['a ::', 'b']), /Ambiguous/);
  assert.equal(composeTestId(['a', 'b::c']), 'a :: b::c');
  assert.equal(composeTestId(['', 'suite', 'case', '']), ' :: suite :: case :: ');
  assert.equal(analyzeRuns([{ testId: ' case ', runId: 'r', outcome: 'passed' },
    { testId: 'case', runId: 'r', outcome: 'failed' }]).length, 2);
});

function files(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'toolkit-input-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const write = (name, content) => {
    const file = path.join(dir, name);
    fs.writeFileSync(file, typeof content === 'object' && !Buffer.isBuffer(content) ? JSON.stringify(content) : content);
    return file;
  };
  return { dir, write };
}

test('loaders use typed errors for malformed JSON, invalid bytes, oversized and missing inputs', t => {
  const { dir, write } = files(t);
  const bad = write('bad.json', '{not json');
  const invalid = write('invalid.json', Buffer.from([0xc3, 0x28]));
  const oversized = write('large.xml', ' '.repeat(1024 * 1024 + 1));
  for (const [fn, code] of [
    [() => readJsonFile(bad), 'INVALID_JSON'],
    [() => loadReport('jest', invalid), 'INVALID_UTF8'],
    [() => loadReport('junit', oversized), 'INPUT_TOO_LARGE'],
    [() => loadReport('jest', dir), 'NOT_REGULAR_FILE'],
    [() => loadReport('jest', path.join(dir, 'not-found')), 'READ_FAILED']
  ]) assert.throws(fn, e => e instanceof InputError && e.code === code);
});

test('batch and manifest share identity and duplicate-file checks, including hard links', t => {
  const { dir, write } = files(t);
  const report = write('one.json', jest);
  const copy = write('two.json', jest);
  const alias = path.join(dir, 'alias.json');
  fs.linkSync(report, alias);
  assert.throws(() => buildSummary(['jest', 'r1', report, 'r2', alias]), { code: 'DUPLICATE_REPORT' });
  const manifest = write('manifest.json', { format: 'jest',
    runs: [{ runId: 'r', file: 'one.json' }, { runId: ' r ', file: 'two.json' }] });
  assert.deepEqual(analyzeManifest(manifest).tests[0].runsSeen, ['r', ' r ']);
  assert.deepEqual(buildSummary(['jest', 'r', report, ' r ', copy], () => {})[0].runsSeen, ['r', ' r ']);
  assert.throws(() => buildSummary(['jest', 'r', report, 'r', copy]), { code: 'DUPLICATE_RUN_ID' });
});

test('standalone CLI usage is formatted through UsageError, not message matching', () => {
  const cli = path.resolve(__dirname, '../../bin/test-reliability-toolkit.js');
  for (const cmd of ['analyze', 'analyze:batch', 'analyze:manifest', 'jest:convert', 'junit:convert', 'playwright:convert', 'prioritize', 'compare:priorities']) {
    const r = spawnSync(process.execPath, [cli, cmd], { encoding: 'utf8' });
    assert.equal(r.status, 1);
    assert.equal(r.stdout, '');
    assert.ok(r.stderr.startsWith('Usage: test-reliability-toolkit ' + cmd + ' '));
  }
});
