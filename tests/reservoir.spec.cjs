const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 } });

const lesson = '/#lesson/g12-integral';
const storageKey = 'mathlands-reservoir-v1';
const curvedStorageKey = 'mathlands-reservoir-curved-v1';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const answer = page => page.getByRole('spinbutton', { name: 'Net change (liters)' });
const result = (page, key) => page.locator(`[data-rv-result="${key}"]`);
const status = page => page.getByRole('status', { name: 'Answer feedback' });
const evidence = page => page.getByText('Independently demonstrated', { exact: true });
const xp = page => page.locator('.head-stat.xp');
const explanations = page => page.getByRole('group', { name: 'Explanation of the reservoir change' });

async function tabTo(page, target) {
  for (let i = 0; i < 16 && !(await target.evaluate(element => element === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}

async function enter(page, value) {
  await answer(page).fill(String(value));
  await page.keyboard.press('Enter');
  await expect(status(page)).toBeFocused();
}

function width(page) {
  return page.evaluate(() => document.documentElement.scrollWidth);
}

test('keyboard experiment and first unaided transfer work at 390 × 844', async ({ page }) => {
  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'The Reservoir Accumulator' })).toBeVisible();
  await tabTo(page, button(page, 'Math rule'));
  await page.keyboard.press('Enter');
  await expect(page.locator('.explanation')).toContainText('A negative rate contributes negative net change');
  await tabTo(page, button(page, 'Explore'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Reservoir flow experiment' })).toBeFocused();
  expect(await width(page)).toBeLessThanOrEqual(390);

  const flow = page.getByRole('group', { name: 'Flow rate' });
  const lower = page.getByRole('slider', { name: 'Endpoint a (minutes)' });
  const upper = page.getByRole('slider', { name: 'Endpoint b (minutes)' });
  const endpoints = page.getByRole('status', { name: 'Endpoint feedback' });
  const count = page.getByRole('slider', { name: 'Partition count N' });
  const method = page.getByRole('group', { name: 'Rectangle method' });
  const plot = page.getByRole('img', { name: /liters per minute\. Interval/ });
  await expect(page.getByRole('status', { name: 'Volume results' })).toBeVisible();
  await expect(result(page, 'exact')).toHaveText('9 L');
  await expect(plot).toHaveAccessibleName(/Interval 0 to 3 minutes/);
  await expect(plot.locator('.rv-rectangle')).toHaveCount(4);
  await tabTo(page, method.getByRole('radio', { name: 'Midpoint' }));
  await page.keyboard.press('ArrowUp');
  await expect(result(page, 'estimate')).toHaveText('6.75 L');
  await expect(plot).toHaveAccessibleName(/4 left partitions/);
  await page.keyboard.press('ArrowDown');
  await expect(result(page, 'estimate')).toHaveText('9 L');
  await page.keyboard.press('ArrowDown');
  await expect(result(page, 'estimate')).toHaveText('11.25 L');

  await page.keyboard.press('Shift+Tab');
  await expect(count).toBeFocused();
  await page.keyboard.press('End');
  await expect(result(page, 'estimate')).toHaveText('9.140625 L');
  await expect(result(page, 'error')).toHaveText('0.140625 L');
  await expect(plot.locator('.rv-rectangle')).toHaveCount(64);
  await page.keyboard.press('Tab');
  await page.keyboard.press('ArrowRight');
  await expect(result(page, 'estimate')).toHaveText('8.859375 L');
  await expect(result(page, 'error')).toHaveText('0.140625 L');

  for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+Tab');
  await expect(flow.getByRole('radio', { name: /Inflow only/ })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(result(page, 'exact')).toHaveText('0 L');
  await expect(result(page, 'inflow')).toHaveText('2.25 L');
  await expect(result(page, 'outflow')).toHaveText('2.25 L');
  await expect(plot.locator('.rv-out')).not.toHaveCount(0);
  await expect(plot.locator('.rv-in')).not.toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect(lower).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(upper).toBeFocused();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft');
  await expect(result(page, 'exact')).toHaveText('-2 L');
  await page.keyboard.press('Shift+Tab');
  await expect(lower).toBeFocused();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowRight');
  await expect(lower).toHaveValue('1');
  await expect(upper).toHaveValue('2');
  await expect(plot).toHaveAccessibleName(/Interval 1 to 2 minutes/);
  await expect(plot.locator('.rv-endpoint')).toHaveCount(2);
  await expect(result(page, 'inflow')).toHaveText('0.25 L');
  await expect(result(page, 'outflow')).toHaveText('0.25 L');
  await expect(result(page, 'exact')).toHaveText('0 L');

  await page.keyboard.press('End');
  await expect(lower).toHaveValue('2');
  await expect(upper).toHaveValue('2');
  await expect(endpoints).toHaveText('Endpoint a stopped at endpoint b (2 min).');
  await expect(plot).toHaveAccessibleName(/Interval 2 to 2 minutes/);
  for (const key of ['inflow', 'outflow', 'estimate', 'exact', 'error']) await expect(result(page, key)).toHaveText('0 L');
  await expect(plot.locator('.rv-rectangle')).toHaveCount(0);
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Tab');
  await expect(upper).toBeFocused();
  await page.keyboard.press('Home');
  await expect(upper).toHaveValue('1');
  await expect(endpoints).toHaveText('Endpoint b stopped at endpoint a (1 min).');
  await page.keyboard.press('End');
  await expect(plot).toHaveAccessibleName(/Interval 1 to 3 minutes/);
  await expect(result(page, 'inflow')).toHaveText('2.25 L');
  await expect(result(page, 'outflow')).toHaveText('0.25 L');
  await expect(result(page, 'exact')).toHaveText('2 L');

  await page.keyboard.press('Tab');
  await expect(count).toBeFocused();
  await page.keyboard.press('Home');
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Tab');
  await expect(method.getByRole('radio', { name: 'Left' })).toBeFocused();
  for (const [methodName, estimate, error] of [
    ['left', '1 L', '1 L'], ['midpoint', '2 L', '0 L'], ['right', '3 L', '1 L']
  ]) {
    await expect(plot).toHaveAccessibleName(new RegExp(`4 ${methodName} partitions`));
    await expect(result(page, 'estimate')).toHaveText(estimate);
    await expect(result(page, 'error')).toHaveText(error);
    if (methodName !== 'right') await page.keyboard.press('ArrowDown');
  }
  for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+Tab');
  await expect(flow.getByRole('radio', { name: /Signed flow/ })).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(result(page, 'exact')).toHaveText('8 L');

  await tabTo(page, button(page, 'Start challenge'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeFocused();
  await tabTo(page, answer(page));
  await page.keyboard.press('ArrowDown');
  await expect(answer(page)).toHaveValue('-1');
  await page.keyboard.press('Enter');
  await expect(status(page)).toBeFocused();
  await expect(status(page)).toContainText('Correct.');
  await expect(xp(page)).toHaveText('0 XP');
  await tabTo(page, button(page, 'Start transfer'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Transfer problem 1' })).toBeFocused();
  await tabTo(page, answer(page));
  await page.keyboard.press('0');
  await expect(answer(page)).toHaveValue('0');
  await page.keyboard.press('Enter');
  await expect(status(page)).toBeFocused();
  await expect(status(page)).toContainText('F(2) − F(1) = -2 − (-2) = 0 L');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  expect(await width(page)).toBeLessThanOrEqual(390);

  await tabTo(page, button(page, 'Try a fresh problem'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Transfer problem 2' })).toBeFocused();
  await tabTo(page, answer(page));
  await page.keyboard.press('8');
  await page.keyboard.press('Enter');
  await expect(status(page)).toContainText('F(3) − F(1) = 9 − 1 = 8 L');
  await page.reload();
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
});

test('wrong and hinted transfers stay practice after reload, and a fresh item earns evidence', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('mathlands-player-v1')) return;
    localStorage.setItem('mathlands-player-v1', JSON.stringify({
      name: 'Returning Explorer',
      complete: { 'g12-integral': 1700000000000, '3-equivalence': 1700000000000 },
      trailWins: { 'starlight:1': 1700000000000 },
      sessions: { 'g12-integral': { step: 2, index: 1, solved: true, finished: true, reward: 50 } }
    }));
  });
  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
  await expect(evidence(page)).toBeHidden();
  await enter(page, -1);
  await button(page, 'Start transfer').press('Enter');
  await enter(page, -2);
  await expect(status(page)).toContainText('F(b) alone');
  await expect(status(page)).toContainText('F(b) − F(a)');
  await expect(status(page)).toContainText('This item counts as practice');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Transfer problem 1' })).toBeVisible();
  await expect(answer(page)).toHaveValue('-2');
  await expect(status(page)).toContainText('This item counts as practice');
  await enter(page, 0);
  await expect(status(page)).toContainText('Correct.');
  await expect(evidence(page)).toBeHidden();

  await button(page, 'Try a fresh problem').press('Enter');
  await button(page, 'Show answer hint').press('Enter');
  await expect(status(page)).toBeFocused();
  await expect(status(page)).toContainText('F(3) − F(1) = 9 − 1 = 8 L');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Transfer problem 2' })).toBeVisible();
  await expect(status(page)).toContainText('This item counts as practice');
  await expect(button(page, 'Show answer hint')).toBeHidden();
  await enter(page, 8);
  await expect(evidence(page)).toBeHidden();
  await button(page, 'Try a fresh problem').press('Enter');
  await expect(page.getByRole('heading', { name: 'Transfer problem 3' })).toBeVisible();
  await enter(page, 2);
  await expect(evidence(page)).toBeVisible();
  await expect(button(page, 'Check answer')).toHaveCount(0);
  await expect(xp(page)).toHaveText('125 XP');
  const transfers = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).transfers, storageKey);
  expect(transfers).toEqual([
    { firstAnswer: -2, lastAnswer: 0, hintUsed: false },
    { firstAnswer: 8, lastAnswer: 8, hintUsed: true },
    { firstAnswer: 2, lastAnswer: 2, hintUsed: false }
  ]);

  await button(page, 'See this concept in the skill tree').press('Enter');
  const prerequisites = page.locator('.tree-col').first();
  await expect(prerequisites.getByRole('button', { name: /Approach the Missing Point/ })).toBeVisible();
  await expect(prerequisites.getByRole('button', { name: /Instant Speed at the Summit/ })).toBeVisible();
  await button(page, 'Open quest').press('Enter');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
});

test('an older Reservoir save retains earned evidence and XP while opening the new interval', async ({ page }) => {
  await page.addInitScript(key => {
    if (localStorage.getItem('mathlands-player-v1')) return;
    localStorage.setItem('mathlands-player-v1', JSON.stringify({
      complete: { 'g12-integral': 1700000000000 },
      sessions: { 'g12-integral': { step: 2, finished: true, reward: 50 } }
    }));
    localStorage.setItem(key, JSON.stringify({
      version: 1,
      model: { b: 3, n: 4, flow: 'signed', method: 'midpoint' },
      guided: { firstAnswer: -2, lastAnswer: -2, hintUsed: false },
      transfers: [{ firstAnswer: -3, lastAnswer: -3, hintUsed: false }]
    }));
  }, storageKey);

  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'Transfer problem 1' })).toBeVisible();
  await expect(status(page)).toContainText('Correct.');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  await button(page, 'Try a fresh problem').press('Enter');
  await expect(page.getByRole('heading', { name: 'Transfer problem 2' })).toBeVisible();
  await expect(page.getByText(/from minute 1 to minute 2/)).toBeVisible();
  await enter(page, 0);
  await page.reload();
  await expect(status(page)).toContainText('F(2) − F(1) = -2 − (-2) = 0 L');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
});

