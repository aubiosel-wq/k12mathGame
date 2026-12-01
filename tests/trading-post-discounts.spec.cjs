const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 } });

const lesson = '/#lesson/g7-percent';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const answer = page => page.getByRole('spinbutton', { name: 'Final price (coins)' });
const feedback = page => page.getByRole('status', { name: 'Answer feedback' });
const evidence = page => page.getByText('Independently demonstrated', { exact: true });
const xp = page => page.locator('.head-stat.xp');
const total = page => page.locator('[data-discount-total]');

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

test('keyboard learners apply successive discounts and tax and predict a new price at 390 × 844', async ({ page }) => {
  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'Trading Post Discounts' })).toBeVisible();
  await tabTo(page, button(page, 'Math rule'));
  await page.keyboard.press('Enter');
  await expect(page.locator('.explanation')).toContainText('Apply each factor to the current price');
  await tabTo(page, button(page, 'Explore'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Trading Post checkout' })).toBeFocused();

  const receipt = page.getByRole('list', { name: 'Checkout receipt' });
  const status = page.getByRole('status', { name: 'Checkout price' });
  const undo = button(page, 'Undo last change');
  const done = button(page, 'Checkout complete');
  const tax = button(page, 'Apply 8% tax');
  const ten = page.getByRole('radio', { name: '10% off' });
  const quarter = page.getByRole('radio', { name: '25% off' });
  await expect(quarter).toBeChecked();
  await expect(undo).toBeDisabled();
  await expect(status).toBeVisible();
  await expect(total(page)).toHaveText('40.00 coins');

  await tabTo(page, button(page, 'Apply sale discount'));
  await page.keyboard.press('Enter');
  await expect(button(page, 'Apply 10% coupon')).toBeFocused();
  await expect(total(page)).toHaveText('30.00 coins');
  await expect(receipt).toContainText('40.00 × 0.75 = 30.00 coins');
  await page.keyboard.press('Enter');
  await expect(tax).toBeFocused();
  await expect(total(page)).toHaveText('27.00 coins');
  await expect(receipt).toContainText('30.00 × 0.90 = 27.00 coins');
  await page.keyboard.press('Enter');
  await expect(done).toBeFocused();
  await expect(done).toBeDisabled();
  await expect(total(page)).toHaveText('29.16 coins');
  await expect(status).toContainText('8% tax uses 27.00 coins');
  await expect(receipt).toContainText('27.00 × 1.08 = 29.16 coins');
  await page.keyboard.press('Enter');
  await expect(receipt.getByRole('listitem')).toHaveCount(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await page.keyboard.press('Tab');
  await expect(undo).toBeFocused();
  await page.keyboard.press('Space');
  await expect(total(page)).toHaveText('27.00 coins');
  await page.keyboard.press('Shift+Tab');
  await expect(tax).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(done).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(quarter).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(ten).toBeChecked();
  await expect(total(page)).toHaveText('34.99 coins');
  await expect(receipt).toContainText('32.40 × 1.08 ≈ 34.99 coins');

  await tabTo(page, button(page, 'Start challenge'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeFocused();
  await expect(answer(page)).toHaveAttribute('step', '0.01');
  await expect(answer(page)).toHaveAttribute('inputmode', 'decimal');
  await tabTo(page, answer(page));
  await page.keyboard.type('58.32');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('54.00 × 1.08 gives 58.32 coins');
  await expect(xp(page)).toHaveText('0 XP');

  await tabTo(page, button(page, 'Start transfer'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Transfer problem 1' })).toBeFocused();
  await expect(page.locator('main')).toContainText('A trail pack costs 72.00 coins');
  await tabTo(page, answer(page));
  await page.keyboard.type('51.41');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('48.96 × 1.05 gives 51.41 coins');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await tabTo(page, button(page, 'Try a fresh problem'));
  await page.keyboard.press('Enter');
  await tabTo(page, answer(page));
  await page.keyboard.type('38.64');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toContainText('36.45 × 1.06 gives 38.64 coins');
  await page.reload();
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  await button(page, 'Explore').press('Enter');
  await expect(ten).toBeChecked();
  await expect(done).toBeDisabled();
  await expect(total(page)).toHaveText('34.99 coins');
});

test('wrong or hinted prices stay practice and legacy completion XP survives', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('mathlands-player-v1')) return;
    localStorage.setItem('mathlands-player-v1', JSON.stringify({
      complete: { 'g7-percent': 1700000000000, 'g6-decimals': 1700000000000 },
      trailWins: { 'starlight:1': 1700000000000 },
      sessions: { 'g7-percent': { step: 2, index: 1, solved: true, finished: true, reward: 50 } }
    }));
  });
  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
  await expect(evidence(page)).toBeHidden();
  await enterAnswer(page, 58.4);
  await expect(feedback(page)).toContainText('Each percentage uses a different price');
  await enterAnswer(page, 58.32);

  await button(page, 'Start transfer').press('Enter');
  await enterAnswer(page, 52.56);
  await expect(feedback(page)).toContainText('Calculate tax from the subtotal after both discounts');
  await expect(feedback(page)).toContainText('This item counts as practice');
  await page.reload();
  await expect(answer(page)).toHaveValue('52.56');
  await enterAnswer(page, 51.408);
  await expect(feedback(page)).toContainText('Round the price to the nearest hundredth');
  await enterAnswer(page, 51.41);
  await expect(evidence(page)).toBeHidden();

  await button(page, 'Try a fresh problem').press('Enter');
  await button(page, 'Show answer hint').press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('36.45 × 1.06 gives 38.64 coins');
  await page.reload();
  await expect(feedback(page)).toContainText('This item counts as practice');
  await expect(button(page, 'Show answer hint')).toBeHidden();
  await enterAnswer(page, 38.64);
  await expect(evidence(page)).toBeHidden();
  await button(page, 'Try a fresh problem').press('Enter');
  await enterAnswer(page, 26.78);
  await expect(feedback(page)).toContainText('25.50 × 1.05 gives 26.78 coins');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');

  await button(page, 'See this concept in the skill tree').press('Enter');
  const prerequisites = page.locator('.tree-col').first();
  await expect(prerequisites.getByRole('button', { name: /Mixing Trail Paint/ })).toBeVisible();
  await expect(prerequisites.getByRole('button', { name: /Market Ledger/ })).toBeVisible();
  await expect(page.locator('.tree-col').last().getByRole('button', { name: /The Doubling Vault/ })).toBeVisible();
  await button(page, 'Open quest').press('Enter');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
});
