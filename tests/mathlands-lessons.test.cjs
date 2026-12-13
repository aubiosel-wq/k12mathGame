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
    activate(dataset) {
      const button = { dataset };
      documentEvents.get('click')({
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

test('Bunny Burrow starts with the two story parts and keeps both challenges and its prerequisite', () => {
  const lesson = visit('#lesson/k-join', {});
  const all = lesson.window.PRIMARY_LESSONS;
  const burrow = all.find(item => item.id === 'k-join');
  assert.match(lesson.element('#main').innerHTML, /Two bunnies sit by the burrow. Three hop over/);
  assert.deepEqual([burrow.model.type, burrow.model.a, burrow.model.b], ['join', 2, 3]);
  assert.deepEqual([...burrow.prereqs], ['k-count']);
  assert.deepEqual(Array.from(burrow.challenges, q => Number(q.options[q.answer])), [5 - 2, 10 - 6]);
  assert.deepEqual(Array.from(all.filter(item => item.model?.type === 'join'), item => item.id), ['k-join']);
  for (const [id, total] of [['k-trail', 20], ['2-arrays', 12], ['3-groups', 24]]) {
    const { model } = all.find(item => item.id === id);
    assert.equal(model.type, 'groups');
    assert.equal(model.a * model.b, total);
  }
});

test('The Sorting Baskets uses the same six identifiable buttons for two rules and keeps both questions', () => {
  const lessons = visit('#lesson/k-sort', {}).window.PRIMARY_LESSONS;
  const sorting = lessons.filter(item => item.model?.type === 'sorting');
  assert.deepEqual(Array.from(sorting, item => item.id), ['k-sort']);
  const [sort] = sorting;
  const { buttons } = sort.model;
  assert.deepEqual(Array.from(buttons, item => [item.color, item.shape, item.copy].join(' ').trim()).sort(), [
    'Blue Circle 1', 'Blue Circle 2', 'Blue Square 1', 'Blue Square 2', 'Red Circle', 'Red Square'
  ]);
  assert.deepEqual([...sort.prereqs], ['k-count']);
  assert.deepEqual([...sort.connections], ['k-compare', '1-data']);
  assert.deepEqual(Array.from(sort.challenges, q => q.options[q.answer]), ['Red square and red circle', 'Plain']);
});

test('Bundles at the Mill keeps its path and questions and starts with 36 and 42', () => {
  const lessons = visit('#lesson/1-tens', {}).window.PRIMARY_LESSONS;
  const mills = lessons.filter(item => item.model?.type === 'mill-bundles');
  assert.deepEqual(Array.from(mills, item => item.id), ['1-tens']);
  const [mill] = mills;
  assert.deepEqual([...mill.model.amounts], [36, 42]);
  assert.equal(mill.model.limit, 120);
  assert.deepEqual([...mill.prereqs], ['k-teens']);
  assert.deepEqual([...mill.connections], ['2-place', '1-tenmath']);
  assert.deepEqual(Array.from(mill.challenges, q => q.options[q.answer]), ['62', '110']);
});

test('all 14,641 ordered mill comparisons name the first different digit, including 121 ties', () => {
  const { model } = visit('#lesson/1-tens', {}).window.PRIMARY_LESSONS.find(item => item.id === '1-tens');
  const totals = { '<': 0, '=': 0, '>': 0 };
  for (let a = 0; a <= 120; a++) for (let b = 0; b <= 120; b++) {
    const result = model.compare(a, b);
    const sign = Math.sign(a - b);
    const left = String(a).padStart(3, '0'), right = String(b).padStart(3, '0');
    const index = [...left].findIndex((digit, i) => digit !== right[i]);
    const place = ['hundreds', 'tens', 'ones'][index] ?? null;
    const words = ['is less than', 'equals', 'is greater than'][sign + 1];
    assert.equal(result.symbol, ['<', '=', '>'][sign + 1]);
    assert.equal(result.place, place);
    assert.equal(result.sentence, `${a} ${words} ${b}.`);
    assert.equal(result.reason, sign === 0 ? 'All the digits match.' :
      `Look at the ${place}. ${left[index]} ${words} ${right[index]}.`);
    totals[result.symbol]++;
  }
  assert.deepEqual(totals, { '<': 7260, '=': 121, '>': 7260 });
});

function crateLesson() {
  return visit('#lesson/2-place', {}).window.PRIMARY_LESSONS.find(item => item.id === '2-place');
}

test('The Hundred Crate keeps its path and challenges and represents all 1,000 numbers', () => {
  const { model, prereqs, connections, challenges } = crateLesson();
  assert.equal(model.type, 'hundred-crate');
  assert.deepEqual([model.start, model.other, ...model.steps], [243, 205, 1, 5, 10, 100]);
  assert.deepEqual([...prereqs], ['1-tens']);
  assert.deepEqual([...connections], ['2-regroup', '3-round']);
  assert.deepEqual(Array.from(challenges, q => q.options[q.answer]), ['406', '325']);
  for (let n = 0; n < 1000; n++) {
    const digits = Array.from(String(n).padStart(3, '0'), Number);
    const actual = model.parts(n);
    assert.deepEqual([...actual.digits], digits);
    assert.equal(actual.expanded, `${n} = ${digits[0] * 100} + ${digits[1] * 10} + ${digits[2]}`);
  }
});

test('all 8,000 signed crate steps respect limits and exchange only the units that cross a boundary', () => {
  const { model } = crateLesson();
  let accepted = 0;
  for (let n = 0; n < 1000; n++) for (const by of [-100, -10, -5, -1, 1, 5, 10, 100]) {
    const expected = n + by, result = model.move(n, by);
    if (expected < 0 || expected > 999) {
      assert.equal(result.accepted, false);
      assert.equal(result.value, n);
      assert.match(result.message, expected < 0 ? /below 0/ : /above 999/);
      continue;
    }
    accepted++;
    assert.equal(result.accepted, true);
    assert.equal(result.value, expected);
    let message = `${n} ${by > 0 ? '+' : '−'} ${Math.abs(by)} = ${expected}.`;
    const crosses = unit => Math.abs(by) < unit && Math.floor(n / unit) !== Math.floor(expected / unit);
    if (by > 0 && crosses(10)) message += ' Trade 10 ones for 1 ten.';
    if (by > 0 && crosses(100)) message += ' Trade 10 tens for 1 hundred.';
    if (by < 0 && crosses(100)) message += ' Open 1 hundred into 10 tens.';
    if (by < 0 && crosses(10)) message += ' Open 1 ten into 10 ones.';
    assert.equal(result.message, message);
  }
  assert.equal(accepted, 7768);
});

test('all 1,000,000 crate comparisons use the first unequal digit, including leading and internal zeros', () => {
  const { model } = crateLesson();
  const strings = Array.from({ length: 1000 }, (_, n) => String(n).padStart(3, '0'));
  const totals = [0, 0, 0, 0];
  for (let a = 0; a < 1000; a++) for (let b = 0; b < 1000; b++) {
    const left = strings[a], right = strings[b];
    let i = 0;
    while (i < 3 && left[i] === right[i]) i++;
    const place = ['hundreds', 'tens', 'ones', null][i];
    const sign = Math.sign(a - b), words = ['is less than', 'equals', 'is greater than'][sign + 1];
    const result = model.compare(a, b);
    assert.equal(result.symbol, ['<', '=', '>'][sign + 1]);
    assert.equal(result.place, place);
    assert.equal(result.sentence, `${a} ${words} ${b}.`);
    assert.equal(result.reason, i === 3 ? 'All the digits match.' :
      `Look at the ${place}. ${left[i]} ${words} ${right[i]}.`);
    totals[i]++;
  }
  assert.deepEqual(totals, [900000, 90000, 9000, 1000]);
});

test('Vote for a Snack starts with three fruit counts and keeps the path and questions', () => {
  const lessons = visit('#lesson/1-data', {}).window.PRIMARY_LESSONS;
  const charts = lessons.filter(item => item.model?.type === 'snack-votes');
  assert.deepEqual(Array.from(charts, item => item.id), ['1-data']);
  const [snack] = charts;
  assert.deepEqual([...snack.model.votes], [5, 3, 0]);
  assert.equal(snack.model.limit, 6);
  assert.equal(snack.model.caption, '1 sticker = 1 vote');
  assert.deepEqual([...snack.prereqs], ['k-sort', 'k-compare']);
  assert.deepEqual([...snack.connections], ['2-graphs']);
  assert.deepEqual(Array.from(snack.challenges, q => q.options[q.answer]), ['2', '9']);
});

test('Birdwatchers starts with two observations and keeps the ruler and both questions', () => {
  const lessons = visit('#lesson/2-graphs', {}).window.PRIMARY_LESSONS;
  const chart = lessons.find(lesson => lesson.id === '2-graphs');
  const ruler = lessons.find(lesson => lesson.id === '2-rulers');
  assert.deepEqual([chart.model.type, chart.model.a, chart.model.b], ['leaf-plot', 4, 6]);
  assert.deepEqual([...chart.prereqs], ['1-data', '2-rulers']);
  assert.deepEqual(Array.from(chart.challenges, q => q.options[q.answer]), ['6', 'Three leaves are 5 cm long']);
  assert.deepEqual([ruler.model.type, ruler.model.a, ruler.model.b], ['line', 2, 9]);
});

test('Scaled Map Key keeps the scale example and distinguishes books from nail counts', () => {
  const { window } = visit('#lesson/3-data', {});
  const lesson = window.PRIMARY_LESSONS.find(item => item.id === '3-data');
  assert.deepEqual([lesson.model.type, lesson.model.a, lesson.model.b], ['groups', 4, 5]);
  assert.deepEqual([...lesson.prereqs], ['2-graphs', '3-groups', '3-fractions']);
  assert.deepEqual([...lesson.connections], ['4-plots']);
  assert.match(lesson.approaches[2].text, /Multiply the number of stars.*count the Xs/);
  assert.deepEqual(Array.from(lesson.challenges, q => q.options[q.answer]), ['24', 'Three nails measure 2½ inches']);
});

test('Ribbon Line Plot matches Picture it and preserves the fraction lessons and challenge order', () => {
  const lessons = visit('#lesson/4-plots', {}).window.PRIMARY_LESSONS;
  const plot = lessons.find(item => item.id === '4-plots');
  assert.deepEqual(Array.from(lessons.filter(item => item.model?.type === 'ribbon-plot'), item => item.id), ['4-plots']);
  assert.deepEqual([...plot.model.eighths], [2, 4, 4, 6]);
  assert.deepEqual([...plot.prereqs], ['3-data', '4-fraction-sum']);
  assert.deepEqual([...plot.connections], ['5-plots']);
  assert.deepEqual(Array.from(plot.challenges, q => q.options[q.answer]), ['1½ m', '½ m']);
  for (const [id, type, a, b] of [
    ['2-graphs', 'leaf-plot', 4, 6], ['2-rulers', 'line', 2, 9], ['3-data', 'groups', 4, 5],
    ['4-fraction-whole', 'fraction', 3, 4], ['5-plots', 'fraction', 1, 2],
  ]) {
    const model = lessons.find(item => item.id === id).model;
    assert.deepEqual([model.type, model.a, model.b], [type, a, b]);
  }
});

test('ordinary lesson keyboard activation focuses retry feedback or the next challenge', () => {
  const lesson = visit('#lesson/k-count', {});
  const quest = lesson.window.PRIMARY_LESSONS.find(item => item.id === 'k-count');
  const first = quest.challenges[0];
  lesson.activate({ step: '2' });
  lesson.activate({ answer: String((first.answer + 1) % first.options.length) });
  assert.equal(lesson.focus, '.feedback.retry');
  assert.match(lesson.element('#lesson-result').textContent, /Try again/);
  lesson.activate({ answer: String(first.answer) });
  assert.equal(lesson.focus, '[data-act="advance"]');
  assert.match(lesson.element('#lesson-result').textContent, /That’s right/);
  lesson.activate({ answer: String(first.answer) });
  assert.equal(lesson.focus, '[data-act="advance"]');
  lesson.activate({ act: 'advance' });
  assert.equal(lesson.focus, '[data-quiz-question]');
});

test('a stale lesson view edits one panel and preserves the latest progress for all lessons', () => {
  const key = 'mathlands-player-v1';
  const tab = visit('#lesson/k-count', {
    sessions: { 'k-count': { step: 0, approach: 0 }, 'g12-derivative': { step: 1 } }
  });
  const latest = {
    complete: { 'k-count': 100, 'g12-derivative': 200 },
    sessions: {
      'k-count': { step: 2, approach: 2, index: 1, solved: true, finished: true, reward: 50 },
      'g12-derivative': { step: 2, finished: true, reward: 50 },
      'g12-integral': { step: 1, approach: 1 }
    },
    fractionSessions: { '3-fractions': { version: 1, phase: 'practice', practiceIndex: 1 } }
  };
  tab.storage.setItem(key, JSON.stringify(latest));
  tab.activate({ step: '1' });
  const saved = JSON.parse(tab.storage.getItem(key));
  assert.deepEqual(saved.sessions, { ...latest.sessions, 'k-count': { ...latest.sessions['k-count'], step: 1 } });
  assert.deepEqual(saved.complete, latest.complete);
  assert.deepEqual(saved.fractionSessions, latest.fractionSessions);
});

test('a stale ordinary quest completion preserves the recorded timestamp and reward', () => {
  const key = 'mathlands-player-v1';
  const solved = { step: 2, approach: 0, index: 1, solved: true };
  const tab = visit('#lesson/k-count', { sessions: { 'k-count': solved } });
  const completed = { ...solved, finished: true, reward: 50 };
  tab.storage.setItem(key, JSON.stringify({ complete: { 'k-count': 100 }, sessions: { 'k-count': completed } }));
  tab.activate({ act: 'advance' });
  const saved = JSON.parse(tab.storage.getItem(key));
  assert.equal(saved.complete['k-count'], 100);
  assert.deepEqual(saved.sessions['k-count'], completed);
});

test('the sample bench remains a Measure Mesa lesson when reached through its deep link', () => {
  const plot = visit('#lesson/5-plots', {});
  const html = plot.element('#main').innerHTML;
  assert.match(html, /href="#realm\/2\/lessons"/);
  assert.match(html, /<h1>The Sample Bench<\/h1>/);
  assert.match(html, /data-fraction-lesson/);
});
