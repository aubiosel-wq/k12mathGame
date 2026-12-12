const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });

const url = '/#lesson/4-plots';
const key = 'mathlands-player-v1';
const save = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
const xp = page => page.getByRole('group', { name: 'Experience earned' });
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
const labels = ['⅛', '¼', '⅜', '½', '⅝', '¾', '⅞', '1'];
const tick = (page, n) => page.getByRole('radio', { name: labels[n - 1] + ' m', exact: true });
const lab = page => page.getByRole('region', { name: 'Interactive mathematics model' });

// Decode what a learner sees, independently of the model's formatter and tally.
function eighths(text) {
  const match = /^(\d*)([⅛¼⅜½⅝¾⅞]?) m$/.exec(text);
  expect(match, text).toBeTruthy();
  expect(match[1] || match[2]).toBeTruthy();
  if (match[2]) expect(match[1]).not.toBe('0');
  return Number(match[1]) * 8 + (match[2] ? labels.indexOf(match[2]) + 1 : 0);
}

async function checkPlot(page, sample) {
  const view = await lab(page).evaluate(root => {
    const text = el => el.innerText.replace(/\s+/g, ' ').trim();
    const geometry = el => {
      const { x, y, width, height } = el.getBoundingClientRect();
      return { center: x + width / 2, y, width, height };
    };
    const ticks = [...root.querySelectorAll('input[type=radio]')];
    const plot = root.querySelector('[role=img]');
    const stacks = [...plot.children].map(stack => [...stack.children].map(el => ({
      mark: text(el), ...geometry(el), visible: el.checkVisibility({ visibilityProperty: true, opacityProperty: true }),
    })));
    const rows = [...root.querySelectorAll('tbody tr')].map(tr =>
      [...tr.cells].map(cell => cell.textContent.trim()));
    return {
      stacks, rows, total: Number(root.querySelector('tfoot td').textContent),
      centers: ticks.map(tick => geometry(tick).center),
      labels: ticks.map(tick => text(tick.parentElement)),
      selected: ticks.findIndex(tick => tick.checked),
      status: text(root.querySelector('[role=status]')),
      description: document.getElementById(plot.getAttribute('aria-describedby')).textContent,
      sum: text(root.querySelector('[data-sum]')),
      difference: text(root.querySelector('[data-difference]')),
      width: document.documentElement.scrollWidth,
    };
  });
  const counts = labels.map((_, i) => sample.filter(n => n === i + 1).length);
  expect(view.labels).toEqual(labels);
  expect(view.rows).toEqual(labels.map((label, i) => [label, String(counts[i])]));
  expect(view.total).toBe(sample.length);
  expect(view.stacks.map(stack => stack.length)).toEqual(counts);
  expect(view.width).toBeLessThanOrEqual(390);
  const scraps = count => count + (count === 1 ? ' scrap' : ' scraps');
  const frequency = i => scraps(counts[i]) + ' at ' + labels[i] + ' m.';
  const total = scraps(sample.length) + ' in all.';
  expect(view.status).toContain(frequency(view.selected));
  expect(view.status).toContain(total);
  expect(view.description).toContain(total);
  const spacing = (view.centers[7] - view.centers[0]) / 7;
  expect(spacing).toBeGreaterThan(30);
  for (const [i, stack] of view.stacks.entries()) {
    expect(Math.abs(view.centers[0] + i * spacing - view.centers[i])).toBeLessThan(1);
    if (stack.length) expect(view.description).toContain(frequency(i));
    for (const [j, mark] of stack.entries()) {
      expect(mark.mark).toBe('X');
      expect(mark.visible && mark.width > 0 && mark.height > 0).toBe(true);
      expect(Math.abs(mark.center - view.centers[i])).toBeLessThan(1);
      if (j) expect(stack[j - 1].y - mark.y).toBeGreaterThanOrEqual(14);
    }
  }
  const sum = view.sum.split(' = ').pop();
  expect(eighths(sum)).toBe(sample.reduce((a, b) => a + b, 0));
  expect(view.description).toContain('Total ribbon length is ' + sum + '.');
  if (sample.length < 2) {
    expect(view.difference).toBe(sample.length ? 'Add one more scrap to compare.' : 'Add two scraps to compare.');
  } else {
    const sorted = [...sample].sort((a, b) => a - b);
    expect(view.sum.split(' = ')[0].split(' + ').map(eighths)).toEqual(sample);
    const [operands, answer] = view.difference.split(' = ');
    expect(operands.split(' − ').map(eighths)).toEqual([sorted.at(-1), sorted[0]]);
    expect(eighths(answer)).toBe(sorted.at(-1) - sorted[0]);
    expect(view.description).toContain('Longest minus shortest is ' + answer + '.');
  }
  return view;
}

