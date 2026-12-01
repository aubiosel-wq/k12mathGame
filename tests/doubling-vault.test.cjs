const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, memoryStorage, snapshot } = require('./browser-module.cjs');

const { DoublingVault: { calculate, createSession, storageKey } } =
  browserModules('calculus-lesson.js', 'doubling-vault.js');

test('the three vaults share a day-zero balance and then apply the correct rule each day', () => {
  const { timeline } = calculate({ day: 5 });
  assert.deepEqual(snapshot(timeline), [
    { day: 0, fixed: 3, growth: 3, decay: 3 },
    { day: 1, fixed: 6, growth: 6, decay: 1.5 },
    { day: 2, fixed: 9, growth: 12, decay: 0.75 },
    { day: 3, fixed: 12, growth: 24, decay: 0.375 },
    { day: 4, fixed: 15, growth: 48, decay: 0.1875 },
    { day: 5, fixed: 18, growth: 96, decay: 0.09375 }
  ]);
});

test('a different loss rate changes only decay and applies to the current balance', () => {
  const baseline = calculate({ day: 5 });
  const trial = calculate({ day: 5, loss: 25 });
  assert.equal(trial.retained, 75);
  assert.equal(trial.timeline.at(-1).decay, 0.7119140625);
  for (let day = 1; day < trial.timeline.length; day++) {
    const current = trial.timeline[day];
    assert.equal(current.decay, trial.timeline[day - 1].decay * 0.75);
    assert.equal(current.fixed, baseline.timeline[day].fixed);
    assert.equal(current.growth, baseline.timeline[day].growth);
  }
});

test('the chosen day and loss rate resume after reopening', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  session.setModel({ day: 5, loss: 25 });
  assert.deepEqual(snapshot(createSession({ storage }).view().model), { day: 5, loss: 25 });
  const defaults = calculate({ day: 6, loss: 100 });
  assert.deepEqual([defaults.day, defaults.loss, defaults.timeline.length], [0, 50, 1]);
});

function startTransfer(session) {
  const guided = session.view().item;
  assert.deepEqual([guided.initial, guided.periods, guided.exact], [3, 6, 192]);
  session.submit('guided', 192);
  assert.equal(session.view().completed, false);
  session.next('guided');
  const { item } = session.view();
  assert.deepEqual([item.type, item.initial, item.periods, item.exact], ['decay', 625, 3, 320]);
}

test('a correct first prediction of compounded decay earns independent credit across reloads', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  assert.equal(session.submit('transfer-1', ''), 'invalid');
  assert.equal(session.submit('transfer-1', 320), 'saved');
  const reopened = createSession({ storage });
  assert.equal(reopened.view().evidence, 'independently-demonstrated');
  assert.equal(reopened.submit('transfer-1', 250), 'stale');
  assert.deepEqual(snapshot(reopened.view().attempt), { firstAnswer: 320, lastAnswer: 320, hintUsed: false });
});

test('fixed subtraction and shown answers stay practice while a fresh deposit problem can earn credit', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  session.submit('transfer-1', 250);
  const reopened = createSession({ storage });
  reopened.submit('transfer-1', 320);
  assert.equal(reopened.view().evidence, 'practiced');
  reopened.next('transfer-1');
  reopened.reveal('transfer-2');

  const afterHint = createSession({ storage });
  const second = afterHint.view().item;
  assert.deepEqual([second.type, second.initial, second.periods, second.exact], ['growth', 64, 3, 125]);
  assert.deepEqual(snapshot(afterHint.view().attempt), { firstAnswer: null, lastAnswer: null, hintUsed: true });
  afterHint.submit('transfer-2', 125);
  assert.equal(afterHint.view().evidence, 'practiced');
  afterHint.next('transfer-2');
  const { item } = afterHint.view();
  assert.deepEqual([item.type, item.initial, item.periods, item.exact], ['fixed', 23, 5, 63]);
  assert.equal(reopened.submit('transfer-2', 125), 'stale');
  afterHint.submit(item.id, 63);
  assert.equal(createSession({ storage }).view().evidence, 'independently-demonstrated');
  assert.deepEqual(JSON.parse(storage.getItem(storageKey)).transfers, [
    { firstAnswer: 250, lastAnswer: 320, hintUsed: false },
    { firstAnswer: 125, lastAnswer: 125, hintUsed: true },
    { firstAnswer: 63, lastAnswer: 63, hintUsed: false }
  ]);
});
