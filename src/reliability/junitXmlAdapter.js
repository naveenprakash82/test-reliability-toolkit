'use strict';
const { validateId, composeTestId } = require('./identity');
const { SaxesParser } = require('saxes');
const { MAX_JUNIT_BYTES: MAX_BYTES } = require('./limits');
const MAX_TESTS = 5000;
const MAX_SUITES = 100;

function required(value, field) {
  if (typeof value !== 'string' || !value.trim()) throw new TypeError('JUnit XML requires ' + field);
  return validateId(value, field);
}
function countAttribute(value, field) {
  if (value === undefined) return null;
  if (!/^(0|[1-9][0-9]*)$/.test(value) || !Number.isSafeInteger(Number(value))) {
    throw new TypeError('Invalid JUnit ' + field + ' count');
  }
  return Number(value);
}
function junitXmlToRecords(xml, runId) {
  const validatedRunId = validateId(runId, 'runId');
  if (typeof xml !== 'string') throw new TypeError('Expected JUnit XML text');
  if (Buffer.byteLength(xml, 'utf8') > MAX_BYTES) throw new Error('JUnit XML exceeds 1 MiB limit');
  if (!xml.trim()) throw new TypeError('Expected nonempty JUnit XML text');
  const parser = new SaxesParser({ xmlns: false });
  const stack = [];
  const records = [];
  const seen = new Set();
  let rootSeen = false;
  let suiteCount = 0;

  parser.on('doctype', () => { throw new Error('JUnit XML DOCTYPE is not supported'); });
  parser.on('processinginstruction', () => { throw new Error('JUnit XML processing instructions are not supported'); });
  // Ignore formatting whitespace but reject unmodeled data in structural nodes.
  function checkStructuralText(value) {
    const current = stack[stack.length - 1];
    if (current && ['testsuites', 'testsuite', 'testcase', 'properties'].includes(current.name) &&
        value.trim()) {
      throw new Error('Unexpected JUnit XML text inside ' + current.name);
    }
  }
  parser.on('text', checkStructuralText);
  parser.on('cdata', checkStructuralText);
  parser.on('opentag', tag => {
    const name = tag.name;
    const attrs = tag.attributes;
    const parent = stack[stack.length - 1];
    // Surefire's root declaration is metadata, not a request to resolve a schema.
    const surefireSchema = !parent && name === 'testsuite' &&
      attrs['xmlns:xsi'] === 'http://www.w3.org/2001/XMLSchema-instance' &&
      attrs['xsi:noNamespaceSchemaLocation'] === 'https://maven.apache.org/surefire/maven-surefire-plugin/xsd/surefire-test-report.xsd';
    if (name.includes(':') || Object.keys(attrs).some(key =>
      (key === 'xmlns' || key.includes(':')) &&
      !(surefireSchema && (key === 'xmlns:xsi' || key === 'xsi:noNamespaceSchemaLocation')))) {
      throw new Error('JUnit XML namespaces are not supported');
    }
    if (!parent) {
      if (rootSeen || (name !== 'testsuites' && name !== 'testsuite')) {
        throw new Error('JUnit XML root must be testsuite or testsuites');
      }
      rootSeen = true;
    } else {
      const allowed = {
        testsuites: ['testsuite'],
        testsuite: ['testcase', 'properties', 'system-out', 'system-err'],
        testcase: ['failure', 'error', 'skipped', 'flakyFailure', 'flakyError', 'rerunFailure', 'rerunError', 'properties', 'system-out', 'system-err'],
        flakyFailure: ['stackTrace', 'system-out', 'system-err'],
        flakyError: ['stackTrace', 'system-out', 'system-err'],
        rerunFailure: ['stackTrace', 'system-out', 'system-err'],
        rerunError: ['stackTrace', 'system-out', 'system-err'],
        properties: ['property']
      };
      if (!(allowed[parent.name] || []).includes(name)) {
        throw new Error('Unsupported JUnit XML element ' + name + ' inside ' + parent.name);
      }
    }
    const entry = { name, attrs };
    if (name === 'testsuites') {
      entry.counts = { tests: 0, failures: 0, errors: 0, skipped: 0, flakes: 0 };
    }
    if (name === 'testsuite') {
      required(attrs.name, 'testsuite name');
      if (++suiteCount > MAX_SUITES) throw new Error('Too many JUnit XML suites');
      entry.counts = { tests: 0, failures: 0, errors: 0, skipped: 0, flakes: 0 };
    }
    if (name === 'testcase') {
      required(attrs.name, 'testcase name');
      if (attrs.classname !== undefined) required(attrs.classname, 'testcase classname');
      entry.marker = null;
      entry.flakyFailures = 0;
      entry.rerunFailures = 0;
      entry.suite = parent;
    }
    if (name === 'flakyFailure' || name === 'flakyError') {
      if (parent.marker !== null || parent.rerunFailures) {
        throw new Error('Conflicting JUnit testcase outcome markers');
      }
      parent.flakyFailures++;
    }
    if (name === 'rerunFailure' || name === 'rerunError') {
      if (parent.flakyFailures || parent.marker === 'skipped') {
        throw new Error('Conflicting JUnit testcase outcome markers');
      }
      parent.rerunFailures++;
    }
    if (['failure', 'error', 'skipped'].includes(name)) {
      if (parent.flakyFailures || (parent.rerunFailures && name === 'skipped')) {
        throw new Error('Conflicting JUnit testcase outcome markers');
      }
      if (parent.marker !== null) throw new Error('Conflicting JUnit testcase outcome markers');
      parent.marker = name;
    }
    stack.push(entry);
  });
  parser.on('closetag', tag => {
    const entry = stack.pop();
    if (!entry || entry.name !== tag.name) throw new Error('Malformed JUnit XML nesting');
    if (entry.name === 'testcase') {
      if (entry.rerunFailures && entry.marker !== 'failure' && entry.marker !== 'error') {
        throw new Error('JUnit rerunFailure/rerunError requires an initial failure or error marker');
      }
      // Never silently score a reporter-marked nonpassing testcase as a pass.
      // The structural outcome remains authoritative; disagreeing status is rejected.
      if (entry.attrs.status !== undefined) {
        const status = entry.attrs.status.trim().toLowerCase();
        const reported = status === 'failed' || status === 'failure' || status === 'error' ? 'failed'
          : status === 'skipped' || status === 'skip' ? 'skipped' : null;
        const actual = entry.marker === 'failure' || entry.marker === 'error' ? 'failed'
          : entry.marker === 'skipped' ? 'skipped' : 'passed';
        if (reported && reported !== actual) {
          throw new Error('JUnit testcase status disagrees with outcome markers');
        }
      }
      const suite = entry.suite;
      const id = composeTestId([suite.attrs.name, entry.attrs.classname ?? suite.attrs.name, entry.attrs.name]);
      if (seen.has(id)) throw new Error('Duplicate JUnit test identifier: ' + id);
      seen.add(id);
      if (records.length >= MAX_TESTS) throw new Error('Too many JUnit XML testcases');
      const outcome = entry.marker === 'failure' || entry.marker === 'error' ? 'failed'
        : entry.marker === 'skipped' ? 'skipped' : 'passed';
      const record = { testId: id, runId: validatedRunId, outcome };
      if (entry.flakyFailures) {
        record.flaky = true;
        record.attemptCount = entry.flakyFailures + 1;
        record.retryCount = entry.flakyFailures;
      }
      if (entry.rerunFailures) {
        record.attemptCount = entry.rerunFailures + 1;
        record.retryCount = entry.rerunFailures;
      }
      if (entry.attrs.time !== undefined) {
        const raw = entry.attrs.time;
        if (!/^[0-9]+(?:\.[0-9]+)?$/.test(raw)) throw new TypeError('Invalid JUnit testcase time');
        const durationMs = Math.round(Number(raw) * 1000);
        if (!Number.isSafeInteger(durationMs)) throw new TypeError('JUnit testcase time exceeds supported range');
        if (outcome !== 'skipped') record.durationMs = durationMs;
      }
      records.push(record);
      suite.counts.tests++;
      if (entry.flakyFailures) suite.counts.flakes++;
      if (entry.marker) {
        const key = entry.marker === 'failure' ? 'failures' : entry.marker === 'error' ? 'errors' : 'skipped';
        suite.counts[key]++;
      }
    }
    if (entry.name === 'testsuite' || entry.name === 'testsuites') {
      for (const field of Object.keys(entry.counts)) {
        const declared = countAttribute(entry.attrs[field], field);
        if (declared !== null && declared !== entry.counts[field]) {
          throw new Error('JUnit ' + entry.name + ' ' +
            (entry.name === 'testsuite' ? entry.attrs.name + ' ' : '') + field +
            ' count ' + declared + ' disagrees with testcase records ' + entry.counts[field]);
        }
      }
      if (entry.name === 'testsuite') {
        const parent = stack[stack.length - 1];
        if (parent && parent.name === 'testsuites') {
          for (const field of Object.keys(entry.counts)) parent.counts[field] += entry.counts[field];
        }
      }
    }
  });
  parser.write(xml).close();
  if (!rootSeen || stack.length) throw new Error('Invalid JUnit XML document');
  return records;
}
module.exports = { junitXmlToRecords, MAX_BYTES };
