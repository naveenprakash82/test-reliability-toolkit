#!/usr/bin/env node
'use strict';

const { UsageError } = require('../src/reliability/inputErrors');

const commands = new Map([
  ['analyze', require('../src/reliability/cli').run],
  ['analyze:batch', require('../src/reliability/batchCli').run],
  ['analyze:manifest', require('../src/reliability/manifestCli').main],
  ['junit:convert', require('../src/reliability/junitXmlCli').main],
  ['jest:convert', require('../src/reliability/jestJsonCli').main],
  ['playwright:convert', require('../src/reliability/playwrightJsonCli').main],
  ['prioritize', require('../src/reliability/priorityCli').run],
  ['compare:priorities', require('../src/reliability/comparePrioritiesCli').run]
]);
const help = 'Usage: test-reliability-toolkit <command> [arguments]\n' +
  'Commands: ' + [...commands.keys()].join(', ') + '\n' +
  'Use --version to print the package version.\n';

const [command, ...args] = process.argv.slice(2);
if (command === '--help' || command === '-h') {
  process.stdout.write(help);
} else if (command === '--version' || command === '-v') {
  process.stdout.write(require('../package.json').version + '\n');
} else if (!command || !commands.has(command)) {
  process.stderr.write((command ? 'Unknown command: ' + command + '\n' : '') + help);
  process.exitCode = 1;
} else {
  try {
    commands.get(command)(args);
  } catch (error) {
    const message = error instanceof UsageError
      ? 'Usage: test-reliability-toolkit ' + command + ' ' + error.arguments
      : error.message;
    process.stderr.write(message + '\n');
    process.exitCode = 1;
  }
}
