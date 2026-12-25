'use strict';

const fs = require('node:fs');
const assert = require('node:assert/strict');
const { analyzeRuns } = require('../src/reliability/analyzeRuns');
const { comparePriorities } = require('../src/reliability/comparePriorities');

function aggregateReplay(tests, field) {
  const records = [];
  for (const [testIndex, item] of tests.entries()) {
    const { runs, failures } = item[field];
    for (let i = 0; i < runs; i++) {
      // These IDs are bookkeeping for observed aggregate counts, NOT original CI
      // run identifiers. Their order is arbitrary and has no timing meaning.
      records.push({
        testId: item.testId,
        runId: 'aggregate-observation-' + testIndex + '-' + i,
        outcome: i < failures ? 'failed' : 'passed'
      });
    }
  }
  return records;
}

function metrics(order, positives) {
  let hits = 0;
  let sum = 0;
  for (const [index, id] of order.entries()) {
    if (positives.has(id)) {
      hits++;
      sum += hits / (index + 1);
    }
  }
  assert.equal(hits, positives.size);
  return {
    averagePrecision: hits ? sum / hits : null,
    top10Hits: order.slice(0, 10).filter(id => positives.has(id)).length
  };
}

function evaluate(projects) {
  const result = projects.map(({ project, revision, tests }) => {
    const trainRecords = aggregateReplay(tests, 'train');
    const holdoutRecords = aggregateReplay(tests, 'holdout');
    const training = analyzeRuns(trainRecords);
    const holdout = analyzeRuns(holdoutRecords);
    const check = (summaries, field) => {
      const byId = new Map(summaries.map(s => [s.testId, s]));
      for (const item of tests) {
        const actual = byId.get(item.testId);
        const { runs, failures } = item[field];
        assert.equal(actual.executed, runs);
        assert.equal(actual.failed, failures);
        assert.equal(actual.passed, runs - failures);
      }
    };
    check(training, 'train');
    check(holdout, 'holdout');
    const positive = new Set(holdout.filter(s => s.classification === 'mixed-outcomes').map(s => s.testId));
    // The dataset contains no test-to-component or code-change map. Use no
    // invented dependencies; compare the remaining historical-score terms.
    const ranks = comparePriorities(trainRecords, []);
    return {
      project, revision, tests: tests.length, trainObservations: trainRecords.length,
      holdoutObservations: holdoutRecords.length,
      trainMixed: training.filter(s => s.classification === 'mixed-outcomes').length,
      holdoutMixed: positive.size,
      heuristic: metrics(ranks.ranking.map(r => r.testId), positive),
      failureFrequency: metrics(ranks.baselineOrder, positive)
    };
  });
  const sum = field => result.reduce((a, r) => a + r[field], 0);
  const meanAP = field => {
    const values = result.map(r => r[field].averagePrecision).filter(v => v !== null);
    return values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;
  };
  const hits = field => result.reduce((a, r) => a + r[field].top10Hits, 0);
  return {
    projects: result.length,
    tests: sum('tests'),
    trainObservations: sum('trainObservations'),
    holdoutObservations: sum('holdoutObservations'),
    trainMixed: sum('trainMixed'),
    holdoutMixed: sum('holdoutMixed'),
    projectsWithHoldoutMixed: result.filter(r => r.holdoutMixed > 0).length,
    countMismatches: 0,
    heuristic: { macroAveragePrecision: meanAP('heuristic'), top10Hits: hits('heuristic') },
    failureFrequency: { macroAveragePrecision: meanAP('failureFrequency'), top10Hits: hits('failureFrequency') },
    perProject: result
  };
}

if (require.main === module) {
  const rows = JSON.parse(fs.readFileSync(0, 'utf8'));
  process.stdout.write(JSON.stringify(evaluate(rows), null, 2) + '\n');
}
module.exports = { evaluate };
