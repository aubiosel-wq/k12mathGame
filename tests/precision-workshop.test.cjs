const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, memoryStorage, snapshot } = require('./browser-module.cjs');

const { PrecisionWorkshop: { calculate, createSession, storageKey } } =
  browserModules('calculus-lesson.js', 'precision-workshop.js');

test('the chart builds exact place values and compares from the leftmost different digit', () => {
  const result = calculate();
  assert.deepEqual(snapshot(result.digits), [2, 3, 4, 7, 0]);
  assert.deepEqual(snapshot(result.comparisonDigits), [2, 3, 4, 0, 0]);
  assert.deepEqual([result.relation, result.firstDifference], ['>', 3]);
  const equal = calculate({ value: 5900, comparison: 5900 });
  assert.deepEqual([equal.relation, equal.firstDifference], ['=', -1]);
  const shorter = calculate({ value: 5090, comparison: 5900 });
  assert.deepEqual([shorter.relation, shorter.firstDifference], ['<', 2]);
});

test('rounding uses integer midpoint comparisons and carries across place values', () => {
  for (const [value, precision, expected] of [
    [23470, 1, 23000], [23470, 2, 23500], [23474, 3, 23470], [23475, 3, 23480],
    [23476, 3, 23480], [23480, 3, 23480], [14096, 3, 14100], [99995, 3, 100000]
  ]) {
    assert.equal(calculate({ value, precision }).rounded, expected);
  }
  const tie = calculate({ value: 23475, precision: 3 });
  assert.deepEqual([tie.lower, tie.midpoint, tie.upper], [23470, 23475, 23480]);
});

test('the built length, saved comparison, and rounding place restore across reloads', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  session.setModel({ value: 23485, comparison: 23490, precision: 2 });
  assert.deepEqual(snapshot(createSession({ storage }).view().model), {
    value: 23485, comparison: 23490, precision: 2
  });
  const defaults = calculate({ value: -1, comparison: 100000, precision: 0 });
  assert.deepEqual([defaults.value, defaults.comparison, defaults.precision], [23470, 23400, 3]);
});

function startTransfer(session) {
  const guided = session.view().item;
  assert.deepEqual([guided.value, guided.midpoint, guided.exact], [23475, 23475, 2.348]);
  session.submit('guided', 2.348);
  assert.equal(session.view().completed, false);
  session.next('guided');
  const { item } = session.view();
  assert.deepEqual(snapshot(item.lengths), [14067, 14096]);
  assert.deepEqual([item.items, item.value, item.exact], ['ribbons', 14096, 1.41]);
}

test('the correct first transfer accepts an equivalent decimal and persists independent evidence', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  assert.equal(session.submit('transfer-1', ''), 'invalid');
  assert.equal(session.submit('transfer-1', '1.41'), 'saved');
  const reopened = createSession({ storage });
  assert.equal(reopened.view().evidence, 'independently-demonstrated');
  assert.equal(reopened.submit('transfer-1', 1.407), 'stale');
  assert.deepEqual(snapshot(reopened.view().attempt), { firstAnswer: 1.41, lastAnswer: 1.41, hintUsed: false });
});

test('mistakes and hints stay practice while a fresh comparison can earn independent credit', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  session.submit('transfer-1', 1.407);
  const reopened = createSession({ storage });
  reopened.submit('transfer-1', 1.41);
  assert.equal(reopened.view().evidence, 'practiced');
  reopened.next('transfer-1');
  reopened.reveal('transfer-2');

  const afterHint = createSession({ storage });
  const second = afterHint.view().item;
  assert.deepEqual([second.items, second.value, second.exact], ['wooden strips', 31286, 3.129]);
  assert.deepEqual(snapshot(afterHint.view().attempt), { firstAnswer: null, lastAnswer: null, hintUsed: true });
  afterHint.submit('transfer-2', 3.129);
  assert.equal(afterHint.view().evidence, 'practiced');
  afterHint.next('transfer-2');
  const { item } = afterHint.view();
  assert.deepEqual([item.items, item.value, item.exact], ['cords', 23054, 2.305]);
  assert.equal(reopened.submit('transfer-2', 3.129), 'stale');
  afterHint.submit(item.id, 2.305);
  assert.equal(createSession({ storage }).view().evidence, 'independently-demonstrated');
  assert.deepEqual(JSON.parse(storage.getItem(storageKey)).transfers, [
    { firstAnswer: 1.407, lastAnswer: 1.41, hintUsed: false },
    { firstAnswer: 3.129, lastAnswer: 3.129, hintUsed: true },
    { firstAnswer: 2.305, lastAnswer: 2.305, hintUsed: false }
  ]);
});
