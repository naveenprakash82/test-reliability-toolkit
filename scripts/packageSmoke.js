#!/usr/bin/env node
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync, spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const cwd = fs.mkdtempSync(path.join(os.tmpdir(), 'reliability-package-'));
const npm = process.env.npm_execpath;
if (!npm) throw new Error('Run with npm run test:package');
const callNpm = (args, dir) => execFileSync(process.execPath, [npm, ...args], { cwd: dir, encoding: 'utf8' });

try {
  const packed = JSON.parse(callNpm(['pack', '--json', '--pack-destination', cwd, '--ignore-scripts'], root))[0];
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
  assert.ok(Array.isArray(JSON.parse(run('junit:convert', 'ci', fixture('pass.xml')))));
  assert.ok(Array.isArray(JSON.parse(run('jest:convert', 'ci', example('sample-jest-results.json')))));
  assert.ok(Array.isArray(JSON.parse(run('playwright:convert', 'ci', example('sample-playwright-report.json')))));
  assert.deepEqual(JSON.parse(run('analyze:batch', 'junit', 'maestro-pass', fixture('pass.xml'), 'maestro-fail', fixture('fail.xml'))),
    JSON.parse(fs.readFileSync(fixture('expected-batch.json'), 'utf8')));
  assert.ok(Array.isArray(JSON.parse(run('prioritize', example('sample-runs.json'), example('sample-dependencies.json'), example('sample-changed-components.json')))));
  const manifest = JSON.parse(run('analyze:manifest', example('junit-report-manifest.json')));
  assert.ok(manifest && typeof manifest === 'object');
  const comparison = JSON.parse(run('compare:priorities', example('sample-runs.json'), example('sample-dependencies.json'), example('sample-changed-components.json')));
  assert.ok(comparison && typeof comparison === 'object');
  const bad = spawnSync(process.execPath, [bin, 'unknown-command'], { cwd, encoding: 'utf8' });
  assert.equal(bad.status, 1);
  assert.equal(bad.stdout, '');
  assert.match(bad.stderr, /Unknown command/);
  for (const devOnly of ['@wdio', '@playwright', 'playwright', 'eslint']) {
    assert.ok(!fs.existsSync(path.join(cwd, 'node_modules', devOnly)), 'Unexpected runtime dependency: ' + devOnly);
  }
  console.log('Packed CLI installed in a fresh directory; verified version, help, conversions, analysis, Maestro batch, manifest, priorities, and error handling.');
} finally {
  fs.rmSync(cwd, { recursive: true, force: true });
}
