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
