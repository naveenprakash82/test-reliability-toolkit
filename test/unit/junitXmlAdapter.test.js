const test = require('node:test');
const assert = require('node:assert/strict');
const { junitXmlToRecords } = require('../../src/reliability/junitXmlAdapter');
const { analyzeRuns } = require('../../src/reliability/analyzeRuns');
const sample = '<testsuites><testsuite name="cart" tests="3" failures="1" errors="0" skipped="1">' +
  '<testcase classname="cart.spec" name="adds &amp; totals" time="0.025"/>' +
  '<testcase classname="cart.spec" name="rejects bad item"><failure message="invalid">expected</failure></testcase>' +
  '<testcase name="optional"><skipped/></testcase></testsuite></testsuites>';
test('maps passing, failing and skipped cases and escaped attributes', () => {
  assert.deepEqual(junitXmlToRecords(sample, 'ci-01'), [
    { testId: 'cart :: cart.spec :: adds & totals', runId: 'ci-01', outcome: 'passed', durationMs: 25 },
    { testId: 'cart :: cart.spec :: rejects bad item', runId: 'ci-01', outcome: 'failed' },
    { testId: 'cart :: cart :: optional', runId: 'ci-01', outcome: 'skipped' }
  ]);
});
test('accepts single suite root and error outcome', () => {
  const xml = '<testsuite name="build" tests="1" errors="1"><testcase name="setup"><error/></testcase></testsuite>';
  assert.equal(junitXmlToRecords(xml, 'ci')[0].outcome, 'failed');
  assert.equal(analyzeRuns(junitXmlToRecords(xml, 'ci'))[0].failureRate, 1);
});
test('rejects entity declarations and external DTDs', () => {
  assert.throws(() => junitXmlToRecords('<!DOCTYPE testsuite [<!ENTITY x "a">]><testsuite name="s"/>', 'r'), /DOCTYPE/);
  assert.throws(() => junitXmlToRecords('<!DOCTYPE testsuite SYSTEM "file:///etc/passwd"><testsuite name="s"/>', 'r'), /DOCTYPE/);
});
test('rejects malformed XML and unsupported structure', () => {
  assert.throws(() => junitXmlToRecords('<testsuite name="s"><testcase name="a"></testsuite>', 'r'));
  assert.throws(() => junitXmlToRecords('<testsuite name="s"><testsuite name="nested"/></testsuite>', 'r'), /Unsupported/);
  assert.throws(() => junitXmlToRecords('<testsuite name="s"><custom/></testsuite>', 'r'), /Unsupported/);
  assert.throws(() => junitXmlToRecords('<testsuite xmlns:x="urn:test" name="s"><x:testcase name="a"/></testsuite>', 'r'), /namespaces/);
});
test('rejects conflicting outcomes and duplicate IDs', () => {
  assert.throws(() => junitXmlToRecords('<testsuite name="s"><testcase name="a"><failure/><skipped/></testcase></testsuite>', 'r'), /Conflicting/);
  assert.throws(() => junitXmlToRecords('<testsuite name="s"><testcase name="a"/><testcase name="a"/></testsuite>', 'r'), /Duplicate/);
});
test('rejects inconsistent suite totals', () => {
  assert.throws(() => junitXmlToRecords('<testsuite name="s" tests="1" errors="1"><testcase name="a"/></testsuite>', 'r'), /errors count/);
  assert.throws(() => junitXmlToRecords('<testsuite name="s" tests="2"><testcase name="a"/></testsuite>', 'r'), /tests count/);
});
test('rejects invalid durations and missing identity', () => {
  assert.throws(() => junitXmlToRecords('<testsuite name="s"><testcase name="a" time="-1"/></testsuite>', 'r'), /time/);
  assert.throws(() => junitXmlToRecords('<testsuite name="s"><testcase name="a" time="NaN"/></testsuite>', 'r'), /time/);
  assert.throws(() => junitXmlToRecords('<testsuite name="s"><testcase/></testsuite>', 'r'), /testcase name/);
  assert.throws(() => junitXmlToRecords(sample, ''), /runId/);
});
test('rejects oversized input and excessive testcase count', () => {
  assert.throws(() => junitXmlToRecords(' '.repeat(1024 * 1024 + 1), 'r'), /1 MiB/);
  const many = '<testsuite name="s">' + Array.from({ length: 5001 }, (_, i) => '<testcase name="' + i + '"/>').join('') + '</testsuite>';
  assert.throws(() => junitXmlToRecords(many, 'r'), /Too many/);
});
test('skipped duration is not counted', () => {
  const records = junitXmlToRecords('<testsuite name="s"><testcase name="a" time="10"><skipped/></testcase></testsuite>', 'r');
  assert.equal(records[0].outcome, 'skipped');
  assert.equal(Object.hasOwn(records[0], 'durationMs'), false);
});


