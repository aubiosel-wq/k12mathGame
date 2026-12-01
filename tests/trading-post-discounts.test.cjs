const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, memoryStorage, snapshot } = require('./browser-module.cjs');

const { TradingPostDiscounts: { calculate, createSession, storageKey } } =
  browserModules('calculus-lesson.js', 'trading-post-discounts.js');

test('each checkout step applies its factor to the price on the previous receipt line', () => {
  for (const [stage, total] of [[0, 4000], [1, 3000], [2, 2700], [3, 2916]]) {
    const checkout = calculate({ stage });
    assert.deepEqual([checkout.lines.length, checkout.total], [stage, total]);
  }
  const { lines } = calculate({ stage: 3 });
  assert.deepEqual(snapshot(lines.map(({ percent, base, total }) => [percent, base, total])),
    [[-25, 4000, 3000], [-10, 3000, 2700], [8, 2700, 2916]]);
});

test('a different sale reprices every applied step and rounds the tax result to a hundredth', () => {
  const ten = calculate({ stage: 3, sale: 10 });
  const half = calculate({ stage: 3, sale: 50 });
  assert.deepEqual(snapshot(ten.lines.map(line => line.total)), [3600, 3240, 3499]);
  assert.deepEqual(snapshot(half.lines.map(line => line.total)), [2000, 1800, 1944]);
});

test('checkout progress and the sale rate resume after reopening', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  session.setModel({ stage: 3, sale: 10 });
  assert.deepEqual(snapshot(createSession({ storage }).view().model), { stage: 3, sale: 10 });
  const defaults = calculate({ stage: 4, sale: 100 });
  assert.deepEqual([defaults.stage, defaults.sale, defaults.total], [0, 25, 4000]);
});

function startTransfer(session) {
  const guided = session.view().item;
  assert.deepEqual([guided.initial, guided.exact], [8000, 58.32]);
  session.submit('guided', 58.32);
  assert.equal(session.view().completed, false);
  session.next('guided');
  const { item } = session.view();
  assert.deepEqual([item.name, item.sale, item.coupon, item.tax, item.exact], ['trail pack', 20, 15, 5, 51.41]);
}

test('a correct first decimal prediction without hints earns evidence across reloads', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  assert.equal(session.submit('transfer-1', ''), 'invalid');
  assert.equal(session.submit('transfer-1', '51.410'), 'saved');
  const reopened = createSession({ storage });
  assert.equal(reopened.view().evidence, 'independently-demonstrated');
  assert.equal(reopened.submit('transfer-1', 48.96), 'stale');
  assert.deepEqual(snapshot(reopened.view().attempt), { firstAnswer: 51.41, lastAnswer: 51.41, hintUsed: false });
});

test('rounded answers are checked in hundredths without discarding intermediate rounding', () => {
  const session = createSession({ storage: memoryStorage() });
  startTransfer(session);
  session.submit('transfer-1', '51.408');
  assert.equal(session.view().solved, false);
  session.next('transfer-1');
  session.submit('transfer-2', 38.64);
  session.next('transfer-2');
  const { item } = session.view();
  assert.deepEqual(snapshot(item.lines.map(line => line.total)), [3188, 2550, 2678]);
  assert.equal(item.exact, 26.78);
});

test('mistakes and hints stay practice while a fresh checkout can earn independent credit', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  session.submit('transfer-1', 52.56);
  const reopened = createSession({ storage });
  reopened.submit('transfer-1', 51.41);
  assert.equal(reopened.view().evidence, 'practiced');
  reopened.next('transfer-1');
  reopened.reveal('transfer-2');

  const afterHint = createSession({ storage });
  const second = afterHint.view().item;
  assert.deepEqual([second.name, second.exact], ['harbor lamp', 38.64]);
  assert.deepEqual(snapshot(afterHint.view().attempt), { firstAnswer: null, lastAnswer: null, hintUsed: true });
  afterHint.submit('transfer-2', 38.64);
  assert.equal(afterHint.view().evidence, 'practiced');
  afterHint.next('transfer-2');
  const { item } = afterHint.view();
  assert.deepEqual([item.name, item.exact], ['rain cover', 26.78]);
  assert.equal(reopened.submit('transfer-2', 38.64), 'stale');
  afterHint.submit(item.id, item.exact);
  assert.equal(createSession({ storage }).view().evidence, 'independently-demonstrated');
  assert.deepEqual(JSON.parse(storage.getItem(storageKey)).transfers, [
    { firstAnswer: 52.56, lastAnswer: 51.41, hintUsed: false },
    { firstAnswer: 38.64, lastAnswer: 38.64, hintUsed: true },
    { firstAnswer: 26.78, lastAnswer: 26.78, hintUsed: false }
  ]);
});
