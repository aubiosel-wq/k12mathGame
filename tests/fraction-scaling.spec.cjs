const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

function workshop(page) {
  const button = name => page.getByRole('button', { name, exact: true });
  const press = name => button(name).press('Enter', { timeout: 7000 });
  const feedback = page.locator('[data-fr-focus="feedback"]');
  async function fill(name, value) {
    const field = page.getByRole('spinbutton', { name, exact: true });
    await field.press('ControlOrMeta+a');
    await field.pressSequentially(String(value));
  }
  async function answer(numerator, denominator, submit) {
    await fill('Numerator', numerator);
    await fill('Denominator', denominator);
    await press(submit);
  }
  async function partition(name, value) {
    const field = page.getByRole('combobox', { name, exact: true });
    await field.selectOption(String(value));
    await expect(field).toHaveValue(String(value));
  }
  async function pieces(name, count) {
    for (let i = 0; i < count; i++) await press(name);
  }
  const record = title => page.getByRole('region', { name: 'Fraction lesson evidence' })
    .getByRole('listitem').filter({ hasText: title });
  return { press, feedback, fill, answer, partition, pieces, record };
}

test('scale down and up, then demonstrate the skill on a fresh problem after a hint', async ({ page }) => {
  await page.goto('/#lesson/5-fraction-product');
  const rail = workshop(page);
  const model = page.locator('[data-fr-scaling-model]');
  const started = model.getByRole('figure', { name: 'Starting length', exact: true });
  const scaled = model.getByRole('figure', { name: 'Scaled length', exact: true });
  await rail.partition('Parts in the starting length', 4);
  await rail.pieces('Include one part', 2);
  await page.reload();
  await expect(model).toHaveAttribute('data-fs-marked', '2');
  await rail.press('Include one part');
  await expect(started).toHaveAttribute('data-fr-marked-cm', '32');
  await expect(scaled).toHaveAttribute('data-fr-marked-cm', '24');
  await expect(scaled).toHaveAttribute('data-fr-whole', '48');
  await rail.answer(1, 2, 'Check the rail');
  await expect(rail.feedback).toBeFocused();
  await rail.press('Practice scaling up');
  await rail.partition('Parts in the starting length', 3);
  await rail.pieces('Include one part', 4);
  await expect(started).toHaveAttribute('data-fr-marked-cm', '36');
  await expect(scaled).toHaveAttribute('data-fr-marked-cm', '48');
  await rail.answer(1, 1, 'Check the rail');
  await rail.press('Try on your own');

  await expect(page.getByText(/4\/5.*2\/3/)).toBeVisible();
  await rail.press('Get a hint');
  await page.reload();
  await rail.answer(8, 15, 'Check my answer');
  await rail.press('See this concept in the skill tree');
  await expect(rail.record('Part of the Garden')).toContainText('Practiced');
  await expect(page.locator('.head-stat.xp')).toContainText('50 XP');

  await rail.press('Open quest');
  await rail.press('Try a new problem');
  await expect(page.getByText(/3\/5.*3\/2/)).toBeVisible();
  await rail.answer(9, 10, 'Check my answer');
  await rail.press('See this concept in the skill tree');
  await page.reload();
  await expect(rail.record('Part of the Garden')).toContainText('Independently demonstrated');
  await expect(page.locator('.head-stat.xp')).toContainText('50 XP');
});

test('share one marked length and count unit-fraction groups at 390 px', async ({ page }) => {
  await page.goto('/#lesson/5-fraction-divide');
  const rail = workshop(page);
  await rail.partition('Number of shares', 3);
  await rail.press('Mark one share');
  const share = page.getByRole('figure', { name: 'One share', exact: true });
  await expect(share).toHaveAttribute('data-fr-whole', '48');
  await expect(share).toHaveAttribute('data-fr-marked-cm', '8');
  await rail.answer(1, 6, 'Check the rail');
  await rail.press('Practice counting groups');
  await rail.partition('Pieces per whole', 3);
  await rail.pieces('Pack one piece', 6);
  await expect(page.getByText('6 portions are marked.', { exact: false })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await rail.fill('Number of pieces', 6);
  await rail.press('Check the rail');
  await rail.press('Try on your own');
  await expect(page.getByText(/Four children split 1\/3/)).toBeVisible();
  await rail.answer(1, 12, 'Check my answer');
  await expect(rail.feedback).toBeFocused();
  await rail.press('See this concept in the skill tree');
  await expect(rail.record('Portions at the Dock')).toContainText('Independently demonstrated');
  await expect(page.locator('.head-stat.xp')).toContainText('50 XP');
});
