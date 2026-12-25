#!/usr/bin/env node
const { loadReport } = require('./reportLoader');
const { UsageError } = require('./inputErrors');
const { junitXmlToRecords } = require('./junitXmlAdapter');
function main(args = process.argv.slice(2)) {
  if (args.length !== 2) throw new UsageError('Usage: junit:convert <run-id> <report.xml>', '<run-id> <report.xml>');
  const [runId, file] = args;
  process.stdout.write(JSON.stringify(junitXmlToRecords(loadReport('junit', file), runId), null, 2) + '\n');
}
if (require.main === module) {
  try { main(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = { main };
