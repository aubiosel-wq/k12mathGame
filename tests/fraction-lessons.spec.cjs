const { test, expect } = require('@playwright/test');

test('ordinary lesson answers submitted by keyboard announce feedback and move focus', async ({ page }) => {
  await page.goto('/#lesson/k-count');
  await page.getByRole('button', { name: 'Challenge', exact: true }).press('Enter');
  await page.getByRole('button', { name: 'A 2', exact: true }).press('Enter');
  await expect(page.locator('.feedback.retry')).toBeFocused();
  await expect(page.locator('#lesson-result')).toContainText('Try again.');
  await page.getByRole('button', { name: 'B 3', exact: true }).press('Space');
  await expect(page.getByRole('button', { name: 'Next challenge' })).toBeFocused();
  await expect(page.locator('#lesson-result')).toContainText('One, two, three.');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: /You count five pebbles/ })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'A 4', exact: true })).toBeFocused();
});

test('legacy lesson and expedition completions retain XP without independent evidence', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('mathlands-player-v1')) return;
    localStorage.setItem('mathlands-player-v1', JSON.stringify({
      name: 'Returning Explorer',
      complete: { '3-fractions': 1700000000000, 'k-count': 1700000000000 },
      trailWins: { 'starlight:1': 1700000000000, 'starlight:2': 1700000000000 },
      sessions: { '3-fractions': { finished: true, step: 2, reward: 50 } }
    }));
  });
  await page.goto('/#tree/3-fractions');
  await expect(page.getByRole('button', { name: 'Profile and settings for Returning Explorer' })).toBeVisible();
  await expect(page.locator('.head-stat.xp')).toContainText('150 XP');
  const firstSkill = page.getByRole('region', { name: 'Fraction lesson evidence' })
    .getByRole('listitem').filter({ hasText: 'The First Fraction Ferry' });
  await expect(firstSkill).toContainText('No evidence yet');
  await page.getByRole('button', { name: 'Open quest' }).press('Enter');
  await expect(page.getByRole('heading', { name: 'Carry a mark to the ferry' })).toBeVisible();
  await page.goto('/#tree/3-fractions');
  await expect(firstSkill).toContainText('Introduced');
  await expect(page.locator('.head-stat.xp')).toContainText('150 XP');
});

async function fraction(page, numerator, denominator) {
  for (const [name, value] of [['Numerator', numerator], ['Denominator', denominator]]) {
    if (value === undefined) continue;
    const field = page.getByRole('spinbutton', { name, exact: true });
    await field.press('ControlOrMeta+a');
    await field.pressSequentially(String(value));
  }
}

test('the bracelet transfer accepts 4/10 after completing the ramp', async ({ page }) => {
  await page.goto('/#lesson/3-fractions');
  const button = name => page.getByRole('button', { name, exact: true });
  const complete = page.getByRole('heading', { name: 'Transfer complete' });
  await page.getByRole('combobox', { name: 'Number of spaces' }).selectOption('4');
  await button('Place mark after 3 spaces').click();
  await fraction(page, 3, 4);
  await button('Check the rail').click();
  await button('Try on your own').click();

  await expect(page.getByText(/supply ramp/)).toBeVisible();
  await fraction(page, 5, 6);
  await button('Check my answer').click();
  await expect(complete).toBeVisible();
  await button('Try a new problem').click();

  await expect(page.getByText(/bracelet/)).toBeVisible();
  await fraction(page, 4, 0);
  await button('Check my answer').click();
  const denominator = page.getByRole('spinbutton', { name: 'Denominator', exact: true });
  await expect(denominator).toBeFocused();
  expect(await denominator.evaluate(input => input.validity.rangeUnderflow && Boolean(input.validationMessage))).toBe(true);
  await expect(complete).toBeHidden();
  await fraction(page, 4, 10);
  await button('Check my answer').click();
  await expect(complete).toBeVisible();
  await page.reload();
  await expect(complete).toBeVisible();
  await expect(page.locator('.head-stat.xp')).toContainText('50 XP');
});

