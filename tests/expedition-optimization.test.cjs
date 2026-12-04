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

test('the whole-kit comparison reaches a fractional optimum with the shared reward line', () => {
  const segment = reading(2, 12);
  const point = reading(2, 12.5);
  const miss = reading(2, 13);
  const { objective, limits, rewardStep } = point.scenario;
  assert.deepEqual(limits.map(limit => [limit.coefficients, limit.capacity]), [[[1, 1], 5], [[4, 2], 15]]);
  assert.equal(rewardStep, 0.5);
  assert.deepEqual(objective, [3, 2]);
  assert.deepEqual(point.vertices, [[0, 0], [0, 5], [2.5, 2.5], [3.75, 0]]);
  assert.deepEqual(point.rewards, [0, 10, 12.5, 11.25]);
  assert.deepEqual([segment.equation, point.equation, miss.equation], ['3x + 2y = 12', '3x + 2y = 12.5', '3x + 2y = 13']);
  assert.deepEqual(segment.contacts, [[2, 3], [3, 1.5]]);
  assert.deepEqual(point.line, [[0, 6.25], [12.5 / 3, 0]]);
  assert.deepEqual(point.contacts, [[2.5, 2.5]]);
  assert.deepEqual(miss.contacts, []);
  assert.equal(point.maximum, 12.5);
  assert.deepEqual(limits.map(limit => dot(limit.coefficients, point.contacts[0])), [5, 15]);
});

test('whole-kit enumeration finds one best feasible plan and exposes the cost of rounding', () => {
  const result = reading(2, 12);
  const { objective, limits } = result.scenario;
  assert.deepEqual(result.wholeRows, [
    { x: 0, maxY: 5, reward: 10 },
    { x: 1, maxY: 4, reward: 11 },
    { x: 2, maxY: 3, reward: 12 },
    { x: 3, maxY: 1, reward: 11 },
  ]);
  assert.deepEqual(result.wholeOptima, [[2, 3]]);
  assert.deepEqual(result.wholePlans.filter(plan => dot(objective, plan) >= 12), [[2, 3]]);
  assert.equal(result.wholeMaximum, 12);
  assert.equal(result.maximum - result.wholeMaximum, 0.5);
  assert.equal(result.wholePlans.some(([x]) => x >= 4), false);
  assert.ok(limits.every(limit => dot(limit.coefficients, [3, 3]) > limit.capacity));
  assert.ok(limits.every(limit => dot(limit.coefficients, [2, 2]) <= limit.capacity));
  assert.equal(dot(objective, [2, 2]), 10);
});

test('contacts stay feasible and on the reward line throughout the objective control range', () => {
  for (const scenario of [0, 1, 2]) {
    const step = reading(scenario, 0).scenario.rewardStep ?? 1;
    for (let reward = 0; reward <= 16; reward += step) {
      const result = reading(scenario, reward);
      const { objective, limits } = result.scenario;
      const count = reward > result.maximum ? 0 : reward === 0 || (scenario !== 1 && reward === result.maximum) ? 1 : 2;
      assert.equal(result.contacts.length, count, 'scenario ' + scenario + ', reward ' + reward);
      for (const point of result.contacts) {
        assert.ok(Math.abs(dot(objective, point) - reward) < 1e-9);
        assert.ok(point.every(value => value >= 0));
        assert.ok(limits.every(limit => dot(limit.coefficients, point) <= limit.capacity + 1e-9));
      }
    }
  }
});

test('the fresh packing case has a whole-number continuous reward that requires fractional kits', () => {
  const result = snapshot(model.transfer);
  const { limits, objective } = result.scenario;
  assert.deepEqual(limits.map(limit => [limit.coefficients, limit.capacity]), [[[1, 1], 6], [[4, 2], 17]]);
  assert.deepEqual(limits[0].coefficients.map((value, i) => value + limits[1].coefficients[i]), objective);
  const contact = result.vertices[result.rewards.indexOf(result.maximum)];
  assert.deepEqual(contact, [2.5, 3.5]);
  assert.deepEqual(limits.map(limit => dot(limit.coefficients, contact)), [6, 17]);
  assert.equal(result.maximum, 23);
  assert.deepEqual(result.wholeRows.map(row => [row.x, row.maxY, row.reward]), [
    [0, 6, 18], [1, 5, 20], [2, 4, 22], [3, 2, 21], [4, 0, 20],
  ]);
  assert.ok(dot(limits[1].coefficients, [5, 0]) > limits[1].capacity);
  assert.deepEqual(result.wholeOptima, [[2, 4]]);
  assert.equal(result.wholeMaximum, 22);
  assert.equal(result.maximum - result.wholeMaximum, 1);
});

test('fresh packing feedback distinguishes individual errors and accepts a whole-kit optimum only at its own reward', () => {
  const assess = (x, y, reward) => snapshot(model.assessTransfer(x, y, reward));
  const fractional = assess('2.5', '3.5', '23');
  assert.equal(fractional.kind, 'whole-kits');
  assert.match(fractional.feedback, /nonnegative whole numbers/);
  const overweight = assess('3', '3', '24');
  assert.equal(overweight.kind, 'infeasible');
  assert.match(overweight.feedback, /weight limit is 17 weight units.*uses 18 weight units/);
  assert.doesNotMatch(overweight.feedback, /kit limit/);
  const suboptimal = assess('2', '3', '19');
  assert.equal(suboptimal.kind, 'suboptimal');
  assert.match(suboptimal.feedback, /fits both limits and earns 19 points/);
  const miscalculated = assess('2', '4', '23');
  assert.equal(miscalculated.kind, 'reward');
  assert.match(miscalculated.feedback, /best whole-kit plan.*5 × 2 \+ 3 × 4 = 22 points/);
  assert.equal(assess('2', '4', '22').kind, 'correct');
  assert.equal(assess(' 02 ', '4.0', '22.0').kind, 'correct');
  for (const input of ['', ' ', 'two', 'Infinity', '0x2', '2,2']) {
    assert.equal(assess(input, '4', '22').kind, 'invalid');
    assert.equal(assess('2', '4', input).kind, 'invalid');
  }
  assert.equal(assess('-1', '4', '22').kind, 'whole-kits');
  assert.equal(assess('2.0000000000000000001', '4', '22').kind, 'whole-kits');
  assert.equal(assess('2', '4', '22.0000000000000000001').kind, 'reward');
});

test('packing syntax errors name every invalid entry without treating fractional kits as malformed', () => {
  const assess = (x, y, reward) => snapshot(model.assessTransfer(x, y, reward));
  assert.deepEqual(assess('2', '4', ' '), {
    kind: 'invalid', fieldErrors: ['', '', 'Enter a number.'],
  });
  assert.deepEqual(assess('bad', '4', '22'), {
    kind: 'invalid', fieldErrors: ['Enter a valid number.', '', ''],
  });
  assert.deepEqual(assess('', '2,5', 'wrong'), {
    kind: 'invalid', fieldErrors: ['Enter a number.', 'Enter a valid number.', 'Enter a valid number.'],
  });
  const fractional = assess('2.5', '3.5', '23');
  assert.equal(fractional.kind, 'whole-kits');
  assert.equal(fractional.fieldErrors, undefined);
});
