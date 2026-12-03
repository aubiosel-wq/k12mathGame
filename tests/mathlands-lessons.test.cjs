const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModulesWithGlobals, memoryStorage } = require('./browser-module.cjs');

function visit(hash, player) {
  const storage = memoryStorage();
  storage.setItem('mathlands-player-v1', JSON.stringify(player));
  const elements = new Map();
  const documentEvents = new Map();
  const timers = new Map();
  let focus = '';
  let lastTimer = 0;
  const screenElements = ['#main', '#sidebar', '#topbar', '#lesson-result'];
  const possibleFocus = ['[data-act="advance"]', '.feedback.retry', '[data-quiz-question]'];
  const document = {
    body: { classList: { toggle() {}, remove() {} } },
    addEventListener(name, callback) { documentEvents.set(name, callback); },
    querySelector(selector) {
      if (!screenElements.includes(selector) && !possibleFocus.includes(selector)) return null;
      if (!elements.has(selector)) {
        elements.set(selector, {
          innerHTML: '',
          textContent: '',
          focus() { focus = selector; }
        });
      }
      return elements.get(selector);
    }
  };
  const window = browserModulesWithGlobals({
    document, location: { hash }, localStorage: storage, addEventListener() {},
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    setTimeout(callback) {
      timers.set(++lastTimer, callback);
      return lastTimer;
    },
    clearTimeout(id) { timers.delete(id); }
  }, 'icons.js', 'primary.js', 'secondary.js', 'starlight-relay.js',
  'fraction-evidence.js', 'fraction-plots.js', 'fraction-rail.js', 'game.js');

  return {
    window,
    storage,
    element: selector => document.querySelector(selector),
    get focus() { return focus; },
    async activate(dataset) {
      const button = { dataset };
      await documentEvents.get('click')({
        detail: 0,
        target: { closest: selector => selector === 'button' ? button : null }
      });
      const pending = [...timers.values()];
      timers.clear();
      for (const callback of pending) callback();
    }
  };
}

test('legacy lesson and expedition XP are displayed without inventing fraction evidence', () => {
  const player = {
    complete: {
      '3-fractions': 100, '3-equivalence': 200, '4-fraction-sum': 210, '5-fraction-add': 220,
      '5-fraction-product': 230, '5-fraction-divide': 240, '5-plots': 250
    },
    trailWins: { 'starlight:1': 300, 'starlight:2': 400 }
  };
  const tree = visit('#tree/3-equivalence', player);
  assert.match(tree.element('#topbar').innerHTML, /400 XP/);
  const html = tree.element('#main').innerHTML;
  assert.match(html, /Fraction lesson evidence/);
  assert.match(html, /href="#tree\/3-equivalence" aria-current="page"/);
  assert.equal((html.match(/data-evidence="none"/g) || []).length, 8);
  assert.equal(tree.storage.getItem('mathlands-player-v1'), JSON.stringify(player));
});

test('ordinary lesson keyboard activation focuses retry feedback or the next challenge', async () => {
  const lesson = visit('#lesson/k-count', {});
  const quest = lesson.window.PRIMARY_LESSONS.find(item => item.id === 'k-count');
  const first = quest.challenges[0];
  await lesson.activate({ step: '2' });
  await lesson.activate({ answer: String((first.answer + 1) % first.options.length) });
  assert.equal(lesson.focus, '.feedback.retry');
  assert.match(lesson.element('#lesson-result').textContent, /Try again/);
  await lesson.activate({ answer: String(first.answer) });
  assert.equal(lesson.focus, '[data-act="advance"]');
  assert.match(lesson.element('#lesson-result').textContent, /That’s right/);
  await lesson.activate({ answer: String(first.answer) });
  assert.equal(lesson.focus, '[data-act="advance"]');
  await lesson.activate({ act: 'advance' });
  assert.equal(lesson.focus, '[data-quiz-question]');
});

test('the sample bench remains a Measure Mesa lesson when reached through its deep link', () => {
  const plot = visit('#lesson/5-plots', {});
  const html = plot.element('#main').innerHTML;
  assert.match(html, /href="#realm\/2\/lessons"/);
  assert.match(html, /<h1>The Sample Bench<\/h1>/);
  assert.match(html, /data-fraction-lesson/);
});
