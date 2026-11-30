const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, memoryStorage, snapshot } = require('./browser-module.cjs');

const { createStarlightRelay } = browserModules('fraction-rail.js', 'starlight-relay.js');
const baseFractions = { baseNumerator: 2, baseDenominator: 8, eighthsNumerator: 2, eighthsDenominator: 8 };
const cases = [
  { design: 'firefly', stones: 12, rail: 36, width: 9, height: 21, cord: 60, perPanel: 3, totalCord: 240 },
  { design: 'dragonfly', stones: 16, rail: 48, width: 12, height: 27, cord: 78, perPanel: 4, totalCord: 312 }
];

function writeDraft(relay, realm, answers) {
  for (const [key, value] of Object.entries(answers)) {
    const result = relay.setDraft(realm, key, value);
    assert.equal(result.ok, true, result.message);
  }
}

function finish(relay, realm, answers) {
  writeDraft(relay, realm, answers);
  const result = relay.submit(realm);
  assert.equal(result.ok, true, result.message);
  assert.equal(relay.view().completed, realm);
}

for (const sample of cases) {
  for (const clearHours of [0, 1, 2, 3, 4]) {
    test(`${sample.design} relay carries every discovery and handles ${clearHours} clear hours`, () => {
      const { design, stones, rail, width, height, cord, perPanel, totalCord } = sample;
      const storage = memoryStorage();
      const completed = [];
      let draws = 0;
      const reopen = () => createStarlightRelay({
        storage,
        onComplete: realm => completed.push(realm),
        random: () => draws++ < clearHours ? 0.1 : 0.9
      });
      let relay = reopen();
      assert.equal(relay.submit(3).ok, false);
      assert.equal(relay.start(design).ok, true);
      finish(relay, 1, { stones });
      assert.equal(relay.chooseDesign(design === 'firefly' ? 'dragonfly' : 'firefly').ok, false);
      assert.deepEqual(snapshot(relay.view().evidence), { stones });

      writeDraft(relay, 2, { rail: rail - 1 });
      assert.equal(relay.submit(2).ok, false);
      relay = reopen();
      assert.equal(relay.view().draft.rail, rail - 1);
      finish(relay, 2, { rail });
      assert.deepEqual(snapshot(relay.view().evidence), { stones, rail });

      writeDraft(relay, 3, { width: width - 1 });
      relay = reopen();
      assert.equal(relay.view().activeRealm, 3);
      assert.equal(relay.view().draft.width, width - 1);
      assert.equal(relay.submit(3).ok, false);
      finish(relay, 3, { width, ...baseFractions });
      assert.deepEqual(snapshot(relay.view().evidence), { stones, rail, width });
      finish(relay, 4, { rule: '2w+3', height });
      assert.deepEqual(snapshot(relay.view().evidence), { stones, rail, width, height });
      finish(relay, 5, { cord });
      assert.deepEqual(snapshot(relay.view().evidence), { stones, rail, width, height, cord });

      const venue = clearHours >= 3 ? 'terrace' : 'gallery';
      const wrongVenue = venue === 'terrace' ? 'gallery' : 'terrace';
      const setup = { perPanel, height, totalCord, venue };
      writeDraft(relay, 6, { ...setup, venue: wrongVenue });
      assert.equal(relay.submit(6).ok, false, 'needs four observations');
      assert.equal(relay.testSky().ok, true);
      assert.equal(relay.testSky().ok, true);
      relay = reopen();
      assert.equal(relay.view().trials.length, 2);
      assert.equal(relay.testSky().ok, true);
      assert.equal(relay.testSky().ok, true);
      assert.equal(relay.testSky().ok, false, 'cannot substitute a new observation');
      assert.equal(draws, 4);
      assert.equal(relay.submit(6).ok, false, 'must choose a venue from the observations');
      finish(relay, 6, setup);
      relay = reopen();
      assert.equal(relay.view().design, design);
      assert.deepEqual(snapshot(relay.view().setup), setup);
      assert.equal(relay.submit(6).ok, false);
      assert.deepEqual(completed, [1, 2, 3, 4, 5, 6], 'each expedition award is emitted once');
    });
  }
}

