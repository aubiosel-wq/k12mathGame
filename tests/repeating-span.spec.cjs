const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 } });

const lesson = '/#lesson/g12-series';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const answer = page => page.getByRole('spinbutton', { name: 'Sum (meters)' });
const feedback = page => page.getByRole('status', { name: 'Answer feedback' });
const evidence = page => page.getByText('Independently demonstrated', { exact: true });
const xp = page => page.locator('.head-stat.xp');
const readout = (page, key) => page.locator(`[data-series-result="${key}"]`);

async function tabTo(page, target) {
  for (let i = 0; i < 16 && !(await target.evaluate(node => node === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}

async function enterAnswer(page, number) {
  await answer(page).fill(String(number));
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toBeFocused();
}

test('a keyboard learner builds the series and completes a fresh transfer at 390 × 844', async ({ page }) => {
  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'The Repeating Span' })).toBeVisible();
  await tabTo(page, button(page, 'Math rule'));
  await page.keyboard.press('Enter');
  await expect(page.locator('.explanation')).toContainText('the infinite sum is a/(1 − r)');
  await tabTo(page, button(page, 'Explore'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Repeating Span experiment' })).toBeFocused();

  const add = button(page, 'Add next span');
  const remove = button(page, 'Remove last span');
  const status = page.getByRole('status', { name: 'Series results' });
  const graph = page.getByRole('img', { name: /^Bridge and partial sums chart/ });
  await expect(status).toBeVisible();
  await expect(remove).toBeDisabled();
  await expect(readout(page, 'sum')).toHaveText('0 m');
  await expect(readout(page, 'limit')).toHaveText('16 m');
  await expect(graph.locator('.series-segment')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await tabTo(page, add);
  for (const [sum, gap] of [[8, 8], [12, 4], [14, 2], [15, 1]]) {
    await page.keyboard.press('Enter');
    await expect(readout(page, 'sum')).toHaveText(`${sum} m`);
    await expect(readout(page, 'gap')).toHaveText(`${gap} m`);
  }
  await expect(graph.locator('.series-segment')).toHaveCount(4);
  await expect(graph.locator('.series-sum-dot')).toHaveCount(5);
  for (let count = 5; count <= 12; count++) {
    await page.keyboard.press('Enter');
    await expect(readout(page, 'count')).toHaveText(String(count));
  }
  await expect(add).toBeDisabled();
  await expect(add).toBeFocused();
  await expect(readout(page, 'sum')).toHaveText('15.99609375 m');
  await expect(readout(page, 'gap')).toHaveText('0.00390625 m');
  await expect(graph).toHaveAccessibleName(/After 12 terms the sum is 15\.99609375 meters, the gap is 0\.00390625 meters/);
  await page.keyboard.press('Enter');
  await expect(readout(page, 'count')).toHaveText('12');
  await page.keyboard.press('Tab');
  await expect(remove).toBeFocused();
  await page.keyboard.press('Space');
  await expect(readout(page, 'count')).toHaveText('11');
  await expect(readout(page, 'gap')).toHaveText('0.0078125 m');
  await expect(add).toBeEnabled();

  await tabTo(page, button(page, 'Start challenge'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeFocused();
  await tabTo(page, answer(page));
  await page.keyboard.type('14');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('8 + 4 + 2 = 14 m');
  await expect(xp(page)).toHaveText('0 XP');

  await tabTo(page, button(page, 'Start transfer'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Transfer problem 1' })).toBeFocused();
  await expect(page.locator('main')).toContainText('A survey rover moves 9 m, then 6 m, then 4 m');
  await tabTo(page, answer(page));
  await page.keyboard.type('27');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('9 ÷ (1 − 2/3) = 27 m');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await tabTo(page, button(page, 'Try a fresh problem'));
  await page.keyboard.press('Enter');
  await tabTo(page, answer(page));
  await page.keyboard.type('64');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toContainText('Correct.');
  await page.reload();
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  await button(page, 'Explore').press('Enter');
  await expect(readout(page, 'count')).toHaveText('11');
});

test('mistakes and hints stay practice after reload and legacy completions keep their XP', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('mathlands-player-v1')) return;
    localStorage.setItem('mathlands-player-v1', JSON.stringify({
      complete: { 'g12-series': 1700000000000, 'g12-limits': 1700000000000 },
      trailWins: { 'starlight:1': 1700000000000 },
      sessions: { 'g12-series': { step: 2, index: 1, solved: true, finished: true, reward: 50 } }
    }));
  });
  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
  await expect(evidence(page)).toBeHidden();
  await enterAnswer(page, 16);
  await expect(feedback(page)).toContainText('16 m is the infinite sum');
  await enterAnswer(page, 14);

  await button(page, 'Start transfer').press('Enter');
  await enterAnswer(page, 19);
  await expect(feedback(page)).toContainText('the partial sum of the first three moves');
  await expect(feedback(page)).toContainText('This item counts as practice');
  await page.reload();
  await expect(answer(page)).toHaveValue('19');
  await enterAnswer(page, 27);
  await expect(evidence(page)).toBeHidden();

  await button(page, 'Try a fresh problem').press('Enter');
  await button(page, 'Show answer hint').press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('16 ÷ (1 − 3/4) = 64 m');
  await page.reload();
  await expect(feedback(page)).toContainText('This item counts as practice');
  await expect(button(page, 'Show answer hint')).toBeHidden();
  await enterAnswer(page, 64);
  await expect(evidence(page)).toBeHidden();
  await button(page, 'Try a fresh problem').press('Enter');
  await enterAnswer(page, 54);
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');

  await button(page, 'See this concept in the skill tree').press('Enter');
  const prerequisites = page.locator('.tree-col').first();
  await expect(prerequisites.getByRole('button', { name: /Beacon by Beacon/ })).toBeVisible();
  await expect(prerequisites.getByRole('button', { name: /The Doubling Vault/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Approach the Missing Point/ })).toBeVisible();
  await button(page, 'Open quest').press('Enter');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
});
