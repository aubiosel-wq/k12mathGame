const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, memoryStorage, snapshot } = require('./browser-module.cjs');

const { RepeatingSpan: { calculate, createSession, previewLimit, storageKey } } =
  browserModules('calculus-lesson.js', 'repeating-span.js');

test('adding the first spans yields exact partial sums, with the remainder measured against 16 m', () => {
  for (const [count, sum, gap] of [[0, 0, 16], [1, 8, 8], [2, 12, 4], [3, 14, 2], [4, 15, 1]]) {
    const result = calculate({ count });
    assert.deepEqual([result.spans.length, result.sum, result.gap, result.limit], [count, sum, gap, 16]);
  }
  assert.deepEqual(snapshot(calculate({ count: 3 }).spans), [
    { length: 8, start: 0, end: 8 }, { length: 4, start: 8, end: 12 }, { length: 2, start: 12, end: 14 }
  ]);
});

test('each term halves the remaining gap and every preview total stays below the limit', () => {
  for (let count = 1; count <= previewLimit; count++) {
    const previous = calculate({ count: count - 1 });
    const result = calculate({ count });
    assert.equal(result.gap, previous.gap / 2);
    assert.equal(result.sum - previous.sum, result.spans.at(-1).length);
    assert.ok(result.sum > previous.sum && result.sum < result.limit);
  }
  const last = calculate({ count: previewLimit });
  assert.deepEqual([last.count, last.sum, last.gap], [12, 15.99609375, 0.00390625]);
});

test('the saved bridge count resumes, and returning to zero leaves the deck empty', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  session.setModel({ count: 4 });
  const returned = createSession({ storage });
  assert.equal(returned.view().model.count, 4);
  returned.setModel({ count: 0 });
  assert.equal(createSession({ storage }).view().model.count, 0);
  for (const count of [-1, 2.5, 13]) assert.equal(calculate({ count }).count, 0);
});

function startTransfer(session) {
  assert.equal(session.submit('guided', 14), 'saved');
  assert.equal(session.view().completed, false);
  session.next('guided');
  const { item } = session.view();
  assert.deepEqual(snapshot(item.terms), [9, 6, 4]);
  assert.deepEqual([item.id, item.numerator, item.denominator, item.exact], ['transfer-1', 2, 3, 27]);
}

test('the first correct unaided infinite sum earns independent credit across reloads', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  assert.equal(session.submit('transfer-1', ''), 'invalid');
  assert.equal(session.submit('transfer-1', 27), 'saved');
  const reopened = createSession({ storage });
  assert.equal(reopened.view().evidence, 'independently-demonstrated');
  assert.equal(reopened.submit('transfer-1', 19), 'stale');
  assert.deepEqual(snapshot(reopened.view().attempt), { firstAnswer: 27, lastAnswer: 27, hintUsed: false });
});

test('a partial-sum mistake and a shown answer stay practice while a fresh series earns credit', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  session.submit('transfer-1', 19);
  const reopened = createSession({ storage });
  reopened.submit('transfer-1', 27);
  assert.equal(reopened.view().evidence, 'practiced');
  reopened.next('transfer-1');
  reopened.reveal('transfer-2');
  const afterHint = createSession({ storage });
  assert.deepEqual(snapshot(afterHint.view().attempt), { firstAnswer: null, lastAnswer: null, hintUsed: true });
  afterHint.submit('transfer-2', 64);
  assert.equal(afterHint.view().evidence, 'practiced');
  afterHint.next('transfer-2');
  const { item } = afterHint.view();
  assert.deepEqual(snapshot(item.terms), [18, 12, 8]);
  assert.equal(item.exact, 54);
  assert.equal(reopened.submit('transfer-2', 64), 'stale');
  afterHint.submit(item.id, 54);
  assert.equal(createSession({ storage }).view().evidence, 'independently-demonstrated');
  assert.deepEqual(JSON.parse(storage.getItem(storageKey)).transfers, [
    { firstAnswer: 19, lastAnswer: 27, hintUsed: false },
    { firstAnswer: 64, lastAnswer: 64, hintUsed: true },
    { firstAnswer: 54, lastAnswer: 54, hintUsed: false }
  ]);
});