test('keyboard curved flow compares estimates and completes a distinct transfer at 390 × 844', async ({ page }) => {
  await page.goto(lesson);
  await tabTo(page, button(page, 'Explore'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Reservoir flow experiment' })).toBeFocused();

  const flow = page.getByRole('group', { name: 'Flow rate' });
  const lower = page.getByRole('slider', { name: 'Endpoint a (minutes)' });
  const upper = page.getByRole('slider', { name: 'Endpoint b (minutes)' });
  const count = page.getByRole('slider', { name: 'Partition count N' });
  const method = page.getByRole('group', { name: 'Rectangle method' });
  const plot = page.getByRole('img', { name: /liters per minute\. Interval/ });
  const volume = page.getByRole('status', { name: 'Volume results' });

  await tabTo(page, flow.getByRole('radio', { name: /Inflow only/ }));
  await page.keyboard.press('ArrowRight');
  await expect(flow.getByRole('radio', { name: /^Signed flow/ })).toBeChecked();
  await page.keyboard.press('ArrowRight');
  await expect(flow.getByRole('radio', { name: /^Curved signed flow/ })).toBeChecked();
  await page.keyboard.press('Tab');
  await expect(lower).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(upper).toBeFocused();
  for (const endpoint of ['2.75', '2.5', '2.25', '2']) {
    await page.keyboard.press('ArrowLeft');
    await expect(plot).toHaveAccessibleName(new RegExp(`Interval 0 to ${endpoint} minutes`));
  }
  await expect(plot).toHaveAccessibleName(/t² − 1.*changes from outflow to inflow at minute 1/);
  await expect(plot.locator('path.rv-rate')).toHaveAttribute('d', /^M .+ Q /);
  await expect(plot.locator('.rv-out')).toHaveCount(2);
  await expect(plot.locator('.rv-in')).toHaveCount(2);
  await expect(page.getByText(/use F\(t\) = t³\/3 − t/)).toBeVisible();
  await expect(volume).toContainText('rounded to six decimal places');
  await expect(result(page, 'inflow')).toHaveText('≈ 1.333333 L');
  await expect(result(page, 'outflow')).toHaveText('≈ 0.666667 L');
  await expect(result(page, 'moved')).toHaveText('2 L');
  await expect(result(page, 'exact')).toHaveText('≈ 0.666667 L');
  expect(await width(page)).toBeLessThanOrEqual(390);
  await page.keyboard.press('Tab');
  await expect(count).toBeFocused();
  await expect(count).toHaveValue('4');
  await page.keyboard.press('Tab');
  await expect(method.getByRole('radio', { name: 'Midpoint' })).toBeFocused();
  await expect(result(page, 'estimate')).toHaveText('0.625 L');
  await expect(result(page, 'error')).toHaveText('≈ 0.041667 L');
  await page.keyboard.press('ArrowUp');
  await expect(result(page, 'estimate')).toHaveText('-0.25 L');
  await page.keyboard.press('ArrowDown');
  await expect(result(page, 'estimate')).toHaveText('0.625 L');
  await page.keyboard.press('ArrowDown');
  await expect(result(page, 'estimate')).toHaveText('1.75 L');

  await page.keyboard.press('Shift+Tab');
  await expect(count).toBeFocused();
  await page.keyboard.press('End');
  await expect(plot.locator('.rv-rectangle')).toHaveCount(64);
  await expect(result(page, 'estimate')).toHaveText('≈ 0.729492 L');
  await expect(result(page, 'error')).toHaveText('≈ 0.062826 L');
  await page.keyboard.press('Tab');
  await expect(method.getByRole('radio', { name: 'Right' })).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(result(page, 'estimate')).toHaveText('≈ 0.666504 L');
  await expect(result(page, 'error')).toHaveText('≈ 0.000163 L');
  await page.keyboard.press('ArrowUp');
  await expect(result(page, 'estimate')).toHaveText('≈ 0.604492 L');
  await expect(result(page, 'error')).toHaveText('≈ 0.062174 L');

  for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+Tab');
  await expect(lower).toBeFocused();
  for (const endpoint of [0.25, 0.5, 0.75, 1]) {
    await page.keyboard.press('ArrowRight');
    await expect(plot).toHaveAccessibleName(new RegExp(`Interval ${endpoint} to 2 minutes`));
  }
  await expect(result(page, 'exact')).toHaveText('≈ 1.333333 L');
  await expect(result(page, 'outflow')).toHaveText('0 L');
  await page.keyboard.press('End');
  await expect(plot).toHaveAccessibleName(/Interval 2 to 2 minutes.*zero width/);
  for (const key of ['inflow', 'outflow', 'moved', 'estimate', 'exact', 'error']) await expect(result(page, key)).toHaveText('0 L');
  await expect(volume).not.toContainText('rounded');

  await tabTo(page, button(page, 'Start challenge'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeFocused();
  await expect(page.getByText(/estimated net change is -0.25 L/)).toBeVisible();
  const firstChoice = explanations(page).getByRole('radio').first();
  await tabTo(page, firstChoice);
  await page.keyboard.press('Tab');
  await expect(button(page, 'Check answer')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(status(page)).toBeFocused();
  await expect(status(page)).toHaveText('Choose an explanation before checking.');
  await tabTo(page, firstChoice);
  await page.keyboard.press('ArrowDown');
  await expect(explanations(page).getByRole('radio', { name: /gained water because inflow exceeds outflow/ })).toBeChecked();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(status(page)).toBeFocused();
  await expect(status(page)).toContainText('exact net change is ≈ 0.666667 L');
  await expect(status(page)).toContainText('Total volume moved is 2 L');
  await expect(xp(page)).toHaveText('0 XP');
  await tabTo(page, button(page, 'Start transfer'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Transfer problem 1' })).toBeFocused();
  await expect(page.getByText(/2 right rectangles.*0.609375 L/)).toBeVisible();

  await tabTo(page, firstChoice);
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(explanations(page).getByRole('radio', { name: /lost water because outflow exceeds inflow/ })).toBeChecked();
  await page.keyboard.press('Tab');
  await expect(button(page, 'Check answer')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(status(page)).toBeFocused();
  await expect(status(page)).toContainText('exact net change is -0.375 L');
  await expect(status(page)).toContainText('overestimate');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  expect(await width(page)).toBeLessThanOrEqual(390);
  await page.reload();
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
});

test('curved practice and independent evidence persist separately from a two-endpoint save', async ({ page }) => {
  await page.addInitScript(key => {
    if (localStorage.getItem('mathlands-player-v1')) return;
    localStorage.setItem('mathlands-player-v1', JSON.stringify({
      complete: { 'g12-integral': 1700000000000 },
      sessions: { 'g12-integral': { step: 2, finished: true, reward: 50 } }
    }));
    localStorage.setItem(key, JSON.stringify({
      version: 1, legacyItemCount: 0,
      model: { a: 1, b: 3, n: 4, flow: 'signed', method: 'midpoint' },
      guided: { firstAnswer: -1, lastAnswer: -1, hintUsed: false },
      transfers: [{ firstAnswer: 0, lastAnswer: 0, hintUsed: false }]
    }));
  }, storageKey);

  async function choose(name) {
    await explanations(page).getByRole('radio', { name }).check();
    await button(page, 'Check answer').press('Enter');
    await expect(status(page)).toBeFocused();
  }

  await page.goto(lesson);
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  await button(page, 'Explore').press('Enter');
  await expect(result(page, 'exact')).toHaveText('2 L');
  await page.getByRole('radio', { name: /^Signed flow/ }).press('ArrowRight');
  await expect(result(page, 'exact')).toHaveText('≈ 6.666667 L');
  await button(page, 'Start challenge').press('Enter');
  await expect(evidence(page)).toBeHidden();
  await choose(/gained water because inflow exceeds outflow/);
  await button(page, 'Start transfer').press('Enter');
  await choose(/right estimate gives the actual change/);
  await expect(status(page)).toContainText('highest rate');
  await expect(status(page)).toContainText('This item counts as practice');
  await page.reload();
  await expect(explanations(page).getByRole('radio', { name: /right estimate gives the actual change/ })).toBeChecked();
  await expect(status(page)).toContainText('This item counts as practice');
  await choose(/lost water because outflow exceeds inflow/);
  await expect(evidence(page)).toBeHidden();

  await button(page, 'Try a fresh problem').press('Enter');
  await choose(/Adding inflow and outflow/);
  await expect(status(page)).toContainText('Adding inflow and outflow gives the total volume moved');
  await button(page, 'Try a fresh problem').press('Enter');
  const draft = explanations(page).getByRole('radio', { name: /right estimate gives the actual change/ });
  await draft.check();
  await button(page, 'Show answer hint').press('Enter');
  await expect(draft).toBeChecked();
  await expect(status(page)).toContainText('Solution.');
  await page.reload();
  await expect(status(page)).toContainText('This item counts as practice');
  await expect(button(page, 'Show answer hint')).toBeHidden();
  await choose(/lost water because outflow exceeds inflow/);
  await expect(evidence(page)).toBeHidden();

  await button(page, 'Try a fresh problem').press('Enter');
  await expect(page.getByText(/r\(t\) = 2\(t² − 1\)/)).toBeVisible();
  await choose(/lost water because outflow exceeds inflow/);
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  await expect(button(page, 'Check answer')).toHaveCount(0);
  const transfers = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).transfers, curvedStorageKey);
  expect(transfers).toEqual([
    { firstAnswer: 2, lastAnswer: 1, hintUsed: false },
    { firstAnswer: 3, lastAnswer: 3, hintUsed: false },
    { firstAnswer: 1, lastAnswer: 1, hintUsed: true },
    { firstAnswer: 1, lastAnswer: 1, hintUsed: false }
  ]);

  await button(page, 'Explore').press('Enter');
  await page.getByRole('radio', { name: /^Curved signed flow/ }).press('ArrowLeft');
  await expect(result(page, 'exact')).toHaveText('2 L');
  await button(page, 'Start challenge').press('Enter');
  await expect(status(page)).toContainText('F(2) − F(1) = -2 − (-2) = 0 L');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
});
