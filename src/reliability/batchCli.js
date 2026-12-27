'use strict';

const { analyzeReportBatch } = require('./batchAnalysis');
const { loadReportCollection } = require('./reportLoader');
const { UsageError } = require('./inputErrors');

const ARGUMENTS = '<jest|playwright|junit> <runId> <report> [<runId> <report> ...]';

function buildSummary(args, warn = message => console.error(message)) {
  if (!Array.isArray(args) || args.length < 3 || args.length % 2 !== 1) {
    throw new UsageError('Usage: npm run analyze:batch -- ' + ARGUMENTS, ARGUMENTS);
  }
  const [format, ...pairs] = args;
  const entries = [];
  for (let i = 0; i < pairs.length; i += 2) {
    entries.push({ runId: pairs[i], file: pairs[i + 1] });
  }
  return analyzeReportBatch(format, loadReportCollection(format, entries, { warn: message => warn('Warning: ' + message) }));
}

function run(args = process.argv.slice(2)) {
  process.stdout.write(JSON.stringify(buildSummary(args), null, 2) + '\n');
}

if (require.main === module) {
  try { run(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}

module.exports = { run, buildSummary };