test('validates aggregate counts across multiple JUnit suites', () => {
  const xml = '<testsuites tests="3" failures="1" errors="1" skipped="0">' +
    '<testsuite name="a" tests="2" failures="1"><testcase name="ok"/>' +
    '<testcase name="bad"><failure/></testcase></testsuite>' +
    '<testsuite name="b" tests="1" errors="1"><testcase name="broken"><error/></testcase></testsuite>' +
    '</testsuites>';
  assert.deepEqual(junitXmlToRecords(xml, 'ci').map(record => record.outcome),
    ['passed', 'failed', 'failed']);
});

test('rejects incorrect root totals rather than silently accepting missing results', () => {
  const xml = '<testsuites tests="2" failures="0">' +
    '<testsuite name="a"><testcase name="only"><failure/></testcase></testsuite>' +
    '</testsuites>';
  assert.throws(() => junitXmlToRecords(xml, 'ci'), /testsuites tests count/);
  const xmlFailure = '<testsuites failures="0"><testsuite name="a">' +
    '<testcase name="failed"><failure/></testcase></testsuite></testsuites>';
  assert.throws(() => junitXmlToRecords(xmlFailure, 'ci'), /testsuites failures count/);
});


test('rejects default and unused prefixed namespace declarations', () => {
  assert.throws(() => junitXmlToRecords('<testsuite xmlns="urn:custom" name="s"><testcase name="a"/></testsuite>', 'r'), /namespaces/);
  assert.throws(() => junitXmlToRecords('<testsuite xmlns:unused="urn:custom" name="s"><testcase name="a"/></testsuite>', 'r'), /namespaces/);
});

test('rejects prefixed XML attributes even without namespace declarations', () => {
  assert.throws(() => junitXmlToRecords('<testsuite name="s" xml:lang="en"><testcase name="a"/></testsuite>', 'r'), /namespaces/);
  assert.throws(() => junitXmlToRecords('<testsuite name="s"><testcase name="a" x:meta="value"/></testsuite>', 'r'), /namespaces/);
});

test('preserves exact run IDs for consistent multi-run analysis', () => {
  const records = junitXmlToRecords('<testsuite name="s"><testcase name="a"/></testsuite>', '  ci-42  ');
  assert.equal(records[0].runId, '  ci-42  ');
});

test('validates testcase duration even when the testcase is skipped', () => {
  assert.throws(() => junitXmlToRecords('<testsuite name="s"><testcase name="a" time="NaN"><skipped/></testcase></testsuite>', 'r'), /time/);
  assert.throws(() => junitXmlToRecords('<testsuite name="s"><testcase name="a" time="-1"><skipped/></testcase></testsuite>', 'r'), /time/);
});

test('rejects unexpected text and CDATA in structural JUnit nodes', () => {
  assert.throws(() => junitXmlToRecords(
    '<testsuites>unexpected<testsuite name="s"/></testsuites>', 'r'), /text inside testsuites/);
  assert.throws(() => junitXmlToRecords(
    '<testsuite name="s">unexpected<testcase name="a"/></testsuite>', 'r'), /text inside testsuite/);
  assert.throws(() => junitXmlToRecords(
    '<testsuite name="s"><testcase name="a"><![CDATA[unexpected]]></testcase></testsuite>', 'r'),
    /text inside testcase/);
  assert.throws(() => junitXmlToRecords(
    '<testsuite name="s"><properties>unexpected</properties></testsuite>', 'r'), /text inside properties/);
});

