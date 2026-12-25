'use strict';

const path = require('node:path');
const { analyzeReportBatch } = require('./batchAnalysis');
const { resolveInput, readJsonFile, loadReportCollection, MAX_RUNS, MAX_MANIFEST_BYTES } = require('./reportLoader');
const { InputError } = require('./inputErrors');

function analyzeManifest(file, warn = () => {}) {
  const manifestPath = resolveInput(file, 'manifest');
  const base = path.dirname(manifestPath);
  const manifest = readJsonFile(manifestPath, { label: 'Manifest', maxBytes: MAX_MANIFEST_BYTES });
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest) ||
      !['jest', 'playwright', 'junit'].includes(manifest.format) ||
      !Array.isArray(manifest.runs) || !manifest.runs.length || manifest.runs.length > MAX_RUNS) {
    throw new InputError('INVALID_MANIFEST', 'Expected format jest/playwright/junit and 1–100 runs');
  }
  const runs = loadReportCollection(manifest.format, manifest.runs, { base, warn });
  return { format: manifest.format, runCount: runs.length, tests: analyzeReportBatch(manifest.format, runs) };
}
module.exports = { analyzeManifest };
