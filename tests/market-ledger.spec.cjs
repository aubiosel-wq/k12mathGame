const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 } });

const lesson = '/#lesson/g6-decimals';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const answer = page => page.getByRole('spinbutton', { name: 'Change (coins)' });
const feedback = page => page.getByRole('status', { name: 'Answer feedback' });
const evidence = page => page.getByText('Independently demonstrated', { exact: true });
const xp = page => page.locator('.head-stat.xp');
const total = page => page.locator('[data-market-total]');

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

test('keyboard learners build a basket, calculate change, and complete a fresh problem at 390 × 844', async ({ page }) => {
  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'Market Ledger' })).toBeVisible();
  await tabTo(page, button(page, 'Math rule'));
  await page.keyboard.press('Enter');
  await expect(page.locator('.explanation')).toContainText('Use hundredths as a common unit');
  await tabTo(page, button(page, 'Explore'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Build a market basket' })).toBeFocused();

  const basket = page.getByRole('list', { name: 'Market basket' });
  const addCord = button(page, 'Add cord bundle');
  const addPatch = button(page, 'Add canvas patch');
  const addThread = button(page, 'Add thread spool');
  const removeThread = button(page, 'Remove thread spool');
  const calculate = button(page, 'Calculate change');
  const five = page.getByRole('radio', { name: '5 coins' });
  const ten = page.getByRole('radio', { name: '10 coins' });
  const change = page.getByRole('status', { name: 'Change result' });
  await expect(five).toBeChecked();
  await expect(calculate).toBeDisabled();
  await expect(total(page)).toHaveText('0.00 coins');

  await tabTo(page, addCord);
  await page.keyboard.press('Enter');
  await expect(total(page)).toHaveText('2.40 coins');
  await page.keyboard.press('Enter');
  await expect(basket).toContainText('2 × 2.40 = 4.80 coins');
  await expect(total(page)).toHaveText('4.80 coins');
  await tabTo(page, addPatch);
  await page.keyboard.press('Enter');
  await expect(total(page)).toHaveText('6.05 coins');
  await tabTo(page, addThread);
  await page.keyboard.press('Space');
  await expect(total(page)).toHaveText('6.65 coins');
  await expect(page.getByRole('status', { name: 'Basket total' })).toContainText('4.80 + 1.25 + 0.60 = 6.65 coins');

  await tabTo(page, calculate);
  await page.keyboard.press('Enter');
  await expect(change).toBeFocused();
  await expect(change).toContainText('6.65 − 5.00 = 1.65 coins still needed');
  await page.keyboard.press('Shift+Tab');
  await expect(calculate).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(five).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(ten).toBeChecked();
  await expect(change).toBeEmpty();

  await page.keyboard.press('Tab');
  await expect(calculate).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(change).toBeFocused();
  await expect(change).toContainText('10.00 − 6.65 = 3.35 coins');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  for (let i = 0; i < 4; i++) await page.keyboard.press('Shift+Tab');
  await expect(removeThread).toBeFocused();
  await page.keyboard.press('Space');
  await expect(removeThread).toBeDisabled();
  await expect(removeThread).toBeFocused();
  await expect(total(page)).toHaveText('6.05 coins');
  await expect(change).toBeEmpty();
  await page.keyboard.press('Tab');
  await expect(addThread).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(total(page)).toHaveText('6.65 coins');
  await tabTo(page, calculate);
  await page.keyboard.press('Enter');
  await expect(change).toContainText('10.00 − 6.65 = 3.35 coins');

  await tabTo(page, button(page, 'Start challenge'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeFocused();
  await expect(answer(page)).toHaveAttribute('step', '0.01');
  await expect(answer(page)).toHaveAttribute('inputmode', 'decimal');
  await tabTo(page, answer(page));
  await page.keyboard.type('3.95');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('10.00 − 6.05 = 3.95 coins');
  await expect(xp(page)).toHaveText('0 XP');

  await tabTo(page, button(page, 'Start transfer'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Transfer problem 1' })).toBeFocused();
  await expect(page.locator('main')).toContainText('At the camp pantry');
  await tabTo(page, answer(page));
  await page.keyboard.type('3.55');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('10.00 − 6.45 = 3.55 coins');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');

  await tabTo(page, button(page, 'Try a fresh problem'));
  await page.keyboard.press('Enter');
  await tabTo(page, answer(page));
  await page.keyboard.type('4.55');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toContainText('10.00 − 5.45 = 4.55 coins');
  await page.reload();
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  await button(page, 'Explore').press('Enter');
  await expect(ten).toBeChecked();
  await expect(total(page)).toHaveText('6.65 coins');
  await expect(change).toContainText('10.00 − 6.65 = 3.35 coins');
});

test('mistakes and hints stay practice and legacy Market Ledger completion XP survives', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('mathlands-player-v1')) return;
    localStorage.setItem('mathlands-player-v1', JSON.stringify({
      complete: { 'g6-decimals': 1700000000000, '5-decimals': 1700000000000 },
      trailWins: { 'starlight:1': 1700000000000 },
      sessions: { 'g6-decimals': { step: 2, index: 1, solved: true, finished: true, reward: 50 } }
    }));
  });
  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
  await expect(evidence(page)).toBeHidden();
  await enterAnswer(page, 6.05);
  await expect(feedback(page)).toContainText('That is the basket total');
  await enterAnswer(page, 3.95);

  await button(page, 'Start transfer').press('Enter');
  await enterAnswer(page, 5.4);
  await expect(feedback(page)).toContainText('Include every item you bought');
  await expect(feedback(page)).toContainText('This item counts as practice');
  await page.reload();
  await expect(answer(page)).toHaveValue('5.4');
  await enterAnswer(page, 3.55);
  await expect(evidence(page)).toBeHidden();

  await button(page, 'Try a fresh problem').press('Enter');
  await button(page, 'Show answer hint').press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('10.00 − 5.45 = 4.55 coins');
  await page.reload();
  await expect(feedback(page)).toContainText('This item counts as practice');
  await expect(button(page, 'Show answer hint')).toBeHidden();
  await enterAnswer(page, 4.55);
  await expect(evidence(page)).toBeHidden();
  await button(page, 'Try a fresh problem').press('Enter');
  await enterAnswer(page, 4.5);
  await expect(feedback(page)).toContainText('10.00 − 5.50 = 4.50 coins');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');

  await button(page, 'See this concept in the skill tree').press('Enter');
  const prerequisites = page.locator('.tree-col').first();
  await expect(prerequisites.getByRole('button', { name: /The Precision Workshop/ })).toBeVisible();
  await expect(prerequisites.getByRole('button', { name: /The Warehouse Dispatch/ })).toBeVisible();
  await expect(page.locator('.tree-col').last().getByRole('button', { name: /Trading Post Discounts/ })).toBeVisible();
  await button(page, 'Open quest').press('Enter');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
});
