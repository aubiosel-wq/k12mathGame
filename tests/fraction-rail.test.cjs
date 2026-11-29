const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, memoryStorage, snapshot } = require('./browser-module.cjs');

const { FractionRail, createFractionEvidence } = browserModules('fraction-rail.js', 'fraction-evidence.js');

function exercise(skillId) {
  const storage = memoryStorage();
  const evidence = createFractionEvidence({ storage });
  evidence.record(skillId, 'introduced');
  let state = FractionRail.createState(skillId);
  const act = (type, attributes = {}) => {
    const result = FractionRail.transition(skillId, state, { type, ...attributes });
    state = result.state;
    if (result.evidence?.status === 'independently-demonstrated') {
      evidence.completeTransfer(skillId, result.evidence);
    } else if (result.evidence) {
      evidence.record(skillId, result.evidence.status);
    }
    return result;
  };
  return {
    act,
    answer(numerator, denominator) {
      act('field', { field: 'numerator', value: String(numerator) });
      act('field', { field: 'denominator', value: String(denominator) });
      return act('submit');
    },
    reload() {
      state = FractionRail.createState(skillId, snapshot(state));
    },
    get state() { return state; },
    get evidence() { return createFractionEvidence({ storage }).get(skillId); }
  };
}

function buildThreeQuarters(work) {
  work.act('parts', { value: 4 });
  work.act('mark', { value: 3 });
}

test('flipped fraction repair leads to a separate unaided transfer', () => {
  const work = exercise('3-fractions');
  buildThreeQuarters(work);
  work.answer(4, 3);
  assert.equal(work.state.phase, 'repair');
  assert.equal(work.state.issue, 'reversed');
  assert.equal(work.evidence, 'introduced');
  work.reload();
  assert.equal(work.state.issue, 'reversed', 'repair survives reopening');

  work.act('fix-top');
  work.act('fix-bottom');
  work.act('submit');
  assert.equal(work.state.phase, 'ready');
  assert.equal(work.evidence, 'practiced');
  work.act('begin-transfer');
  assert.equal(work.state.phase, 'transfer');
  const result = work.answer(5, 6);
  assert.equal(result.completion, true);
  assert.equal(work.evidence, 'independently-demonstrated');
  work.reload();
  const repeat = work.act('submit');
  assert.equal(Boolean(repeat.completion), false, 'no repeat award on a completed transfer');
  assert.equal(work.evidence, 'independently-demonstrated');
});

test('unequal cuts and a smaller reference change what a correct fraction can name', () => {
  const rough = exercise('3-fractions');
  buildThreeQuarters(rough);
  rough.act('spacing', { value: 'rough' });
  rough.answer(3, 4);
  assert.equal(rough.state.phase, 'repair');
  assert.equal(rough.state.issue, 'unequal');
  rough.act('spacing', { value: 'equal' });
  rough.act('submit');
  assert.equal(rough.state.phase, 'ready');
  assert.equal(rough.evidence, 'practiced');

  const reference = exercise('3-fractions');
  buildThreeQuarters(reference);
  reference.act('reference', { value: 'spare' });
  reference.answer(3, 4);
  assert.equal(reference.state.phase, 'repair');
  assert.equal(reference.state.issue, 'reference');
  reference.act('reference', { value: 'full' });
  reference.act('submit');
  assert.equal(reference.state.phase, 'ready');
  assert.equal(reference.evidence, 'practiced');
});

test('repartitioning the model leaves 3/4 and 6/8 at the same length and position', () => {
  const listeners = new Map();
  const control = {
    dataset: { frAction: 'parts', value: '8' },
    focus() {}
  };
  const workshop = {
    innerHTML: '',
    addEventListener(name, handler) { listeners.set(name, handler); },
    querySelectorAll() { return [control]; },
    contains() { return true; }
  };
  const mount = FractionRail.mount(workshop, { skillId: '3-equivalence', whole: 48 });
  assert.match(workshop.innerHTML, /data-fr-whole="48" data-fr-mark="0\.75"/);
  assert.match(workshop.innerHTML, /<strong class="fr-notation">3\/4<\/strong>/);
  assert.match(workshop.innerHTML, /36 cm marked/);
  assert.equal((workshop.innerHTML.match(/class="fr-cut"/g) || []).length, 3);

  listeners.get('click')({ target: { closest() { return control; } } });
  assert.match(workshop.innerHTML, /data-fr-whole="48" data-fr-mark="0\.75"/);
  assert.match(workshop.innerHTML, /<strong class="fr-notation">6\/8<\/strong>/);
  assert.match(workshop.innerHTML, /36 cm marked/);
  assert.equal((workshop.innerHTML.match(/class="fr-cut"/g) || []).length, 7);
  mount.destroy();
});

test('a wrong first answer and a hinted transfer both remain practice after reload', () => {
  const work = exercise('3-fractions');
  buildThreeQuarters(work);
  work.answer(3, 4);
  work.act('begin-transfer');
  work.answer(6, 5);
  work.reload();
  assert.equal(work.state.attempts, 1);
  const corrected = work.answer(5, 6);
  assert.equal(corrected.completion, true);
  assert.equal(corrected.evidence, undefined);
  assert.equal(work.evidence, 'practiced');

  work.act('another-transfer');
  work.act('hint');
  work.reload();
  assert.equal(work.state.aided, true);
  const helped = work.answer(2, 5);
  assert.equal(helped.completion, undefined, 'already finished the lesson for XP');
  assert.equal(helped.evidence, undefined);
  assert.equal(work.evidence, 'practiced');

  work.act('another-transfer');
  const newTransfer = work.answer(4, 7);
  assert.equal(newTransfer.completion, undefined);
  assert.equal(work.evidence, 'independently-demonstrated');
});

test('the equivalence lessons transfer their separate skills to new contexts', () => {
  const matching = exercise('3-equivalence');
  matching.act('parts', { value: 8 });
  matching.answer(6, 8);
  matching.act('begin-transfer');
  assert.equal(matching.answer(2, '').completion, true);
  assert.equal(matching.evidence, 'independently-demonstrated');

  const comparing = exercise('4-equivalent');
  comparing.act('parts', { value: 12 });
  comparing.act('field', { field: 'comparison', value: 'greater' });
  comparing.answer(9, 12);
  comparing.act('begin-transfer');
  comparing.act('field', { field: 'comparison', value: 'greater' });
  assert.equal(comparing.answer(8, 12).completion, true);
  assert.equal(comparing.evidence, 'independently-demonstrated');
});
