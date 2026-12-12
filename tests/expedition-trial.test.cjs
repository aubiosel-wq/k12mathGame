const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, snapshot } = require('./browser-module.cjs');

const { ExpeditionTrial: model } = browserModules('models.js');
const read = (example, reshuffle, direction) => snapshot(model.read(example, reshuffle, direction));
const observedDifference = example => read(example, 0).observed.differenceNumerator;
const rules = [
  ['upper', (draw, observed) => draw >= observed],
  ['lower', (draw, observed) => draw <= observed],
  ['two-sided', (draw, observed) => Math.abs(draw) >= Math.abs(observed)],
];

test('each label assignment chooses one distinct group of three and keeps the six scores fixed', () => {
  const assignments = snapshot(model.assignments);
  assert.equal(assignments.length, 20);
  assert.equal(new Set(assignments.map(assignment => assignment.a.join(','))).size, 20);
  for (const assignment of assignments) {
    const { a, b, sumA, sumB, differenceNumerator } = assignment;
    assert.equal(a.length, 3);
    assert.equal(b.length, 3);
    assert.deepEqual([...a, ...b].sort((x, y) => x - y), [1, 2, 3, 4, 5, 6]);
    assert.equal(sumA, a.reduce((sum, score) => sum + score, 0));
    assert.equal(sumB, b.reduce((sum, score) => sum + score, 0));
    assert.equal(differenceNumerator, sumA - sumB);
  }
  const { reshuffled } = read(0, 1);
  assert.deepEqual(reshuffled, { a: [1, 2, 4], b: [3, 5, 6], sumA: 7, sumB: 14, differenceNumerator: -7 });
});

test('both examples share the exact null distribution and count ties in the two-sided tails', () => {
  const extreme = read(0, 0);
  const moderate = read(1, 0);
  const histogram = result => result.frequencies.map(({ numerator, frequency }) => [numerator, frequency]);
  assert.deepEqual(histogram(extreme), [[-9, 1], [-7, 1], [-5, 2], [-3, 3], [-1, 3],
    [1, 3], [3, 3], [5, 2], [7, 1], [9, 1]]);
  assert.deepEqual(histogram(moderate), histogram(extreme));
  assert.equal(extreme.frequencies.reduce((sum, row) => sum + row.frequency, 0), 20);
  assert.deepEqual(extreme.observed, { a: [4, 5, 6], b: [1, 2, 3], sumA: 15, sumB: 6, differenceNumerator: 9 });
  assert.deepEqual(moderate.observed, { a: [1, 5, 6], b: [2, 3, 4], sumA: 12, sumB: 9, differenceNumerator: 3 });
  assert.deepEqual([extreme.atThreshold, extreme.beyond, extreme.extreme, extreme.total], [2, 0, 2, 20]);
  assert.deepEqual([moderate.atThreshold, moderate.beyond, moderate.extreme, moderate.total], [6, 8, 14, 20]);
  assert.deepEqual(extreme.frequencies.filter(row => row.inTail).map(row => row.numerator), [-9, 9]);
  assert.deepEqual(moderate.frequencies.filter(row => row.inTail).map(row => row.numerator), [-9, -7, -5, -3, 3, 5, 7, 9]);
  assert.deepEqual(read(1, 19).observed, moderate.observed);
});

test('all three inclusive rules use the same distribution for positive and negative observed differences', () => {
  const exactCounts = [[1, 20, 2], [7, 16, 14], [20, 1, 2]];
  const tieCounts = [[1, 1, 2], [3, 3, 6], [1, 1, 2]];
  const histogram = result => result.frequencies.map(({ numerator, frequency }) => [numerator, frequency]);
  const baseline = histogram(read(0, 0));
  assert.deepEqual(read(2, 0).observed, { a: [1, 2, 3], b: [4, 5, 6], sumA: 6, sumB: 15, differenceNumerator: -9 });
  for (const [example, d] of [9, 3, -9].entries()) {
    for (const [ruleIndex, [direction, counts]] of rules.entries()) {
      const result = read(example, 1, direction);
      assert.equal(result.observed.differenceNumerator, d);
      assert.equal(result.extreme, exactCounts[example][ruleIndex]);
      assert.equal(result.atThreshold, tieCounts[example][ruleIndex]);
      assert.equal(result.total, 20);
      assert.deepEqual(histogram(result), baseline);
      for (const row of result.frequencies) {
        assert.equal(row.inTail, counts(row.numerator, d));
        if (row.tied) assert.ok(row.inTail);
      }
    }
    assert.equal(exactCounts[example][0] + exactCounts[example][1], 20 + tieCounts[example][0]);
  }
});

