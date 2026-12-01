const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, memoryStorage, snapshot } = require('./browser-module.cjs');

const { ReservoirAccumulator: { calculate, createSession, storageKey } } = browserModules('calculus-lesson.js', 'reservoir.js');

test('the three rectangle methods use the expected sample points and signed areas', () => {
  for (const [method, sample, estimate] of [['left', 0, 6.75], ['midpoint', 0.375, 9], ['right', 0.75, 11.25]]) {
    const result = calculate({ b: 3, n: 4, method });
    assert.equal(result.rectangles.length, 4);
    assert.equal(result.width, 0.75);
    assert.deepEqual(snapshot(result.rectangles[0]), { left: 0, right: 0.75, sample, height: 2 * sample, area: 1.5 * sample });
    assert.equal(result.estimate, estimate);
    assert.equal(result.exact, 9);
    assert.equal(result.error, Math.abs(estimate - 9));
  }
});

test('finer left and right partitions reduce the absolute error', () => {
  for (const [method, estimate] of [['left', 8.859375], ['right', 9.140625]]) {
    const coarse = calculate({ b: 3, n: 4, method });
    const fine = calculate({ b: 3, n: 64, method });
    assert.equal(fine.rectangles.length, 64);
    assert.equal(fine.estimate, estimate);
    assert.equal(fine.error, 0.140625);
    assert.ok(fine.error < coarse.error);
  }
});

test('exact inflow and outflow account for the zero crossing inside the interval', () => {
  for (const [b, inflow, outflow, exact] of [[1, 0, 2, -2], [1.5, 0, 2.25, -2.25], [2, 0.25, 2.25, -2], [3, 2.25, 2.25, 0]]) {
    const result = calculate({ flow: 'signed', b });
    assert.equal(result.inflow, inflow);
    assert.equal(result.outflow, outflow);
    assert.equal(result.exact, exact);
    assert.equal(result.inflow - result.outflow, result.exact);
    assert.equal(result.estimate, result.rectangles.reduce((sum, rectangle) => sum + rectangle.area, 0));
  }
  for (const b of [1, 2, 3]) assert.equal(calculate({ b }).exact, b * b);
});

test('a zero-width interval has zero volumes, rectangle estimate, and error', () => {
  for (const flow of ['inflow', 'signed']) {
    for (const method of ['left', 'midpoint', 'right']) {
      const { inflow, outflow, estimate, exact, error, width, rectangles } = calculate({ b: 0, n: 64, flow, method });
      assert.deepEqual([inflow, outflow, estimate, exact, error, width, rectangles.length], [0, 0, 0, 0, 0, 0, 0]);
    }
  }
});

function startTransfer(session) {
  assert.equal(session.submit('guided', '-2'), 'saved');
  assert.equal(session.view().completed, false);
  session.next('guided');
  assert.equal(session.view().item.id, 'transfer-1');
}

test('a correct first unaided transfer earns durable independent evidence', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  assert.equal(session.view().item.exact, -3);
  session.submit('transfer-1', '-3');

  const reopened = createSession({ storage });
  assert.equal(reopened.view().completed, true);
  assert.equal(reopened.view().evidence, 'independently-demonstrated');
  assert.equal(reopened.submit('transfer-1', 5), 'stale');
  reopened.reveal('transfer-1');
  assert.deepEqual(snapshot(reopened.view().attempt), { firstAnswer: -3, lastAnswer: -3, hintUsed: false });
});

test('a wrong first answer survives correction and reload while a fresh interval can earn evidence', () => {
  const storage = memoryStorage();
  let session = createSession({ storage });
  startTransfer(session);
  session.submit('transfer-1', 5);
  session = createSession({ storage });
  session.submit('transfer-1', -3);
  assert.deepEqual(snapshot(session.view().attempt), { firstAnswer: 5, lastAnswer: -3, hintUsed: false });
  assert.equal(session.view().evidence, 'practiced');
  assert.equal(session.view().completed, true);

  session.next('transfer-1');
  const { item } = session.view();
  assert.deepEqual([item.id, item.a, item.b, item.constant, item.exact], ['transfer-2', 1, 5, -5, 4]);
  session.submit(item.id, 4);
  assert.equal(createSession({ storage }).view().evidence, 'independently-demonstrated');
});

test('an answer-revealing hint persists before any submission and stays attached to its item', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  session.reveal('transfer-1');

  const returned = createSession({ storage });
  assert.deepEqual(snapshot(returned.view().attempt), { firstAnswer: null, lastAnswer: null, hintUsed: true });
  returned.submit('transfer-1', -3);
  assert.equal(returned.view().evidence, 'practiced');
  returned.next('transfer-1');
  assert.deepEqual(snapshot(returned.view().attempt), { firstAnswer: null, lastAnswer: null, hintUsed: false });
  assert.equal(JSON.parse(storage.getItem(storageKey)).transfers[0].hintUsed, true);
});

test('experiment settings survive reopening and a stale item cannot consume a new attempt', () => {
  const storage = memoryStorage();
  const first = createSession({ storage });
  startTransfer(first);
  first.setModel({ flow: 'signed', b: 2, n: 64, method: 'right' });
  assert.equal(first.submit('transfer-1', ''), 'invalid');
  assert.equal(first.view().attempt.firstAnswer, null);
  const second = createSession({ storage });
  assert.deepEqual(snapshot(second.view().model), { flow: 'signed', b: 2, n: 64, method: 'right' });
  second.reveal('transfer-1');
  second.next('transfer-1');
  assert.equal(first.submit('transfer-1', -3), 'stale');
  assert.equal(first.view().attempt.firstAnswer, null);
});
