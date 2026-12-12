const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });

const url = '/#lesson/k-sort';
const key = 'mathlands-player-v1';
const saved = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
const xp = page => page.getByRole('group', { name: 'Experience earned' });
const button = (scope, name) => scope.getByRole('button', { name, exact: typeof name === 'string' });
const items = ['Red circle', 'Red square', 'Blue circle 1', 'Blue square 1', 'Blue circle 2', 'Blue square 2'];
const baskets = { Color: ['Red', 'Blue'], Shape: ['Circle', 'Square'] };
const fits = (name, basket) => name.toLowerCase().includes(basket.toLowerCase());

async function activate(page, target, input) {
  if (input === 'touch') return target.tap();
  if (input === 'pointer') return target.click();
  const reverse = await target.evaluate(el =>
    !!(document.activeElement.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING));
  for (let i = 0; i < 40 && !await target.evaluate(el => el === document.activeElement); i++) {
    await page.keyboard.press(reverse ? 'Shift+Tab' : 'Tab');
  }
  await expect(target).toBeFocused();
  expect(await target.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none')).toBe(true);
  await page.keyboard.press('Enter');
}

async function explore(page, input) {
  await activate(page, button(page, 'Explore'), input);
  const lab = page.getByRole('region', { name: 'Interactive mathematics model' });
  const status = lab.getByRole('status');
  await expect(lab.getByRole('slider')).toHaveCount(0);
  await expect(status).toHaveAttribute('aria-live', 'polite');
  await expect(status).toContainText('Pick a button. Then pick its basket.');
  const before = await saved(page);
  // Keep the original DOM marks so a copy, swapped identity or lost piece fails the check.
  const marks = await lab.evaluateHandle(el => new Map([...el.querySelectorAll('.mlm-sort-tray button')]
    .map(tile => [tile.querySelector('svg'), tile.getAttribute('aria-label')])));
  let rule = 'Color', selected = null;
  const placed = [];

  async function check() {
    const left = items.filter(name => !placed.includes(name));
    const counts = baskets[rule].map(b => placed.filter(name => fits(name, b)));
    const state = await lab.evaluate((el, marks) => {
      const pieces = node => [...node.querySelectorAll('svg')].map(svg => svg.getBoundingClientRect().width > 0 && marks.get(svg));
      const tray = el.querySelector('.mlm-sort-tray');
      const buttons = [...el.querySelectorAll('.mlm-sort-baskets button')];
      return {
        rule: el.querySelector('[data-rule][aria-pressed=true]').textContent,
        selected: tray.querySelector('[aria-pressed=true]')?.getAttribute('aria-label') ?? null,
        left: el.querySelector('.mlm-sort-tools strong').innerText,
        tiles: pieces(tray).sort(),
        baskets: buttons.map(b => ({
          label: b.getAttribute('aria-label'), description: b.getAttribute('aria-description'),
          count: Number(b.querySelector('strong').innerText), marks: pieces(b)
        })),
        undo: !el.querySelector('.mlm-sort-tools button').disabled,
        readable: [...el.querySelectorAll('strong')].every(n => n.offsetWidth && parseFloat(getComputedStyle(n).fontSize) >= 16),
        targets: [...el.querySelectorAll('button:not([hidden])')].every(b => b.offsetHeight >= 44 && b.offsetWidth >= 44),
        width: document.documentElement.scrollWidth,
        animations: el.getAnimations({ subtree: true }).length,
        message: el.querySelector('[role=status] span').innerText
      };
    }, marks);
    expect(state).toMatchObject({
      rule, selected, left: left.length + ' left', tiles: left.sort(), undo: !!placed.length,
      readable: true, targets: true, width: 390, animations: 0,
      baskets: counts.map((names, i) => ({
        label: baskets[rule][i] + ' basket, ' + names.length + (names.length === 1 ? ' button' : ' buttons'),
        description: names.join(', ') || 'Empty', count: names.length, marks: names
      }))
    });
    expect(state.baskets[0].count + state.baskets[1].count + state.tiles.length).toBe(6);
    if (left.length) expect(state.message).not.toMatch(/more than|equal/);
    else expect(state.message).toBe(rule === 'Color' ? 'Blue has 2 more than red!' : '3 circles and 3 squares. The groups are equal!');
    expect(await saved(page)).toEqual(before);
    await expect(xp(page)).toHaveText('0 XP');
  }

  async function act(name) {
    const basket = baskets[rule].includes(name);
    await activate(page, button(lab, basket ? new RegExp('^' + name + ' basket,') : name), input);
    if (items.includes(name)) {
      selected = name;
      await expect(status).toContainText(name + '. Pick its ' + rule.toLowerCase() + ' basket.');
    } else if (basket && selected) {
      if (fits(selected, name)) {
        placed.push(selected);
        selected = null;
        if (placed.length < 6) await expect(status).toContainText(/fits!|Both are red/);
      } else {
        const correct = baskets[rule].find(b => fits(selected, b));
        await expect(status).toContainText('Sort by ' + rule.toLowerCase() + '. Try the ' + correct.toLowerCase() + ' basket.');
      }
    } else if (name === 'Undo') {
      await expect(status).toContainText(placed.pop() + ' is back.');
      selected = null;
    } else if (name === 'Reset' || (baskets[name] && name !== rule)) {
      if (name !== 'Reset') rule = name;
      placed.length = 0;
      selected = null;
      await expect(status).toContainText(rule === 'Color' ? 'Match red or blue.' : 'Match circles or squares.');
    }
    await check();
  }

  async function sort(order, tryWrong = false) {
    for (const name of order) {
      const correct = baskets[rule].find(b => fits(name, b));
      await act(name);
      if (tryWrong) await act(baskets[rule].find(b => b !== correct));
      await act(correct);
      if (placed.length === 2 && name === 'Red square') {
        await expect(status).toContainText(rule === 'Color' ? 'can go together' : 'different baskets');
      }
      if (tryWrong) await act(correct); // Repeating the basket action cannot add a second copy.
    }
  }

  await check();
  return { act, sort };
}

for (const input of ['keyboard', 'touch']) {
  test('Sorting Baskets accepts retries on every button under both rules by ' + input, async ({ page }) => {
    await page.goto(url);
    const { act, sort } = await explore(page, input);
    await sort(items, true);
    await act('Undo');
    await sort(items.slice(-1));
    await act('Shape');
    await sort(items, true);
    await act('Undo');
    await act('Reset');
    expect((await saved(page)).complete).toEqual({});
  });
}

test('undo skips a rejected placement, and a mid-sort rule change restores the same six buttons', async ({ page }) => {
  await page.goto(url);
  const { act, sort } = await explore(page, 'pointer');
  for (const rule of ['Color', 'Shape']) {
    await sort(items.slice(0, 2));
    await act('Blue square 1');
    await act(baskets[rule][0]);
    await act('Undo');
    await act('Reset');
    await sort([...items].reverse());
    await act('Undo');
    await act(rule === 'Color' ? 'Shape' : 'Color');
  }
});

test('the saved sock question survives sorting, retry, completion, reload and replay', async ({ page }) => {
  const session = { step: 2, approach: 1, index: 1, solved: false };
  await page.addInitScript(({ key, session }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ sessions: { 'k-sort': session } }));
  }, { key, session });
  await page.goto(url);
  const question = page.locator('[data-quiz-question]');
  await expect(question).toContainText('two striped socks and four plain socks');
  const { act, sort } = await explore(page, 'pointer');
  await sort(items);
  await act('Shape');
  await sort(items);
  await button(page, 'Start challenge').click();
  await page.reload();
  await expect(question).toContainText('two striped socks and four plain socks');
  expect((await saved(page)).sessions['k-sort']).toEqual(session);
  await button(page, /They are equal/).click();
  await expect(page.locator('.feedback.retry')).toBeFocused();
  await expect(page.locator('.feedback.retry')).toContainText('Try again');
  await expect(xp(page)).toHaveText('0 XP');
  async function finish() {
    await button(page, /Plain$/).click();
    await button(page, 'Complete quest').click();
    await expect(page).toHaveURL(/#victory\/k-sort$/);
    await expect(xp(page)).toHaveText('50 XP');
  }
  await finish();
  const completion = (await saved(page)).complete;
  expect(completion['k-sort']).toBeTruthy();
  await page.reload();
  await expect(xp(page)).toHaveText('50 XP');
  await page.goto('/#journal');
  await page.getByRole('searchbox', { name: 'Search quests' }).fill('The Sorting Baskets');
  await button(page, /The Sorting Baskets.*Completed/).click();
  await button(page, 'Challenge').click();
  await expect(question).toContainText('Your rule is color');
  await button(page, /Red square and red circle/).click();
  await button(page, 'Next challenge').click();
  await finish();
  await expect(page.getByText('Practice complete', { exact: true })).toBeVisible();
  expect((await saved(page)).complete).toEqual(completion);
});
