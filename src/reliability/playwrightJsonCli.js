#!/usr/bin/env node
const { loadReport } = require('./reportLoader');
const { UsageError } = require('./inputErrors');
const { playwrightJsonToRecords } = require('./playwrightJsonAdapter');

function main(args = process.argv.slice(2)) {
  if (args.length !== 2) throw new UsageError('Usage: playwright:convert <run-id> <playwright-report.json>', '<run-id> <playwright-report.json>');
  const [runId, file] = args;
  const report = loadReport('playwright', file);
  process.stdout.write(JSON.stringify(playwrightJsonToRecords(report, runId), null, 2) + '\n');
}

if (require.main === module) {
  try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = { main };
