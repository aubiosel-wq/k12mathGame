const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, memoryStorage, snapshot } = require('./browser-module.cjs');

const { SummitSpeed: { calculate, createSession, storageKey } } = browserModules('calculus-lesson.js', 'summit.js');

test('the secant slopes converge toward the same tangent slope from either side', () => {
  for (const [interval, earlierSlope, laterSlope] of [[1, 5, 7], [0.1, 5.9, 6.1], [0.01, 5.99, 6.01]]) {
    const earlier = calculate({ interval, side: 'earlier' });
    const later = calculate({ interval, side: 'later' });
    for (const [result, sign, secant] of [[earlier, -1, earlierSlope], [later, 1, laterSlope]]) {
      assert.deepEqual([result.fixedTime, result.fixedPosition], [3, 9]);
      assert.equal(result.h, sign * interval);
      assert.equal(result.movingTime, 3 + result.h);
      assert.equal(result.movingPosition, result.movingTime ** 2);
      assert.ok(Math.abs(result.change - (result.movingPosition - 9)) < 1e-12);
      assert.equal(result.secant, secant);
      assert.equal(result.tangent, 6);
      assert.equal(result.difference, interval);
    }
  }
});

test('coincident points leave the secant undefined and the tangent at 6 m/s', () => {
  for (const side of ['earlier', 'later']) {
    const { h, fixedTime, movingTime, fixedPosition, movingPosition, change, secant, tangent, difference } =
      calculate({ interval: 0, side });
    assert.deepEqual([h, movingTime, movingPosition, change, secant, tangent, difference],
      [0, fixedTime, fixedPosition, 0, null, 6, null]);
  }
});

function startTransfer(session) {
  assert.equal(session.submit('guided', 18), 'saved');
  assert.equal(session.view().completed, false);
  session.next('guided');
  const { item } = session.view();
  assert.deepEqual([item.id, item.time, item.quadratic, item.linear, item.exact], ['transfer-1', 2, 2, 1, 9]);
}

test('a fresh first answer earns independent evidence without giving credit for guided work', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  assert.equal(session.submit('transfer-1', ''), 'invalid');
  assert.equal(session.view().attempt.firstAnswer, null);
  assert.equal(session.submit('transfer-1', '9.00'), 'saved');
  const reopened = createSession({ storage });
  assert.equal(reopened.view().completed, true);
  assert.equal(reopened.view().evidence, 'independently-demonstrated');
  assert.equal(reopened.submit('transfer-1', 11), 'stale');
  reopened.reveal('transfer-1');
  assert.deepEqual(snapshot(reopened.view().attempt), { firstAnswer: 9, lastAnswer: 9, hintUsed: false });
});

test('mistakes and hints survive a reload without carrying practice into a fresh problem', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  session.submit('transfer-1', 11);
  const reopened = createSession({ storage });
  reopened.submit('transfer-1', 9);
  assert.equal(reopened.view().evidence, 'practiced');
  reopened.next('transfer-1');
  reopened.reveal('transfer-2');
  const afterHint = createSession({ storage });
  assert.deepEqual(snapshot(afterHint.view().attempt), { firstAnswer: null, lastAnswer: null, hintUsed: true });
  afterHint.submit('transfer-2', 20);
  assert.equal(afterHint.view().evidence, 'practiced');
  afterHint.next('transfer-2');
  const { item } = afterHint.view();
  assert.deepEqual([item.id, item.time, item.quadratic, item.linear, item.exact], ['transfer-3', 4, 2, 3, 19]);
  assert.equal(session.submit('transfer-2', 20), 'stale');
  afterHint.submit(item.id, 19);
  assert.equal(createSession({ storage }).view().evidence, 'independently-demonstrated');
  assert.deepEqual(JSON.parse(storage.getItem(storageKey)).transfers, [
    { firstAnswer: 11, lastAnswer: 9, hintUsed: false },
    { firstAnswer: 20, lastAnswer: 20, hintUsed: true },
    { firstAnswer: 19, lastAnswer: 19, hintUsed: false }
  ]);
});

test('the model restores the chosen side and interval, including a gap of zero', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  session.setModel({ interval: 0, side: 'earlier' });
  assert.deepEqual(snapshot(createSession({ storage }).view().model), { interval: 0, side: 'earlier' });
  assert.equal(calculate({ interval: -1, side: 'invalid' }).side, 'later');
  assert.equal(calculate({ interval: -1 }).interval, 1);
});