test('Fraction Isles grades value and requested form separately at the saved cut width', () => {
  const storage = memoryStorage();
  const awards = [];
  const open = () => createStarlightRelay({ storage, onComplete: realm => awards.push(realm) });
  let relay = open();
  relay.start('firefly');
  finish(relay, 1, { stones: 12 });
  finish(relay, 2, { rail: 36 });
  writeDraft(relay, 3, { width: 9 });
  assert.match(relay.submit(3).message, /fraction for one base/i);
  writeDraft(relay, 3, { baseNumerator: 0, baseDenominator: 0 });
  assert.match(relay.submit(3).message, /denominator must be greater than zero/);
  writeDraft(relay, 3, { baseNumerator: 9, baseDenominator: 35 });
  assert.match(relay.submit(3).message, /fraction.*one of four equal parts/i);
  writeDraft(relay, 3, { baseNumerator: 9, baseDenominator: 36, eighthsNumerator: 1, eighthsDenominator: 4 });
  assert.match(relay.submit(3).message, /correct.*in eighths.*8 as the denominator/);
  assert.deepEqual(awards, [1, 2]);
  relay = open();
  assert.deepEqual(snapshot(relay.view().draft), {
    width: 9, baseNumerator: 9, baseDenominator: 36, eighthsNumerator: 1, eighthsDenominator: 4
  });
  finish(relay, 3, { eighthsNumerator: 2, eighthsDenominator: 8 });
  relay = open();
  assert.equal(relay.view().evidence.width, 9);
  assert.deepEqual(snapshot(relay.view().draft), {});
  assert.equal(relay.submit(3).ok, false);
  assert.deepEqual(awards, [1, 2, 3]);
});

test('existing version-one relay saves keep the exact draft and earned discoveries', () => {
  const storage = memoryStorage();
  storage.setItem('mathlands-starlight-relay-v1', JSON.stringify({
    version: 1,
    design: 'dragonfly',
    records: [{ stones: 16 }, { rail: 48 }],
    draftRealm: 3,
    draft: { width: 11 },
    trials: []
  }));
  const awards = [];
  const relay = createStarlightRelay({ storage, onComplete: realm => awards.push(realm) });
  assert.equal(relay.view().activeRealm, 3);
  assert.equal(relay.view().draft.width, 11);
  assert.deepEqual(snapshot(relay.view().evidence), { stones: 16, rail: 48 });
  assert.deepEqual(awards, []);
  assert.deepEqual(snapshot(relay.view().draft), { width: 11 });
  finish(relay, 3, { width: 12, ...baseFractions, baseNumerator: 1, baseDenominator: 4 });
  assert.deepEqual(awards, [3]);
});

test('a completed legacy Fraction Isles stop still carries its original width', () => {
  const storage = memoryStorage();
  storage.setItem('mathlands-starlight-relay-v1', JSON.stringify({
    version: 1, design: 'firefly', records: [{ stones: 12 }, { rail: 36 }, { width: 9 }],
    draftRealm: 4, draft: { rule: '2w+3', height: 21 }, trials: []
  }));
  const relay = createStarlightRelay({ storage });
  assert.equal(relay.view().activeRealm, 4);
  assert.deepEqual(snapshot(relay.view().evidence), { stones: 12, rail: 36, width: 9 });
  assert.equal(relay.submit(4).ok, true);
});

test('two reopened encounters cannot claim one relay award twice', () => {
  const storage = memoryStorage();
  const awards = [];
  const open = () => createStarlightRelay({ storage, onComplete: realm => awards.push(realm) });
  const first = open();
  assert.equal(first.start('firefly').ok, true);
  writeDraft(first, 1, { stones: 12 });
  const second = open();
  assert.equal(first.submit(1).ok, true);
  assert.equal(second.submit(1).ok, false);
  assert.equal(second.view().completed, 1);
  assert.deepEqual(awards, [1]);
});
