#!/usr/bin/env node
const { readJsonFile } = require('./reportLoader');
const { UsageError } = require('./inputErrors');
const { prioritizeTests } = require('./priorityFromDependencies');

function run(args = process.argv.slice(2)) {
  if (args.length < 2 || args.length > 3) {
    throw new UsageError('Usage: prioritize <runs.json> <dependencies.json> [changes.json]', '<runs.json> <dependencies.json> [changes.json]');
  }
  const [runsFile, dependenciesFile, changesFile] = args;
  const runs = readJsonFile(runsFile);
  const dependencies = readJsonFile(dependenciesFile);
  const changes = changesFile ? readJsonFile(changesFile) : [];
  process.stdout.write(JSON.stringify(prioritizeTests(runs, dependencies,
    { changedComponents: changes }), null, 2) + '\n');
}

if (require.main === module) {
  try { run(); } catch (error) { console.error(error.message); process.exitCode = 1; }
}
module.exports = { run };
