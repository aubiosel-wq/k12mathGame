const assert = require('node:assert/strict');
const { test } = require('node:test');
const { browserModules } = require('./browser-module.cjs');

function loadModels() {
  const { FractionArithmetic, FractionRail } = browserModules('fraction-arithmetic.js', 'fraction-rail.js');
  const render = (skillId, operation, state) => FractionArithmetic.renderPractice(
    FractionArithmetic.tasks[skillId].examples.find(example => example.operation === operation),
    { whole: 48, spacing: 'equal', reference: 'full', ...state },
    FractionRail.renderModel
  );
  return render;
}

test('the unlike operands keep their lengths and share the chosen unit after repartitioning', () => {
  const render = loadModels();
  const initial = render('5-fraction-add', 'add', {
    parts: 2, marked: null, renamedLeft: '', renamedRight: ''
  });
  assert.match(initial, /Rename both lengths to move the mark/);
  assert.match(initial, /class="fr-notation">1\/2/);
  assert.match(initial, /class="fr-notation">1\/3/);
  assert.equal((initial.match(/class="fr-cut"/g) || []).length, 2);
  assert.match(initial, /A mark falls between cuts/);
  assert.match(initial, /16 cm marked/);

  const repartitioned = render('5-fraction-add', 'add', {
    parts: 12, marked: 10, renamedLeft: '6', renamedRight: '4'
  });
  assert.match(repartitioned, /class="fr-notation">6\/12/);
  assert.match(repartitioned, /class="fr-notation">4\/12/);
  assert.equal((repartitioned.match(/data-fr-whole="48"/g) || []).length, 2);
  assert.equal((repartitioned.match(/class="fr-cut"/g) || []).length, 2 * 11);
  assert.match(repartitioned, /Both marks land on cuts/);
  assert.match(repartitioned, /24 cm marked/);
  assert.match(repartitioned, /16 cm marked/);
  assert.match(repartitioned, /Marked length in rails is 10\/12 · 40 cm/);
});

test('like-denominator addition and subtraction both keep the whole boundary visible', () => {
  const render = loadModels();
  const sum = render('4-fraction-sum', 'add', { parts: 4, marked: 5 });
  assert.match(sum, /Operation number line from 0 to 2/);
  assert.match(sum, /Marked length in rails is 5\/4 \(1 1\/4\) · 60 cm/);
  const difference = render('4-fraction-sum', 'subtract', { parts: 6, marked: 2 });
  assert.match(difference, /Starts at 7\/6 \(1 1\/6\)/);
  assert.match(difference, /number line from 1 to 2/);
  assert.match(difference, /class="fr-notation">1\/6/);
  assert.match(difference, /Marked length in rails is 2\/6 · 16 cm/);
  assert.match(difference, /class="fa-jump fa-back"/);
});
