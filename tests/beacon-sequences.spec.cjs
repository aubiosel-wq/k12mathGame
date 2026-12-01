const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 } });

const lesson = '/#lesson/g9-sequences';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const answer = page => page.getByRole('spinbutton', { name: 'Term value' });
const feedback = page => page.getByRole('status', { name: 'Answer feedback' });
const evidence = page => page.getByText('Independently demonstrated', { exact: true });
const xp = page => page.locator('.head-stat.xp');
const result = (page, key) => page.locator(`[data-beacon-result="${key}"]`);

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

test('keyboard building, comparison, and a later prediction work at 390 × 844', async ({ page }) => {
  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'Beacon by Beacon' })).toBeVisible();
  await tabTo(page, button(page, 'Math rule'));
  await page.keyboard.press('Enter');
  await expect(page.locator('.explanation')).toContainText('aₙ = a₁ + (n − 1)d');
  await tabTo(page, button(page, 'Explore'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Beacon trails experiment' })).toBeFocused();

  const add = button(page, 'Build next beacon');
  const remove = button(page, 'Remove last beacon');
  const status = page.getByRole('status', { name: 'Beacon results' });
  const graph = page.getByRole('img', { name: /^Stone counts by beacon/ });
  const table = page.getByRole('table', { name: 'Stones at each beacon' });
  const addThree = page.getByRole('radio', { name: 'Add 3' });
  const addTwo = page.getByRole('radio', { name: 'Add 2' });
  const double = page.getByRole('radio', { name: 'Double' });
  const triple = page.getByRole('radio', { name: 'Triple' });
  await expect(status).toBeVisible();
  await expect(remove).toBeDisabled();
  await expect(result(page, 'arithmetic')).toHaveText('5 stones');
  await expect(result(page, 'geometric')).toHaveText('5 stones');
  await expect(table.locator('tbody tr')).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await tabTo(page, addThree);
  await page.keyboard.press('ArrowLeft');
  await expect(addTwo).toBeChecked();
  await page.keyboard.press('Tab');
  await expect(double).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(triple).toBeChecked();
  await page.keyboard.press('Tab');
  await expect(add).toBeFocused();

  for (const [number, arithmetic, geometric] of [[2, 7, 15], [3, 9, 45], [4, 11, 135], [5, 13, 405]]) {
    await page.keyboard.press('Enter');
    await expect(table.locator('tbody tr')).toHaveCount(number);
    await expect(result(page, 'arithmetic')).toHaveText(`${arithmetic} stones`);
    await expect(result(page, 'geometric')).toHaveText(`${geometric} stones`);
  }
  await expect(add).toBeDisabled();
  await expect(add).toBeFocused();
  await expect(graph).toHaveAccessibleName(/At beacon 5, arithmetic has 13 stones and geometric has 405 stones/);
  await expect(graph.locator('.beacon-arithmetic')).toHaveCount(5);
  await expect(graph.locator('.beacon-geometric')).toHaveCount(5);
  await page.keyboard.press('Enter');
  await expect(table.locator('tbody tr')).toHaveCount(5);
  await page.keyboard.press('Shift+Tab');
  await expect(triple).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(result(page, 'geometric')).toHaveText('80 stones');
  await expect(result(page, 'arithmetic')).toHaveText('13 stones');
  await page.keyboard.press('ArrowRight');
  await expect(result(page, 'geometric')).toHaveText('405 stones');
  await tabTo(page, remove);
  await page.keyboard.press('Space');
  await expect(table.locator('tbody tr')).toHaveCount(4);
  await expect(add).toBeEnabled();

  await tabTo(page, button(page, 'Start challenge'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeFocused();
  await expect(page.locator('main')).toContainText('How many stones will beacon 8 use?');
  await tabTo(page, answer(page));
  await page.keyboard.type('26');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('5 + 7 × 3 = 26');
  await expect(xp(page)).toHaveText('0 XP');

  await tabTo(page, button(page, 'Start transfer'));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Transfer problem 1' })).toBeFocused();
  await expect(page.locator('main')).toContainText('The first three batches contain 2, 6, and 18 tags');
  await tabTo(page, answer(page));
  await page.keyboard.type('486');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('2 × 3^5 = 486');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

  await tabTo(page, button(page, 'Try a fresh problem'));
  await page.keyboard.press('Enter');
  await tabTo(page, answer(page));
  await page.keyboard.type('33');
  await page.keyboard.press('Enter');
  await expect(feedback(page)).toContainText('9 + 6 × 4 = 33');
  await page.reload();
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  await button(page, 'Explore').press('Enter');
  await expect(addTwo).toBeChecked();
  await expect(triple).toBeChecked();
  await expect(table.locator('tbody tr')).toHaveCount(4);
});

test('wrong and hinted predictions stay practice and legacy completion XP survives', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('mathlands-player-v1')) return;
    localStorage.setItem('mathlands-player-v1', JSON.stringify({
      complete: { 'g9-sequences': 1700000000000, 'g9-exponential': 1700000000000 },
      trailWins: { 'starlight:1': 1700000000000 },
      sessions: { 'g9-sequences': { step: 2, index: 1, solved: true, finished: true, reward: 50 } }
    }));
  });
  await page.goto(lesson);
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
  await expect(evidence(page)).toBeHidden();
  await enterAnswer(page, 29);
  await expect(feedback(page)).toContainText('There are 7 changes');
  await enterAnswer(page, 26);

  await button(page, 'Start transfer').press('Enter');
  await enterAnswer(page, 22);
  await expect(feedback(page)).toContainText('That extends the first difference');
  await expect(feedback(page)).toContainText('This item counts as practice');
  await page.reload();
  await expect(answer(page)).toHaveValue('22');
  await enterAnswer(page, 486);
  await expect(evidence(page)).toBeHidden();

  await button(page, 'Try a fresh problem').press('Enter');
  await button(page, 'Show answer hint').press('Enter');
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('9 + 6 × 4 = 33');
  await page.reload();
  await expect(feedback(page)).toContainText('This item counts as practice');
  await expect(button(page, 'Show answer hint')).toBeHidden();
  await enterAnswer(page, 33);
  await expect(evidence(page)).toBeHidden();
  await button(page, 'Try a fresh problem').press('Enter');
  await enterAnswer(page, 729);
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');

  await button(page, 'See this concept in the skill tree').press('Enter');
  const prerequisites = page.locator('.tree-col').first();
  await expect(prerequisites.getByRole('button', { name: /The Twin Waterwheels/ })).toBeVisible();
  await expect(prerequisites.getByRole('button', { name: /The Doubling Vault/ })).toBeVisible();
  await expect(page.locator('.tree-col').last().getByRole('button', { name: /The Repeating Span/ })).toBeVisible();
  await button(page, 'Open quest').press('Enter');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('125 XP');
});