test('permits formatting whitespace and diagnostic text inside supported JUnit nodes', () => {
  const xml = '<testsuite name="s" tests="2" failures="1">\n' +
    '  <properties><property name="owner" value="qa"/></properties>\n' +
    '  <testcase name="a"><system-out><![CDATA[diagnostic output]]></system-out></testcase>\n' +
    '  <testcase name="b"><failure><![CDATA[expected failure details]]></failure></testcase>\n' +
    '</testsuite>';
  assert.deepEqual(junitXmlToRecords(xml, 'r').map(record => record.outcome), ['passed', 'failed']);
});


test('preserves Surefire flakyFailure attempts as a single flaky pass', () => {
  const xml = '<testsuite name="checkout" tests="1" failures="0">' +
    '<testcase name="payment"><flakyFailure message="first attempt"/>' +
    '<flakyFailure message="second attempt"/></testcase></testsuite>';
  const records = junitXmlToRecords(xml, 'ci-1');
  assert.deepEqual(records, [{
    testId: 'checkout :: checkout :: payment', runId: 'ci-1',
    outcome: 'passed', flaky: true, attemptCount: 3, retryCount: 2
  }]);
  const summary = analyzeRuns(records)[0];
  assert.equal(summary.flakyPasses, 1);
  assert.equal(summary.retryCount, 2);
  assert.equal(summary.executed, 1);
  assert.equal(summary.observedInstability, true);
});

test('rejects conflicting Surefire retry and terminal markers', () => {
  assert.throws(() => junitXmlToRecords(
    '<testsuite name="s"><testcase name="a"><flakyFailure/><failure/></testcase></testsuite>', 'r'),
  /Conflicting/);
  assert.throws(() => junitXmlToRecords(
    '<testsuite name="s"><testcase name="a"><skipped/><flakyFailure/></testcase></testsuite>', 'r'),
  /Conflicting/);
});

test('reads Surefire flakyError as a passed test with retry evidence', () => {
  const xml = '<testsuite name="mobile" tests="1" errors="0">' +
    '<testcase name="opens app"><flakyError><stackTrace>initial crash</stackTrace><system-out>initial crash</system-out></flakyError>' +
    '<flakyFailure/></testcase></testsuite>';
  assert.deepEqual(junitXmlToRecords(xml, 'run-1'), [{
    testId: 'mobile :: mobile :: opens app', runId: 'run-1', outcome: 'passed',
    flaky: true, attemptCount: 3, retryCount: 2
  }]);
});

test('reads Surefire final failures and reruns without reporting false passes', () => {
  const xml = '<testsuites tests="2" failures="1" errors="1"><testsuite name="service" tests="2" failures="1" errors="1">' +
    '<testcase name="api"><failure message="first"/><rerunFailure><stackTrace>still bad</stackTrace><system-err>still bad</system-err></rerunFailure>' +
    '<rerunError/></testcase>' +
    '<testcase name="db"><error/><rerunError/></testcase></testsuite></testsuites>';
  assert.deepEqual(junitXmlToRecords(xml, 'r'), [
    { testId: 'service :: service :: api', runId: 'r', outcome: 'failed', attemptCount: 3, retryCount: 2 },
    { testId: 'service :: service :: db', runId: 'r', outcome: 'failed', attemptCount: 2, retryCount: 1 }
  ]);
});

test('allows testcase properties without affecting outcome', () => {
  const xml = '<testsuite name="pytest" tests="1"><testcase name="case">' +
    '<properties><property name="owner" value="qa"/></properties></testcase></testsuite>';
  assert.equal(junitXmlToRecords(xml, 'r')[0].outcome, 'passed');
});

