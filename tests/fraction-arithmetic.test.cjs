const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, memoryStorage, snapshot } = require('./browser-module.cjs');

const { FractionArithmetic, FractionRail, createFractionEvidence } = browserModules(
  'fraction-arithmetic.js', 'fraction-rail.js', 'fraction-evidence.js'
);

const cases = [
  {
    skillId: '4-fraction-sum',
    practice: [[3, 2, 4], [7, -5, 6]],
    first: [[11, 8], [6, 8]],
    fresh: [[7, 5], [6, 4]]
  },
  {
    skillId: '5-fraction-add',
    practice: [[3, 2, 6], [9, -2, 12]],
    first: [[11, 12], [7, 12]],
    fresh: [[14, 20], [10, 24]]
  }
];

function open(skillId, storage = memoryStorage()) {
  const evidence = createFractionEvidence({ storage });
  evidence.record(skillId, 'introduced');
  let state = FractionRail.createState(skillId);
  let completions = 0;
  let promotions = 0;

  function act(type, attributes = {}) {
    const result = FractionRail.transition(skillId, state, { type, ...attributes });
    state = result.state;
    if (result.evidence?.status === 'independently-demonstrated') {
      if (evidence.completeTransfer(skillId, result.evidence)) promotions++;
    } else if (result.evidence) {
      evidence.record(skillId, result.evidence.status);
    }
    if (result.completion) completions++;
    return result;
  }

  const field = (field, value) => act('field', { field, value: String(value) });
  const enter = (numerator, denominator) => {
    field('numerator', numerator);
    field('denominator', denominator);
  };
  const answer = (numerator, denominator) => {
    enter(numerator, denominator);
    return act('submit');
  };

  function prepare([left, right, denominator]) {
    act('parts', { value: denominator });
    if (skillId === '5-fraction-add') {
      field('renamedLeft', left);
      field('renamedRight', Math.abs(right));
      act('mark-start');
    }
  }

  function move(units) {
    for (let step = 0; step < Math.abs(units); step++) {
      act('move-unit', { value: Math.sign(units) });
    }
  }
  return {
    act, answer, field, prepare, move,
    reload() { state = FractionRail.createState(skillId, snapshot(state)); },
    get state() { return state; },
    get status() { return createFractionEvidence({ storage }).get(skillId); },
    get completions() { return completions; },
    get promotions() { return promotions; }
  };
}

function practice(work, ...scenarios) {
  for (const [index, scenario] of scenarios.entries()) {
    if (index > 0) work.act('continue-practice');
    work.prepare(scenario);
    const [left, right, denominator] = scenario;
    work.move(right);
    work.answer(left + right, denominator);
    assert.equal(work.state.phase, 'ready');
  }
}

