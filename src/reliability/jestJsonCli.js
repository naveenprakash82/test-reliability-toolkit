#!/usr/bin/env node
const { loadReport } = require('./reportLoader');
const { UsageError } = require('./inputErrors');
const { jestJsonToRecords } = require('./jestJsonAdapter');

function main(args = process.argv.slice(2)) {
  if (args.length !== 2) {
    throw new UsageError('Usage: jest:convert <run-id> <jest-report.json>', '<run-id> <jest-report.json>');
  }
  const [runId, file] = args;
  const report = loadReport('jest', file);
  process.stdout.write(JSON.stringify(jestJsonToRecords(report, runId), null, 2) + '\n');
}

if (require.main === module) {
  try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = { main };
