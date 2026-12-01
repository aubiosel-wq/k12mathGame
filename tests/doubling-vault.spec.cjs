const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 } });

const lesson = '/#lesson/g9-exponential';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const answer = page => page.getByRole('spinbutton', { name: 'Balance (credits)' });
const feedback = page => page.getByRole('status', { name: 'Answer feedback' });
const evidence = page => page.getByText('Independently demonstrated', { exact: true });
const xp = page => page.locator('.head-stat.xp');
const result = (page, key) => page.locator(`[data-vault-result="${key}"]`);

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

test('keyboard learners compare three vaults and predict a future balance at 390 × 844', async ({ page }) => {
  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'The Doubling Vault' })).toBeVisible();
  await tabTo(page, button(page, 'Math rule'));
  await page.keyboard.press('Enter');
  await expect(page.locator('.explanation')).toContainText('A(t) = A₀ + dt');
  await tabTo(page, button(page, 'Explore'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Vault balance experiment' })).toBeFocused();

  const slider = page.getByRole('slider', { name: 'Days elapsed' });
  const half = page.getByRole('radio', { name: '50% loss' });
  const quarter = page.getByRole('radio', { name: '25% loss' });
  const chart = page.getByRole('img', { name: /^Vault balances by day/ });
  const table = page.getByRole('table', { name: 'Vault balance history in credits' });
  const status = page.getByRole('status', { name: 'Vault balances in credits' });
  await expect(status).toBeVisible();
  for (const kind of ['fixed', 'growth', 'decay']) await expect(result(page, kind)).toHaveText('3');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await tabTo(page, slider);
  for (const [day, fixed, growth, decay] of [[1, 6, 6, 1.5], [2, 9, 12, 0.75], [3, 12, 24, 0.375]]) {
    await page.keyboard.press('ArrowRight');
    await expect(slider).toHaveAttribute('aria-valuetext', 'Day ' + day);
    await expect(result(page, 'fixed')).toHaveText(String(fixed));
    await expect(result(page, 'growth')).toHaveText(String(growth));
    await expect(result(page, 'decay')).toHaveText(String(decay));
  }
  await expect(table.locator('tbody tr')).toHaveCount(4);
  await expect(chart).toHaveAccessibleName(/On day 3, fixed addition has 12 credits, growth has 24, and decay has 0.375/);
  await page.keyboard.press('Tab');
  await expect(half).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(quarter).toBeChecked();
  await expect(result(page, 'fixed')).toHaveText('12');
  await expect(result(page, 'growth')).toHaveText('24');
  await expect(result(page, 'decay')).toHaveText('1.265625');
  await expect(status).toContainText('25% loss leaves 75%');

  await page.keyboard.press('Shift+Tab');
  await expect(slider).toBeFocused();
  await page.keyboard.press('Home');
  await expect(slider).toHaveAttribute('aria-valuetext', 'Day 0');
  for (const kind of ['fixed', 'growth', 'decay']) await expect(result(page, kind)).toHaveText('3');
  await page.keyboard.press('End');
  await expect(slider).toHaveAttribute('aria-valuetext', 'Day 5');
  await expect(result(page, 'growth')).toHaveText('96');
  await expect(result(page, 'decay')).toHaveText('0.7119140625');
  await expect(table.locator('tbody tr')).toHaveCount(6);
  for (const value of [result(page, 'decay'), table.locator('tbody tr').last().locator('td').last()]) {
    const lines = await value.evaluate(element => {
      const range = document.createRange();
      range.selectNodeContents(element);
      return range.getClientRects().length;
    });
    expect(lines).toBe(1);
  }

  await tabTo(page, button(page, 'Start challenge'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeFocused();
  await expect(page.locator('main')).toContainText('What is the balance at the end of day 6?');
  await tabTo(page, answer(page));
  await page.keyboard.type('192');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('3 × 2^6 = 192');
  await expect(xp(page)).toHaveText('0 XP');

  await tabTo(page, button(page, 'Start transfer'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Transfer problem 1' })).toBeFocused();
  await expect(page.locator('main')).toContainText('The crew spends 20% of the current balance each week');
  await tabTo(page, answer(page));
  await page.keyboard.type('320');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('625 × 0.8^3 = 320');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await tabTo(page, button(page, 'Try a fresh problem'));
  await page.keyboard.press('Enter');
  await tabTo(page, answer(page));
  await page.keyboard.type('125');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toContainText('64 × 1.25^3 = 125');
  await page.reload();
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  await button(page, 'Explore').press('Enter');
  await expect(slider).toHaveAttribute('aria-valuetext', 'Day 5');
  await expect(quarter).toBeChecked();
});

test('assisted balance predictions stay practice and legacy completion XP survives', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('mathlands-player-v1')) return;
    localStorage.setItem('mathlands-player-v1', JSON.stringify({
      complete: { 'g9-exponential': 1700000000000, 'g7-percent': 1700000000000 },
      trailWins: { 'starlight:1': 1700000000000 },
      sessions: { 'g9-exponential': { step: 2, index: 1, solved: true, finished: true, reward: 50 } }
    }));
  });
  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
  await expect(evidence(page)).toBeHidden();
  await enterAnswer(page, 96);
  await expect(feedback(page)).toContainText('That balance is one step early');
  await enterAnswer(page, 192);

  await button(page, 'Start transfer').press('Enter');
  await enterAnswer(page, 250);
  await expect(feedback(page)).toContainText('That repeats the change from the first period');
  await expect(feedback(page)).toContainText('This item counts as practice');
  await page.reload();
  await expect(answer(page)).toHaveValue('250');
  await enterAnswer(page, 320);
  await expect(evidence(page)).toBeHidden();

  await button(page, 'Try a fresh problem').press('Enter');
  await button(page, 'Show answer hint').press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('64 × 1.25^3 = 125');
  await page.reload();
  await expect(feedback(page)).toContainText('This item counts as practice');
  await expect(button(page, 'Show answer hint')).toBeHidden();
  await enterAnswer(page, 125);
  await expect(evidence(page)).toBeHidden();
  await button(page, 'Try a fresh problem').press('Enter');
  await enterAnswer(page, 63);
  await expect(feedback(page)).toContainText('23 + 5 × 8 = 63');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');

  await button(page, 'See this concept in the skill tree').press('Enter');
  const prerequisites = page.locator('.tree-col').first();
  await expect(prerequisites.getByRole('button', { name: /Trading Post Discounts/ })).toBeVisible();
  await expect(prerequisites.getByRole('button', { name: /Starlight Notation/ })).toBeVisible();
  await expect(page.locator('.tree-col').last().getByRole('button', { name: /Beacon by Beacon/ })).toBeVisible();
  await button(page, 'Open quest').press('Enter');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
});
