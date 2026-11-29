const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, memoryStorage, snapshot } = require('./browser-module.cjs');

const { createFractionEvidence, FRACTION_SKILL_IDS } = browserModules('fraction-evidence.js');
const independent = { correct: true, aided: false, attempts: 1 };

test('records only explicit fraction skills and retains the strongest evidence', () => {
  assert.deepEqual(snapshot(FRACTION_SKILL_IDS), [
    '3-fractions', '3-equivalence', '4-equivalent', '4-fraction-sum', '5-fraction-add',
    '5-fraction-product', '5-fraction-divide'
  ]);
  const storage = memoryStorage();
  const changes = [];
  const evidence = createFractionEvidence({ storage, onChange: (...args) => changes.push(args) });
  assert.equal(evidence.get('3-fractions'), null);
  assert.equal(evidence.get('untracked'), null);
  assert.equal(evidence.record('untracked', 'introduced'), false);
  assert.equal(evidence.record('3-fractions', 'introduced'), true);
  assert.equal(evidence.record('3-fractions', 'introduced'), false);
  assert.equal(evidence.record('3-fractions', 'practiced'), true);
  assert.equal(evidence.record('3-fractions', 'introduced'), false);
  assert.equal(evidence.record('3-fractions', 'independently-demonstrated'), false);
  assert.equal(evidence.get('3-fractions'), 'practiced');
  assert.deepEqual(changes, [['3-fractions', 'introduced'], ['3-fractions', 'practiced']]);
  assert.equal(createFractionEvidence({ storage }).get('3-fractions'), 'practiced');
});

test('corrected or hinted transfer answers never upgrade evidence', () => {
  const storage = memoryStorage();
  const evidence = createFractionEvidence({ storage });
  evidence.record('3-equivalence', 'practiced');
  assert.equal(evidence.completeTransfer('3-equivalence', { ...independent, correct: false }), false);
  assert.equal(evidence.completeTransfer('3-equivalence', { ...independent, aided: true }), false);
  assert.equal(evidence.completeTransfer('3-equivalence', { ...independent, attempts: 2 }), false);
  assert.equal(evidence.completeTransfer('3-equivalence', { correct: true }), false);
  assert.equal(evidence.get('3-equivalence'), 'practiced');
  assert.equal(evidence.completeTransfer('3-equivalence', independent), true);
  assert.equal(evidence.completeTransfer('3-equivalence', independent), false);
  assert.equal(createFractionEvidence({ storage }).get('3-equivalence'), 'independently-demonstrated');
});

test('legacy XP and lesson completions stay intact and confer no independent evidence', () => {
  const storage = memoryStorage();
  const playerKey = 'mathlands-player-v1';
  const legacySave = JSON.stringify({
    name: 'Explorer',
    complete: { '3-fractions': 100, '3-equivalence': 200 },
    trailWins: { 'starlight:1': 300, 'starlight:2': 400 }
  });
  storage.setItem(playerKey, legacySave);
  const evidence = createFractionEvidence({ storage });
  assert.deepEqual(snapshot(evidence.view()), {});
  evidence.record('3-fractions', 'introduced');
  evidence.record('3-fractions', 'practiced');
  assert.equal(storage.getItem(playerKey), legacySave);
});

test('reopened skill views observe newer evidence without overwriting other skills', () => {
  const storage = memoryStorage();
  const first = createFractionEvidence({ storage });
  const second = createFractionEvidence({ storage });
  first.record('3-fractions', 'practiced');
  second.record('4-equivalent', 'introduced');
  first.completeTransfer('3-fractions', independent);
  assert.deepEqual(snapshot(second.view()), {
    '3-fractions': 'independently-demonstrated',
    '4-equivalent': 'introduced'
  });
});

test('version-one evidence keeps existing skill states as scaling and sharing are added', () => {
  const storage = memoryStorage();
  storage.setItem('mathlands-fraction-evidence-v1', JSON.stringify({
    '3-fractions': 'independently-demonstrated',
    '3-equivalence': 'practiced',
    '4-equivalent': 'introduced',
    '4-fraction-sum': 'practiced',
    '5-fraction-add': 'independently-demonstrated'
  }));
  const evidence = createFractionEvidence({ storage });
  assert.equal(evidence.get('5-fraction-product'), null);
  assert.equal(evidence.get('5-fraction-divide'), null);
  evidence.record('5-fraction-product', 'practiced');
  assert.equal(evidence.completeTransfer('5-fraction-divide', { ...independent, aided: true }), false);
  assert.equal(evidence.completeTransfer('5-fraction-divide', independent), true);
  assert.equal(evidence.completeTransfer('5-fraction-divide', independent), false);
  assert.deepEqual(snapshot(createFractionEvidence({ storage }).view()), {
    '3-fractions': 'independently-demonstrated',
    '3-equivalence': 'practiced',
    '4-equivalent': 'introduced',
    '4-fraction-sum': 'practiced',
    '5-fraction-add': 'independently-demonstrated',
    '5-fraction-product': 'practiced',
    '5-fraction-divide': 'independently-demonstrated'
  });
});
