const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 } });

const lesson = '/#lesson/g12-integral';
const storageKey = 'mathlands-reservoir-v1';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const answer = page => page.getByRole('spinbutton', { name: 'Net change (liters)' });
const result = (page, key) => page.locator(`[data-rv-result="${key}"]`);
const status = page => page.getByRole('status', { name: 'Answer feedback' });
const evidence = page => page.getByText('Independently demonstrated', { exact: true });
const xp = page => page.locator('.head-stat.xp');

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
  const endpoint = page.getByRole('slider', { name: 'Endpoint b (minutes)' });
  const count = page.getByRole('slider', { name: 'Partition count N' });
  const method = page.getByRole('group', { name: 'Rectangle method' });
  const plot = page.getByRole('img', { name: /liters per minute\. Interval zero/ });
  await expect(page.getByRole('status', { name: 'Volume results' })).toBeVisible();
  await expect(result(page, 'exact')).toHaveText('9 L');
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

  for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+Tab');
  await expect(flow.getByRole('radio', { name: /Inflow only/ })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(result(page, 'exact')).toHaveText('0 L');
  await expect(result(page, 'inflow')).toHaveText('2.25 L');
  await expect(result(page, 'outflow')).toHaveText('2.25 L');
  await expect(plot.locator('.rv-out')).not.toHaveCount(0);
  await expect(plot.locator('.rv-in')).not.toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect(endpoint).toBeFocused();
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowLeft');
  await expect(result(page, 'exact')).toHaveText('-2 L');
  await page.keyboard.press('Home');
  for (const key of ['inflow', 'outflow', 'estimate', 'exact', 'error']) await expect(result(page, key)).toHaveText('0 L');
  await expect(plot.locator('.rv-rectangle')).toHaveCount(0);

  await tabTo(page, button(page, 'Start challenge'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeFocused();
  await tabTo(page, answer(page));
  for (let i = 0; i < 2; i++) await page.keyboard.press('ArrowDown');
  await expect(answer(page)).toHaveValue('-2');
  await page.keyboard.press('Enter');
  await expect(status(page)).toBeFocused();
  await expect(status(page)).toContainText('Correct.');
  await expect(xp(page)).toHaveText('0 XP');
  await tabTo(page, button(page, 'Start transfer'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Transfer problem 1' })).toBeFocused();
  await tabTo(page, answer(page));
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown');
  await expect(answer(page)).toHaveValue('-3');
  await page.keyboard.press('Enter');
  await expect(status(page)).toBeFocused();
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  expect(await width(page)).toBeLessThanOrEqual(390);

  await tabTo(page, button(page, 'Try a fresh problem'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Transfer problem 2' })).toBeFocused();
  await tabTo(page, answer(page));
  for (let i = 0; i < 4; i++) await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Enter');
  await expect(status(page)).toContainText('Correct.');
  await page.reload();
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
});

test('an existing save retains XP while wrong and hinted transfers stay practice after reload', async ({ page }) => {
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
  await enter(page, -2);
  await button(page, 'Start transfer').press('Enter');
  await enter(page, 5);
  await expect(status(page)).toContainText('Area below the zero-rate line is negative');
  await expect(status(page)).toContainText('This item counts as practice');
  await page.reload();
  await expect(answer(page)).toHaveValue('5');
  await expect(status(page)).toContainText('This item counts as practice');
  await enter(page, -3);
  await expect(status(page)).toContainText('Correct.');
  await expect(evidence(page)).toBeHidden();

  await button(page, 'Try a fresh problem').press('Enter');
  await button(page, 'Show answer hint').press('Enter');
  await expect(status(page)).toBeFocused();
  await expect(status(page)).toContainText('Net change is 6.25 − 2.25 = 4 L');
  await page.reload();
  await expect(status(page)).toContainText('This item counts as practice');
  await expect(button(page, 'Show answer hint')).toBeHidden();
  await enter(page, 4);
  await expect(evidence(page)).toBeHidden();
  await button(page, 'Try a fresh problem').press('Enter');
  await expect(page.getByRole('heading', { name: 'Transfer problem 3' })).toBeVisible();
  await enter(page, -5);
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
  const transfers = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).transfers, storageKey);
  expect(transfers).toEqual([
    { firstAnswer: 5, lastAnswer: -3, hintUsed: false },
    { firstAnswer: 4, lastAnswer: 4, hintUsed: true },
    { firstAnswer: -5, lastAnswer: -5, hintUsed: false }
  ]);

  await button(page, 'See this concept in the skill tree').press('Enter');
  const prerequisites = page.locator('.tree-col').first();
  await expect(prerequisites.getByRole('button', { name: /Approach the Missing Point/ })).toBeVisible();
  await expect(prerequisites.getByRole('button', { name: /Instant Speed at the Summit/ })).toBeVisible();
  await button(page, 'Open quest').press('Enter');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
});