test('rejects malformed retry markers rather than assuming success', () => {
  assert.throws(() => junitXmlToRecords(
    '<testsuite name="s"><testcase name="a"><rerunFailure/></testcase></testsuite>', 'r'),
  /requires an initial failure/);
  assert.throws(() => junitXmlToRecords(
    '<testsuite name="s"><testcase name="a"><skipped/><rerunError/></testcase></testsuite>', 'r'),
  /Conflicting/);
  assert.throws(() => junitXmlToRecords(
    '<testsuite name="s"><testcase name="a"><flakyError/><failure/></testcase></testsuite>', 'r'),
  /Conflicting/);
  assert.throws(() => junitXmlToRecords(
    '<testsuite name="s"><testcase name="a"><failure/><rerunError/><flakyFailure/></testcase></testsuite>', 'r'),
  /Conflicting/);
  assert.throws(() => junitXmlToRecords(
    '<testsuite name="s"><testcase name="a"><properties>invalid text</properties></testcase></testsuite>', 'r'),
  /text inside properties/);
});

test('accepts testcase-level properties in Maestro-style JUnit XML', () => {
  // Synthetic representative data, not captured from a real Maestro execution.
  const xml = '<testsuite name="mobile checkout" tests="2" failures="1" errors="0" skipped="0">' +
    '<testcase name="successful payment" classname="checkout" file="flows/checkout.yaml" time="1.25">' +
    '<properties><property name="platform" value="android"/>' +
    '<property name="device" value="emulator"/></properties></testcase>' +
    '<testcase name="rejected payment" classname="checkout" file="flows/checkout.yaml">' +
    '<properties><property name="platform" value="android"/></properties>' +
    '<failure message="expected error"/></testcase></testsuite>';
  assert.deepEqual(junitXmlToRecords(xml, 'maestro-ci-1'), [
    { testId: 'mobile checkout :: checkout :: successful payment', runId: 'maestro-ci-1',
      outcome: 'passed', durationMs: 1250 },
    { testId: 'mobile checkout :: checkout :: rejected payment', runId: 'maestro-ci-1',
      outcome: 'failed' }
  ]);
});

test('rejects malformed testcase property structures instead of silently accepting them', () => {
  assert.throws(() => junitXmlToRecords(
    '<testsuite name="s"><testcase name="a"><properties><unknown/></properties></testcase></testsuite>', 'r'),
  /Unsupported/);
  assert.throws(() => junitXmlToRecords(
    '<testsuite name="s"><testcase name="a"><properties>unsafe text</properties></testcase></testsuite>', 'r'),
  /text inside properties/);
  assert.throws(() => junitXmlToRecords(
    '<testsuite name="s"><testcase name="a"><property name="x"/></testcase></testsuite>', 'r'),
  /Unsupported/);
});


test('rejects status-only failures or skips rather than silently reporting success', () => {
  assert.throws(() => junitXmlToRecords(
    '<testsuite name="s"><testcase name="a" status="failed"/></testsuite>', 'r'),
  /status disagrees/);
  assert.throws(() => junitXmlToRecords(
    '<testsuite name="s"><testcase name="a" status="ERROR"/></testsuite>', 'r'),
  /status disagrees/);
  assert.throws(() => junitXmlToRecords(
    '<testsuite name="s"><testcase name="a" status="skipped"/></testsuite>', 'r'),
  /status disagrees/);
});

test('accepts corroborating testcase status and rejects contradictory status', () => {
  const xml = '<testsuite name="s"><testcase name="a" status="failed"><failure/></testcase>' +
    '<testcase name="b" status="skipped"><skipped/></testcase></testsuite>';
  assert.deepEqual(junitXmlToRecords(xml, 'r').map(r => r.outcome), ['failed', 'skipped']);
  assert.throws(() => junitXmlToRecords(
    '<testsuite name="s"><testcase name="a" status="failed"><skipped/></testcase></testsuite>', 'r'),
  /status disagrees/);
});
