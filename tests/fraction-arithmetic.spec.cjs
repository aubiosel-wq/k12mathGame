const { test, expect } = require('@playwright/test');

test('arithmetic lesson links and the Skill Tree preserve prior XP and evidence', async ({ page }) => {
  await page.addInitScript(() => {
    if (localStorage.getItem('mathlands-player-v1')) return;
    localStorage.setItem('mathlands-player-v1', JSON.stringify({
      complete: { '4-fraction-sum': 1700000000000, '5-fraction-add': 1700000000000 },
      trailWins: { 'starlight:1': 1700000000000 }
    }));
    localStorage.setItem('mathlands-fraction-evidence-v1', JSON.stringify({
      '4-equivalent': 'independently-demonstrated'
    }));
  });
  await page.goto('/#tree/4-fraction-sum');
  const records = page.getByRole('region', { name: 'Fraction lesson evidence' });
  const skill = title => records.getByRole('listitem').filter({ hasText: title });
  await expect(skill('The Common Landing')).toContainText('Independently demonstrated');
  await expect(skill('Refill the Water Skins')).toContainText('No evidence yet');
  await expect(skill('The Joined Footpaths')).toContainText('No evidence yet');
  await expect(page.locator('.head-stat.xp')).toContainText('125 XP');

  await page.getByRole('button', { name: 'Open quest' }).press('Enter');
  const path = page.getByRole('navigation', { name: 'Fraction lesson sequence' });
  await expect(path.getByRole('link', { name: 'The Joined Footpaths' })).toHaveAttribute('href', '#lesson/5-fraction-add');
  await path.getByRole('link', { name: 'The Joined Footpaths' }).press('Enter');
  await expect(page.getByRole('heading', { name: 'The Joined Footpaths', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'See this concept in the skill tree' }).press('Enter');
  await expect(skill('Refill the Water Skins')).toContainText('Introduced');
  await expect(skill('The Joined Footpaths')).toContainText('Introduced');
  await expect(page.locator('.head-stat.xp')).toContainText('125 XP');
});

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
  async function steps(direction, count) {
    for (let i = 0; i < count; i++) await press('Move one unit ' + direction);
  }
  const sharedDenominator = () => page.getByRole('combobox', { name: 'Common denominator', exact: true });
  async function rename(first, second) {
    await fill('First renamed numerator', first);
    await fill('Second renamed numerator', second);
    await press('Build the common units');
  }
  const record = title => page.getByRole('region', { name: 'Fraction lesson evidence' })
    .getByRole('listitem').filter({ hasText: title });
  return { press, feedback, answer, steps, sharedDenominator, rename, record };
}

test.describe('lantern arithmetic at 390 px', () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });

  test('build and subtract equal units across one whole, then transfer both operations', async ({ page }) => {
    await page.goto('/#lesson/4-fraction-sum');
    const rail = workshop(page);

    await rail.steps('right', 1);
    await page.reload();
    await rail.steps('right', 1);
    await rail.answer(5, 4, 'Check the rail');
    await expect(rail.feedback).toBeFocused();
    await rail.press('Practice subtraction');
    await rail.steps('left', 5);
    await rail.answer(2, 6, 'Check the rail');
    await rail.press('Try on your own');
    await rail.answer(11, 8, 'Check my answer');
    await rail.press('Try subtraction transfer');
    await rail.answer(6, 8, 'Check my answer');
    await expect(page.getByRole('heading', { name: 'Transfer complete' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

    await rail.press('See this concept in the skill tree');
    await page.reload();
    await expect(rail.record('Refill the Water Skins')).toContainText('Independently demonstrated');
    await expect(page.locator('.head-stat.xp')).toContainText('50 XP');
  });

  test('build common denominators without moving operands and earn credit after an aided transfer', async ({ page }) => {
    await page.goto('/#lesson/5-fraction-add');
    const rail = workshop(page);
    const first = page.getByRole('figure', { name: 'Starting length', exact: true });
    const second = page.getByRole('figure', { name: 'Length to add', exact: true });
    const firstMark = await first.getAttribute('data-fr-mark');
    const secondMark = await second.getAttribute('data-fr-mark');
    await rail.sharedDenominator().selectOption('5');
    await rail.rename(1, 1);
    await expect(rail.feedback).toContainText('divisible by 2 and 3');
    await rail.sharedDenominator().selectOption('6');
    await rail.rename(3, 2);
    await expect(first.getByText('3/6', { exact: true })).toBeVisible();
    await expect(second.getByText('2/6', { exact: true })).toBeVisible();
    await expect(first).toHaveAttribute('data-fr-mark', firstMark);
    await expect(second).toHaveAttribute('data-fr-mark', secondMark);
    await expect(first).toHaveAttribute('data-fr-whole', '48');
    await expect(second).toHaveAttribute('data-fr-whole', '48');
    await rail.steps('right', 2);
    await rail.answer(5, 6, 'Check the rail');
    await rail.press('Practice subtraction');

    await rail.sharedDenominator().selectOption('12');
    await rail.rename(9, 2);
    await rail.steps('left', 2);
    await rail.answer(7, 12, 'Check the rail');
    await rail.press('Try on your own');
    await rail.answer(10, 12, 'Check my answer');
    await expect(rail.feedback).toBeFocused();
    await page.reload();
    await rail.answer(11, 12, 'Check my answer');
    await rail.press('Try subtraction transfer');
    await rail.press('Get a hint');
    await page.reload();
    await rail.answer(7, 12, 'Check my answer');
    await expect(page.getByRole('heading', { name: 'Transfer complete' })).toBeVisible();
    await rail.press('See this concept in the skill tree');
    await expect(rail.record('The Joined Footpaths')).toContainText('Practiced');
    await expect(page.locator('.head-stat.xp')).toContainText('50 XP');

    await rail.press('Open quest');
    await rail.press('Try a new addition problem');
    await rail.answer(7, 10, 'Check my answer');
    await rail.press('Try a new subtraction problem');
    await rail.answer(5, 12, 'Check my answer');
    await rail.press('See this concept in the skill tree');
    await expect(rail.record('The Joined Footpaths')).toContainText('Independently demonstrated');
    await expect(page.locator('.head-stat.xp')).toContainText('50 XP');
  });
});