test('the fixed ten-draw fixture reuses every assignment for each signed comparison and includes ties', () => {
  const aGroups = [[4, 5, 6], [1, 2, 3], [1, 2, 6], [1, 3, 6], [2, 5, 6],
    [1, 4, 5], [4, 5, 6], [3, 4, 5], [1, 2, 4], [1, 4, 6]];
  const words = aGroups.map(group => model.assignments.findIndex(assignment => assignment.a.join() === group.join()));
  assert.ok(words.every(word => word >= 0));
  const assignments = model.sample(10, () => words.shift());
  assert.deepEqual(words, []);
  assert.deepEqual(snapshot(assignments.map(draw => draw.a)), aGroups);
  assert.strictEqual(assignments[0], assignments[6]);
  for (const { a, b } of assignments) assert.deepEqual(snapshot(b), [1, 2, 3, 4, 5, 6].filter(score => !a.includes(score)));

  const counts = [[2, 10, 3], [4, 7, 7], [10, 1, 3]];
  const tieCounts = [[2, 2, 3], [1, 1, 2], [1, 1, 3]];
  for (const [example, d] of [9, 3, -9].entries()) {
    for (const [ruleIndex, [direction, includes]] of rules.entries()) {
      const result = model.simulatedTail(assignments, d, direction);
      assert.equal(result.total, 10);
      assert.equal(result.extreme, counts[example][ruleIndex]);
      assert.equal(result.atThreshold, tieCounts[example][ruleIndex]);
      assert.equal(result.beyond, result.extreme - result.atThreshold);
      const exact = read(example, 0, direction);
      const comparison = snapshot(model.frequencyComparison(exact, assignments));
      assert.deepEqual([comparison.exactTotal, comparison.simulatedTotal], [20, 10]);
      assert.deepEqual(comparison.bins.map(bin => bin.exact), [1, 1, 2, 3, 3, 3, 3, 2, 1, 1]);
      assert.deepEqual(comparison.bins.map(bin => bin.simulated), [1, 1, 0, 1, 2, 1, 1, 1, 0, 2]);
      const included = comparison.bins.filter(bin => bin.inTail);
      assert.equal(included.reduce((sum, bin) => sum + bin.exact, 0), exact.extreme);
      assert.equal(included.reduce((sum, bin) => sum + bin.simulated, 0), result.extreme);
      assert.deepEqual(comparison.bins.filter(bin => bin.tied).map(bin => bin.numerator),
        exact.frequencies.filter(bin => bin.tied).map(bin => bin.numerator));
      result.draws.forEach(({ assignment, inTail }, index) => {
        assert.strictEqual(assignment, assignments[index]);
        assert.equal(inTail, includes(assignment.differenceNumerator, d));
      });
    }
  }
});

test('sampling rejects the short final block of random words so each index has equal weight', () => {
  const size = model.assignments.length;
  const words = Array.from({ length: 2 ** 32 % size }, (_, i) => 2 ** 32 - 1 - i);
  const limit = 2 ** 32 - words.length;
  for (let index = 0; index < size; index++) words.push(limit - size + index);
  const sampled = model.sample(size, () => words.shift());
  assert.deepEqual(words, []);
  assert.deepEqual(snapshot(sampled), snapshot(model.assignments));
});

test('seeded samples repeat across visits and preserve their prefix as the run grows', () => {
  const prefix = snapshot(model.draw(7, 10));
  const counts = [[2, 5], [12, 61], [118, 711]];
  for (const [index, size] of [10, 100, 1000].entries()) {
    const run = model.draw(7, size);
    assert.equal(run.length, size);
    assert.deepEqual(snapshot(run), snapshot(model.draw(7, size)));
    assert.deepEqual(snapshot(run.slice(0, 10)), prefix);
    assert.ok(run.every(assignment => model.assignments.includes(assignment)));
    assert.deepEqual([0, 1].map(example => model.simulatedTail(run, observedDifference(example)).extreme), counts[index]);
  }
  const other = model.draw(2, 10);
  assert.notDeepEqual(snapshot(other), prefix);
  assert.equal(model.simulatedTail(other, observedDifference(0)).extreme, 0);
  assert.equal(read(0, 0).extreme, 2);
  assert.equal(model.simulatedTail(other, observedDifference(2), 'lower').extreme, 0);
  assert.equal(read(2, 0, 'lower').extreme, 1);
});

