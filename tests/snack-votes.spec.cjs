const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });

const url = '/#lesson/1-data';
const key = 'mathlands-player-v1';
const saved = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
const xp = page => page.getByRole('group', { name: 'Experience earned' });
const lab = page => page.getByRole('region', { name: 'Interactive mathematics model' });
const button = (scope, name) => scope.getByRole('button', { name, exact: typeof name === 'string' });
const fruit = ['Apples', 'Pears', 'Plums'];
const edit = (i, by) => (by > 0 ? 'Add' : 'Remove') + ' one ' + ['apple', 'pear', 'plum'][i] + ' vote';
const pairs = ['Apples and pears', 'Apples and plums', 'Pears and plums'];
const votes = n => n + (n === 1 ? ' vote' : ' votes');
const matches = n => n + (n === 1 ? ' match' : ' matches');

// Read the visible fruit, geometry, labels and result, without consulting lesson data.
function readChart(root) {
  const text = selector => root.querySelector(selector).innerText;
  const rows = [...root.querySelectorAll('.mlm-vote-row')].map(row => {
    const strip = row.querySelector('[role=img]');
    const slots = [...strip.children];
    const centers = slots.map(slot => {
      const { x, width } = slot.getBoundingClientRect();
      return x + width / 2;
    });
    const icons = [...strip.querySelectorAll('svg')];
    const aligned = icons.every((svg, j) => {
      const { x, width, height } = svg.getBoundingClientRect();
      return width >= 23 && height >= 23 && Math.abs(x + width / 2 - centers[j]) < 1;
    });
    return {
      fruit: row.querySelector('strong').firstChild.textContent,
      count: Number(row.querySelector('strong b').innerText), stickers: icons.length,
      description: strip.getAttribute('aria-label'), marks: slots.map(slot => slot.innerText).join(''),
      aligned, centers
    };
  });
  return {
    rows, key: text('.mlm-vote-tools b'), pair: text('[aria-pressed=true]'),
    marks: [...root.querySelectorAll('.mlm-vote-marks b')].map(b => b.innerText),
    comparison: text('.mlm-vote-comparison'), total: text('.mlm-vote-total'), lead: text('.mlm-vote-lead'),
    message: text('.mlm-vote-message'), width: document.documentElement.scrollWidth,
    motion: root.getAnimations({ subtree: true }).length
  };
}

function check(chart, counts, pair) {
  const [first, second] = [[0, 1], [0, 2], [1, 2]][pair];
  // Tally one ballot at a time and cancel pairs. Keep the third row in the overall ranking.
  const ballots = counts.flatMap((n, i) => Array(n).fill(i));
  const outstanding = [first, second].map(i => ballots.filter(vote => vote === i));
  let common = 0;
  while (outstanding[0].length && outstanding[1].length) {
    outstanding.forEach(group => group.pop());
    common++;
  }
  const extra = outstanding.flat();
  const more = extra[0], fewer = more === first ? second : first;
  const leaders = fruit.filter((_, i) => counts.every(n => n <= counts[i]));
  const leaderText = !ballots.length ? 'No votes yet.' : leaders.length === 1 ? leaders[0] + ' lead!' :
    leaders.length === 3 ? 'All three fruits tie!' : leaders[0] + ' and ' + leaders[1].toLowerCase() + ' tie for the lead.';
  const comparison = !extra.length ? pairs[pair] + ' have equal votes.' :
    fruit[more] + ' have ' + extra.length + (extra.length === 1 ? ' more vote' : ' more votes') + ' than ' + fruit[fewer].toLowerCase() + '.';
  const centers = chart.rows[0].centers;
  expect(centers.length === 6 && centers.slice(1).every((x, j) => x - centers[j] >= 24 &&
    Math.abs(x - centers[j] - (centers[1] - centers[0])) < .1)).toBe(true);
  expect(chart).toMatchObject({
    key: '1 sticker = 1 vote', pair: pairs[pair], width: 390, motion: 0,
    total: counts.join(' + ') + ' = ' + votes(ballots.length) + ' in all.', lead: leaderText, comparison,
    marks: ['✓ ' + matches(common), '+ ' + extra.length + ' extra'],
    rows: counts.map((n, i) => {
      const compared = i === first || i === second;
      return {
        fruit: fruit[i], count: n, stickers: n, aligned: true, centers,
        description: fruit[i] + ', ' + votes(n) + '.' + (compared ? ' ' + matches(common) + ', ' + (n - common) + ' extra.' : ''),
        marks: compared ? '✓'.repeat(common) + '+'.repeat(n - common) : ''
      };
    })
  });
}

