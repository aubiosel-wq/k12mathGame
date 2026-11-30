const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModulesWithGlobals, snapshot } = require('./browser-module.cjs');

const { createIslesVoyage } = browserModulesWithGlobals(
  { icon: () => '' }, 'fraction-rail.js', 'isles-voyage.js', 'isles-workshop.js'
);

function mount(saved, station) {
  let written;
  const awards = [];
  const status = { textContent: '', focus() {} };
  const workshop = { innerHTML: '', querySelector: selector => selector === '.iw-feedback' ? status : null };
  const voyage = createIslesVoyage({
    saved, onSave: state => { written = snapshot(state); }, onComplete: id => awards.push(id)
  });
  voyage.station(station, workshop);
  return {
    voyage, awards,
    get markup() { return workshop.innerHTML; },
    get saved() { return written; },
    submit() {
      workshop.onsubmit({ target: { matches: selector => selector === '#iw-fraction' }, preventDefault() {} });
      return status.textContent;
    }
  };
}

test('legacy fraction choice and tracing drafts still complete their original stages', () => {
  const flag = mount({ version: 1, orderId: 'moon', answers: [], draft: { at: 0, choice: '2/4' } }, 'ferry');
  assert.match(flag.markup, /data-iw-fraction="numerator"[^>]*value="2"/);
  assert.match(flag.markup, /data-iw-fraction="denominator"[^>]*value="4"/);
  flag.submit();
  assert.deepEqual(flag.saved.answers, ['2/4']);
  assert.deepEqual(flag.awards, ['3-fractions']);

  const trace = mount({ ...flag.saved, draft: { at: 1, quantity: 4 } }, 'ferry');
  assert.match(trace.markup, /data-iw-fraction="numerator"[^>]*value="4"/);
  assert.match(trace.markup, /data-iw-fraction="denominator"[^>]*value="8"/);
  trace.submit();
  assert.deepEqual(trace.saved.answers, ['2/4', '4']);
  assert.equal(trace.voyage.view().manifest[1].display, '4/8 of the flag');
  assert.deepEqual(trace.awards, ['3-equivalence']);
});

test('an open equivalent answer saves the canonical value and resumes at the next islander', () => {
  const work = mount({
    version: 1, orderId: 'sunrise', answers: ['3/4', '6', '75', '0.75'],
    draft: { at: 4, numerator: '372', denominator: '992' }
  }, 'garden');
  work.submit();
  assert.deepEqual(work.saved.answers, ['3/4', '6', '75', '0.75', '3/8']);
  const restored = mount(work.saved, 'paint');
  assert.equal(restored.voyage.view().completed, 5);
  assert.equal(restored.voyage.view().manifest[4].value, 3/8);
  assert.deepEqual(restored.awards, []);
});

test('both completed legacy voyage records retain all signed entries', () => {
  const finished = {
    moon: ['2/4', '4', '50', '0.50', '1/4', '3', '5', '5', '10', '5', '10', '15', '45'],
    sunrise: ['3/4', '6', '75', '0.75', '3/8', '4', '6', '6', '12', '6', '12', '18', '54']
  };
  const awards = [];
  const state = createIslesVoyage({
    saved: { version: 1, orderId: 'sunrise', answers: finished.sunrise, finished },
    onComplete: id => awards.push(id)
  }).view();
  assert.equal(state.completed, 13);
  assert.equal(state.activeId, null);
  assert.deepEqual(snapshot(state.voyages.map(route => route.manifest.at(-1).value)), [45, 54]);
  assert.deepEqual(awards, []);
});