for (const { skillId, practice: scenarios, first, fresh } of cases) {
  test(skillId + ' requires the number-line movement and practices both operations', () => {
    const work = open(skillId);
    const [addition, subtraction] = scenarios;
    work.prepare(addition);
    const [left, right, denominator] = addition;
    assert.equal(work.answer(left + right, denominator).evidence, undefined);
    assert.equal(work.state.phase, 'repair');
    work.move(right);
    work.answer(left + right, denominator);
    assert.equal(work.state.phase, 'ready');
    assert.equal(work.state.marked, left + right);
    assert.equal(work.status, 'introduced');
    work.act('continue-practice');
    work.prepare(subtraction);
    const [start, delta, unit] = subtraction;
    work.move(delta);
    work.answer(start + delta, unit);
    assert.equal(work.state.phase, 'ready');
    assert.equal(work.state.marked, start + delta);
    assert.equal(work.status, 'practiced');
  });

  test(skillId + ' requires separately unaided addition and subtraction for independent evidence', () => {
    const work = open(skillId);
    practice(work, ...scenarios);
    work.act('begin-transfer');
    const [add, sub] = first;
    assert.equal(work.state.transferOperation, 0);
    work.answer(add[0] - 1, add[1]);
    work.reload();
    assert.equal(work.state.attempts, 1);
    assert.equal(Boolean(work.answer(...add).completion), false);
    assert.deepEqual(snapshot(work.state.operationEvidence), [1, 0]);
    assert.equal(work.status, 'practiced');

    work.act('another-transfer');
    assert.equal(work.state.transferOperation, 1);
    work.act('hint');
    work.reload();
    assert.equal(work.state.aided, true);
    assert.equal(work.answer(...sub).completion, true);
    assert.deepEqual(snapshot(work.state.operationEvidence), [1, 1]);
    assert.equal(work.status, 'practiced');
    assert.equal(work.completions, 1);
    work.act('submit');
    assert.equal(work.completions, 1, 'repeat submissions do not re-award lesson XP');

    const demonstrated = new Set();
    for (let count = 0; count < 2; count++) {
      work.act('another-transfer');
      const operation = work.state.transferOperation;
      assert.equal(demonstrated.has(operation), false);
      demonstrated.add(operation);
      assert.equal(work.state.attempts, 0);
      assert.equal(work.state.aided, false);
      assert.equal(Boolean(work.answer(...fresh[operation]).completion), false);
      assert.equal(work.status, count === 0 ? 'practiced' : 'independently-demonstrated');
    }
    work.reload();
    assert.deepEqual(snapshot(work.state.operationEvidence), [2, 2]);
    work.act('submit');
    assert.equal(work.promotions, 1);
    assert.equal(work.completions, 1);
  });

  test(skillId + ' offers a fresh transfer after the original addition problems', () => {
    const work = open(skillId);
    practice(work, ...scenarios);
    work.act('begin-transfer');
    const task = FractionArithmetic.tasks[skillId];
    const originalCount = task.transfers.filter(problem => problem.operation === 'add').length;
    for (let i = 0; i < originalCount; i++) {
      work.act('hint');
      work.act('another-transfer');
    }
    work.reload();
    assert.equal(work.state.transferRounds[0], originalCount);
    assert.equal(work.state.attempts, 0);
    assert.equal(work.state.aided, false);
    const problem = task.reserveTransfer('add', 0);
    work.answer(problem.numerator, problem.denominator);
    assert.deepEqual(snapshot(work.state.operationEvidence), [2, 0]);
    assert.equal(work.status, 'practiced');
  });
}

test('denominators name rail units throughout the like-denominator repair', () => {
  const work = open('4-fraction-sum');
  work.prepare([3, 2, 4]);
  work.move(2);
  work.answer(5, 8);
  assert.equal(work.state.issue, 'added-denominators');
  assert.equal(work.state.marked, 5);
  assert.equal(work.state.parts, 4);
  assert.equal(work.status, 'introduced');
  work.answer(10, 8);
  assert.equal(work.state.issue, 'wrong-form');
  assert.match(work.state.feedback, /correct.*in quarters/);
  work.answer(5, 4);
  assert.equal(work.state.phase, 'ready');
});

test('unlike operands must both be renamed in one common unit before moving', () => {
  const work = open('5-fraction-add');
  work.act('parts', { value: 5 });
  work.act('mark-start');
  assert.equal(work.state.issue, 'common-unit');
  work.act('parts', { value: 6 });
  work.field('renamedLeft', 1);
  work.field('renamedRight', 1);
  work.act('mark-start');
  assert.equal(work.state.issue, 'renamed');
  assert.equal(work.state.marked, null);
  work.prepare([3, 2, 6]);
  assert.equal(work.state.marked, 3);
  work.move(6);
  assert.equal(work.state.marked, 6, 'the marker stays on the one-whole line');
  work.reload();
  assert.equal(work.state.marked, 6);
  work.act('reset-mark');
  work.move(2);
  assert.equal(work.state.marked, 5);
  work.answer(5, 6);
  assert.equal(work.state.phase, 'ready');
});

test('the operation marker stays inside the unlike-denominator number line', () => {
  const work = open('5-fraction-add');
  work.prepare([3, 2, 6]);
  work.move(10);
  assert.equal(work.state.marked, 6);
  work.reload();
  assert.equal(work.state.marked, 6);
  work.move(-10);
  assert.equal(work.state.marked, 0);
});

test('equivalent length alone is insufficient when the transfer names a specific unit', () => {
  const work = open('4-fraction-sum');
  practice(work, ...cases[0].practice);
  work.act('begin-transfer');
  work.answer(11, 8);
  work.act('another-transfer');
  work.answer(3, 4);
  assert.equal(work.state.error, true);
  assert.equal(work.state.phase, 'transfer');
  assert.match(work.state.feedback, /correct.*in eighths.*8 as the denominator/);
  assert.deepEqual(snapshot(work.state.operationEvidence), [2, 0]);
  work.answer(6, 8);
  assert.deepEqual(snapshot(work.state.operationEvidence), [2, 1]);
  assert.equal(work.status, 'practiced');
});
