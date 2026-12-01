const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, memoryStorage, snapshot } = require('./browser-module.cjs');

const { MissingPoint: { calculate, createSession, storageKey } } = browserModules('calculus-lesson.js', 'missing-point.js');

test('nearby readings converge to 2 from both sides of the missing point', () => {
  for (const [distance, leftX, leftY, rightX, rightY] of [
    [0.25, 0.75, 1.75, 1.25, 2.25], [0.1, 0.9, 1.9, 1.1, 2.1], [0.01, 0.99, 1.99, 1.01, 2.01],
    [0.001, 0.999, 1.999, 1.001, 2.001]
  ]) {
    const { left, right, limit, value } = calculate({ distance });
    assert.deepEqual([left.x, left.y, right.x, right.y], [leftX, leftY, rightX, rightY]);
    assert.deepEqual([left.limit, right.limit, limit, value], [2, 2, 2, null]);
  }
});

test('changing the point alone leaves both nearby readings and the limit fixed', () => {
  for (const [example, value, continuous] of [['missing', null, false], ['assigned', 3, false], ['matched', 2, true]]) {
    const result = calculate({ example, distance: 0.01 });
    assert.deepEqual([result.left.y, result.right.y, result.limit, result.value, result.continuous],
      [1.99, 2.01, 2, value, continuous]);
  }
});

test('a jump gives different one-sided limits even with a defined value at the point', () => {
  const { left, right, value, limit, continuous } = calculate({ example: 'jump', distance: 0.001 });
  assert.deepEqual([left.y, left.limit, right.y, right.limit, value, limit, continuous], [1.999, 2, 4.001, 4, 3, null, false]);
});

function startTransfer(session) {
  session.next('guided');
  assert.equal(session.view().item.id, 'guided');
  assert.equal(session.submit('guided', 6), 'saved');
  assert.equal(session.view().completed, false);
  session.next('guided');
  const { item } = session.view();
  assert.deepEqual([item.id, item.at, item.exact, item.value], ['transfer-1', 4, 9, 7]);
}

test('an unaided limit answer on the first attempt earns independent evidence across reload', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  assert.equal(session.submit('transfer-1', ''), 'invalid');
  assert.equal(session.submit('transfer-1', 9), 'saved');
  const reopened = createSession({ storage });
  assert.equal(reopened.view().evidence, 'independently-demonstrated');
  assert.equal(reopened.submit('transfer-1', 7), 'stale');
  assert.deepEqual(snapshot(reopened.view().attempt), { firstAnswer: 9, lastAnswer: 9, hintUsed: false });
});

test('a point-value mistake and an answer hint remain practice while a fresh item earns evidence', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  session.submit('transfer-1', 7);
  const reopened = createSession({ storage });
  reopened.submit('transfer-1', 9);
  assert.equal(reopened.view().evidence, 'practiced');
  reopened.next('transfer-1');
  reopened.reveal('transfer-2');
  const afterHint = createSession({ storage });
  assert.deepEqual(snapshot(afterHint.view().attempt), { firstAnswer: null, lastAnswer: null, hintUsed: true });
  afterHint.submit('transfer-2', 17);
  assert.equal(afterHint.view().evidence, 'practiced');
  afterHint.next('transfer-2');
  const { item } = afterHint.view();
  assert.deepEqual([item.id, item.at, item.exact, item.value], ['transfer-3', 6, 15, 13]);
  assert.equal(reopened.submit('transfer-2', 17), 'stale');
  afterHint.submit(item.id, 15);
  assert.equal(createSession({ storage }).view().evidence, 'independently-demonstrated');
  assert.deepEqual(JSON.parse(storage.getItem(storageKey)).transfers, [
    { firstAnswer: 7, lastAnswer: 9, hintUsed: false },
    { firstAnswer: 17, lastAnswer: 17, hintUsed: true },
    { firstAnswer: 15, lastAnswer: 15, hintUsed: false }
  ]);
});

test('the selected distance and sensor case survive reopening', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  session.setModel({ example: 'jump', distance: 0.001 });
  assert.deepEqual(snapshot(createSession({ storage }).view().model), { example: 'jump', distance: 0.001 });
  const defaults = calculate({ distance: 0, example: 'unknown' });
  assert.deepEqual([defaults.distance, defaults.example], [0.25, 'missing']);
});
