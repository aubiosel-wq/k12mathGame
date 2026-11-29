const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

test('measure and plot all rail samples, then earn credit from an independent plot', async ({ page }) => {
  await page.goto('/#lesson/5-plots');
  const button = name => page.getByRole('button', { name, exact: true });
  const press = name => button(name).press('Enter', { timeout: 7000 });
  const feedback = page.locator('[data-fr-focus="feedback"]');
  const measure = page.getByRole('combobox', { name: 'Measurement in eighths', exact: true });
  const plot = page.locator('[data-fp-plot]');
  const record = page.getByRole('region', { name: 'Fraction lesson evidence' })
    .getByRole('listitem').filter({ hasText: 'The Sample Bench' });

  async function answer(numerator, denominator, submit) {
    for (const [name, value] of [['Numerator', numerator], ['Denominator', denominator]]) {
      const field = page.getByRole('spinbutton', { name, exact: true });
      await field.pressSequentially(String(value));
    }
    await press(submit);
  }
  async function length(eighths) {
    await measure.press('Home');
    for (let i = 0; i <= eighths; i++) await measure.press('ArrowDown');
    await expect(measure).toHaveValue(String(eighths));
    await press('Check the measurement');
  }
  async function place(eighths) {
    await page.getByRole('button', { name: new RegExp('^Plot at ' + eighths + '/8\\b') }).press('Enter', { timeout: 7000 });
  }

  await expect(page.getByRole('link', { name: 'Measure Mesa lessons' })).toHaveAttribute('href', '#realm/2/lessons');
  await expect(page.getByText('Grade 5 · Measure Mesa')).toBeVisible();
  await expect(page.locator('[data-fp-measure] [data-fr-model]')).toHaveAttribute('data-fr-whole', '48');
  await length(3);
  await expect(feedback).toBeFocused();
  await length(2);
  await page.reload();
  await place(4);
  await expect(feedback).toContainText('Find 2/8');
  await expect(plot.locator('[data-fp-tick="4"]')).toHaveAttribute('data-fp-frequency', '0');
  await place(2);

  for (const eighths of [3, 3, 4, 6]) {
    await length(eighths);
    await place(eighths);
  }
  await expect(page.getByRole('heading', { name: 'Read your plot' })).toBeVisible();
  await expect(plot.locator('[data-fp-tick="3"]')).toHaveAttribute('data-fp-frequency', '2');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await answer(9, 4, 'Check the total');
  await answer(9, 20, 'Check the equal share');
  await press('Try on your own');
  await expect(page.getByText(/A kite maker joins every ribbon strip/)).toBeVisible();
  await expect(plot.locator('[data-fp-tick="2"]')).toHaveAttribute('data-fp-frequency', '2');
  await press('Get a hint');
  await page.reload();
  await answer(3, 2, 'Check my answer');
  await press('See this concept in the skill tree');
  await expect(record).toContainText('Practiced');
  await expect(page.locator('.head-stat.xp')).toContainText('50 XP');

  await press('Open quest');
  await press('Try a new problem');
  await answer(7, 16, 'Check my answer');
  await press('See this concept in the skill tree');
  await page.reload();
  await expect(record).toContainText('Independently demonstrated');
  await expect(page.locator('.head-stat.xp')).toContainText('50 XP');
});

test('the original Measure Mesa deep links and earned XP still work', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('mathlands-player-v1')) return;
    localStorage.setItem('mathlands-player-v1', JSON.stringify({
      complete: { '5-plots': 1700000000000 },
      trailWins: { 'starlight:1': 1700000000000 }
    }));
  });
  await page.goto('/#lesson/5-fraction-divide');
  const sequence = page.getByRole('navigation', { name: 'Fraction lesson sequence' });
  await sequence.getByRole('link', { name: 'The Sample Bench' }).press('Enter');
  await expect(page).toHaveURL(/#lesson\/5-plots$/);
  await expect(page.getByRole('heading', { name: 'The Sample Bench' })).toBeVisible();
  await expect(page.locator('.head-stat.xp')).toContainText('75 XP');
  await page.getByRole('link', { name: 'Measure Mesa lessons' }).press('Enter');
  await expect(page).toHaveURL(/#realm\/2\/lessons$/);
  await expect(page.getByRole('heading', { name: 'Measure Mesa' })).toBeVisible();
  await page.goto('/#victory/5-plots');
  await expect(page.getByText('You completed this quest in Measure Mesa.')).toBeVisible();
});
