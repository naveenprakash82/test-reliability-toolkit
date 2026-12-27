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
const { prioritizeTests } = require('../../src/reliability/priorityFromDependencies');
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

test('physical IDs preserve Windows-sized file IDs and require corroborating hard-link evidence', t => {
  const { dir, write } = files(t);
  const first = write('first.json', jest);
  const second = write('second.json', jest);
  const different = write('different.json', { testResults: [] });
  const alias = path.join(dir, 'alias.json');
  fs.linkSync(first, alias);
  const actual = fs.fstatSync;
  const original = new Map([first, second, different].map(file => [fs.statSync(file, { bigint: true }).ino, file]));
  const high = 2n ** 53n;
  assert.equal(Number(high), Number(high + 1n));
  const mock = t.mock.method(fs, 'fstatSync', (fd, options) => {
    // This also prevents a regression that silently reintroduces Number stats.
    assert.equal(options?.bigint, true);
    const stat = actual(fd, options);
    const file = original.get(stat.ino);
    stat.dev = 123n;
    stat.nlink = 2n;
    stat.ino = file === second ? high + 1n : high;
    return stat;
  });
  assert.equal(buildSummary(['jest', 'a', first, 'b', second], () => {})[0].totalRuns, 2);
  // The same exact reported ID may still refer to different files.
  assert.equal(buildSummary(['jest', 'a', first, 'b', different], () => {})[0].totalRuns, 2);
  assert.throws(() => buildSummary(['jest', 'a', first, 'b', alias]), { code: 'DUPLICATE_REPORT' });
  mock.mock.restore();
  t.mock.method(fs, 'fstatSync', (fd, options) => {
    const stat = actual(fd, options);
    stat.dev = 123n;
    stat.ino = high;
    stat.nlink = 1n;
    return stat;
  });
  // Identical IDs and identical bytes alone do not establish a hard link.
  const warns = [];
  assert.equal(buildSummary(['jest', 'a', first, 'b', second], msg => warns.push(msg))[0].totalRuns, 2);
  assert.match(warns[0], /byte-identical/);
  assert.throws(() => buildSummary(['jest', 'a', first, 'b', first]), { code: 'DUPLICATE_REPORT' });
});

test('reserved separator failures identify exact reporter components and source in all CLI modes', t => {
  const { write } = files(t);
  const cli = path.resolve(__dirname, '../../bin/test-reliability-toolkit.js');
  const name = 'before :: after';
  const cases = [
    ['jest', 'json', jestJsonToRecords, { testResults: [{ name: 'suite', assertionResults: [{ fullName: name, status: 'passed' }] }] }],
    ['playwright', 'json', playwrightJsonToRecords, { suites: [{ title: 'suite', suites: [], specs: [{ title: name,
      tests: [{ projectName: 'chromium', results: [{ status: 'passed' }] }] }] }] }],
    ['junit', 'xml', junitXmlToRecords, '<testsuite name="suite"><testcase name="' + name + '"/></testsuite>']
  ];
  for (const [format, extension, convert, report] of cases) {
    assert.throws(() => convert(report, 'run'), error => error.code === 'AMBIGUOUS_TEST_ID' &&
      error.parts.includes(name) && error.message.includes(JSON.stringify(name)));
    const fileName = format + '.' + extension;
    const file = write(fileName, report);
    const manifest = write(format + '-manifest.json', { format, runs: [{ runId: 'run', file: fileName }] });
    for (const args of [[format + ':convert', 'run', file], ['analyze:batch', format, 'run', file],
      ['analyze:manifest', manifest]]) {
      const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
      assert.equal(result.status, 1, result.stderr);
      assert.equal(result.stdout, '');
      assert.ok(result.stderr.includes(format + ' report'), result.stderr);
      assert.ok(result.stderr.includes(JSON.stringify(name)), result.stderr);
      assert.ok(result.stderr.includes(fileName), result.stderr);
      assert.ok(result.stderr.includes('run "run"'), result.stderr);
    }
    // A literal unspaced double colon is not the reserved separator.
    const valid = typeof report === 'string' ? report.replace(name, 'before::after') :
      JSON.parse(JSON.stringify(report).replace(name, 'before::after'));
    const validFile = write(format + '-valid.' + extension, valid);
    const result = spawnSync(process.execPath, [cli, format + ':convert', 'run', validFile], { encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    assert.ok(JSON.parse(result.stdout)[0].testId.includes('before::after'));
  }
});

test('reporter IDs still match existing exact dependency-map keys', () => {
  const name = 'a::b é';
  const cases = [
    [jestJsonToRecords, { testResults: [{ name: 'C:\\tests\\spec', assertionResults: [{ fullName: name, status: 'passed' }] }] },
      'C:\\tests\\spec :: a::b é'],
    [playwrightJsonToRecords, { suites: [{ title: 'suite', file: 'spec.ts', suites: [], specs: [{ title: name,
      tests: [{ projectName: 'chromium', results: [{ status: 'passed' }] }] }] }] },
      'spec.ts :: suite :: a::b é :: chromium'],
    [junitXmlToRecords, '<testsuite name="suite"><testcase classname="class" name="' + name + '"/></testsuite>',
      'suite :: class :: a::b é']
  ];
  for (const [convert, report, legacyId] of cases) {
    const records = convert(report, ' run ');
    assert.equal(records[0].testId, legacyId);
    assert.equal(records[0].runId, ' run ');
    const otherIds = [legacyId + ' ', legacyId.toUpperCase(), legacyId.normalize('NFD')];
    const all = [...records, ...otherIds.map(testId => ({ testId, runId: ' run ', outcome: 'failed' }))];
    const mapping = [{ testId: legacyId, components: ['auth'] },
      ...otherIds.map(testId => ({ testId, components: ['other'] }))];
    const ranking = prioritizeTests(all, mapping, { changedComponents: ['auth'] });
    assert.equal(ranking.length, 4);
    assert.deepEqual(ranking.find(item => item.testId === legacyId).impactedComponents, ['auth']);
    for (const testId of otherIds) {
      assert.deepEqual(ranking.find(item => item.testId === testId).impactedComponents, []);
    }
  }
  // Raw IDs that happen to contain the reporter separator remain valid IDs.
  const raw = 'existing :: manual :: mapping';
  const [result] = prioritizeTests([{ testId: raw, runId: 'r', outcome: 'failed' }],
    [{ testId: raw, components: ['auth'] }], { changedComponents: ['auth'] });
  assert.equal(result.testId, raw);
  assert.equal(result.executed, 1);
  assert.deepEqual(result.impactedComponents, ['auth']);
});
