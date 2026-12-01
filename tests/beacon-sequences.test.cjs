const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, memoryStorage, snapshot } = require('./browser-module.cjs');

const { BeaconSequences: { calculate, createSession, storageKey } } =
  browserModules('calculus-lesson.js', 'beacon-sequences.js');

test('both sequences start at beacon 1 and apply their respective rules once per step', () => {
  const { beacons, difference, ratio } = calculate({ count: 5 });
  assert.deepEqual(snapshot(beacons), [
    { number: 1, arithmetic: 5, geometric: 5 },
    { number: 2, arithmetic: 8, geometric: 10 },
    { number: 3, arithmetic: 11, geometric: 20 },
    { number: 4, arithmetic: 14, geometric: 40 },
    { number: 5, arithmetic: 17, geometric: 80 }
  ]);
  for (let i = 1; i < beacons.length; i++) {
    assert.equal(beacons[i].arithmetic - beacons[i - 1].arithmetic, difference);
    assert.equal(beacons[i].geometric / beacons[i - 1].geometric, ratio);
  }
});

test('a new difference or ratio recomputes only its own trail', () => {
  const both = calculate({ count: 5, difference: 2, ratio: 3 }).beacons;
  const defaultRules = calculate({ count: 5 }).beacons;
  const addTwo = calculate({ count: 5, difference: 2 }).beacons;
  const triple = calculate({ count: 5, ratio: 3 }).beacons;
  for (const [index, row] of both.entries()) {
    assert.equal(row.arithmetic, 5 + 2 * index);
    assert.equal(row.geometric, 5 * 3 ** index);
    assert.equal(addTwo[index].arithmetic, row.arithmetic);
    assert.equal(addTwo[index].geometric, defaultRules[index].geometric);
    assert.equal(triple[index].arithmetic, defaultRules[index].arithmetic);
    assert.equal(triple[index].geometric, row.geometric);
  }
});

test('the comparison rules and completed beacons resume after reopening', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  session.setModel({ count: 4, difference: 2, ratio: 3 });
  assert.deepEqual(snapshot(createSession({ storage }).view().model), { count: 4, difference: 2, ratio: 3 });
  const defaults = calculate({ count: 6, difference: 4, ratio: 0 });
  assert.deepEqual([defaults.count, defaults.difference, defaults.ratio], [1, 3, 2]);
});

function startTransfer(session) {
  const guided = session.view().item;
  assert.deepEqual([guided.first, guided.step, guided.target, guided.exact], [5, 3, 8, 26]);
  session.submit('guided', 26);
  assert.equal(session.view().completed, false);
  session.next('guided');
  const { item } = session.view();
  assert.deepEqual(snapshot(item.terms), [2, 6, 18]);
  assert.deepEqual([item.type, item.step, item.target, item.exact], ['geometric', 3, 6, 486]);
}

test('a correct first prediction with no hint earns independent credit across reloads', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  assert.equal(session.submit('transfer-1', ''), 'invalid');
  assert.equal(session.submit('transfer-1', 486), 'saved');
  const reopened = createSession({ storage });
  assert.equal(reopened.view().evidence, 'independently-demonstrated');
  assert.equal(reopened.submit('transfer-1', 22), 'stale');
  assert.deepEqual(snapshot(reopened.view().attempt), { firstAnswer: 486, lastAnswer: 486, hintUsed: false });
});

test('assisted predictions stay practice and a fresh sequence can still earn independent credit', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  session.submit('transfer-1', 22);
  const reopened = createSession({ storage });
  reopened.submit('transfer-1', 486);
  assert.equal(reopened.view().evidence, 'practiced');
  reopened.next('transfer-1');
  reopened.reveal('transfer-2');

  const afterHint = createSession({ storage });
  const second = afterHint.view().item;
  assert.deepEqual([second.type, second.first, second.step, second.target, second.exact], ['arithmetic', 9, 4, 7, 33]);
  assert.deepEqual(snapshot(afterHint.view().attempt), { firstAnswer: null, lastAnswer: null, hintUsed: true });
  afterHint.submit('transfer-2', 33);
  assert.equal(afterHint.view().evidence, 'practiced');
  afterHint.next('transfer-2');
  const { item } = afterHint.view();
  assert.deepEqual(snapshot(item.terms), [3, 9, 27]);
  assert.equal(item.exact, 729);
  assert.equal(reopened.submit('transfer-2', 33), 'stale');
  afterHint.submit(item.id, 729);
  assert.equal(createSession({ storage }).view().evidence, 'independently-demonstrated');
  assert.deepEqual(JSON.parse(storage.getItem(storageKey)).transfers, [
    { firstAnswer: 22, lastAnswer: 486, hintUsed: false },
    { firstAnswer: 33, lastAnswer: 33, hintUsed: true },
    { firstAnswer: 729, lastAnswer: 729, hintUsed: false }
  ]);
});
