const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, memoryStorage, snapshot } = require('./browser-module.cjs');

const { FractionRail, FractionScaling, createFractionEvidence } = browserModules(
  'fraction-arithmetic.js', 'fraction-scaling.js', 'fraction-rail.js', 'fraction-evidence.js'
);

const cases = [
  {
    skillId: '5-fraction-product',
    examples: [
      { parts: 4, moves: 3, answer: [1, 2] },
      { parts: 3, moves: 4, answer: [1, 1] }
    ],
    first: [8, 15],
    fresh: [9, 10]
  },
  {
    skillId: '5-fraction-divide',
    examples: [
      { parts: 3, moves: 1, answer: [1, 6] },
      { parts: 3, moves: 6, answer: [6] }
    ],
    first: [1, 12],
    fresh: [12]
  }
];

function exercise(skillId) {
  const storage = memoryStorage();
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

  function answer(numerator, denominator) {
    act('field', { field: 'numerator', value: String(numerator) });
    if (denominator !== undefined) {
      act('field', { field: 'denominator', value: String(denominator) });
    }
    return act('submit');
  }

  return {
    act, answer,
    move(count) {
      for (let step = 0; step < count; step++) act('move-unit', { value: 1 });
    },
    reload() { state = FractionRail.createState(skillId, snapshot(state)); },
    get state() { return state; },
    get status() { return createFractionEvidence({ storage }).get(skillId); },
    get completions() { return completions; },
    get promotions() { return promotions; }
  };
}

function finishPractice(work, examples) {
  examples.forEach(({ parts, moves, answer }, index) => {
    if (index > 0) work.act('continue-practice');
    work.act('parts', { value: parts });
    work.move(moves);
    work.answer(...answer);
    assert.equal(work.state.phase, 'ready');
  });
}

for (const { skillId, examples, first, fresh } of cases) {
  test(skillId + ' requires manipulation in both guided examples before transfer', () => {
    const work = exercise(skillId);
    const [example, next] = examples;
    work.act('parts', { value: example.parts });
    work.answer(...example.answer);
    assert.equal(work.state.phase, 'repair');
    assert.equal(work.status, 'introduced');
    work.act('begin-transfer');
    assert.equal(work.state.phase, 'repair');
    work.move(example.moves);
    work.answer(...example.answer);
    assert.equal(work.state.phase, 'ready');
    assert.equal(work.state.marked, example.moves);
    assert.equal(work.status, 'introduced');
    work.act('continue-practice');
    work.act('parts', { value: next.parts });
    work.move(next.moves - 1);
    work.reload();
    assert.equal(work.state.marked, next.moves - 1);
    work.move(1);
    work.answer(...next.answer);
    assert.equal(work.state.phase, 'ready');
    assert.equal(work.state.marked, next.moves);
    assert.equal(work.status, 'practiced');
  });

  test(skillId + ' keeps retried transfer as practice and accepts a fresh unaided proof', () => {
    const work = exercise(skillId);
    finishPractice(work, examples);
    work.act('begin-transfer');
    work.answer(first[0] + 1, first[1]);
    work.reload();
    assert.equal(work.state.attempts, 1);
    assert.equal(work.answer(...first).completion, true);
    assert.equal(work.status, 'practiced');
    work.act('submit');
    assert.equal(work.completions, 1);
    work.act('another-transfer');
    assert.equal(work.state.attempts, 0);
    assert.equal(work.state.aided, false);
    assert.equal(Boolean(work.answer(...fresh).completion), false);
    assert.equal(work.status, 'independently-demonstrated');
    work.reload();
    work.act('submit');
    assert.equal(work.promotions, 1);
    assert.equal(work.completions, 1);
  });

  test(skillId + ' retains the hint flag when the problem is reopened', () => {
    const work = exercise(skillId);
    finishPractice(work, examples);
    work.act('begin-transfer');
    work.act('hint');
    work.reload();
    assert.equal(work.state.aided, true);
    assert.equal(work.state.attempts, 0);
    work.answer(...first);
    assert.equal(work.status, 'practiced');
    assert.equal(work.promotions, 0);
  });

  test(skillId + ' offers an independent attempt after the authored problems', () => {
    const task = FractionScaling.tasks[skillId];
    const work = exercise(skillId);
    finishPractice(work, examples);
    work.act('begin-transfer');
    for (const problem of task.transfers) {
      work.act('hint');
      work.answer(problem.numerator, problem.wholeAnswer ? undefined : problem.denominator);
      assert.equal(work.status, 'practiced');
      work.act('another-transfer');
    }
    work.reload();
    const problem = task.reserveTransfer(0);
    assert.ok(problem);
    assert.equal(work.state.transferIndex, task.transfers.length);
    assert.equal(work.state.aided, false);
    work.answer(problem.numerator, problem.wholeAnswer ? undefined : problem.denominator);
    assert.equal(work.status, 'independently-demonstrated');
    assert.equal(work.completions, 1);
  });
}

test('all generated transfer answers fit the fraction input range', () => {
  for (const task of Object.values(FractionScaling.tasks)) {
    const questions = new Set(task.transfers.map(problem => problem.question));
    for (let index = 0; index < 200; index++) {
      const problem = task.reserveTransfer(index);
      if (!problem) continue;
      assert.ok(problem.numerator > 0 && problem.numerator <= 24, problem.question);
      assert.ok(problem.denominator > 0 && problem.denominator <= 24, problem.question);
      assert.equal(questions.has(problem.question), false);
      questions.add(problem.question);
    }
  }
});

function railMarks(html) {
  return [...html.matchAll(/data-fr-whole="([^"]+)" data-fr-mark="([^"]+)" data-fr-marked-cm="([^"]+)"/g)]
    .map(match => match.slice(1).map(Number));
}

test('scaling and sharing keep the whole fixed as the marked position changes', () => {
  const { tasks, renderPractice } = FractionScaling;
  const [shrink, grow] = tasks['5-fraction-product'].examples;
  const [share] = tasks['5-fraction-divide'].examples;
  for (const [example, parts, marked, before, after] of [
    [shrink, 4, 3, [48, 2 / 3, 32], [48, 1 / 2, 24]],
    [grow, 3, 4, [48, 3 / 4, 36], [48, 1, 48]],
    [share, 3, 1, [48, 1 / 2, 24], [48, 1 / 6, 8]]
  ]) {
    const html = renderPractice(example, { whole: 48, parts, marked }, FractionRail.renderModel);
    assert.match(html, / data-fr-scaling-model /);
    assert.deepEqual(railMarks(html), [before, after]);
  }
});

test('counting groups continues the number line into the second full rail', () => {
  const [, groups] = FractionScaling.tasks['5-fraction-divide'].examples;
  const html = FractionScaling.renderPractice(groups, { whole: 48, parts: 3, marked: 4 }, FractionRail.renderModel);
  assert.deepEqual(railMarks(html), [[48, 1, 48], [48, 1 / 3, 16]]);
  assert.match(html, /<span class="fr-zero">0<\/span><span class="fr-one">1<\/span>/);
  assert.match(html, /<span class="fr-zero">1<\/span><span class="fr-one">2<\/span>/);
});
