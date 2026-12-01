const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, memoryStorage, snapshot } = require('./browser-module.cjs');

const { MarketLedger: { calculate, createSession, storageKey } } =
  browserModules('calculus-lesson.js', 'market-ledger.js');

test('a basket sums quantity times price in exact hundredths and subtracts from payment', () => {
  const result = calculate({ quantities: { cord: 2, patch: 1, thread: 1 }, payment: 1000 });
  assert.deepEqual(snapshot(result.lines.map(line => [line.quantity, line.unit, line.subtotal])),
    [[2, 240, 480], [1, 125, 125], [1, 60, 60]]);
  assert.deepEqual([result.total, result.payment, result.change, result.shortfall], [665, 1000, 335, 0]);
});

test('exact payment gives zero change and insufficient payment gives a positive shortfall', () => {
  const exact = calculate({ quantities: { patch: 4 }, payment: 500, checked: true });
  assert.deepEqual([exact.total, exact.change, exact.shortfall, exact.checked], [500, 0, 0, true]);
  const short = calculate({ quantities: { cord: 2, patch: 1, thread: 1 }, payment: 500, checked: true });
  assert.deepEqual([short.total, short.change, short.shortfall, short.checked], [665, 0, 165, true]);
});

test('the basket, payment, and checkout result restore across reloads with valid quantities', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  session.setModel({ quantities: { cord: 1, patch: 3, thread: 0 }, payment: 1000, checked: true });
  assert.deepEqual(snapshot(createSession({ storage }).view().model), {
    quantities: { cord: 1, patch: 3, thread: 0 }, payment: 1000, checked: true
  });
  const empty = calculate({ quantities: { cord: -1, patch: 0.5, thread: 5 }, payment: 25, checked: true });
  assert.deepEqual([empty.total, empty.payment, empty.checked], [0, 500, false]);
});

function startTransfer(session) {
  const guided = session.view().item;
  assert.deepEqual([guided.total, guided.payment, guided.exact], [605, 1000, 3.95]);
  session.submit('guided', 3.95);
  assert.equal(session.view().completed, false);
  session.next('guided');
  const { item } = session.view();
  assert.deepEqual([item.place, item.total, item.exact], ['the camp pantry', 645, 3.55]);
}

test('a correct first decimal change prediction earns independent evidence across reloads', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  assert.equal(session.submit('transfer-1', ''), 'invalid');
  assert.equal(session.submit('transfer-1', '3.550'), 'saved');
  const reopened = createSession({ storage });
  assert.equal(reopened.view().evidence, 'independently-demonstrated');
  assert.equal(reopened.submit('transfer-1', 6.45), 'stale');
  assert.deepEqual(snapshot(reopened.view().attempt), { firstAnswer: 3.55, lastAnswer: 3.55, hintUsed: false });
});

test('mistakes and hints stay practice while a fresh basket can earn independent credit', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  session.submit('transfer-1', 5.4);
  const reopened = createSession({ storage });
  reopened.submit('transfer-1', 3.55);
  assert.equal(reopened.view().evidence, 'practiced');
  reopened.next('transfer-1');
  reopened.reveal('transfer-2');

  const afterHint = createSession({ storage });
  const second = afterHint.view().item;
  assert.deepEqual([second.place, second.total, second.exact], ['the art booth', 545, 4.55]);
  assert.deepEqual(snapshot(afterHint.view().attempt), { firstAnswer: null, lastAnswer: null, hintUsed: true });
  afterHint.submit('transfer-2', 4.55);
  assert.equal(afterHint.view().evidence, 'practiced');
  afterHint.next('transfer-2');
  const { item } = afterHint.view();
  assert.deepEqual([item.place, item.total, item.exact], ['the harbor market', 550, 4.5]);
  assert.equal(reopened.submit('transfer-2', 4.55), 'stale');
  afterHint.submit(item.id, '4.50');
  assert.equal(createSession({ storage }).view().evidence, 'independently-demonstrated');
  assert.deepEqual(JSON.parse(storage.getItem(storageKey)).transfers, [
    { firstAnswer: 5.4, lastAnswer: 3.55, hintUsed: false },
    { firstAnswer: 4.55, lastAnswer: 4.55, hintUsed: true },
    { firstAnswer: 4.5, lastAnswer: 4.5, hintUsed: false }
  ]);
});
