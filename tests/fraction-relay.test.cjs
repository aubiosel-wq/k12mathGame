const assert = require('node:assert/strict');
const { test } = require('node:test');
const { browserModules, memoryStorage } = require('./browser-module.cjs');

function encounterBody() {
  const preview = { innerHTML: '' };
  const partner = { value: '' };
  const status = { focus() { body.focus = 'feedback'; }, classList: { remove() {} } };
  const submit = () => body.onclick({ target: { closest: () => ({ dataset: { rqe: 'submit' } }) } });
  const body = {
    innerHTML: '', contains: () => true,
    querySelector(selector) {
      switch (selector) {
        case '[data-rqe-preview]': return preview;
        case '[data-rqe-range="width"]': return partner;
        case '[data-rqe="submit"]': return { click: submit };
        case '.rqe-feedback': return status;
        case '.rqe-route': return { focus() { body.focus = 'next realm'; } };
        default: return null;
      }
    }
  };
  return { body, preview, submit };
}

for (const [design, stones] of [['firefly', 12], ['dragonfly', 16]]) {
  test(design + ' Fraction Isles keeps one whole and restores the width after learning help', () => {
    const window = browserModules('starlight-relay.js', 'fraction-rail.js', 'relay-encounters.js');
    const storage = memoryStorage();
    const rail = 3 * stones, width = rail / 4;
    let relay = window.createStarlightRelay({ storage });
    const results = [], { body, preview, submit } = encounterBody();
    const mount = () => window.mountRelayEncounter(body, 3, relay, {
      recordPractice: id => results.push(id)
    });
    const input = (key, value) => body.oninput({ target: {
      dataset: { rqeNumber: key }, value: String(value)
    } });
    const pressEnter = () => {
      let prevented = false;
      body.onkeydown({
        key: 'Enter',
        target: { dataset: { rqeNumber: 'width' } },
        preventDefault() { prevented = true; }
      });
      assert.equal(prevented, true);
    };

    relay.start(design);
    relay.setDraft(1, 'stones', stones);
    assert.equal(relay.submit(1).ok, true);
    relay.setDraft(2, 'rail', rail);
    assert.equal(relay.submit(2).ok, true);
    const workshop = mount();
    assert.match(body.innerHTML, new RegExp('data-fr-whole="' + rail + '"'));
    for (const id of ['3-fractions', '3-equivalence', '4-equivalent']) {
      assert.match(body.innerHTML, new RegExp('data-skill-id="' + id + '" href="#lesson/' + id + '/relay"'));
    }

    input('width', width - 1);
    input('baseNumerator', width);
    input('baseDenominator', rail);
    assert.match(preview.innerHTML, /4 cm would be left over/);
    assert.match(preview.innerHTML, new RegExp('data-fr-whole="' + rail + '"'));
    pressEnter();
    assert.equal(body.focus, 'feedback');
    assert.match(body.innerHTML, /Lay four copies of your piece end to end/);
    assert.deepEqual(results, []);
    workshop.destroy();

    relay = window.createStarlightRelay({ storage });
    const resumed = mount();
    assert.equal(relay.view().draft.width, width - 1);
    assert.match(body.innerHTML, new RegExp('data-rqe-number="width"[^>]+value="' + (width - 1) + '"'));
    assert.match(body.innerHTML, new RegExp('data-rqe-number="baseDenominator"[^>]+value="' + rail + '"'));
    input('width', width);
    assert.match(preview.innerHTML, /data-fr-mark="0\.25"/);
    assert.match(preview.innerHTML, /Four equal pieces fill the whole rail/);
    input('eighthsNumerator', 1);
    input('eighthsDenominator', 4);
    pressEnter();
    assert.match(body.innerHTML, /correct.*in eighths.*8 as the denominator/);
    assert.deepEqual(results, []);
    input('eighthsNumerator', 2);
    input('eighthsDenominator', 8);
    pressEnter();
    assert.equal(relay.view().evidence.width, width);
    assert.equal(body.focus, 'next realm');
    assert.match(body.innerHTML, /#realm\/4\/relay/);
    submit();
    assert.deepEqual(results, ['3-fractions']);
    resumed.destroy();
  });
}
