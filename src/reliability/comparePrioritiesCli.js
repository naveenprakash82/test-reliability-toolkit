#!/usr/bin/env node
const { readJsonFile } = require('./reportLoader');
const { UsageError } = require('./inputErrors');
const { comparePriorities } = require('./comparePriorities');
function run(args = process.argv.slice(2)) {
  if (args.length < 2 || args.length > 3) {
    throw new UsageError('Usage: compare:priorities <runs.json> <dependencies.json> [changes.json]', '<runs.json> <dependencies.json> [changes.json]');
  }
  const [recordsFile, mapFile, changedFile] = args;
  const records = readJsonFile(recordsFile);
  const dependencies = readJsonFile(mapFile);
  const changedComponents = changedFile ? readJsonFile(changedFile) : [];
  process.stdout.write(JSON.stringify(comparePriorities(records, dependencies, { changedComponents }), null, 2) + '\n');
}
if (require.main === module) {
  try { run(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = { run };
