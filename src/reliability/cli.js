#!/usr/bin/env node
const { readJsonFile } = require('./reportLoader');
const { UsageError } = require('./inputErrors');
const { analyzeRuns } = require('./analyzeRuns');

function run(args = process.argv.slice(2)) {
  if (args.length !== 1) {
    throw new UsageError('Usage: analyze <results.json>', '<results.json>');
  }
  const records = readJsonFile(args[0]);
  const summary = analyzeRuns(records);
  console.log(JSON.stringify(summary, null, 2));
}

if (require.main === module) {
  try {
    run();
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}

module.exports = { run };
