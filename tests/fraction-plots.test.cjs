const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, memoryStorage, snapshot } = require('./browser-module.cjs');

const { FractionRail, FractionPlots, createFractionEvidence } = browserModules(
  'fraction-arithmetic.js', 'fraction-scaling.js', 'fraction-plots.js', 'fraction-rail.js', 'fraction-evidence.js'
);
const skillId = '5-plots';
const lengths = [2, 3, 3, 4, 6];

function openPlot() {
  const storage = memoryStorage();
  const evidence = createFractionEvidence({ storage });
  evidence.record(skillId, 'introduced');
  let state = FractionRail.createState(skillId);
  let completions = 0;
  let promotions = 0;

  const act = (type, value) => {
    const result = FractionRail.transition(skillId, state, { type, value });
    state = result.state;
    if (result.evidence?.status === 'independently-demonstrated') {
      if (evidence.completeTransfer(skillId, result.evidence)) promotions++;
    } else if (result.evidence) {
      evidence.record(skillId, result.evidence.status);
    }
    if (result.completion) completions++;
    return result;
  };
  return {
    act,
    answer(numerator, denominator) {
      for (const [field, value] of Object.entries({ numerator, denominator })) {
        state = FractionRail.transition(skillId, state, { type: 'field', field, value: String(value) }).state;
      }
      return act('submit');
    },
    place(value) {
      act('measure', value);
      act('check-measurement');
      act('plot-point', value);
    },
    reload() { state = FractionRail.createState(skillId, snapshot(state)); },
    get state() { return state; },
    get status() { return createFractionEvidence({ storage }).get(skillId); },
    get completions() { return completions; },
    get promotions() { return promotions; }
  };
}

function finishPractice(work) {
  lengths.forEach(work.place);
  assert.deepEqual(snapshot(work.state.plotPlaced), lengths);
  work.answer(9, 4);
  work.answer(9, 20);
  assert.equal(work.state.phase, 'ready');
  assert.equal(work.status, 'practiced');
}

test('a measured piece must be checked and placed at its rational tick before it is counted', () => {
  const work = openPlot();
  work.act('plot-point', 2);
  assert.deepEqual(snapshot(work.state.plotPlaced), []);
  work.act('measure', 3);
  work.act('check-measurement');
  assert.equal(work.state.measured, false);
  work.act('plot-point', 3);
  assert.deepEqual(snapshot(work.state.plotPlaced), []);

  work.act('measure', 2);
  work.act('check-measurement');
  assert.equal(work.state.measured, true);
  work.act('measure', 3);
  assert.equal(work.state.measured, false, 'changing the ruler mark invalidates its check');
  work.act('plot-point', 2);
  assert.deepEqual(snapshot(work.state.plotPlaced), []);
  work.act('measure', 2);
  work.act('check-measurement');
  work.reload();
  assert.equal(work.state.marked, 2);
  assert.equal(work.state.measured, true);
  work.act('plot-point', 3);
  assert.deepEqual(snapshot(work.state.plotPlaced), []);
  work.act('plot-point', 2);
  assert.deepEqual(snapshot(work.state.plotPlaced), [2]);
  work.act('plot-point', 2);
  assert.deepEqual(snapshot(work.state.plotPlaced), [2], 'repeated input cannot count the same piece twice');
  work.place(3);
  work.reload();
  work.place(3);
  assert.deepEqual(snapshot(work.state.plotPlaced), [2, 3, 3], 'separate pieces of the same length both count');
  assert.equal(work.status, 'introduced');
});

test('the stacked measurements determine both the total and the equal share', () => {
  const work = openPlot();
  lengths.slice(0, -1).forEach(work.place);
  work.answer(9, 4);
  assert.equal(work.status, 'introduced');
  work.place(6);
  assert.equal(work.state.analysisStep, 0);
  work.answer(15, 8);
  assert.equal(work.state.analysisStep, 0, 'omitting the repeated length gives the wrong total');
  work.answer(9, 4);
  assert.equal(work.state.analysisStep, 1);
  work.reload();
  work.answer(9, 4);
  assert.equal(work.state.analysisStep, 1, 'the equal share is distinct from the total');
  assert.equal(work.status, 'introduced');
  work.answer(18, 40);
  assert.equal(work.state.phase, 'ready');
  assert.equal(work.status, 'practiced');
  assert.equal(work.completions, 0);
});

