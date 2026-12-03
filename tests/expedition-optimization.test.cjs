const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, snapshot } = require('./browser-module.cjs');

const { ExpeditionOptimization: model } = browserModules('models.js');
const reading = (scenario, reward) => snapshot(model.read(scenario, reward));
const dot = ([a, b], [x, y]) => a * x + b * y;

test('packing vertices give one maximum and the reward line moves from a crossing to a point to a miss', () => {
  const crossing = reading(0, 12);
  const point = reading(0, 14);
  const miss = reading(0, 15);
  assert.deepEqual(crossing.scenario.limits.map(limit => [limit.coefficients, limit.capacity]), [[[1, 1], 6], [[2, 1], 8]]);
  assert.deepEqual(crossing.vertices, [[0, 0], [0, 6], [2, 4], [4, 0]]);
  assert.deepEqual(crossing.rewards, [0, 12, 14, 12]);
  assert.deepEqual([crossing.equation, point.equation, miss.equation], ['3x + 2y = 12', '3x + 2y = 14', '3x + 2y = 15']);
  assert.deepEqual(crossing.line, [[0, 6], [4, 0]]);
  assert.deepEqual(crossing.contacts, [[0, 6], [4, 0]]);
  assert.deepEqual(point.line, [[0, 7], [14 / 3, 0]]);
  assert.deepEqual(point.contacts, [[2, 4]]);
  assert.deepEqual(point.wholeOptima, [[2, 4]]);
  assert.deepEqual(miss.line, [[0, 7.5], [5, 0]]);
  assert.deepEqual(miss.contacts, []);
});

test('the tied scenario has a continuous optimal edge and exactly two whole-kit optima', () => {
  const tied = reading(1, 12);
  assert.deepEqual(tied.scenario.limits.map(limit => [limit.coefficients, limit.capacity]), [[[2, 3], 12], [[2, 1], 8]]);
  assert.deepEqual(tied.vertices, [[0, 0], [0, 4], [3, 2], [4, 0]]);
  assert.deepEqual(tied.rewards, [0, 12, 12, 8]);
  assert.equal(tied.equation, '2x + 3y = 12');
  assert.deepEqual(tied.line, [[0, 4], [6, 0]]);
  assert.deepEqual(tied.contacts, [[0, 4], [3, 2]]);
  assert.deepEqual(tied.wholeOptima, [[0, 4], [3, 2]]);
  const midpoint = tied.contacts[0].map((value, axis) => (value + tied.contacts[1][axis]) / 2);
  assert.deepEqual(midpoint, [1.5, 3]);
  assert.equal(dot(tied.scenario.objective, midpoint), 12);
  assert.ok(tied.scenario.limits.every(limit => dot(limit.coefficients, midpoint) <= limit.capacity));
  assert.equal(tied.wholePlans.some(point => point[0] === midpoint[0]), false);
});

test('contacts stay feasible and on the reward line throughout the objective control range', () => {
  for (const scenario of [0, 1]) {
    for (let reward = 0; reward <= 16; reward++) {
      const result = reading(scenario, reward);
      const { objective, limits } = result.scenario;
      const count = reward > result.maximum ? 0 : reward === 0 || (scenario === 0 && reward === result.maximum) ? 1 : 2;
      assert.equal(result.contacts.length, count, 'scenario ' + scenario + ', reward ' + reward);
      for (const point of result.contacts) {
        assert.ok(Math.abs(dot(objective, point) - reward) < 1e-9);
        assert.ok(point.every(value => value >= 0));
        assert.ok(limits.every(limit => dot(limit.coefficients, point) <= limit.capacity + 1e-9));
      }
    }
  }
});