test('both seeds keep all ten bins and the correct denominator as the sample extends', () => {
  const exact = read(2, 0, 'lower');
  for (const seed of [7, 2]) {
    const longest = snapshot(model.draw(seed, 1000));
    for (const size of [10, 100, 1000]) {
      const sample = snapshot(model.draw(seed, size));
      assert.deepEqual(sample, longest.slice(0, size));
      const { exactTotal, simulatedTotal, bins } = snapshot(model.frequencyComparison(exact, sample));
      assert.equal(bins.length, 10);
      assert.equal(exactTotal, 20);
      assert.equal(simulatedTotal, size);
      assert.equal(bins.reduce((sum, bin) => sum + bin.exact, 0), exactTotal);
      assert.equal(bins.reduce((sum, bin) => sum + bin.simulated, 0), simulatedTotal);
      for (const { numerator, simulated } of bins) {
        assert.equal(simulated, sample.filter(draw => draw.differenceNumerator === numerator).length);
      }
      if (seed === 2 && size === 10) {
        assert.deepEqual(bins[0], { numerator: -9, exact: 1, simulated: 0, inTail: true, tied: true });
      }
    }
  }
});

test('both seed estimates give signed percentage-point errors on the same exact reference', () => {
  const lower = read(2, 0, 'lower');
  const estimate = (reading, size) => snapshot(model.seedEstimates(reading,
    new Map([7, 2].map(seed => [seed, model.draw(seed, size)]))).map(({ seed, simulated, errorPoints }) =>
    [seed, simulated.extreme, simulated.total, errorPoints]));
  assert.equal(lower.extreme, 1);
  assert.deepEqual(estimate(lower, 10), [[7, 1, 10, 5], [2, 0, 10, -5]]);
  assert.deepEqual(estimate(lower, 100), [[7, 6, 100, 1], [2, 5, 100, 0]]);
  assert.deepEqual(estimate(lower, 1000), [[7, 64, 1000, 1.4], [2, 51, 1000, 0.1]]);
  assert.deepEqual(estimate(read(1, 0, 'upper'), 10), [[7, 1, 10, -25], [2, 4, 10, 5]]);

  for (const size of [10, 100, 1000]) {
    const samples = new Map([7, 2].map(seed => [seed, model.draw(seed, size)]));
    for (const example of [0, 1, 2]) {
      for (const [direction, includes] of rules) {
        const reading = read(example, 0, direction);
        for (const { seed, simulated, errorPoints } of model.seedEstimates(reading, samples)) {
          const assignments = samples.get(seed);
          const hits = assignments.filter(draw => includes(draw.differenceNumerator, reading.observed.differenceNumerator)).length;
          assert.equal(simulated.extreme, hits);
          assert.equal(errorPoints, Number((100 * hits / size - 100 * reading.extreme / reading.total).toFixed(1)));
          simulated.draws.forEach((draw, index) => assert.equal(draw.assignment, assignments[index]));
        }
      }
    }
  }
});

test('significance uses the inclusive threshold and unrounded counts', () => {
  const cases = [
    [2, 'lower', 10, 1, ['above', 'above', 'below']],
    [2, 'lower', 10, 5, ['equal', 'above', 'below']],
    [2, 'lower', 10, 10, ['below', 'equal', 'below']],
    [0, 'two-sided', 10, 10, ['equal', 'above', 'below']],
    [1, 'upper', 10, 10, ['above', 'equal', 'above']],
    [2, 'lower', 100, 5, ['equal', 'above', 'equal']],
    [2, 'lower', 1000, 5, ['equal', 'above', 'above']],
  ];
  for (const [example, direction, size, level, expected] of cases) {
    const exact = read(example, 0, direction);
    const samples = new Map([7, 2].map(seed => [seed, model.draw(seed, size)]));
    const tails = [exact, ...model.seedEstimates(exact, samples).map(({ simulated }) => simulated)];
    assert.deepEqual(tails.map(({ extreme, total }) => model.significanceOutcome(extreme, total, level)), expected);
  }

  for (const [count, expected] of [[4999, 'below'], [5000, 'equal'], [5001, 'above']]) {
    assert.equal((100 * count / 100000).toFixed(1), '5.0');
    assert.equal(model.significanceOutcome(count, 100000, 5), expected);
  }
});

