const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 } });

const lesson = '/#lesson/g12-derivative';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const answer = page => page.getByRole('spinbutton', { name: 'Instantaneous speed (m/s)' });
const feedback = page => page.getByRole('status', { name: 'Answer feedback' });
const evidence = page => page.getByText('Independently demonstrated', { exact: true });
const xp = page => page.locator('.head-stat.xp');
const slope = (page, key) => page.locator(`[data-summit-result="${key}"]`);

async function tabTo(page, target) {
  for (let i = 0; i < 16 && !(await target.evaluate(node => node === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}

async function checkAnswer(page, number) {
  await answer(page).fill(String(number));
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toBeFocused();
}

test('keyboard controls compare both slopes and complete an independent transfer at 390 × 844', async ({ page }) => {
  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'Instant Speed at the Summit' })).toBeVisible();
  await tabTo(page, button(page, 'Math rule'));
  await page.keyboard.press('Enter');
  await expect(button(page, 'Math rule')).toBeFocused();
  await expect(page.locator('.explanation')).toContainText('the tangent is horizontal');
  await tabTo(page, button(page, 'Explore'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Summit speed experiment' })).toBeFocused();

  const timeGap = page.getByRole('slider', { name: 'Time gap (seconds)' });
  const approach = page.getByRole('group', { name: 'Approach from' });
  const chart = page.getByRole('img', { name: /^Position versus time/ });
  const results = page.getByRole('status', { name: 'Slope results' });
  await expect(results).toBeVisible();
  await expect(slope(page, 'secant')).toHaveText('7 m/s');
  await expect(slope(page, 'tangent')).toHaveText('6 m/s');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await tabTo(page, timeGap);
  for (const [gap, expectedSlope] of [[0.5, 6.5], [0.25, 6.25], [0.1, 6.1], [0.05, 6.05], [0.01, 6.01]]) {
    await page.keyboard.press('ArrowLeft');
    await expect(timeGap).toHaveAttribute('aria-valuetext', `${gap} seconds`);
    await expect(slope(page, 'secant')).toHaveText(`${expectedSlope} m/s`);
  }
  await expect(slope(page, 'difference')).toHaveText('0.01 m/s');
  await expect(chart).toHaveAccessibleName(/Q at \(3.01 s, 9.0601 m\). Secant slope 6.01/);

  await page.keyboard.press('Tab');
  await expect(approach.getByRole('radio', { name: 'Later times' })).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(approach.getByRole('radio', { name: 'Earlier times' })).toBeChecked();
  await expect(chart).toHaveAccessibleName(/Q at \(2.99 s, 8.9401 m\). Secant slope 5.99/);
  await expect(slope(page, 'secant')).toHaveText('5.99 m/s');
  await page.keyboard.press('Shift+Tab');
  await expect(timeGap).toBeFocused();
  await page.keyboard.press('Home');
  await expect(slope(page, 'secant')).toHaveText('Undefined');
  await expect(slope(page, 'tangent')).toHaveText('6 m/s');
  await expect(results).toContainText('The secant quotient is 0 ÷ 0');
  await expect(chart.locator('.summit-secant')).toHaveCount(0);
  await expect(chart.locator('.summit-tangent')).toHaveCount(1);

  await tabTo(page, button(page, 'Start challenge'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeFocused();
  await tabTo(page, answer(page));
  await page.keyboard.type('18');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('Correct.');
  await expect(xp(page)).toHaveText('0 XP');

  await tabTo(page, button(page, 'Start transfer'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Transfer problem 1' })).toBeFocused();
  await expect(page.locator('main')).toContainText('A service lift’s height is s(t) = 2t² + t meters');
  await tabTo(page, answer(page));
  await page.keyboard.type('9');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('the tangent slope is 9 m/s');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await tabTo(page, button(page, 'Try a fresh problem'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Transfer problem 2' })).toBeFocused();
  await tabTo(page, answer(page));
  await page.keyboard.type('20');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toContainText('Correct.');
  await page.reload();
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  await button(page, 'Explore').press('Enter');
  await expect(timeGap).toHaveAttribute('aria-valuetext', '0 seconds');
  await expect(approach.getByRole('radio', { name: 'Earlier times' })).toBeChecked();
});

test('saved completions keep their XP and assisted Summit items stay practice after reload', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('mathlands-player-v1')) return;
    localStorage.setItem('mathlands-player-v1', JSON.stringify({
      complete: { 'g12-derivative': 1700000000000, 'g12-integral': 1700000000000 },
      trailWins: { 'starlight:1': 1700000000000 },
      sessions: {
        'g12-derivative': { step: 2, index: 1, solved: true, finished: true, reward: 50 },
        'g12-integral': { step: 2, finished: true, reward: 50 }
      }
    }));
    localStorage.setItem('mathlands-reservoir-v1', JSON.stringify({
      version: 1,
      model: { b: 2, n: 64, method: 'right', flow: 'signed' },
      guided: { firstAnswer: -2, lastAnswer: -2, hintUsed: false },
      transfers: [{ firstAnswer: -3, lastAnswer: -3, hintUsed: false }]
    }));
  });
  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
  await expect(evidence(page)).toBeHidden();
  await checkAnswer(page, 18);
  await button(page, 'Start transfer').press('Enter');
  await checkAnswer(page, 11);
  await expect(feedback(page)).toContainText('a secant slope over a one-second interval');
  await expect(feedback(page)).toContainText('This item counts as practice');
  await page.reload();
  await expect(answer(page)).toHaveValue('11');
  await checkAnswer(page, 9);
  await expect(evidence(page)).toBeHidden();

  await button(page, 'Try a fresh problem').press('Enter');
  await button(page, 'Show answer hint').press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('the tangent slope is 20 m/s');
  await page.reload();
  await expect(feedback(page)).toContainText('This item counts as practice');
  await expect(button(page, 'Show answer hint')).toBeHidden();
  await checkAnswer(page, 20);
  await expect(evidence(page)).toBeHidden();
  await button(page, 'Try a fresh problem').press('Enter');
  await checkAnswer(page, 19);
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');

  await button(page, 'See this concept in the skill tree').press('Enter');
  const prerequisites = page.locator('.tree-col').first();
  await expect(prerequisites.getByRole('button', { name: /Approach the Missing Point/ })).toBeVisible();
  await expect(prerequisites.getByRole('button', { name: /Reading a Journey Graph/ })).toBeVisible();
  await button(page, 'Open quest').press('Enter');
  await expect(evidence(page)).toBeVisible();

  await page.goto('/#lesson/g12-integral');
  await expect(feedback(page)).toContainText('Net change is 1 − 4 = -3 L');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
});
