const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 } });

const lesson = '/#lesson/g12-limits';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const answer = page => page.getByRole('spinbutton', { name: 'Two-sided limit' });
const feedback = page => page.getByRole('status', { name: 'Answer feedback' });
const evidence = page => page.getByText('Independently demonstrated', { exact: true });
const xp = page => page.locator('.head-stat.xp');
const readout = (page, key) => page.locator(`[data-limits-result="${key}"]`);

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

test('a keyboard learner compares both approaches and earns independent credit at 390 × 844', async ({ page }) => {
  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'Approach the Missing Point' })).toBeVisible();
  await tabTo(page, button(page, 'Math rule'));
  await page.keyboard.press('Enter');
  await expect(page.locator('.explanation')).toContainText('left and right limits to agree');
  await tabTo(page, button(page, 'Explore'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Missing Point experiment' })).toBeFocused();

  const distance = page.getByRole('slider', { name: 'Distance to x = 1' });
  const cases = page.getByRole('group', { name: 'Sensor case' });
  const status = page.getByRole('status', { name: 'Limit results' });
  const graph = page.getByRole('img', { name: /^Sensor graph/ });
  await expect(status).toBeVisible();
  await expect(readout(page, 'left')).toHaveText('1.75');
  await expect(readout(page, 'right')).toHaveText('2.25');
  await expect(readout(page, 'limit')).toHaveText('2');
  await expect(readout(page, 'value')).toHaveText('Undefined');
  await expect(graph.locator('.limits-open')).toHaveCount(1);
  await expect(graph.locator('.limits-point')).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await tabTo(page, distance);
  await page.keyboard.press('ArrowLeft');
  await expect(distance).toHaveAttribute('aria-valuetext', '0.1 from x = 1');
  await expect(readout(page, 'left')).toHaveText('1.9');
  await expect(readout(page, 'right')).toHaveText('2.1');
  await page.keyboard.press('Home');
  await expect(distance).toHaveAttribute('aria-valuetext', '0.001 from x = 1');
  await expect(graph).toHaveAccessibleName(/Left sample \(0.999, 1.999\) and right sample \(1.001, 2.001\)/);
  await expect(readout(page, 'left')).toHaveText('1.999');
  await expect(readout(page, 'right')).toHaveText('2.001');

  await page.keyboard.press('Tab');
  await expect(cases.getByRole('radio', { name: 'Missing reading' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(cases.getByRole('radio', { name: 'Reading of 3' })).toBeChecked();
  await expect(readout(page, 'value')).toHaveText('3');
  await expect(readout(page, 'limit')).toHaveText('2');
  await expect(graph.locator('.limits-open')).toHaveCount(1);
  await expect(graph.locator('.limits-point')).toHaveCount(1);
  await page.keyboard.press('ArrowRight');
  await expect(cases.getByRole('radio', { name: 'Reading of 2' })).toBeChecked();
  await expect(status).toContainText('continuous at 1');
  await expect(graph.locator('.limits-open')).toHaveCount(0);
  await page.keyboard.press('ArrowRight');
  await expect(cases.getByRole('radio', { name: 'Jump in readings' })).toBeChecked();
  await expect(readout(page, 'limit')).toHaveText('Does not exist');
  await expect(readout(page, 'value')).toHaveText('3');
  await expect(readout(page, 'right')).toHaveText('4.001');
  await expect(status).toContainText('Different one-sided limits');
  await expect(graph.locator('.limits-open')).toHaveCount(2);

  await tabTo(page, button(page, 'Start challenge'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeFocused();
  await tabTo(page, answer(page));
  await page.keyboard.type('6');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('The nearby values approach 6');
  await expect(xp(page)).toHaveText('0 XP');

  await tabTo(page, button(page, 'Start transfer'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Transfer problem 1' })).toBeFocused();
  await expect(page.locator('main')).toContainText('A water gauge changes calibration');
  await tabTo(page, answer(page));
  await page.keyboard.type('9');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('Both nearby rules approach 9 cm');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await tabTo(page, button(page, 'Try a fresh problem'));
  await page.keyboard.press('Enter');
  await tabTo(page, answer(page));
  await page.keyboard.type('17');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toContainText('Correct.');
  await page.reload();
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  await button(page, 'Explore').press('Enter');
  await expect(distance).toHaveAttribute('aria-valuetext', '0.001 from x = 1');
  await expect(cases.getByRole('radio', { name: 'Jump in readings' })).toBeChecked();
});

test('wrong and hinted limits stay practice across reloads and older progress retains its XP', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('mathlands-player-v1')) return;
    localStorage.setItem('mathlands-player-v1', JSON.stringify({
      complete: { 'g12-limits': 1700000000000, 'g9-features': 1700000000000 },
      trailWins: { 'starlight:1': 1700000000000 },
      sessions: { 'g12-limits': { step: 2, index: 1, solved: true, finished: true, reward: 50 } }
    }));
  });
  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
  await expect(evidence(page)).toBeHidden();
  await enterAnswer(page, 6);
  await button(page, 'Start transfer').press('Enter');
  await enterAnswer(page, 7);
  await expect(feedback(page)).toContainText('That is the recorded value at the point');
  await expect(feedback(page)).toContainText('This item counts as practice');
  await page.reload();
  await expect(answer(page)).toHaveValue('7');
  await enterAnswer(page, 9);
  await expect(evidence(page)).toBeHidden();

  await button(page, 'Try a fresh problem').press('Enter');
  await button(page, 'Show answer hint').press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('Both nearby rules approach 17 cm');
  await page.reload();
  await expect(feedback(page)).toContainText('This item counts as practice');
  await expect(button(page, 'Show answer hint')).toBeHidden();
  await enterAnswer(page, 17);
  await expect(evidence(page)).toBeHidden();
  await button(page, 'Try a fresh problem').press('Enter');
  await enterAnswer(page, 15);
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');

  await button(page, 'See this concept in the skill tree').press('Enter');
  const prerequisites = page.locator('.tree-col').first();
  await expect(prerequisites.getByRole('button', { name: /An Inverse Journey/ })).toBeVisible();
  await expect(prerequisites.getByRole('button', { name: /Reading a Journey Graph/ })).toBeVisible();
  await button(page, 'Open quest').press('Enter');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
});
