const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 } });

const lesson = '/#lesson/5-decimals';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const answer = page => page.getByRole('spinbutton', { name: 'Rounded length (meters)' });
const feedback = page => page.getByRole('status', { name: 'Answer feedback' });
const evidence = page => page.getByText('Independently demonstrated', { exact: true });
const xp = page => page.locator('.head-stat.xp');
const built = page => page.locator('[data-precision-value]');
const relation = page => page.locator('[data-precision-relation]');
const rounded = page => page.locator('[data-precision-rounded]');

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

test('keyboard learners build, compare, round, and transfer decimal lengths at 390 × 844', async ({ page }) => {
  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'The Precision Workshop' })).toBeVisible();
  await tabTo(page, button(page, 'Math rule'));
  await page.keyboard.press('Enter');
  await expect(page.locator('.explanation')).toContainText('halfway point');
  await tabTo(page, button(page, 'Explore'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Build a decimal length' })).toBeFocused();

  const chart = page.getByRole('group', { name: 'Place-value chart' });
  const thousandths = chart.getByRole('slider', { name: 'Thousandths digit', exact: true });
  const extra = chart.getByRole('slider', { name: 'Ten-thousandths digit', exact: true });
  const compare = page.getByRole('status', { name: 'Length comparison' });
  const roundResult = page.getByRole('status', { name: 'Rounding result' });
  const roundToThousandths = page.getByRole('radio', { name: 'Thousandths', exact: true });
  const roundToHundredths = page.getByRole('radio', { name: 'Hundredths', exact: true });
  const save = button(page, 'Save for comparison');

  await expect(built(page)).toHaveText('2.347 m');
  await expect(relation(page)).toHaveText('2.347 > 2.340');
  await expect(compare).toContainText('The first different place is thousandths');
  await expect(chart.locator('.precision-difference').getByRole('slider')).toHaveAccessibleName('Thousandths digit');
  await tabTo(page, thousandths);
  await page.keyboard.press('Home');
  await expect(relation(page)).toHaveText('2.340 = 2.340');
  await page.keyboard.press('End');
  await expect(built(page)).toHaveText('2.349 m');
  await tabTo(page, save);
  await page.keyboard.press('Enter');
  await expect(relation(page)).toHaveText('2.349 = 2.349');

  await page.keyboard.press('Shift+Tab');
  await expect(extra).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(thousandths).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(relation(page)).toHaveText('2.348 < 2.349');
  await page.keyboard.press('Tab');
  await expect(extra).toBeFocused();
  for (let digit = 1; digit <= 4; digit++) {
    await page.keyboard.press('ArrowRight');
    await expect(extra).toHaveAttribute('aria-valuetext', `${digit} ten-thousandths`);
  }
  await expect(built(page)).toHaveText('2.3484 m');
  await expect(rounded(page)).toHaveText('2.348 m');
  await expect(roundResult).toContainText('below the halfway point');
  await page.keyboard.press('ArrowRight');
  await expect(built(page)).toHaveText('2.3485 m');
  await expect(rounded(page)).toHaveText('2.349 m');
  await expect(roundResult).toContainText('exactly halfway');
  await expect(page.getByRole('img', { name: /Number line from 2.348 to 2.349/ })).toHaveAccessibleName(/Halfway is 2.3485/);

  await tabTo(page, roundToThousandths);
  await page.keyboard.press('ArrowLeft');
  await expect(roundToHundredths).toBeChecked();
  await expect(rounded(page)).toHaveText('2.35 m');
  await page.keyboard.press('ArrowRight');
  await expect(roundToThousandths).toBeChecked();
  await expect(rounded(page)).toHaveText('2.349 m');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await tabTo(page, button(page, 'Start challenge'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeFocused();
  await expect(answer(page)).toHaveAttribute('step', '0.001');
  await expect(answer(page)).toHaveAttribute('inputmode', 'decimal');
  await tabTo(page, answer(page));
  await page.keyboard.type('2.348');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('The rounded length is 2.348 m');
  await expect(xp(page)).toHaveText('0 XP');

  await tabTo(page, button(page, 'Start transfer'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Transfer problem 1' })).toBeFocused();
  await expect(page.locator('main')).toContainText('Two ribbons measure 1.4067 m and 1.4096 m');
  await tabTo(page, answer(page));
  await page.keyboard.type('1.41');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('The rounded length is 1.410 m');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');

  await tabTo(page, button(page, 'Try a fresh problem'));
  await page.keyboard.press('Enter');
  await tabTo(page, answer(page));
  await page.keyboard.type('3.129');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toContainText('The rounded length is 3.129 m');
  await page.reload();
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  await button(page, 'Explore').press('Enter');
  await expect(relation(page)).toHaveText('2.3485 < 2.349');
  await expect(roundToThousandths).toBeChecked();
  await expect(rounded(page)).toHaveText('2.349 m');
});

test('assisted attempts stay practice across reloads and legacy Precision Workshop completion keeps its XP', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('mathlands-player-v1')) return;
    localStorage.setItem('mathlands-player-v1', JSON.stringify({
      complete: { '5-decimals': 1700000000000, '4-decimals': 1700000000000 },
      trailWins: { 'starlight:1': 1700000000000 },
      sessions: { '5-decimals': { step: 2, index: 2, solved: true, finished: true, reward: 50 } }
    }));
  });
  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
  await expect(evidence(page)).toBeHidden();
  await enterAnswer(page, 2.347);
  await expect(feedback(page)).toContainText('Use the greater endpoint');
  await enterAnswer(page, 2.348);

  await button(page, 'Start transfer').press('Enter');
  await enterAnswer(page, 1.407);
  await expect(feedback(page)).toContainText('Round the longer length');
  await expect(feedback(page)).toContainText('This item counts as practice');
  await page.reload();
  await expect(answer(page)).toHaveValue('1.407');
  await enterAnswer(page, 1.41);
  await expect(evidence(page)).toBeHidden();

  await button(page, 'Try a fresh problem').press('Enter');
  await button(page, 'Show answer hint').press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('The rounded length is 3.129 m');
  await page.reload();
  await expect(feedback(page)).toContainText('This item counts as practice');
  await expect(button(page, 'Show answer hint')).toBeHidden();
  await enterAnswer(page, 3.129);
  await expect(evidence(page)).toBeHidden();

  await button(page, 'Try a fresh problem').press('Enter');
  await enterAnswer(page, 2.305);
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');

  await button(page, 'See this concept in the skill tree').press('Enter');
  const prerequisites = page.locator('.tree-col').first();
  await expect(prerequisites.getByRole('button', { name: /The Hundredth Harbor/ })).toBeVisible();
  await expect(prerequisites.getByRole('button', { name: /The Great Census/ })).toBeVisible();
  await expect(page.locator('.tree-col').last().getByRole('button', { name: /Market Ledger/ })).toBeVisible();
  await button(page, 'Open quest').press('Enter');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
});
