'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { TextDecoder } = require('node:util');
const { InputError } = require('./inputErrors');
const { validateId } = require('./identity');

const { MIB, MAX_RUNS, MAX_REPORT_BYTES, MAX_JUNIT_BYTES, MAX_TOTAL_REPORT_BYTES,
  MAX_MANIFEST_BYTES } = require('./limits');
const FORMATS = new Set(['jest', 'playwright', 'junit']);

function resolveInput(file, label = 'report', base) {
  let canonical;
  try {
    canonical = fs.realpathSync(path.resolve(base ?? process.cwd(), file));
  } catch (cause) {
    throw new InputError('READ_FAILED', 'Cannot read ' + label + ' ' + file + ': ' + cause.message, { cause });
  }
  if (base !== undefined) {
    const relative = path.relative(base, canonical);
    if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
      throw new InputError('PATH_ESCAPE', 'Report escapes manifest directory: ' + file);
    }
  }
  return canonical;
}

function checkSize(size, maxBytes, label, remainingBytes) {
  if (size > maxBytes) {
    throw new InputError('INPUT_TOO_LARGE', label + ' exceeds ' + maxBytes / MIB + ' MiB limit');
  }
  if (size > remainingBytes) {
    throw new InputError('AGGREGATE_TOO_LARGE', 'Reports exceed 32 MiB aggregate limit');
  }
}

function readBounded(canonical, { maxBytes = MAX_REPORT_BYTES, remainingBytes = Infinity,
  label = 'Report', file = canonical } = {}) {
  let fd;
  try {
    if (!fs.statSync(canonical).isFile()) {
      throw new InputError('NOT_REGULAR_FILE', (label === 'Manifest' ? 'Manifest must be a regular file: ' : label + ' is not a regular file: ') + file);
    }
    const flags = fs.constants.O_RDONLY | (fs.constants.O_NONBLOCK ?? 0) | (fs.constants.O_NOFOLLOW ?? 0);
    fd = fs.openSync(canonical, flags);
    const stat = fs.fstatSync(fd, { bigint: true });
    if (!stat.isFile()) throw new InputError('NOT_REGULAR_FILE', label + ' must be a regular file: ' + file);
    checkSize(stat.size, maxBytes, label, remainingBytes);
    const limit = Math.min(maxBytes, remainingBytes);
    const chunks = [];
    let size = 0;
    // Read at most one byte beyond the budget, even if the file grows after stat.
    while (size <= limit) {
      const chunk = Buffer.allocUnsafe(Math.min(64 * 1024, limit - size + 1));
      const count = fs.readSync(fd, chunk, 0, chunk.length, null);
      if (!count) break;
      size += count;
      checkSize(size, maxBytes, label, remainingBytes);
      chunks.push(chunk.subarray(0, count));
    }
    // File IDs can exceed Number.MAX_SAFE_INTEGER, notably on Windows.
    // Match distinct paths physically only when the descriptor reports hard links.
    // Zero or unavailable inode/link metadata cannot establish an alias.
    const physicalId = stat.ino > 0n && stat.nlink > 1n ? stat.dev + ':' + stat.ino : null;
    return { bytes: Buffer.concat(chunks, size), physicalId };
  } catch (cause) {
    if (cause instanceof InputError) throw cause;
    throw new InputError('READ_FAILED', 'Cannot read ' + label.toLowerCase() + ' ' + file + ': ' + cause.message, { cause });
  } finally {
    if (fd !== undefined) fs.closeSync(fd);
  }
}

function decode(bytes, file) {
  try {
    return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
  } catch (cause) {
    throw new InputError('INVALID_UTF8', 'Invalid UTF-8 in ' + file, { cause });
  }
}

function parseJson(text, file) {
  try {
    return JSON.parse(text);
  } catch (cause) {
    throw new InputError('INVALID_JSON', 'Invalid JSON in ' + file + ': ' + cause.message, { cause });
  }
}

function readJsonFile(file, { maxBytes = MAX_REPORT_BYTES, label = 'Report' } = {}) {
  const canonical = resolveInput(file, label.toLowerCase());
  return parseJson(decode(readBounded(canonical, { maxBytes, label, file }).bytes, file), file);
}

function reportLimit(format) {
  if (!FORMATS.has(format)) throw new InputError('INVALID_FORMAT', 'Unsupported report format: ' + format);
  return format === 'junit' ? MAX_JUNIT_BYTES : MAX_REPORT_BYTES;
}

function loadReport(format, file) {
  const maxBytes = reportLimit(format);
  const label = format === 'junit' ? 'JUnit report' : 'Report';
  const canonical = resolveInput(file);
  const text = decode(readBounded(canonical, { maxBytes, label, file }).bytes, file);
  return format === 'junit' ? text : parseJson(text, file);
}

function loadReportCollection(format, entries, { base, warn = () => {} } = {}) {
  const maxBytes = reportLimit(format);
  if (!Array.isArray(entries) || entries.length < 1 || entries.length > MAX_RUNS) {
    throw new InputError('INVALID_RUN_COUNT', 'Collection supports at most 100 runs and requires at least one run');
  }
  const paths = new Map();
  const physical = new Map();
  const digests = new Map();
  const ids = new Set();
  let total = 0;
  return entries.map(entry => {
    const runId = validateId(entry?.runId, 'runId');
    const file = entry.file;
    if (typeof file !== 'string' || !file.trim() || (base !== undefined && path.isAbsolute(file))) {
      throw new InputError('INVALID_PATH', 'Run requires a runId and relative file path in a manifest');
    }
    if (ids.has(runId)) throw new InputError('DUPLICATE_RUN_ID', 'Duplicate runId: ' + runId);
    ids.add(runId);
    const canonical = resolveInput(file, 'report', base);
    const duplicate = previous => new InputError('DUPLICATE_REPORT',
      'Duplicate report path: ' + file + ' was supplied for both runs "' + previous + '" and "' + runId + '"; each run needs its own report');
    if (paths.has(canonical)) throw duplicate(paths.get(canonical));
    const { bytes, physicalId } = readBounded(canonical, {
      maxBytes, remainingBytes: MAX_TOTAL_REPORT_BYTES - total,
      label: format === 'junit' ? 'JUnit report' : 'Report', file
    });
    const hash = crypto.createHash('sha256').update(bytes).digest('hex');
    // Some filesystems expose nonunique file IDs. Corroborate an apparent
    // hard-link match with the bytes read; separately copied reports still warn.
    const physicalKey = physicalId && physicalId + ':' + hash;
    if (physicalKey && physical.has(physicalKey)) throw duplicate(physical.get(physicalKey));
    paths.set(canonical, runId);
    if (physicalKey) physical.set(physicalKey, runId);
    total += bytes.length;
    if (digests.has(hash)) {
      warn('Reports for runs "' + digests.get(hash) + '" and "' + runId + '" are byte-identical; confirm they are separate executions.');
    } else {
      digests.set(hash, runId);
    }
    const text = decode(bytes, file);
    return { runId, file, report: format === 'junit' ? text : parseJson(text, file) };
  });
}

module.exports = { MAX_RUNS, MAX_MANIFEST_BYTES, MAX_JUNIT_BYTES, resolveInput, readJsonFile,
  loadReport, loadReportCollection };