test.describe('fraction sequence at 390 px', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('keyboard repairs lead to a new transfer and persistent independent evidence', async ({ page }) => {
    await page.goto('/#lesson/3-fractions');
    const button = name => page.getByRole('button', { name, exact: true });
    const field = name => page.getByRole('combobox', { name, exact: true });
    const feedback = page.locator('[data-fr-focus="feedback"]');
    const whole = page.locator('[data-fr-model]');
    await expect(page.getByRole('heading', { name: 'Carry a mark to the ferry' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

    await field('Number of spaces').press('Home');
    for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowDown');
    await expect(field('Number of spaces')).toHaveValue('4');
    await button('Add one unit fraction').press('Enter');
    await expect(whole.getByText('1/4', { exact: true })).toBeVisible();
    await button('Place mark after 3 spaces').press('Enter');
    await expect(whole).toHaveAttribute('data-fr-mark', '0.75');

    await field('Reference whole').press('End');
    await fraction(page, 3, 4);
    await button('Check the rail').press('Enter');
    await expect(feedback).toBeFocused();
    await expect(feedback).toContainText('Your reference ends before');
    await field('Reference whole').press('Home');
    await button('Use Neri’s rough cuts').press('Enter');
    await button('Check the rail').press('Enter');
    await expect(feedback).toContainText('different lengths');
    await button('Space the cuts equally').press('Enter');
    await fraction(page, 4, 3);
    await button('Check the rail').press('Enter');
    await expect(feedback).toContainText('counts are switched');
    await page.reload();
    await expect(feedback).toContainText('counts are switched');
    await button('Use marked spaces on top').press('Space');
    await button('Use all spaces on bottom').press('Enter');
    await button('Check the rail').press('Enter');
    await expect(feedback).toContainText('Three steps of 1/4');
    await button('Try on your own').press('Enter');
    await expect(page.getByText(/supply ramp/)).toBeVisible();
    await button('Get a hint').press('Enter');
    await page.reload();
    await fraction(page, 10, 12);
    await button('Check my answer').press('Enter');
    await expect(feedback).toContainText('Try a new problem');
    await expect(page.locator('.head-stat.xp')).toContainText('50 XP');

    await button('See this concept in the skill tree').press('Enter');
    const skill = page.getByRole('region', { name: 'Fraction lesson evidence' })
      .getByRole('listitem').filter({ hasText: 'The First Fraction Ferry' });
    await expect(skill).toContainText('Practiced');
    await button('Open quest').press('Enter');
    await button('Try a new problem').press('Enter');
    await expect(page.getByText(/bracelet/)).toBeVisible();
    await fraction(page, 4, 10);
    await button('Check my answer').press('Enter');
    await expect(feedback).toContainText('demonstrated this skill independently');
    await page.keyboard.press('Enter');
    await expect(page.locator('.head-stat.xp')).toContainText('50 XP');
    await button('See this concept in the skill tree').press('Enter');
    await page.reload();
    await expect(skill).toContainText('Independently demonstrated');
    await expect(page.locator('.head-stat.xp')).toContainText('50 XP');
  });

  test('equivalence keeps the marker fixed while the equal units and notation change', async ({ page }) => {
    await page.goto('/#lesson/3-equivalence');
    const model = page.locator('[data-fr-model]');
    await expect(model).toHaveAttribute('data-fr-whole', '48');
    await expect(model).toHaveAttribute('data-fr-mark', '0.75');
    await expect(model.getByText('3/4', { exact: true })).toBeVisible();
    await expect(model.getByText('36 cm marked', { exact: true })).toBeVisible();
    await page.getByRole('button', { name: 'Split each fourth in two' }).press('Enter');
    await expect(model).toHaveAttribute('data-fr-mark', '0.75');
    await expect(model.getByText('6/8', { exact: true })).toBeVisible();
    await expect(model.getByText('36 cm marked', { exact: true })).toBeVisible();
    await fraction(page, 6, 8);
    await page.getByRole('button', { name: 'Check the rail' }).press('Enter');
    await page.getByRole('button', { name: 'Try on your own' }).press('Enter');
    await fraction(page, 2);
    await page.getByRole('button', { name: 'Check my answer' }).press('Enter');
    await expect(page.getByRole('heading', { name: 'Transfer complete' })).toBeVisible();

    await page.getByRole('link', { name: 'The Common Landing' }).press('Enter');
    await page.getByRole('button', { name: 'Use twelfths' }).press('Enter');
    await expect(page.locator('[data-fr-model]').first().getByText('9/12', { exact: true })).toBeVisible();
    await expect(page.locator('[data-fr-model]').last().getByText('8/12', { exact: true })).toBeVisible();
    await fraction(page, 3, 4);
    await page.getByRole('combobox', { name: 'Compare A and B' }).press('End');
    await page.getByRole('button', { name: 'Check the rail' }).press('Enter');
    const feedback = page.locator('[data-fr-focus="feedback"]');
    await expect(feedback).toBeFocused();
    await expect(feedback).toContainText(/correct.*in twelfths/);
    await fraction(page, 9, 12);
    await page.getByRole('button', { name: 'Check the rail' }).press('Enter');
    await page.getByRole('button', { name: 'Try on your own' }).press('Enter');
    await expect(page.getByText(/water tanks/)).toBeVisible();
    await fraction(page, 8, 12);
    await page.getByRole('combobox', { name: 'Compare A and B' }).press('End');
    await page.getByRole('button', { name: 'Check my answer' }).press('Enter');
    await expect(page.getByRole('heading', { name: 'Transfer complete' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  });
});