test('a wrong transfer answer survives reload and its correction keeps evidence at practiced', () => {
  const work = openPlot();
  finishPractice(work);
  work.act('begin-transfer');
  work.answer(5, 4);
  work.reload();
  assert.equal(work.state.attempts, 1);
  assert.equal(work.answer(3, 2).completion, true);
  assert.equal(work.status, 'practiced');
  work.act('submit');
  assert.equal(work.completions, 1);

  work.act('another-transfer');
  assert.equal(work.state.attempts, 0);
  assert.equal(work.state.aided, false);
  assert.equal(Boolean(work.answer(7, 16).completion), false);
  assert.equal(work.status, 'independently-demonstrated');
  work.reload();
  work.act('submit');
  assert.equal(work.completions, 1);
  assert.equal(work.promotions, 1);
});

test('using a plot hint disqualifies even the first correct answer to that problem', () => {
  const work = openPlot();
  finishPractice(work);
  work.act('begin-transfer');
  work.act('hint');
  work.reload();
  assert.equal(work.state.aided, true);
  assert.equal(work.state.attempts, 0);
  work.answer(12, 8);
  assert.equal(work.status, 'practiced');
  assert.equal(work.completions, 1);
  assert.equal(work.promotions, 0);
});

test('new plots remain available for independent work after the first problem set', () => {
  const work = openPlot();
  const task = FractionPlots.tasks[skillId];
  finishPractice(work);
  work.act('begin-transfer');
  for (const problem of task.transfers) {
    work.act('hint');
    work.answer(problem.numerator, problem.denominator);
    assert.equal(work.status, 'practiced');
    work.act('another-transfer');
  }
  work.reload();
  const next = task.reserveTransfer(0);
  assert.ok(next);
  assert.equal(work.state.transferIndex, task.transfers.length);
  assert.equal(work.state.aided, false);
  assert.equal(task.transfers.some(problem => problem.parts === next.parts &&
    problem.measurements.join() === next.measurements.join()), false);
  work.answer(next.numerator, next.denominator);
  assert.equal(work.status, 'independently-demonstrated');
  assert.equal(work.completions, 1);
});

test('practice renders the fixed whole and plots both equal observations at 3/8', () => {
  const task = FractionPlots.tasks[skillId];
  const html = FractionPlots.renderPractice(task.examples[0], {
    whole: 48, placed: [2, 3, 3, 4], activeMark: 6, measured: true
  }, FractionRail.renderModel);
  assert.match(html, /data-fr-whole="48"/);
  assert.match(html, /data-fr-mark="0\.75" data-fr-marked-cm="36"/);
  assert.match(html, /data-fp-candidate="6" style="--fp-candidate:75%"/);
  const repeated = html.match(/<button[^>]+data-fp-tick="3"[^>]*>.*?<\/button>/)?.[0];
  assert.ok(repeated);
  assert.match(repeated, /data-fp-frequency="2"/);
  assert.match(repeated, /--at:37\.5%/);
  assert.match(repeated, /aria-label="Plot at 3\/8"/);
  assert.match(repeated, /aria-describedby="fp-count-3"/);
  assert.equal((repeated.match(/<span>×<\/span>/g) || []).length, 2);
});

test('a new transfer supplies its own accessible frequency plot', () => {
  const problem = FractionPlots.tasks[skillId].transfers[0];
  const html = FractionPlots.renderTransfer(problem);
  assert.match(html, /<caption>[^<]+<\/caption>/);
  const repeated = html.match(/<[^>]+data-fp-tick="2"[^>]*>/)?.[0];
  assert.match(repeated ?? '', /data-fp-frequency="2"/);
  assert.doesNotMatch(html, /aria-label="Plot at /);
});
