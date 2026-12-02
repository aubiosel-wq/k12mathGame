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

async function keyboardChoose(page, name) {
  const options = answerOptions(page);
  const checked = options.locator('input:checked');
  const radios = options.getByRole('radio');
  const target = options.getByRole('radio', { name });
  await tabTo(page, await checked.count() ? checked : radios.first());
  await page.keyboard.press('Space');
  for (let i = 0; i < await radios.count() && !(await target.isChecked()); i++) await page.keyboard.press('ArrowDown');
  await expect(target).toBeChecked();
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
  await button(page, 'Start challenge').press('Enter');
  await expect(feedback(page)).toContainText('overestimate');
  await expect(evidence(page)).toBeVisible();
  await button(page, 'Explore').press('Enter');
  await page.getByRole('radio', { name: /^Curved signed flow/ }).press('ArrowLeft');
  await button(page, 'Start challenge').press('Enter');
  await expect(feedback(page)).toContainText('= -3 L');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
});

test('the selected rate determines keyboard practice for all three accumulation outcomes', async ({ page }) => {
  await page.goto(lesson);
  const flow = page.getByRole('group', { name: 'Flow rate' });
  const inflow = flow.getByRole('radio', { name: /^Inflow only/ });
  const signed = flow.getByRole('radio', { name: /^Signed flow/ });
  const curved = flow.getByRole('radio', { name: /^Curved signed flow/ });
  const lower = page.getByRole('slider', { name: 'Endpoint a (minutes)' });
  const upper = page.getByRole('slider', { name: 'Endpoint b (minutes)' });
  const graph = page.getByRole('img', { name: /Accumulated change graph in liters/ });
  const question = page.locator('[data-calculus-question]');
  async function activate(name, key = 'Tab') {
    await tabTo(page, button(page, name), key);
    await page.keyboard.press('Enter');
  }

  await activate('Explore');
  await tabTo(page, inflow);
  await page.keyboard.press('ArrowRight');
  await expect(signed).toBeChecked();
  await tabTo(page, lower);
  for (let i = 0; i < 2; i++) await page.keyboard.press('ArrowRight');
  await expect(lower).toHaveValue('0.5');
  await tabTo(page, upper);
  for (let i = 0; i < 2; i++) await page.keyboard.press('ArrowLeft');
  await expect(upper).toHaveValue('2.5');
  await tabTo(page, graphView(page).getByRole('radio', { name: 'Signed rate' }));
  await page.keyboard.press('ArrowRight');
  await expect(graphView(page).getByRole('radio', { name: 'Accumulated change' })).toBeFocused();
  await expect(graph).toHaveAccessibleDescription(/Minimum at minute 1.5.*-1 L.*returns to its starting amount at minute 2.5/);
  await expect(results(page).locator('[data-rv-change]')).toHaveText('0 L');
  await expect(graph.locator('.rv-return-point')).toHaveCount(1);
  await tabTo(page, upper, 'Shift+Tab');
  await page.keyboard.press('ArrowLeft');
  await expect(results(page).locator('[data-rv-change]')).toHaveText('-0.4375 L');
  await expect(results(page)).toContainText('no later return in this interval');
  await expect(graph.locator('.rv-return-point')).toHaveCount(0);
  await page.keyboard.press('ArrowRight');
  await expect(results(page)).toContainText('starting amount at minute 2.5');

  await activate('Start challenge');
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeFocused();
  await expect(question).toContainText('r(t) = 2t − 3 L/min on [0.5, 2.5] minutes');
  await keyboardChoose(page, /at the same time because the flow rate is zero/);
  await expect(feedback(page)).toContainText('the flow rate is zero and the accumulated change is -1 L');
  await keyboardChoose(page, /returns before minute 2.5/);
  await expect(feedback(page)).toContainText('the return occurs at that sample time');
  await keyboardChoose(page, /returns exactly at minute 2.5/);
  await expect(feedback(page)).toContainText('returns to its starting amount exactly at minute 2.5');
  await activate('Start transfer');
  await expect(question).toContainText('r(t) = 2t − 3 L/min on [0.75, 2.25] minutes');
  await keyboardChoose(page, /returns exactly at minute 2.25/);
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');

  await activate('Explore', 'Shift+Tab');
  await tabTo(page, signed);
  await page.keyboard.press('ArrowLeft');
  await expect(inflow).toBeChecked();
  await tabTo(page, upper);
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft');
  await expect(upper).toHaveValue('1.5');
  await expect(results(page)).toContainText('Minimum at minute 0.5');
  await expect(results(page).locator('[data-rv-minimum]')).toHaveText('0 L');
  await expect(results(page).locator('[data-rv-change]')).toHaveText('2 L');
  await expect(results(page)).toContainText('no later return in this interval');
  await activate('Start challenge');
  await expect(question).toContainText('r(t) = 2t L/min on [0.5, 1.5] minutes');
  await keyboardChoose(page, /returns at minute 1.5 because the change began at 0 L/);
  await expect(feedback(page)).toContainText('Positive flow keeps the change above 0 L after the start');
  await keyboardChoose(page, /no later return because positive flow keeps adding water/);
  await activate('Start transfer');
  await expect(question).toContainText('r(t) = 2t L/min on [1, 2] minutes');
  await keyboardChoose(page, /no later return because positive flow keeps adding water/);
  await expect(feedback(page)).toContainText('there is no later return in [1, 2]');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');

  await activate('Explore', 'Shift+Tab');
  await tabTo(page, inflow);
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await expect(curved).toBeChecked();
  await tabTo(page, lower);
  await page.keyboard.press('ArrowLeft');
  await tabTo(page, upper);
  await page.keyboard.press('ArrowRight');
  await expect(graph).toHaveAccessibleName('Accumulated change graph in liters, from minute 0.25 to minute 1.75');
  await expect(results(page).locator('[data-rv-minimum]')).toHaveText('-0.421875 L');
  await expect(results(page)).toContainText('between minutes 1.5 and 1.75');
  await expect(results(page)).toContainText('from ≈ -0.130208 L to 0.28125 L');
  await expect(results(page)).toContainText('rounded to six decimal places');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await activate('Start challenge');
  await expect(question).toContainText('r(t) = t² − 1 L/min on [0, 2] minutes');
  await keyboardChoose(page, /at minute 1.75, the first positive reading/);
  await expect(feedback(page)).toContainText('continuous curve reaches zero between those readings');
  await expect(button(page, 'Check answer')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('touch learners can reopen rate-specific practice and the saved pre-release curved draft', async ({ page }) => {
  const signedAccumulationKey = 'mathlands-reservoir-accumulation-signed-v1';
  await page.addInitScript(({ linear, curved, accumulation }) => {
    if (localStorage.getItem('mathlands-player-v1')) return;
    const attempt = (answer, hintUsed = false) => ({ firstAnswer: answer, lastAnswer: answer, hintUsed });
    localStorage.setItem('mathlands-player-v1', JSON.stringify({
      complete: { 'g12-integral': 1700000000000 },
      sessions: { 'g12-integral': { step: 2, finished: true, reward: 50 } }
    }));
    localStorage.setItem(linear, JSON.stringify({
      version: 1, model: { a: 0.5, b: 2.5, n: 4, flow: 'signed', method: 'midpoint', graphView: 'accumulation' },
      guided: attempt(-2), transfers: [attempt(-3)]
    }));
    localStorage.setItem(curved, JSON.stringify({
      version: 1, model: {}, guided: attempt(1), transfers: [attempt(1)]
    }));
    // The prior release stored this curved draft even when the experiment selected signed flow.
    localStorage.setItem(accumulation, JSON.stringify({
      version: 1, model: {}, guided: attempt(1), transfers: [attempt(1), attempt(2)]
    }));
  }, { linear: storageKey, curved: curvedKey, accumulation: accumulationKey });

  async function choose(name) {
    const choice = answerOptions(page).getByRole('radio', { name });
    await choice.tap();
    await expect(choice).toBeChecked();
    await button(page, 'Check answer').tap();
    await expect(feedback(page)).toBeFocused();
  }

  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeVisible();
  await expect(evidence(page)).toBeHidden();
  await expect(xp(page)).toHaveText('50 XP');
  await choose(/returns exactly at minute 2.5/);
  await button(page, 'Start transfer').tap();
  await choose(/at the same time because the flow rate is zero/);
  await page.reload();
  await expect(answerOptions(page).getByRole('radio', { name: /at the same time/ })).toBeChecked();
  await expect(feedback(page)).toContainText('This item counts as practice');
  await choose(/returns exactly at minute 2.25/);
  await expect(evidence(page)).toBeHidden();
  await button(page, 'Try a fresh problem').tap();
  await button(page, 'Show answer hint').tap();
  await expect(feedback(page)).toContainText('exactly at minute 2.75');
  await page.reload();
  await expect(feedback(page)).toContainText('This item counts as practice');
  await expect(button(page, 'Show answer hint')).toBeHidden();
  await choose(/returns exactly at minute 2.75/);
  await expect(evidence(page)).toBeHidden();
  await button(page, 'Try a fresh problem').tap();
  await choose(/returns exactly at minute 2 because/);
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  const signedTransfers = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).transfers, signedAccumulationKey);
  expect(signedTransfers).toEqual([
    { firstAnswer: 2, lastAnswer: 1, hintUsed: false },
    { firstAnswer: 1, lastAnswer: 1, hintUsed: true },
    { firstAnswer: 1, lastAnswer: 1, hintUsed: false }
  ]);

  await button(page, 'Explore').tap();
  await page.getByRole('radio', { name: /^Inflow only/ }).tap();
  await button(page, 'Start challenge').tap();
  await choose(/no later return because positive flow keeps adding water/);
  await button(page, 'Explore').tap();
  await page.getByRole('radio', { name: /^Curved signed flow/ }).tap();
  await button(page, 'Start challenge').tap();
  await expect(page.getByRole('heading', { name: 'Transfer problem 2' })).toBeVisible();
  await expect(page.locator('[data-calculus-question]')).toContainText('r(t) = t² − 1 L/min on [0.75, 2] minutes');
  await expect(answerOptions(page).getByRole('radio', { name: /at the same time/ })).toBeChecked();
  await expect(feedback(page)).toContainText('This item counts as practice');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  await page.reload();
  await expect(answerOptions(page).getByRole('radio', { name: /at the same time/ })).toBeChecked();
  const oldTransfers = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).transfers, accumulationKey);
  expect(oldTransfers).toEqual([
    { firstAnswer: 1, lastAnswer: 1, hintUsed: false },
    { firstAnswer: 2, lastAnswer: 2, hintUsed: false }
  ]);

  await button(page, 'Explore').tap();
  await graphView(page).getByRole('radio', { name: 'Signed rate' }).tap();
  await button(page, 'Start challenge').tap();
  await expect(feedback(page)).toContainText('overestimate');
  await expect(evidence(page)).toBeVisible();
  await button(page, 'Explore').tap();
  await page.getByRole('radio', { name: /^Signed flow/ }).tap();
  await button(page, 'Start challenge').tap();
  await expect(feedback(page)).toContainText('= -3 L');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
});
