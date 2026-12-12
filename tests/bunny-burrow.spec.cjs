const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', hasTouch: true });

const url = '/#lesson/k-join';
const key = 'mathlands-player-v1';
const saved = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
const button = (scope, name) => scope.getByRole('button', { name, exact: typeof name === 'string' });
const xp = page => page.getByRole('group', { name: 'Experience earned' });
const model = page => page.getByRole('region', { name: 'Interactive mathematics model' });
const places = ['at the burrow', 'hopping over'];
const part = (page, index) => model(page).getByRole('slider', { name: 'Bunnies ' + places[index] });

async function tabTo(page, target, reverse = false) {
  for (let step = 0; step < 40 && !await target.evaluate(el => el === document.activeElement); step++) {
    await page.keyboard.press(reverse ? 'Shift+Tab' : 'Tab');
  }
  await expect(target).toBeFocused();
  expect(await target.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none')).toBe(true);
}

async function checkFrame(page, a, b) {
  const lab = model(page);
  const total = a + b;
  const bunnies = n => n + (n === 1 ? ' bunny' : ' bunnies');
  await expect(lab.getByRole('img')).toHaveAccessibleName(
    bunnies(a) + ' at the burrow, then ' + bunnies(b) + ' hopping over. ' +
    bunnies(total) + ' in all. ' + (10 - total) + (total === 9 ? ' empty spot.' : ' empty spots.'));
  await expect(lab.getByRole('status')).toContainText(a + ' + ' + b + ' = ' + total);
  await expect(lab.getByRole('status')).toContainText((10 - total) + ' more to make 10.');
  const marks = await lab.locator('[data-bunny]').evaluateAll(nodes => nodes.map(node => ({
    part: node.dataset.bunny, number: Number(node.textContent), visible: node.getBoundingClientRect().width > 0,
  })));
  expect(marks).toEqual(Array.from({ length: total }, (_, i) => ({
    part: i < a ? 'there' : 'arriving', number: i + 1, visible: true,
  })));
  for (const [index, value] of [a, b].entries()) {
    await expect(part(page, index)).toHaveValue(String(value));
    await expect(part(page, index)).toHaveAttribute('aria-valuetext', String(value));
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
}

for (const input of ['keyboard', 'touch']) {
  test('Bunny Burrow joins both parts and protects ten spaces by ' + input, async ({ page }) => {
    const touch = input === 'touch';
    await page.goto(url);
    await expect(page.getByText(/Two bunnies sit by the burrow. Three hop over/)).toBeVisible();
    if (touch) await button(page, 'Explore').tap();
    else {
      await tabTo(page, button(page, 'Explore'));
      await page.keyboard.press('Enter');
    }
    const lab = model(page);
    const status = lab.getByRole('status');
    await expect(status).toHaveAttribute('aria-live', 'polite');
    await expect(status).toContainText('2 sit at the burrow. 3 hop over. 5 in all.');
    await expect(lab.getByRole('slider')).toHaveCount(2);
    expect(await lab.ariaSnapshot()).not.toMatch(/Groups|Items per group|groups of|Count across/i);
    expect(await lab.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    const before = await saved(page);
    let previous = 0;
    async function change(index, by) {
      const slider = part(page, index);
      const up = by > 0;
      if (!touch) await tabTo(page, slider, previous > index);
      for (let i = 0; i < Math.abs(by); i++) {
        if (touch) {
          const action = button(lab, 'One ' + (up ? 'more' : 'fewer') + ' bunny ' + places[index]);
          const box = await action.boundingBox();
          expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(44);
          await action.tap();
        } else {
          await page.keyboard.press(up ? 'ArrowRight' : 'ArrowLeft');
          await expect(slider).toBeFocused();
        }
      }
      previous = index;
    }
    await checkFrame(page, 2, 3);
    await change(0, 1);
    await checkFrame(page, 3, 3);
    await change(1, 1);
    await checkFrame(page, 3, 4);
    await change(1, -1);
    await change(0, -1);
    await checkFrame(page, 2, 3);
    await change(0, -2);
    await checkFrame(page, 0, 3);
    await change(1, -3);
    await checkFrame(page, 0, 0);
    await change(0, 3);
    await checkFrame(page, 3, 0);
    await change(1, 2);
    await checkFrame(page, 3, 2);
    await change(0, 3);
    await change(1, 2);
    await checkFrame(page, 6, 4);
    for (const index of [0, 1]) {
      await change(index, 1);
      await expect(status).toContainText('Only 10 bunnies fit');
      await checkFrame(page, 6, 4);
    }
    await change(1, -1);
    await checkFrame(page, 6, 3);
    await expect(status).not.toContainText('Only 10');
    expect(await saved(page)).toEqual(before);
    expect(before.complete).toEqual({});
    await expect(xp(page)).toHaveText('0 XP');
  });
}

test('all 66 ordered pairs within ten agree with the rendered bunnies, sum and empty spaces', async ({ page }) => {
  await page.goto(url);
  await button(page, 'Explore').click();
  const first = part(page, 0);
  const second = part(page, 1);
  // A jump past the available space must not silently change either part.
  await first.press('End');
  await checkFrame(page, 2, 3);
  await expect(model(page).getByRole('status')).toContainText('Only 10 bunnies fit');
  await first.press('Home');
  let pairs = 0;
  for (let a = 0; a <= 10; a++) {
    await second.press('Home');
    if (a > 0) await first.press('ArrowRight');
    for (let b = 0; b <= 10 - a; b++) {
      if (b > 0) await second.press('ArrowRight');
      await checkFrame(page, a, b);
      pairs++;
    }
  }
  expect(pairs).toBe(66);
  await first.press('ArrowRight');
  await expect(model(page).getByRole('status')).toContainText('Only 10 bunnies fit');
  await checkFrame(page, 10, 0);
});

test('the v31 Bunny Burrow save resumes shells, preserves grading and earns 50 XP once', async ({ page }) => {
  // Session captured after answering the duck question on da5d298.
  const session = { step: 2, approach: 0, index: 1, solved: false };
  await page.addInitScript(({ key, session }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ sessions: { 'k-join': session } }));
  }, { key, session });
  await page.goto(url);
  const shells = page.getByRole('heading', { name: /Six shells fill part of a ten-shell box/ });
  await expect(shells).toBeVisible();
  await button(page, 'Explore').click();
  await part(page, 0).press('ArrowRight');
  await button(page, 'Start challenge').click();
  await page.reload();
  await expect(shells).toBeVisible();
  expect((await saved(page)).sessions['k-join']).toEqual(session);
  await button(page, /B\s*5$/).click();
  await expect(page.getByText(/Try again\. You can revisit/).first()).toBeVisible();
  await expect(xp(page)).toHaveText('0 XP');
  async function finish() {
    await button(page, /A\s*4$/).click();
    await button(page, 'Complete quest').click();
    await expect(page).toHaveURL(/#victory\/k-join$/);
    await expect(xp(page)).toHaveText('50 XP');
  }
  await finish();
  await expect(page.getByText('+50 XP earned', { exact: true })).toBeVisible();
  const completed = (await saved(page)).complete;
  expect(completed['k-join']).toBeTruthy();
  await page.goto('/#journal');
  await page.getByRole('searchbox', { name: 'Search quests' }).fill('The Bunny Burrow');
  await button(page, /The Bunny Burrow.*Completed/).click();
  await button(page, 'Challenge').click();
  await expect(page.getByRole('heading', { name: /Five ducks float/ })).toBeVisible();
  await button(page, /D\s*3$/).click();
  await button(page, 'Next challenge').click();
  await expect(shells).toBeVisible();
  await finish();
  await expect(page.getByText('Practice complete', { exact: true })).toBeVisible();
  expect((await saved(page)).complete).toEqual(completed);
});

test('Counting the Meadow and the three equal-group models keep their own controls', async ({ page }) => {
  await page.goto('/#lesson/k-count');
  const lab = model(page);
  await button(page, 'Explore').click();
  for (let count = 1; count <= 5; count++) {
    await button(lab, 'Count one daisy').tap();
    await expect(lab).toContainText(count + ' of 5 daisies counted');
  }
  await button(lab, 'Count again').tap();
  await expect(lab).toContainText('0 of 5 daisies counted');
  for (const [id, groups, size] of [['k-trail', 2, 10], ['2-arrays', 3, 4], ['3-groups', 4, 6]]) {
    await page.goto('/#lesson/' + id);
    await button(page, 'Explore').click();
    const rows = lab.getByRole('slider', { name: 'Groups', exact: true });
    const items = lab.getByRole('slider', { name: 'Items per group' });
    await expect(rows).toHaveValue(String(groups));
    await expect(items).toHaveValue(String(size));
    await expect(lab).toContainText(groups + ' groups of ' + size + ' = ' + groups * size);
    await rows.press('ArrowRight');
    await expect(lab).toContainText((groups + 1) + ' groups of ' + size + ' = ' + (groups + 1) * size);
    await expect(part(page, 0)).toHaveCount(0);
  }
});
