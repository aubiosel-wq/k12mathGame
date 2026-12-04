const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, snapshot } = require('./browser-module.cjs');

const { ExpeditionTrial: model } = browserModules('models.js');
const read = (example, reshuffle) => snapshot(model.read(example, reshuffle));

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
  assert.deepEqual([extreme.atThreshold, extreme.farther, extreme.extreme, extreme.total], [2, 0, 2, 20]);
  assert.deepEqual([moderate.atThreshold, moderate.farther, moderate.extreme, moderate.total], [6, 8, 14, 20]);
  assert.deepEqual(extreme.frequencies.filter(row => row.inTail).map(row => row.numerator), [-9, 9]);
  assert.deepEqual(moderate.frequencies.filter(row => row.inTail).map(row => row.numerator), [-9, -7, -5, -3, 3, 5, 7, 9]);
  assert.deepEqual(read(1, 19).observed, moderate.observed);
});

test('the same ten draws count three extreme results at 3 and seven at 1, including ties', () => {
  const aGroups = [[4, 5, 6], [1, 2, 3], [1, 2, 6], [1, 3, 6], [2, 5, 6],
    [1, 4, 5], [4, 5, 6], [3, 4, 5], [1, 2, 4], [1, 4, 6]];
  const words = aGroups.map(group => model.assignments.findIndex(assignment => assignment.a.join() === group.join()));
  assert.ok(words.every(word => word >= 0));
  const assignments = model.sample(10, () => words.shift());
  assert.deepEqual(words, []);
  assert.deepEqual(snapshot(assignments.map(draw => draw.a)), aGroups);
  assert.strictEqual(assignments[0], assignments[6]);
  for (const { a, b } of assignments) assert.deepEqual(snapshot(b), [1, 2, 3, 4, 5, 6].filter(score => !a.includes(score)));

  const large = model.simulatedTail(assignments, read(0, 0).threshold);
  const small = model.simulatedTail(assignments, read(1, 0).threshold);
  const counts = result => [result.extreme, result.total, result.atThreshold, result.farther];
  assert.deepEqual(counts(large), [3, 10, 3, 0]);
  assert.deepEqual(counts(small), [7, 10, 2, 5]);
  assert.deepEqual(snapshot(large.draws.map(draw => draw.inTail)), [true, true, false, false, false, false, true, false, false, false]);
  assert.deepEqual(snapshot(small.draws.map(draw => draw.inTail)), [true, true, true, false, true, false, true, true, true, false]);
  assert.deepEqual(snapshot(small.draws.map(draw => draw.assignment)), snapshot(assignments));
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
    assert.deepEqual([0, 1].map(example => model.simulatedTail(run, read(example, 0).threshold).extreme), counts[index]);
  }
  const other = model.draw(2, 10);
  assert.notDeepEqual(snapshot(other), prefix);
  assert.equal(model.simulatedTail(other, read(0, 0).threshold).extreme, 0);
  assert.equal(read(0, 0).extreme, 2);
});