async function tabTo(page, control, reverse = false) {
  for (let i = 0; i < 42 && !await control.evaluate(el => el === document.activeElement); i++) {
    await page.keyboard.press(reverse ? 'Shift+Tab' : 'Tab');
  }
  await expect(control).toBeFocused();
  expect(await control.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none')).toBe(true);
}

for (const input of ['keyboard', 'touch']) {
  test('record, compare and undo ribbon scraps at 390 px by ' + input, async ({ page }) => {
    const touch = input === 'touch';
    const sample = [2, 4, 4, 6];
    const check = () => checkPlot(page, sample);
    const status = lab(page).getByRole('status');
    async function activate(control) {
      if (touch) return control.tap();
      await tabTo(page, control);
      await page.keyboard.press('Enter');
    }
    async function select(n, reverse = true) {
      if (touch) await tick(page, n).tap();
      else {
        const current = page.getByRole('radio', { checked: true });
        const start = Number(await current.inputValue());
        await tabTo(page, current, reverse);
        for (let i = 0; i < Math.abs(n - start); i++) await page.keyboard.press(n < start ? 'ArrowLeft' : 'ArrowRight');
        await tabTo(page, tick(page, n));
      }
      await expect(tick(page, n)).toBeChecked();
      return check();
    }
    async function record(n) {
      await expect(tick(page, n)).toBeChecked();
      await activate(button(page, 'Record scrap'));
      sample.push(n);
      await expect(status).toContainText('Recorded ' + labels[n - 1] + ' m.');
      return check();
    }
    async function clear() {
      await activate(button(page, 'Clear'));
      sample.length = 0;
      await expect(status).toContainText('Plot cleared.');
      await check();
    }
    async function undo() {
      await activate(button(page, 'Undo'));
      const last = sample.pop();
      await expect(status).toContainText(last ? 'Removed ' + labels[last - 1] + ' m.' : 'Nothing to undo.');
      await check();
    }
    await page.goto(url);
    await activate(button(page, 'Picture it'));
    await expect(page.locator('.explanation')).toContainText('one X above ¼, two above ½, and one above ¾');
    await activate(button(page, 'Explore'));
    const before = await save(page);
    const plot = lab(page).getByRole('img', { name: 'Ribbon length line plot' });
    const axis = lab(page).getByRole('radiogroup', { name: 'Ribbon length (m)' });
    await expect(axis.getByRole('radio')).toHaveCount(8);
    await expect(lab(page).getByRole('slider')).toHaveCount(0);
    await expect(status).toHaveAttribute('aria-live', 'polite');
    await expect(tick(page, 4)).toBeChecked();
    await expect(tick(page, 6)).toHaveAccessibleDescription('Three quarters of a meter');
    await expect(lab(page)).toContainText('Each step is ⅛ m');
    await expect(lab(page)).toContainText('Each X stands for one scrap.');
    const initial = await check();
    await expect(plot).toHaveAccessibleDescription(initial.description);
    expect(initial.sum).toBe('¼ m + ½ m + ½ m + ¾ m = 2 m');
    expect(initial.difference).toBe('¾ m − ¼ m = ½ m');
    expect(initial.description).toContain('½ m is the most frequent length.');
    expect((await select(6, false)).sum).toBe(initial.sum);
    const tie = await record(6);
    expect(tie.sum).toMatch(/= 2¾ m$/);
    expect(tie.difference).toBe(initial.difference);
    await expect(plot).toHaveAccessibleDescription(/½ m and ¾ m tie for most frequent/);
    await select(1);
    await undo();
    await expect(tick(page, 6)).toBeChecked();
    expect((await check()).description).toBe(initial.description);
    await clear();
    await undo();
    await select(6);
    await record(6);
    const equal = await record(6);
    expect(equal.sum).toBe('¾ m + ¾ m = 1½ m');
    expect(equal.difference).toBe('¾ m − ¾ m = 0 m');
    for (const pair of [[3, 7], [7, 3], [1, 8]]) {
      await clear();
      for (const n of pair) {
        await select(n);
        await record(n);
      }
      if (pair.includes(3)) {
        const pairView = await check();
        expect(pairView.difference).toBe('⅞ m − ⅜ m = ½ m');
        expect(pairView.sum).toMatch(/= 1¼ m$/);
      }
    }
    await clear();
    for (let i = 0; i < 8; i++) await record(8);
    await activate(button(page, 'Record scrap'));
    await expect(status).toContainText('Only 8 fit. Undo one first.');
    await check();
    await select(1);
    await undo();
    await select(1);
    await record(1);
    await activate(button(page, 'Reset'));
    sample.splice(0, sample.length, 2, 4, 4, 6);
    await expect(tick(page, 4)).toBeChecked();
    await expect(status).toContainText('Example restored.');
    await activate(lab(page).getByText('Counts by length', { exact: true }));
    await expect(lab(page).getByRole('table', { name: 'Ribbon counts by length' })).toBeVisible();
    expect((await check()).description).toBe(initial.description);
    expect(await lab(page).evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    expect(await save(page)).toEqual(before);
    expect(before.complete).toEqual({});
    await expect(xp(page)).toHaveText('0 XP');
  });
}

test('all 64 ordered pairs agree with the Xs, text counts and exact eighths', async ({ page }) => {
  await page.goto(url);
  await button(page, 'Explore').click();
  for (let a = 1; a <= 8; a++) {
    for (let b = 1; b <= 8; b++) {
      await button(page, 'Clear').click();
      for (const n of [a, b]) {
        await tick(page, n).click();
        await button(page, 'Record scrap').click();
      }
      const pair = await checkPlot(page, [a, b]);
      expect(eighths(pair.sum.split(' = ')[1])).toBe(a + b);
      expect(eighths(pair.difference.split(' = ')[1])).toBe(Math.abs(a - b));
    }
  }
});

test('saved second Ribbon question survives Explore, feedback, completion and replay', async ({ page }) => {
  const session = { step: 2, approach: 1, index: 1, solved: false };
  await page.addInitScript(({ key, session }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ sessions: { '4-plots': session } }));
  }, { key, session });
  await page.goto(url);
  const question = page.locator('[data-quiz-question]');
  await expect(question).toContainText('How much longer is the longest?');
  await button(page, 'Explore').click();
  await button(page, 'Clear').click();
  for (const n of [3, 7]) {
    await tick(page, n).click();
    await button(page, 'Record scrap').click();
  }
  await checkPlot(page, [3, 7]);
  await button(page, 'Start challenge').click();
  await page.reload();
  await expect(question).toContainText('How much longer is the longest?');
  expect((await save(page)).sessions['4-plots']).toEqual(session);
  await button(page, /⅜ m$/).click();
  await expect(page.locator('.feedback.retry')).toBeFocused();
  await expect(page.locator('.feedback.retry')).toContainText('Try again');
  await expect(xp(page)).toHaveText('0 XP');
  async function finish() {
    await button(page, /D\s*½ m$/).click();
    await button(page, 'Complete quest').click();
    await expect(page).toHaveURL(/#victory\/4-plots$/);
    await expect(xp(page)).toHaveText('50 XP');
  }
  await finish();
  const completion = (await save(page)).complete;
  expect(completion['4-plots']).toBeTruthy();
  await page.reload();
  await expect(xp(page)).toHaveText('50 XP');
  await page.goto('/#journal');
  await page.getByRole('searchbox', { name: 'Search quests' }).fill('The Ribbon Line Plot');
  await button(page, /The Ribbon Line Plot.*Completed/).click();
  await button(page, 'Challenge').click();
  await expect(question).toContainText('combined length');
  await button(page, /1½ m$/).click();
  await button(page, 'Next challenge').click();
  await finish();
  await expect(page.getByText('Practice complete', { exact: true })).toBeVisible();
  expect((await save(page)).complete).toEqual(completion);
});

test('the Grade 3 scale and the ordinary Grade 4 fraction disk retain their models', async ({ page }) => {
  await page.goto('/#lesson/3-data');
  await button(page, 'Explore').click();
  await expect(lab(page)).toContainText('4 groups of 5 = 20');
  await lab(page).getByRole('slider', { name: 'Groups' }).press('ArrowRight');
  await expect(lab(page)).toContainText('5 groups of 5 = 25');
  await page.goto('/#lesson/4-fraction-whole');
  await button(page, 'Explore').click();
  await expect(lab(page).getByRole('slider', { name: 'Parts per whole' })).toHaveValue('4');
  await expect(lab(page).getByRole('img', { name: '3/4' })).toBeVisible();
  await lab(page).getByRole('slider', { name: 'Shaded parts' }).press('ArrowRight');
  await expect(lab(page).getByRole('img', { name: '4/4' })).toBeVisible();
  await expect(button(page, 'Record scrap')).toHaveCount(0);
});
