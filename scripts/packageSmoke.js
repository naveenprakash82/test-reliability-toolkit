#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const crypto = require('node:crypto');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'reliability package-'));
const npm = process.env.npm_execpath;
if (!npm) throw new Error('Run with npm run test:package');
const callNpm = (args, dir) => execFileSync(process.execPath, [npm, ...args], { cwd: dir, encoding: 'utf8' });

try {
  const manifestJson = require('../package.json');
  const lock = require('../package-lock.json');
  assert.equal(manifestJson.private, true);
  assert.equal(lock.name, manifestJson.name);
  assert.equal(lock.version, manifestJson.version);
  for (const field of ['name', 'version', 'engines', 'dependencies', 'devDependencies', 'bin']) {
    assert.deepEqual(lock.packages[''][field], manifestJson[field], 'Lock mismatch: ' + field);
  }
  assert.ok(fs.readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8').includes('## Unreleased (candidate package version ' + manifestJson.version + ')'));
  assert.ok(fs.readFileSync(path.join(root, 'docs', 'releases', 'v' + manifestJson.version + '.md'), 'utf8')
    .includes('Draft release notes for version ' + manifestJson.version + '; not yet published.'));
  const pack = dir => JSON.parse(callNpm(['pack', '--json', '--pack-destination', dir, '--ignore-scripts'], root))[0];
  const packed = pack(cwd);
  const repack = path.join(cwd, 'repack');
  fs.mkdirSync(repack);
  const repeated = pack(repack);
  const digest = file => crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
  const sha256 = digest(path.join(cwd, packed.filename));
  assert.equal(repeated.filename, packed.filename);
  assert.equal(digest(path.join(repack, repeated.filename)), sha256);
  assert.equal(packed.name, manifestJson.name);
  assert.equal(packed.version, manifestJson.version);
  console.log('Repeat pack SHA-256: ' + sha256);
  assert.ok(packed.files.some(file => file.path === 'bin/test-reliability-toolkit.js'));
  assert.ok(!packed.files.some(file => file.path.startsWith('demo/') || file.path === 'wdio.conf.js'));
  fs.writeFileSync(path.join(cwd, 'package.json'), '{"name":"local-smoke","private":true}\n');
  callNpm(['install', '--ignore-scripts', '--no-audit', '--no-fund', path.join(cwd, packed.filename)], cwd);
  const packageRoot = path.join(cwd, 'node_modules', 'test-reliability-toolkit');
  // Relative Markdown links must still resolve when reading the installed package.
  const markdownFiles = ['README.md', ...fs.readdirSync(path.join(packageRoot, 'docs'), { recursive: true })
    .filter(file => file.endsWith('.md')).map(file => path.join('docs', file))];
  for (const file of markdownFiles) {
    const document = fs.readFileSync(path.join(packageRoot, file), 'utf8');
    for (const [, target] of document.matchAll(/\]\(([^)]+)\)/g)) {
      if (/^(?:[a-z][a-z0-9+.-]*:|#)/i.test(target)) continue;
      const local = path.resolve(packageRoot, path.dirname(file), target.split('#')[0]);
      assert.ok(fs.existsSync(local), `Broken installed documentation link: ${file} -> ${target}`);
    }
  }
  const bin = path.join(packageRoot, 'bin', 'test-reliability-toolkit.js');
  const example = file => path.join(packageRoot, 'examples', file);
  const fixture = file => path.join(packageRoot, 'test', 'fixtures', 'maestro-android', file);
  const run = (...args) => callNpm(['exec', '--offline', '--', 'test-reliability-toolkit', ...args], cwd);
  assert.match(run('--help'), /analyze:batch/);
  assert.equal(run('--version').trim(), require('../package.json').version);
  assert.ok(Array.isArray(JSON.parse(run('analyze', example('sample-runs.json')))));
  const tests = [
    { format: 'jest', first: example('sample-jest-results.json'), second: example('sample-jest-results-run2.json'),
      id: 'specs/example.test.js :: example signs in' },
    { format: 'junit', first: fixture('pass.xml'), second: fixture('fail.xml'),
      id: 'Test Suite :: Android Settings validation :: Android Settings validation' },
    { format: 'playwright', first: example('sample-playwright-report.json'),
      second: path.join(cwd, 'playwright second.json'), id: 'sample.spec.ts :: sample.spec.ts :: signs in :: chromium' }
  ];
  const playwrightSecond = JSON.parse(fs.readFileSync(tests[2].first, 'utf8'));
  playwrightSecond.suites[0].specs[0].tests[0].results[0].status = 'failed';
  fs.writeFileSync(tests[2].second, JSON.stringify(playwrightSecond));
  for (const { format, first, second, id } of tests) {
    const pass = JSON.parse(run(format + ':convert', 'maestro-pass', first));
    const fail = JSON.parse(run(format + ':convert', 'maestro-fail', second));
    assert.equal(pass.find(record => record.testId === id).outcome, 'passed');
    assert.equal(fail.find(record => record.testId === id).outcome, 'failed');
    const batch = JSON.parse(run('analyze:batch', format, 'maestro-pass', first, 'maestro-fail', second));
    const result = batch.find(item => item.testId === id);
    assert.equal(result.classification, 'mixed-outcomes');
    assert.equal(result.failureRate, 0.5);
    assert.deepEqual(result.missingRuns, []);
    if (format === 'junit') assert.deepEqual(batch, JSON.parse(fs.readFileSync(fixture('expected-batch.json'), 'utf8')));
    // The manifest and dependency ranking must preserve the same public ID.
    const manifestPath = path.join(cwd, 'manifest-' + format + '.json');
    fs.copyFileSync(first, path.join(cwd, 'first-' + format));
    fs.copyFileSync(second, path.join(cwd, 'second-' + format));
    fs.writeFileSync(manifestPath, JSON.stringify({ format, runs: [
      { runId: 'maestro-pass', file: 'first-' + format }, { runId: 'maestro-fail', file: 'second-' + format }
    ] }));
    assert.deepEqual(JSON.parse(run('analyze:manifest', manifestPath)).tests, batch);
    const recordsPath = path.join(cwd, 'records.json');
    const mappingPath = path.join(cwd, 'mapping.json');
    const changedPath = path.join(cwd, 'changed.json');
    fs.writeFileSync(recordsPath, JSON.stringify([...pass, ...fail]));
    fs.writeFileSync(mappingPath, JSON.stringify([{ testId: id, components: ['auth'] }]));
    fs.writeFileSync(changedPath, JSON.stringify(['auth']));
    const ranking = JSON.parse(run('prioritize', recordsPath, mappingPath, changedPath));
    assert.deepEqual(ranking.find(item => item.testId === id).impactedComponents, ['auth']);
    assert.equal(ranking.find(item => item.testId === id).executed, 2);
  }

  // Execute the exact five-minute README command in the source checkout.
  const readme = fs.readFileSync(path.join(root, 'README.md'), 'utf8');
  const step = readme.match(/^node bin\/test-reliability-toolkit\.js analyze:batch junit .+$/m);
  assert.ok(step, 'README five-minute command missing');
  const output = execFileSync(process.execPath, step[0].trim().split(/\s+/).slice(1), { cwd: root, encoding: 'utf8' });
  const expected = JSON.parse(fs.readFileSync(fixture('expected-batch.json'), 'utf8'));
  assert.deepEqual(JSON.parse(output), expected);
  assert.ok(Array.isArray(JSON.parse(run('prioritize', example('sample-runs.json'), example('sample-dependencies.json'), example('sample-changed-components.json')))));
  // Use actual local file metadata through the installed CLI, including NTFS in Windows CI.
  const original = path.join(cwd, 'first-jest');
  const linked = path.join(cwd, 'hard link.json');
  const identical = path.join(cwd, 'identical report.json');
  fs.linkSync(original, linked);
  fs.copyFileSync(original, identical);
  const runCli = args => spawnSync(process.execPath, [npm, 'exec', '--offline', '--', 'test-reliability-toolkit', ...args],
    { cwd, encoding: 'utf8' });
  for (const duplicate of [original, linked]) {
    const result = runCli(['analyze:batch', 'jest', 'one', original, 'two', duplicate]);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, '');
    assert.match(result.stderr, /each run needs its own report/);
  }
  const copied = runCli(['analyze:batch', 'jest', 'one', original, 'two', identical]);
  assert.equal(copied.status, 0, copied.stderr);
  assert.match(copied.stderr, /byte-identical/);
  assert.equal(JSON.parse(copied.stdout).find(test => test.testId === tests[0].id).executed, 2);
  const manifest = JSON.parse(run('analyze:manifest', example('junit-report-manifest.json')));
  assert.ok(manifest && typeof manifest === 'object');
  const comparison = JSON.parse(run('compare:priorities', example('sample-runs.json'), example('sample-dependencies.json'), example('sample-changed-components.json')));
  assert.ok(comparison && typeof comparison === 'object');
  const demoArgs = ['compare:priorities', example('ranking-demo-runs.json'), example('sample-dependencies.json')];
  const before = JSON.parse(run(...demoArgs));
  const after = JSON.parse(run(...demoArgs, example('sample-changed-components.json')));
  assert.deepEqual(before.baselineOrder, ['sample checkout', 'sample login']);
  assert.deepEqual(after.baselineOrder, before.baselineOrder);
  assert.deepEqual(before.ranking.map(row => [row.testId, row.priorityScore]), [['sample checkout', 51], ['sample login', 37]]);
  assert.deepEqual(after.ranking.map(row => [row.testId, row.priorityScore]), [['sample login', 67], ['sample checkout', 51]]);
  const bad = spawnSync(process.execPath, [bin, 'unknown-command'], { cwd, encoding: 'utf8' });
  assert.equal(bad.status, 1);
  assert.equal(bad.stdout, '');
  assert.match(bad.stderr, /Unknown command/);
  for (const devOnly of ['@wdio', '@playwright', 'playwright', 'eslint']) {
    assert.ok(!fs.existsSync(path.join(cwd, 'node_modules', devOnly)), 'Unexpected runtime dependency: ' + devOnly);
  }
  console.log('Installed packed CLI in a fresh directory; verified all three report formats, batch/manifest and mappings, onboarding output, version, help and errors.');
} finally {
  fs.rmSync(cwd, { recursive: true, force: true });
}
