const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, browserModulesWithGlobals, memoryStorage, snapshot } = require('./browser-module.cjs');

const { ReservoirAccumulator: { calculate, calculateAccumulation, createSession, storageKey } } = browserModules('calculus-lesson.js', 'reservoir.js');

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

test('the three rectangle methods sample the signed flow from the selected lower endpoint', () => {
  for (const [method, sample, finalSample, estimate, error] of [
    ['left', 1, 2.5, 1, 1], ['midpoint', 1.25, 2.75, 2, 0], ['right', 1.5, 3, 3, 1]
  ]) {
    const result = calculate({ a: 1, b: 3, n: 4, flow: 'signed', method });
    assert.equal(result.width, 0.5);
    assert.equal(result.rectangles.length, 4);
    assert.deepEqual(snapshot(result.rectangles[0]), {
      left: 1, right: 1.5, sample, height: 2 * sample - 3, area: sample - 1.5
    });
    const last = result.rectangles.at(-1);
    assert.deepEqual([last.left, last.right, last.sample], [2.5, 3, finalSample]);
    assert.deepEqual([result.estimate, result.exact, result.error], [estimate, 2, error]);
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

test('volumes start at the chosen lower endpoint for both rates', () => {
  for (const [flow, b, totals] of [
    ['signed', 2, [0.25, 0.25, 0]], ['signed', 3, [2.25, 0.25, 2]], ['inflow', 3, [8, 0, 8]]
  ]) {
    const { inflow, outflow, exact } = calculate({ a: 1, b, flow });
    assert.deepEqual([inflow, outflow, exact], totals);
  }
});

test('curved signed flow uses the same rate for samples, signed volumes and convergence', () => {
  for (const [method, sample, coarseEstimate, coarseError, fineEstimate, fineError] of [
    ['left', 0, -1 / 4, 11 / 12, 619 / 1024, 191 / 3072],
    ['midpoint', 0.25, 5 / 8, 1 / 24, 1365 / 2048, 1 / 6144],
    ['right', 0.5, 7 / 4, 13 / 12, 747 / 1024, 193 / 3072]
  ]) {
    const coarse = calculate({ flow: 'curved', b: 2, n: 4, method });
    const fine = calculate({ flow: 'curved', b: 2, n: 64, method });
    assert.deepEqual([coarse.inflow, coarse.outflow, coarse.moved, coarse.exact], [4 / 3, 2 / 3, 2, 2 / 3]);
    assert.deepEqual([fine.inflow, fine.outflow, fine.moved, fine.exact], [4 / 3, 2 / 3, 2, 2 / 3]);
    assert.equal(coarse.rectangles.length, 4);
    assert.equal(fine.rectangles.length, 64);
    assert.deepEqual(snapshot(coarse.rectangles[0]), {
      left: 0, right: 0.5, sample, height: sample ** 2 - 1, area: (sample ** 2 - 1) * 0.5
    });
    assert.equal(coarse.estimate, coarseEstimate);
    assert.equal(fine.estimate, fineEstimate);
    assert.ok(Math.abs(coarse.error - coarseError) < 1e-14);
    assert.ok(Math.abs(fine.error - fineError) < 1e-14);
    assert.ok(fine.error < coarse.error);
  }
});

test('curved signed volumes handle intervals on either side of the zero crossing', () => {
  for (const [a, b, volumes] of [
    [1, 2, [4 / 3, 0, 4 / 3, 4 / 3]], [0, 1, [0, 2 / 3, 2 / 3, -2 / 3]]
  ]) {
    const { inflow, outflow, moved, exact } = calculate({ a, b, flow: 'curved' });
    assert.deepEqual([inflow, outflow, moved, exact], volumes);
  }
});

test('curved accumulation gives the specified readings, minimum, and adjacent return bracket', () => {
  for (const [a, values, bracket] of [
    [0, [[0, 0], [1, -2 / 3], [1.5, -3 / 8], [1.75, 7 / 192], [2, 2 / 3]], [1.5, 1.75]],
    [0.5, [[0.5, 0], [1, -5 / 24], [1.25, -9 / 64], [1.5, 1 / 12]], [1.25, 1.5]]
  ]) {
    const flow = 'curved';
    const result = calculateAccumulation({ a, b: 2, flow });
    for (const [time, expected] of values) {
      const reading = result.readings.find(point => point.time === time);
      assert.ok(Math.abs(reading.change - expected) < 1e-14, `a = ${a}, t = ${time}`);
      assert.equal(reading.slope, time ** 2 - 1);
      assert.equal(reading.change, calculate({ a, b: time, flow }).exact);
    }
    assert.equal(result.minimum.time, 1);
    assert.equal(result.minimum.slope, 0);
    const { before, after } = result.recovery;
    assert.deepEqual([before.time, after.time], bracket);
    assert.ok(before.change < 0 && after.change > 0);
    assert.equal(calculateAccumulation({ a, b: before.time, flow }).recovery, null);
    assert.deepEqual(snapshot(calculateAccumulation({ a, b: after.time, flow }).recovery), snapshot(result.recovery));
  }
});

test('collapsed, falling, and rising intervals keep the correct reference and minimum', () => {
  const flow = 'curved';
  for (const time of [0, 1, 2, 3]) {
    const { readings, minimum, recovery } = calculateAccumulation({ a: time, b: time, flow });
    assert.equal(readings.length, 1);
    assert.deepEqual([minimum.time, minimum.change, recovery], [time, 0, null]);
  }
  const falling = calculateAccumulation({ a: 0, b: 0.5, flow });
  assert.equal(falling.minimum.time, 0.5);
  assert.equal(falling.recovery, null);
  const rising = calculateAccumulation({ a: 1, b: 2, flow });
  assert.equal(rising.minimum.time, 1);
  assert.equal(rising.readings.at(-1).change, 4 / 3);
  assert.equal(rising.recovery, null);
  assert.ok(rising.readings.slice(1).every((point, i) => point.change > rising.readings[i].change));
});

test('both linear presets use the same accumulation baseline and report a return on an exact reading', () => {
  const signed = calculateAccumulation({ a: 1, b: 3, flow: 'signed' });
  assert.deepEqual(snapshot(signed.minimum), { time: 1.5, change: -0.25, slope: 0 });
  assert.equal(signed.recovery.after.time, 2);
  assert.equal(signed.recovery.after.change, 0);
  assert.equal(signed.readings.at(-1).change, 2);
  const inflow = calculateAccumulation({ a: 1, b: 3, flow: 'inflow' });
  assert.equal(inflow.recovery, null);
  assert.equal(inflow.minimum.time, 1);
  assert.equal(inflow.readings.at(-1).change, 8);
});

test('the three rate presets distinguish an exact return, a bracket, and no return', () => {
  const exact = calculateAccumulation({ a: 0.5, b: 2.5, flow: 'signed' });
  assert.deepEqual(snapshot(exact.minimum), { time: 1.5, change: -1, slope: 0 });
  assert.deepEqual([exact.recovery.before.time, exact.recovery.before.change], [2.25, -0.4375]);
  assert.deepEqual([exact.recovery.after.time, exact.recovery.after.change], [2.5, 0]);

  const stopped = calculateAccumulation({ a: 0.5, b: 2.25, flow: 'signed' });
  assert.equal(stopped.readings.at(-1).change, -0.4375);
  assert.equal(stopped.recovery, null);

  const rising = calculateAccumulation({ a: 0.5, b: 1.5, flow: 'inflow' });
  assert.deepEqual(snapshot(rising.minimum), { time: 0.5, change: 0, slope: 1 });
  assert.equal(rising.readings.at(-1).change, 2);
  assert.equal(rising.recovery, null);

  const bracket = calculateAccumulation({ a: 0.25, b: 1.75, flow: 'curved' });
  assert.deepEqual(snapshot(bracket.minimum), { time: 1, change: -27 / 64, slope: 0 });
  assert.deepEqual([bracket.recovery.before.time, bracket.recovery.after.time], [1.5, 1.75]);
  assert.ok(Math.abs(bracket.recovery.before.change - -25 / 192) < 1e-14);
  assert.equal(bracket.recovery.after.change, 9 / 32);
});

test('a zero-width interval has zero volumes, rectangle estimate, and error', () => {
  for (const flow of ['inflow', 'signed', 'curved']) {
    for (const method of ['left', 'midpoint', 'right']) {
      for (const time of [0, 1.5, 3]) {
        const { inflow, outflow, moved, estimate, exact, error, width, rectangles } = calculate({ a: time, b: time, n: 64, flow, method });
        assert.deepEqual([inflow, outflow, moved, estimate, exact, error, width, rectangles.length], [0, 0, 0, 0, 0, 0, 0, 0]);
      }
    }
  }
});

function startTransfer(session) {
  const { item } = session.view();
  assert.deepEqual([item.id, item.a, item.b, item.constant, item.exact], ['guided', 0.5, 1.5, -3, -1]);
  assert.equal(session.submit('guided', '-1'), 'saved');
  assert.equal(session.view().completed, false);
  session.next('guided');
  const first = session.view().item;
  assert.deepEqual([first.id, first.a, first.b, first.constant, first.exact], ['transfer-1', 1, 2, -3, 0]);
}

test('a correct first unaided transfer earns durable independent evidence', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  session.submit('transfer-1', '0');

  const reopened = createSession({ storage });
  assert.equal(reopened.view().completed, true);
  assert.equal(reopened.view().evidence, 'independently-demonstrated');
  assert.equal(reopened.submit('transfer-1', 5), 'stale');
  reopened.reveal('transfer-1');
  assert.deepEqual(snapshot(reopened.view().attempt), { firstAnswer: 0, lastAnswer: 0, hintUsed: false });
});

test('a wrong first answer survives correction and reload while a fresh interval can earn evidence', () => {
  const storage = memoryStorage();
  let session = createSession({ storage });
  startTransfer(session);
  session.submit('transfer-1', -2);
  session = createSession({ storage });
  session.submit('transfer-1', 0);
  assert.deepEqual(snapshot(session.view().attempt), { firstAnswer: -2, lastAnswer: 0, hintUsed: false });
  assert.equal(session.view().evidence, 'practiced');
  assert.equal(session.view().completed, true);

  session.next('transfer-1');
  const { item } = session.view();
  assert.deepEqual([item.id, item.a, item.b, item.constant, item.exact], ['transfer-2', 1, 3, 0, 8]);
  session.submit(item.id, 8);
  assert.equal(createSession({ storage }).view().evidence, 'independently-demonstrated');
});

test('an answer-revealing hint persists before any submission and stays attached to its item', () => {
  const storage = memoryStorage();
  const session = createSession({ storage });
  startTransfer(session);
  session.reveal('transfer-1');

  const returned = createSession({ storage });
  assert.deepEqual(snapshot(returned.view().attempt), { firstAnswer: null, lastAnswer: null, hintUsed: true });
  returned.submit('transfer-1', 0);
  assert.equal(returned.view().evidence, 'practiced');
  returned.next('transfer-1');
  assert.deepEqual(snapshot(returned.view().attempt), { firstAnswer: null, lastAnswer: null, hintUsed: false });
  assert.equal(JSON.parse(storage.getItem(storageKey)).transfers[0].hintUsed, true);
});

test('experiment settings survive reopening and a stale item cannot consume a new attempt', () => {
  const storage = memoryStorage();
  const first = createSession({ storage });
  startTransfer(first);
  first.setModel({ flow: 'signed', a: 0.75, b: 2, n: 64, method: 'right' });
  assert.equal(first.submit('transfer-1', ''), 'invalid');
  assert.equal(first.view().attempt.firstAnswer, null);
  const second = createSession({ storage });
  assert.deepEqual(snapshot(second.view().model), { flow: 'signed', a: 0.75, b: 2, n: 64, method: 'right', graphView: 'rate' });
  second.reveal('transfer-1');
  second.next('transfer-1');
  assert.equal(first.submit('transfer-1', 0), 'stale');
  assert.equal(first.view().attempt.firstAnswer, null);
});

test('rapid model input is applied immediately while one locked save collects the settings', () => {
  const writes = [];
  const navigator = { locks: { request(key, action) {
    assert.equal(key, storageKey);
    writes.push(action);
  } } };
  const { ReservoirAccumulator } = browserModulesWithGlobals({ navigator }, 'calculus-lesson.js', 'reservoir.js');
  const storage = memoryStorage();
  const session = ReservoirAccumulator.createSession({ storage });

  session.changeExperiment({ b: 2.75 });
  session.changeExperiment({ b: 2.5 });
  session.changeExperiment({ a: 0.5 });
  session.changeExperiment({ b: 2, flow: 'curved', graphView: 'accumulation' });
  const expected = { a: 0.5, b: 2, n: 4, method: 'midpoint', flow: 'curved', graphView: 'accumulation' };
  assert.deepEqual(snapshot(session.experimentModel()), expected);
  assert.equal(session.view().model.b, 3);
  assert.equal(writes.length, 1);
  writes.shift()();
  const reopened = ReservoirAccumulator.createSession({ storage });
  assert.deepEqual(snapshot(reopened.experimentModel()), expected);
});

test('legacy attempts keep their original answers and evidence before a fresh interval', () => {
  const storage = memoryStorage();
  storage.setItem(storageKey, JSON.stringify({
    version: 1,
    model: { b: 2, n: 4, flow: 'signed', method: 'midpoint' },
    guided: { firstAnswer: -2, lastAnswer: -2, hintUsed: false },
    transfers: [
      { firstAnswer: -3, lastAnswer: -3, hintUsed: false },
      { firstAnswer: null, lastAnswer: null, hintUsed: true }
    ]
  }));

  let session = createSession({ storage });
  const old = session.view();
  assert.equal(old.model.a, 0);
  assert.deepEqual([old.item.a, old.item.b, old.item.exact], [1, 5, 4]);
  assert.equal(old.attempt.hintUsed, true);
  assert.equal(old.evidence, 'independently-demonstrated');
  session.submit(old.item.id, 4);
  session.next(old.item.id);

  session = createSession({ storage });
  const fresh = session.view();
  assert.deepEqual([fresh.item.a, fresh.item.b, fresh.item.exact], [1, 2, 0]);
  assert.deepEqual(snapshot(fresh.attempt), { firstAnswer: null, lastAnswer: null, hintUsed: false });
  assert.equal(fresh.evidence, 'independently-demonstrated');
});

test('curved answers survive reload independently of older linear evidence', () => {
  const storage = memoryStorage();
  const linear = createSession({ storage });
  startTransfer(linear);
  linear.submit('transfer-1', 0);
  linear.setModel({ flow: 'curved', b: 2 });

  let curved = linear.curved;
  assert.equal(curved.view().evidence, null);
  assert.equal(curved.submit('guided', ''), 'invalid');
  assert.equal(curved.view().attempt.firstAnswer, null);
  assert.equal(curved.view().item.estimate, '-0.25 L');
  curved.submit('guided', curved.view().item.exact);
  curved.next('guided');
  const first = curved.view().item;
  assert.deepEqual([first.a, first.b, first.method, first.estimate, first.net], [0, 1.5, 'right', '0.609375 L', '-0.375 L']);
  curved.submit(first.id, first.choices.find(choice => choice.value !== first.exact).value);
  const firstAnswer = curved.view().attempt.firstAnswer;

  curved = createSession({ storage }).curved;
  curved.submit(first.id, first.exact);
  assert.deepEqual(snapshot(curved.view().attempt), { firstAnswer, lastAnswer: first.exact, hintUsed: false });
  assert.equal(curved.view().evidence, 'practiced');
  curved.next(first.id);
  const second = curved.view().item;
  assert.deepEqual([second.a, second.b, second.method, second.estimate, second.net], [0.5, 2, 'left', '-0.140625 L', '1.125 L']);
  curved.reveal(second.id);

  curved = createSession({ storage }).curved;
  assert.equal(curved.view().attempt.hintUsed, true);
  curved.submit(second.id, second.exact);
  assert.equal(curved.view().evidence, 'practiced');
  curved.next(second.id);
  const fresh = curved.view();
  assert.deepEqual([fresh.item.a, fresh.item.b], [0.25, 1.5]);
  assert.deepEqual(snapshot(fresh.attempt), { firstAnswer: null, lastAnswer: null, hintUsed: false });
  assert.equal(curved.submit(second.id, second.exact), 'stale');
  curved.submit(fresh.item.id, fresh.item.exact);
  assert.equal(curved.submit(fresh.item.id, fresh.item.exact), 'stale');

  const reopened = createSession({ storage });
  assert.equal(reopened.view().model.flow, 'curved');
  assert.equal(reopened.view().evidence, 'independently-demonstrated');
  assert.equal(reopened.curved.view().evidence, 'independently-demonstrated');
  reopened.curved.next(fresh.item.id);
  assert.equal(reopened.curved.view().item.formula, 'r(t) = 2(t² − 1)');
  assert.equal(reopened.curved.view().item.net, '-0.75 L');
});

test('accumulation transfers persist independently and give a distinct start after help', () => {
  const storage = memoryStorage();
  const first = createSession({ storage });
  first.setModel({ flow: 'curved', graphView: 'accumulation', a: 0.5, b: 2 });
  const initial = first.accumulation.curved;
  const guided = initial.view().item;
  initial.submit(guided.id, guided.exact);
  initial.next(guided.id);
  const transfer = initial.view().item;
  assert.equal(transfer.a, 0.5);
  assert.equal(transfer.bracket, 'between minutes 1.25 and 1.5');
  initial.submit(transfer.id, 2);
  initial.reveal(transfer.id);
  const reopened = createSession({ storage });
  assert.equal(reopened.view().model.graphView, 'accumulation');
  assert.equal(reopened.view().model.a, 0.5);
  assert.equal(reopened.curved.view().evidence, null);
  const continued = reopened.accumulation.curved;
  assert.deepEqual(snapshot(continued.view().attempt), { firstAnswer: 2, lastAnswer: 2, hintUsed: true });
  continued.submit(transfer.id, transfer.exact);
  assert.equal(continued.view().evidence, 'practiced');
  continued.next(transfer.id);
  const fresh = continued.view().item;
  assert.equal(fresh.a, 0.75);
  assert.equal(fresh.bracket, 'between minutes 1 and 1.25');
  assert.equal(continued.submit(transfer.id, transfer.exact), 'stale');
  continued.submit(fresh.id, fresh.exact);
  assert.equal(continued.submit(fresh.id, fresh.exact), 'stale');
  assert.equal(createSession({ storage }).accumulation.curved.view().evidence, 'independently-demonstrated');
});

test('assigned rate and separate evidence stay with the signed and inflow accumulation tasks', () => {
  const storage = memoryStorage();
  const { accumulation } = createSession({ storage });
  for (const [flow, rate, guideRange, transferRange, feedback] of [
    ['signed', 'r(t) = 2t − 3', [0.5, 2.5], [0.75, 2.25], 'exactly at minute 2.25'],
    ['inflow', 'r(t) = 2t', [0.5, 1.5], [1, 2], 'no later return']
  ]) {
    const branch = accumulation[flow];
    const guided = branch.view().item;
    assert.equal(guided.formula, rate);
    assert.deepEqual([guided.a, guided.b], guideRange);
    assert.equal(branch.view().evidence, null);
    branch.submit(guided.id, guided.exact);
    branch.next(guided.id);
    const transfer = branch.view().item;
    assert.equal(transfer.formula, rate);
    assert.deepEqual([transfer.a, transfer.b], transferRange);
    assert.ok(transfer.solution.includes(feedback));
    assert.equal(branch.submit(transfer.id, transfer.exact), 'saved');
    assert.equal(branch.submit(transfer.id, transfer.exact), 'stale');
  }
  const reopened = createSession({ storage }).accumulation;
  assert.equal(reopened.signed.view().evidence, 'independently-demonstrated');
  assert.equal(reopened.inflow.view().evidence, 'independently-demonstrated');
  assert.equal(reopened.curved.view().evidence, null);
});

test('a saved scaled curved draft stays on its original item and fresh items resume the selected rate', () => {
  const storage = memoryStorage();
  const correct = { firstAnswer: 1, lastAnswer: 1, hintUsed: false };
  const savedDraft = { firstAnswer: 2, lastAnswer: 2, hintUsed: true };
  const originalStorageKey = 'mathlands-reservoir-accumulation-v1';
  storage.setItem(originalStorageKey, JSON.stringify({
    version: 1, model: {}, guided: correct, transfers: [correct, correct, correct, savedDraft]
  }));
  const { accumulation } = createSession({ storage });
  assert.equal(accumulation.signed.view().item.id, 'guided');
  const { item, attempt, evidence } = accumulation.curved.view();
  assert.deepEqual([item.id, item.formula, item.a, item.b], ['transfer-4', 'r(t) = 2(t² − 1)', 0.5, 2]);
  assert.deepEqual(snapshot(attempt), savedDraft);
  assert.equal(evidence, 'independently-demonstrated');
  accumulation.curved.next(item.id);
  const fresh = createSession({ storage }).accumulation.curved.view();
  assert.deepEqual([fresh.item.id, fresh.item.formula, fresh.item.a, fresh.item.b], ['transfer-5', 'r(t) = t² − 1', 0.5, 1.75]);
  assert.deepEqual(snapshot(fresh.attempt), { firstAnswer: null, lastAnswer: null, hintUsed: false });
});

const signedAccumulationKey = 'mathlands-reservoir-accumulation-signed-v1';

test('signed flow can rise with positive terminal rate while remaining below the starting amount', () => {
  const unfinished = calculateAccumulation({ a: 0.25, b: 2.5, flow: 'signed' });
  assert.deepEqual(snapshot(unfinished.minimum), { time: 1.5, change: -25 / 16, slope: 0 });
  assert.deepEqual(snapshot(unfinished.readings.at(-1)), { time: 2.5, change: -9 / 16, slope: 2 });
  assert.equal(unfinished.recovery, null);
  const recovered = calculateAccumulation({ a: 0.25, b: 2.75, flow: 'signed' });
  assert.deepEqual([recovered.recovery.after.time, recovered.recovery.after.change], [2.75, 0]);
});

test('all signed transfers are distinct before review and an exposed task cannot earn again', () => {
  const storage = memoryStorage();
  const signed = createSession({ storage }).accumulation.signed;
  signed.submit('guided', 1);
  signed.next('guided');
  const seen = new Set();
  const original = signed.view().item;
  for (let n = 1; n <= 6; n++) {
    const { item, review, nextReview } = signed.view();
    assert.equal(item.id, 'transfer-' + n);
    assert.equal(review, false);
    assert.equal(nextReview, false);
    assert.equal(seen.has(item.taskKey), false);
    seen.add(item.taskKey);
    signed.reveal(item.id);
    signed.next(item.id);
  }
  const seventh = signed.view();
  assert.equal(seventh.review, false);
  assert.equal(seventh.nextReview, true);
  assert.deepEqual([seventh.item.a, seventh.item.b, seventh.item.terminalRate], [0.25, 2.5, '+2 L/min']);
  assert.equal(seen.has(seventh.item.taskKey), false);
  assert.match(seventh.item.solution, /-1.5625 L.*\+2 L\/min.*-0.5625 L.*no return/);

  // Exercise the seventh as an unaided transfer in a copy of the same history.
  const alternate = memoryStorage();
  alternate.setItem(signedAccumulationKey, storage.getItem(signedAccumulationKey));
  const fresh = createSession({ storage: alternate }).accumulation.signed;
  fresh.submit(seventh.item.id, seventh.item.exact);
  assert.equal(fresh.view().evidence, 'independently-demonstrated');
  assert.equal(fresh.view().completed, true);

  signed.reveal(seventh.item.id);
  signed.next(seventh.item.id);
  const otherTab = createSession({ storage }).accumulation.signed;
  const replay = otherTab.view();
  assert.equal(replay.review, true);
  assert.equal(replay.item.taskKey, original.taskKey);
  assert.equal(replay.nextReview, true);
  assert.equal(otherTab.submit(replay.item.id, replay.item.exact), 'saved');
  assert.equal(signed.submit(replay.item.id, replay.item.exact), 'stale');
  assert.equal(signed.view().evidence, null);
  assert.equal(signed.view().completed, false);
  const history = JSON.parse(storage.getItem(signedAccumulationKey)).bank.history;
  assert.deepEqual(history[original.taskKey], { firstPosition: 0, firstAnswer: 1, hintUsed: true });
});

test('a v5 replay keeps an earned award and an open duplicate stays practice after upgrade', () => {
  const correct = { firstAnswer: 1, lastAnswer: 1, hintUsed: false };
  const hinted = { firstAnswer: null, lastAnswer: null, hintUsed: true };
  for (const earned of [false, true]) {
    const storage = memoryStorage();
    const draft = earned ? correct : { ...hinted, hintUsed: false };
    storage.setItem(signedAccumulationKey, JSON.stringify({
      version: 1, model: {}, guided: correct, transfers: [...Array(6).fill(hinted), draft]
    }));
    const branch = createSession({ storage }).accumulation.signed;
    const oldTask = branch.view();
    assert.deepEqual([oldTask.item.id, oldTask.item.a, oldTask.item.b], ['transfer-7', 0.75, 2.25]);
    assert.deepEqual(snapshot(oldTask.attempt), draft);
    assert.equal(oldTask.review, true);
    assert.equal(oldTask.evidence, earned ? 'independently-demonstrated' : null);
    if (!earned) branch.submit(oldTask.item.id, 1);
    assert.equal(branch.view().evidence, earned ? 'independently-demonstrated' : null);
    branch.next(oldTask.item.id);
    const reopened = createSession({ storage }).accumulation.signed.view();
    assert.deepEqual([reopened.item.id, reopened.item.a, reopened.item.b, reopened.review], ['transfer-8', 0.25, 2.5, false]);
    assert.equal(reopened.completed, earned);
  }
});
