const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const lesson = '/#lesson/g12-integral';
const storageKey = 'mathlands-reservoir-v1';
const curvedKey = 'mathlands-reservoir-curved-v1';
const accumulationKey = 'mathlands-reservoir-accumulation-v1';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const results = page => page.getByRole('status', { name: 'Accumulated change results' });
const feedback = page => page.getByRole('status', { name: 'Answer feedback' });
const evidence = page => page.getByText('Independently demonstrated', { exact: true });
const xp = page => page.locator('.head-stat.xp');
const answerOptions = page => page.getByRole('group', { name: 'Minimum and return to the starting amount' });
const graphView = page => page.getByRole('group', { name: 'Graph view' });

async function tabTo(page, target, key = 'Tab') {
  for (let i = 0; i < 16 && !(await target.evaluate(el => el === document.activeElement)); i++) {
    await page.keyboard.press(key);
  }
  await expect(target).toBeFocused();
}

async function keyboardAnswer(page, downArrows) {
  await tabTo(page, answerOptions(page).getByRole('radio').first());
  for (let i = 0; i < downArrows; i++) await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Tab');
  await expect(button(page, 'Check answer')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toBeFocused();
}

test('keyboard learners can read the minimum and recovery and earn independent credit at 390 × 844', async ({ page }) => {
  await page.goto(lesson);
  await tabTo(page, button(page, 'Explore'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Reservoir flow experiment' })).toBeFocused();
  await tabTo(page, page.getByRole('radio', { name: /^Inflow only/ }));
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: /^Signed flow/ })).toBeChecked();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: /^Curved signed flow/ })).toBeChecked();
  await tabTo(page, graphView(page).getByRole('radio', { name: 'Signed rate' }));
  await page.keyboard.press('ArrowRight');
  const accumulation = graphView(page).getByRole('radio', { name: 'Accumulated change' });
  await expect(accumulation).toBeFocused();
  await expect(accumulation).toBeChecked();
  expect(await accumulation.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none')).toBe(true);

  const lower = page.getByRole('slider', { name: 'Endpoint a (minutes)' });
  const upper = page.getByRole('slider', { name: 'Endpoint b (minutes)' });
  const graph = page.getByRole('img', { name: /Accumulated change graph in liters/ });
  await tabTo(page, upper, 'Shift+Tab');
  for (const b of [2.75, 2.5, 2.25, 2]) {
    await page.keyboard.press('ArrowLeft');
    await expect(graph).toHaveAccessibleName(`Accumulated change graph in liters, from minute 0 to minute ${b}`);
  }
  await expect(graph).toHaveAccessibleDescription(/Change at minute 2.*0.666667 L.*Minimum at minute 1.*-0.666667 L.*between minutes 1.5 and 1.75/);
  await expect(graph.getByText('Cₐ(t) in L')).toBeVisible();
  await expect(graph.getByText('t in min')).toBeVisible();
  await expect(graph.locator('.rv-return-band')).toHaveCount(1);
  await expect(graph.locator('.rv-accumulation-curve')).toHaveAttribute('d', /^M .+ C/);
  await expect(results(page)).toContainText('the accumulated change is momentarily flat at its minimum', { ignoreCase: true });
  await expect(results(page)).toContainText('rounded to six decimal places');

  const summary = page.getByText('Quarter-minute readings', { exact: true });
  await tabTo(page, summary);
  expect(await summary.evaluate(el => getComputedStyle(el).outlineStyle !== 'none')).toBe(true);
  await page.keyboard.press('Enter');
  const table = page.getByRole('table', { name: 'Volume change since endpoint a' });
  const reading = time => table.getByRole('row').filter({ has: page.getByRole('rowheader', { name: String(time), exact: true }) }).getByRole('cell');
  await expect(table).toBeVisible();
  for (const [time, volume] of [[0, '0 L'], [1, '≈ -0.666667 L'], [1.5, '-0.375 L'], [1.75, '≈ 0.036458 L'], [2, '≈ 0.666667 L']]) {
    await expect(reading(time)).toHaveText(volume);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await tabTo(page, lower, 'Shift+Tab');
  for (const a of [0.25, 0.5]) {
    await page.keyboard.press('ArrowRight');
    await expect(graph).toHaveAccessibleName(`Accumulated change graph in liters, from minute ${a} to minute 2`);
  }
  for (const [time, volume] of [[0.5, '0 L'], [1, '≈ -0.208333 L'], [1.25, '-0.140625 L'], [1.5, '≈ 0.083333 L']]) {
    await expect(reading(time)).toHaveText(volume);
  }
  await expect(results(page)).toContainText('between minutes 1.25 and 1.5');
  await page.keyboard.press('Tab');
  await expect(upper).toBeFocused();
  for (const b of [1.75, 1.5, 1.25]) {
    await page.keyboard.press('ArrowLeft');
    await expect(graph).toHaveAccessibleName(`Accumulated change graph in liters, from minute 0.5 to minute ${b}`);
  }
  await expect(results(page)).toContainText('below its starting amount through minute 1.25');
  await expect(results(page).locator('[data-rv-change]')).toHaveText('-0.140625 L');
  await page.keyboard.press('ArrowRight');
  await expect(results(page)).toContainText('between minutes 1.25 and 1.5');
  await expect(results(page).locator('[data-rv-change]')).toHaveText('≈ 0.083333 L');
  for (const b of [1.75, 2]) {
    await page.keyboard.press('ArrowRight');
    await expect(graph).toHaveAccessibleName(`Accumulated change graph in liters, from minute 0.5 to minute ${b}`);
  }
  await page.keyboard.press('Shift+Tab');
  await expect(lower).toBeFocused();
  for (const a of [0.75, 1]) {
    await page.keyboard.press('ArrowRight');
    await expect(graph).toHaveAccessibleName(`Accumulated change graph in liters, from minute ${a} to minute 2`);
  }
  await expect(results(page)).toContainText('increases from the start. There is no later return');
  await expect(results(page).locator('[data-rv-change]')).toHaveText('≈ 1.333333 L');
  await page.keyboard.press('End');
  await expect(lower).toHaveValue('2');
  await expect(results(page).locator('[data-rv-change]')).toHaveText('0 L');
  await expect(results(page).locator('[data-rv-minimum]')).toHaveText('0 L');
  await expect(graph.locator('.rv-accumulation-curve')).toHaveCount(0);
  await expect(table.getByRole('row')).toHaveCount(2);

  await tabTo(page, button(page, 'Start challenge'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeFocused();
  await keyboardAnswer(page, 1);
  await expect(feedback(page)).toContainText('crosses 0 L between minutes 1.5 and 1.75');
  await expect(xp(page)).toHaveText('0 XP');
  await tabTo(page, button(page, 'Start transfer'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Transfer problem 1' })).toBeFocused();
  await expect(page.getByText(/starting amount is measured at minute 0.5/)).toBeVisible();
  await keyboardAnswer(page, 2);
  await expect(feedback(page)).toContainText('crosses 0 L between minutes 1.25 and 1.5');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.reload();
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
});

test('touch readings, assisted attempts, and both previous Reservoir saves reopen correctly', async ({ page }) => {
  await page.addInitScript(({ linear, curved }) => {
    if (localStorage.getItem('mathlands-player-v1')) return;
    localStorage.setItem('mathlands-player-v1', JSON.stringify({
      complete: { 'g12-integral': 1700000000000 },
      sessions: { 'g12-integral': { step: 2, finished: true, reward: 50 } }
    }));
    localStorage.setItem(linear, JSON.stringify({
      version: 1, model: { a: 0.5, b: 2, n: 4, flow: 'curved', method: 'left' },
      guided: { firstAnswer: -2, lastAnswer: -2, hintUsed: false },
      transfers: [{ firstAnswer: -3, lastAnswer: -3, hintUsed: false }]
    }));
    localStorage.setItem(curved, JSON.stringify({
      version: 1, model: {},
      guided: { firstAnswer: 1, lastAnswer: 1, hintUsed: false },
      transfers: [{ firstAnswer: 1, lastAnswer: 1, hintUsed: false }]
    }));
  }, { linear: storageKey, curved: curvedKey });

  async function choose(name) {
    await answerOptions(page).getByRole('radio', { name }).check();
    await button(page, 'Check answer').press('Enter');
    await expect(feedback(page)).toBeFocused();
  }

  await page.goto(lesson);
  await expect(feedback(page)).toContainText('overestimate');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  await button(page, 'Explore').tap();
  await graphView(page).getByRole('radio', { name: 'Accumulated change' }).tap();
  await page.getByRole('slider', { name: 'Endpoint b (minutes)' }).tap();
  await expect(results(page).locator('[data-rv-change]')).toHaveText('≈ 0.083333 L');
  await button(page, 'Start challenge').tap();
  await choose(/between minutes 1.5 and 1.75/);
  await button(page, 'Start transfer').press('Enter');
  await choose(/at the same time because the flow rate is zero/);
  await expect(feedback(page)).toContainText('the accumulated change is ≈ -0.208333 L');
  await expect(feedback(page)).toContainText('This item counts as practice');
  await page.reload();
  await expect(answerOptions(page).getByRole('radio', { name: /at the same time/ })).toBeChecked();
  await expect(feedback(page)).toContainText('This item counts as practice');
  await choose(/between minutes 1.25 and 1.5/);
  await expect(evidence(page)).toBeHidden();

  await button(page, 'Try a fresh problem').press('Enter');
  await expect(page.getByText(/starting amount is measured at minute 0.75/)).toBeVisible();
  await button(page, 'Show answer hint').press('Enter');
  await expect(feedback(page)).toContainText('crosses 0 L between minutes 1 and 1.25');
  await page.reload();
  await expect(feedback(page)).toContainText('This item counts as practice');
  await expect(button(page, 'Show answer hint')).toBeHidden();
  await choose(/between minutes 1 and 1.25/);
  await expect(evidence(page)).toBeHidden();

  await button(page, 'Try a fresh problem').press('Enter');
  await expect(page.getByText(/starting amount is measured at minute 0.25/)).toBeVisible();
  await choose(/between minutes 1.5 and 1.75/);
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  const transfers = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).transfers, accumulationKey);
  expect(transfers).toEqual([
    { firstAnswer: 2, lastAnswer: 1, hintUsed: false },
    { firstAnswer: 1, lastAnswer: 1, hintUsed: true },
    { firstAnswer: 1, lastAnswer: 1, hintUsed: false }
  ]);

  await button(page, 'Explore').press('Enter');
  await expect(graphView(page).getByRole('radio', { name: 'Accumulated change' })).toBeChecked();
  await graphView(page).getByRole('radio', { name: 'Accumulated change' }).press('ArrowLeft');
  await expect(page.getByRole('status', { name: 'Volume results' })).toBeVisible();
  await button(page, 'Start challenge').press('Enter');
  await expect(feedback(page)).toContainText('overestimate');
  await expect(evidence(page)).toBeVisible();
  await button(page, 'Explore').press('Enter');
  await page.getByRole('radio', { name: /^Curved signed flow/ }).press('ArrowLeft');
  await expect(page.getByRole('img', { name: /^r\(t\) = 2t − 3 in liters per minute/ })).toBeVisible();
  await button(page, 'Start challenge').press('Enter');
  await expect(feedback(page)).toContainText('= -3 L');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
});