test('locked plans use the same scores and count the selected inclusive tail', () => {
  for (const [direction, level, extreme, boundaries, outcome] of [
    ['upper', 5, 1, [9], 'equal'],
    ['two-sided', 5, 2, [-9, 9], 'above'],
    ['two-sided', 10, 2, [-9, 9], 'equal'],
    ['upper', 1, 1, [9], 'above'],
    ['lower', 5, 20, [9], 'above'],
  ]) {
    assert.deepEqual(snapshot(model.planEvidence(direction, level)), {
      observed: { a: [4, 5, 6], b: [1, 2, 3], sumA: 15, sumB: 6, differenceNumerator: 9 },
      frequencies: read(0, 0, direction).frequencies, extreme, total: 20, outcome, boundaries,
    });
  }
});

test('the second plan case uses the negative observation for each prespecified question', () => {
  for (const [direction, level, extreme, boundaries, outcome] of [
    ['lower', 5, 1, [-9], 'equal'],
    ['lower', 10, 1, [-9], 'below'],
    ['lower', 1, 1, [-9], 'above'],
    ['upper', 5, 20, [-9], 'above'],
    ['two-sided', 5, 2, [-9, 9], 'above'],
    ['two-sided', 10, 2, [-9, 9], 'equal'],
  ]) {
    assert.deepEqual(snapshot(model.planEvidence(direction, level, 2)), {
      observed: { a: [1, 2, 3], b: [4, 5, 6], sumA: 6, sumB: 15, differenceNumerator: -9 },
      frequencies: read(2, 0, direction).frequencies, extreme, total: 20, outcome, boundaries,
    });
  }
});

test('the third plan case counts every assignment tied at +1 or at either two-sided boundary', () => {
  const assignments = snapshot(model.assignments);
  const totals = {};
  for (const [direction, includes] of rules) {
    const plan = snapshot(model.planEvidence(direction, 5, 1));
    assert.deepEqual(plan.observed, { a: [1, 5, 6], b: [2, 3, 4], sumA: 12, sumB: 9, differenceNumerator: 3 });
    const hits = assignments.filter(({ sumA, sumB }) => includes((sumA - sumB) / 3, 1));
    assert.equal(plan.extreme, hits.length);
    assert.equal(plan.total, 20);
    assert.equal(plan.outcome, 'above');
    const ties = plan.frequencies.filter(row => row.tied);
    assert.deepEqual(ties.map(row => [row.numerator, row.frequency, row.inTail]),
      direction === 'two-sided' ? [[-3, 3, true], [3, 3, true]] : [[3, 3, true]]);
    totals[direction] = plan.extreme;
  }
  assert.deepEqual(totals, { upper: 7, lower: 16, 'two-sided': 14 });
  assert.equal(totals.upper + totals.lower, assignments.length + 3);
});

test('the counting step sums the frequencies of all and only the qualifying signed rows', () => {
  const counts = [[-9, 1], [-7, 1], [-5, 2], [-3, 3], [-1, 3], [1, 3], [3, 3], [5, 2], [7, 1], [9, 1]];
  for (const [example, direction, level, expected, outcome] of [
    [2, 'lower', 5, [-9], 'equal'],
    [2, 'two-sided', 10, [-9, 9], 'equal'],
    [2, 'upper', 5, counts.map(([numerator]) => numerator), 'above'],
    [0, 'upper', 5, [9], 'equal'],
    [1, 'upper', 5, [3, 5, 7, 9], 'above'],
    [1, 'lower', 5, [-9, -7, -5, -3, -1, 1, 3], 'above'],
    [1, 'two-sided', 5, [-9, -7, -5, -3, 3, 5, 7, 9], 'above'],
  ]) {
    const evidence = snapshot(model.planEvidence(direction, level, example));
    assert.deepEqual(evidence.frequencies.map(row => [row.numerator, row.frequency]), counts);
    assert.equal(evidence.frequencies.reduce((sum, row) => sum + row.frequency, 0), 20);
    const qualifying = evidence.frequencies.filter(row => row.inTail);
    assert.deepEqual(qualifying.map(row => row.numerator), expected);
    assert.equal(qualifying.reduce((sum, row) => sum + row.frequency, 0), evidence.extreme);
    assert.equal(evidence.outcome, outcome);
  }
});