async function activate(page, control, input) {
  if (input === 'touch') return control.tap();
  const backwards = await control.evaluate(el =>
    !!(document.activeElement.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING));
  for (let i = 0; i < 40 && !await control.evaluate(el => el === document.activeElement); i++) {
    await page.keyboard.press(backwards ? 'Shift+Tab' : 'Tab');
  }
  await expect(control).toBeFocused();
  expect(await control.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none')).toBe(true);
  await page.keyboard.press('Enter');
  await expect(control).toBeFocused();
}

for (const input of ['keyboard', 'touch']) {
  test('both snack votes, every pair, ties and bounds by ' + input, async ({ page }) => {
    await page.goto(url);
    await activate(page, button(page, 'Explore'), input);
    const model = lab(page);
    const before = await saved(page);
    const result = model.getByRole('status');
    await expect(result).toHaveAttribute('aria-live', 'polite');
    await expect(model.getByRole('slider')).toHaveCount(0);
    expect(await model.ariaSnapshot()).not.toMatch(/Five votes is two more|First mark|Second mark|apart/);
    const controls = await model.getByRole('button').evaluateAll(nodes =>
      nodes.every(n => n.offsetWidth >= 44 && n.offsetHeight >= 44));
    expect(controls).toBe(true);
    let counts = [5, 3, 0], pair = 0;
    async function inspect(message) {
      const chart = await model.evaluate(readChart);
      check(chart, counts, pair);
      expect(chart.message).toBe(message);
      await expect(result).toContainText(message);
      expect(await saved(page)).toEqual(before);
      await expect(xp(page)).toHaveText('0 XP');
    }
    const press = name => activate(page, button(model, name), input);
    async function change(i, by) {
      await press(edit(i, by));
      if (counts[i] + by > 6) return inspect(fruit[i] + ' already have 6 votes.');
      if (counts[i] + by < 0) return inspect('No ' + ['apple', 'pear', 'plum'][i] + ' votes to take away.');
      counts[i] += by;
      await inspect(fruit[i] + ' now have ' + votes(counts[i]) + '.');
    }
    await inspect('Use + or − to change a row.');
    for (let i = 0; i < 4; i++) await change(1, 1); // 9, 10, 11 votes, then the upper bound.
    await change(2, -1);
    await press('Reset');
    counts = [5, 3, 0];
    await inspect('The starting votes are back.');
    await change(0, -1);
    await change(2, 1);
    await change(2, 1);
    for (pair of [0, 1, 2]) {
      await press(pairs[pair]);
      await inspect('Match the stickers in each column.');
    }
    await press('Clear');
    counts.fill(0);
    await inspect('All votes cleared.');
    for (let i = 0; i < 3; i++) await change(i, -1);
    for (let i = 0; i < 3; i++) await change(i, 1); // One vote, two-way tie, three-way tie.
    for (let i = 0; i < 3; i++) {
      for (let n = 0; n < 6; n++) await change(i, 1);
    }
    await press('Reset');
    counts = [5, 3, 0];
    pair = 0;
    await inspect('The starting votes are back.');
    expect(before.complete).toEqual({});
  });
}

test('all 343 fruit triples agree with an independent tally for all three pairs', async ({ page }) => {
  await page.goto(url);
  await button(page, 'Explore').click();
  const model = lab(page);
  const before = await saved(page);
  let previous = [5, 3, 0], comparisons = 0;
  for (let a = 0; a <= 6; a++) for (let b = 0; b <= 6; b++) for (let c = 0; c <= 6; c++) {
    const counts = [a, b, c];
    const actions = counts.flatMap((n, i) => Array(Math.abs(n - previous[i])).fill(edit(i, n - previous[i])));
    await model.evaluate((root, actions) => {
      const controls = [...root.querySelectorAll('button')];
      for (const label of actions) controls.find(b => b.getAttribute('aria-label') === label).click();
    }, actions);
    for (const [i, label] of pairs.entries()) {
      await button(model, label).evaluate(b => b.click());
      check(await model.evaluate(readChart), counts, i);
      comparisons++;
    }
    previous = counts;
  }
  expect(comparisons).toBe(1029);
  expect(await saved(page)).toEqual(before);
  await expect(xp(page)).toHaveText('0 XP');
});

test('saved vote total survives exploration, a wrong answer, reload and replay', async ({ page }) => {
  const session = { step: 2, approach: 1, index: 1, solved: false };
  await page.addInitScript(({ key, session }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ sessions: { '1-data': session } }));
  }, { key, session });
  await page.goto(url);
  const question = page.locator('[data-quiz-question]');
  await expect(question).toContainText('Two friends pick plums');
  await button(page, 'Explore').click();
  for (const name of [edit(0, -1), edit(2, 1), edit(2, 1), pairs[1]]) await button(lab(page), name).click();
  check(await lab(page).evaluate(readChart), [4, 3, 2], 1);
  await button(page, 'Start challenge').click();
  await page.reload();
  await expect(question).toContainText('Two friends pick plums');
  expect((await saved(page)).sessions['1-data']).toEqual(session);
  await button(page, /8$/).click();
  await expect(page.locator('.feedback.retry')).toBeFocused();
  await expect(page.locator('.feedback.retry')).toContainText('Try again');
  await expect(xp(page)).toHaveText('0 XP');
  async function finish() {
    await button(page, /9$/).click();
    await button(page, 'Complete quest').click();
    await expect(page).toHaveURL(/#victory\/1-data$/);
    await expect(xp(page)).toHaveText('50 XP');
  }
  await finish();
  const completion = (await saved(page)).complete;
  expect(completion['1-data']).toBeTruthy();
  await page.reload();
  await expect(xp(page)).toHaveText('50 XP');
  await page.goto('/#journal');
  await page.getByRole('searchbox', { name: 'Search quests' }).fill('Vote for a Snack');
  await button(page, /Vote for a Snack.*Completed/).click();
  await button(page, 'Challenge').click();
  await expect(question).toContainText('How many more pick apples?');
  await button(page, /2$/).click();
  await button(page, 'Next challenge').click();
  await finish();
  await expect(page.getByText('Practice complete', { exact: true })).toBeVisible();
  expect((await saved(page)).complete).toEqual(completion);
});
