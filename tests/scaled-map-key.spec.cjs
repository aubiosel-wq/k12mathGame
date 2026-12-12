const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });

const lesson = '/#lesson/3-data';
const key = 'mathlands-player-v1';
const readSave = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
const xp = page => page.getByRole('group', { name: 'Experience earned' });
const lab = page => page.getByRole('region', { name: 'Interactive mathematics model' });
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
const slider = (page, i) => page.getByRole('slider', { name: ['Groups', 'Items per group'][i], exact: true });
const lengths = new Map([[8, '2'], [9, '2¼'], [10, '2½'], [11, '2¾'], [12, '3']]);
const tick = (page, q) => page.getByRole('radio', { name: lengths.get(q) + ' inches', exact: true });
const word = (n, noun) => n + ' ' + noun + (n === 1 ? '' : 's');

async function tabTo(page, control, reverse = false) {
  for (let i = 0; i < 45 && !await control.evaluate(el => el === document.activeElement); i++) {
    await page.keyboard.press(reverse ? 'Shift+Tab' : 'Tab');
  }
  await expect(control).toBeFocused();
  expect(await control.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none')).toBe(true);
}

async function checkBooks(page, count, scale) {
  const model = lab(page);
  const total = count * scale;
  const keyText = 'One star stands for ' + word(scale, 'book') + '.';
  const stars = word(count, 'star');
  const books = word(total, 'book') + ' in all.';
  await expect(button(page, 'Picture graph')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Line plot')).toHaveAttribute('aria-pressed', 'false');
  await expect(model.getByRole('radio')).toHaveCount(0);
  await expect(model.locator('.mlm-caption:visible')).toHaveText(stars + (count === 1 ? ' shows ' : ' show ') + books);
  await expect(model.locator('.mlm-book-key')).toHaveText(keyText);
  const picture = model.getByRole('img');
  await expect(picture).toHaveAccessibleName(stars + '. ' + keyText + ' ' + books);
  // Count the separate star symbols and book spines, independently of the product.
  const sizes = await picture.locator('[data-star]').evaluateAll(nodes => nodes.map(node => {
    const rect = node.getBoundingClientRect();
    return [rect.left, rect.right, rect.height];
  }));
  expect(sizes).toHaveLength(count);
  expect(sizes.every(([left, right, height], i) =>
    right - left > 30 && height > 30 && (!i || left >= sizes[i - 1][1] - .1))).toBe(true);
  await expect(model.locator('.mlm-book-key svg path')).toHaveCount(scale);
  await expect(model.getByRole('status')).toContainText(count + ' × ' + scale + ' = ' + total);
  await expect(model.getByRole('status')).toContainText(word(count, 'group') + ' of ' + scale + ' = ' + word(total, 'book'));
  await expect(slider(page, 0)).toHaveValue(String(count));
  await expect(slider(page, 1)).toHaveValue(String(scale));
  await expect(slider(page, 0)).toHaveAttribute('aria-valuetext', stars);
  await expect(slider(page, 1)).toHaveAttribute('aria-valuetext', word(scale, 'book'));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
}

async function checkNails(page, quarters, selected) {
  const model = lab(page);
  const plot = model.getByRole('img', { name: 'Nail length line plot' });
  await expect(button(page, 'Line plot')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Picture graph')).toHaveAttribute('aria-pressed', 'false');
  await expect(model.getByRole('slider')).toHaveCount(0);
  await expect(tick(page, selected)).toBeChecked();
  const view = await model.evaluate(el => {
    const center = node => {
      const rect = node.getBoundingClientRect();
      return rect.x + rect.width / 2;
    };
    const ticks = [...el.querySelectorAll('input[type=radio]')];
    return {
      labels: ticks.map(t => t.parentElement.innerText.trim()),
      centers: ticks.map(center),
      fontSizes: ticks.map(t => parseFloat(getComputedStyle(t.nextElementSibling).fontSize)),
      stacks: [...el.querySelectorAll('[data-length]')].map(stack => [...stack.children].map(x => ({
        value: x.innerText, center: center(x), y: x.getBoundingClientRect().top,
        visible: x.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && x.offsetHeight >= 14,
      }))),
      rows: [...el.querySelectorAll('tbody tr')].map(tr => [tr.cells[0].textContent, Number(tr.cells[1].textContent)]),
      total: Number(el.querySelector('tfoot td').textContent),
      width: document.documentElement.scrollWidth,
    };
  });
  const rows = [...lengths].map(([q, label]) => [label, quarters.filter(value => value === q).length]);
  expect(view.width).toBeLessThanOrEqual(390);
  expect(view.rows).toEqual(rows);
  expect(view.total).toBe(quarters.length);
  expect(view.labels).toEqual([...lengths.values()]);
  expect(view.fontSizes.every(n => n >= 16)).toBe(true);
  expect(view.stacks.map(stack => stack.length)).toEqual(rows.map(row => row[1]));
  const spacing = (view.centers.at(-1) - view.centers[0]) / 4;
  expect(spacing).toBeGreaterThan(44);
  for (const [i, stack] of view.stacks.entries()) {
    expect(Math.abs(view.centers[i] - view.centers[0] - i * spacing)).toBeLessThan(1);
    for (const [j, mark] of stack.entries()) {
      expect(mark.value).toBe('X');
      expect(mark.visible).toBe(true);
      expect(Math.abs(mark.center - view.centers[i])).toBeLessThan(1);
      if (j) expect(stack[j - 1].y - mark.y).toBeGreaterThanOrEqual(14);
    }
  }
  const words = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
  const spoken = rows.map(([length, n]) => words[n] +
    (n === 1 ? ' nail measures ' : n ? ' nails each measure ' : ' nails measure ') + length + ' inches.');
  const total = word(quarters.length, 'nail') + ' in all.';
  await expect(plot).toHaveAccessibleDescription(['Each X stands for one nail.', total, ...spoken].join(' '));
  await expect(model.getByRole('status')).toContainText(spoken[selected - 8]);
  await expect(model.getByRole('status')).toContainText(total);
}

for (const input of ['keyboard', 'touch']) {
  test('switch between stars and nails without losing either draft by ' + input, async ({ page }) => {
    const touch = input === 'touch';
    const model = lab(page);
    const sample = [];
    async function activate(control, reverse = false) {
      if (touch) return control.tap();
      await tabTo(page, control, reverse);
      await page.keyboard.press('Enter');
    }
    const press = (name, reverse) => activate(button(page, name), reverse);
    async function select(q, reverse = true) {
      if (touch) await tick(page, q).tap();
      else {
        const current = model.getByRole('radio', { checked: true });
        await tabTo(page, current, reverse);
        const currentLabel = await current.evaluate(el => el.parentElement.innerText.trim());
        const was = [...lengths].find(([, text]) => text === currentLabel)[0];
        for (let i = 0; i < Math.abs(q - was); i++) await page.keyboard.press(q < was ? 'ArrowLeft' : 'ArrowRight');
        await tabTo(page, tick(page, q));
      }
      await checkNails(page, sample, q);
    }
    async function record(q) {
      await press('Record nail');
      sample.push(q);
      await checkNails(page, sample, q);
      await expect(model.getByRole('status')).toContainText('Recorded ' + lengths.get(q) + ' inches.');
    }
    async function undo() {
      const last = sample.pop();
      await press('Undo');
      await checkNails(page, sample, last);
      await expect(model.getByRole('status')).toContainText('Removed ' + lengths.get(last) + ' inches.');
    }
    const values = [4, 5];
    async function change(i, to) {
      if (!touch) await tabTo(page, slider(page, i));
      while (values[i] !== to) {
        const up = to > values[i];
        if (touch) await press('One ' + (up ? 'more ' : 'fewer ') + (i ? 'book per star' : 'star'));
        else await page.keyboard.press(up ? 'ArrowRight' : 'ArrowLeft');
        values[i] += up ? 1 : -1;
        await checkBooks(page, ...values);
      }
    }

    await page.goto(lesson);
    await press('Picture it');
    await expect(page.locator('.explanation')).toContainText('halves or quarters of an inch');
    await press('Explore');
    const before = await readSave(page);
    await expect(model.getByRole('group', { name: 'Choose a graph' })).toBeVisible();
    await expect(model.getByRole('status')).toHaveAttribute('aria-live', 'polite');
    await checkBooks(page, 4, 5);
    await change(0, 6);
    await change(1, 4);
    await press('Line plot', true);
    await expect(model.getByRole('radiogroup', { name: 'Nail length (inches)' })).toBeVisible();
    await expect(tick(page, 10)).toHaveAccessibleDescription('Two and a half inches');
    await expect(model.getByRole('status')).toHaveAttribute('aria-live', 'polite');
    await expect(model.getByText('Each X stands for one nail.', { exact: true })).toBeVisible();
    await checkNails(page, [], 8);
    await select(10, false);
    for (let i = 0; i < 3; i++) await record(10);
    await expect(model.getByRole('status')).toContainText('Three nails each measure 2½ inches.');
    await select(9);
    await record(9);
    await select(11);
    await record(11);
    await press('Picture graph', true);
    await checkBooks(page, 6, 4);
    await change(1, 5);
    await press('Line plot', true);
    await checkNails(page, sample, 11);
    await select(8, false);
    await undo();
    await press('Clear');
    sample.length = 0;
    await checkNails(page, [], 11);
    await press('Undo', true);
    await expect(model.getByRole('status')).toContainText('Nothing to undo.');
    await select(8);
    await record(8);
    await select(12);
    await record(12);
    await press('Picture graph', true);
    await checkBooks(page, 6, 5);
    await press('Reset');
    await checkBooks(page, 4, 5);
    values[0] = 4;
    await change(0, 1);
    await change(1, 1);
    await expect(button(page, 'One fewer star')).toBeDisabled();
    await expect(button(page, 'One fewer book per star')).toBeDisabled();
    await change(0, 6);
    await change(1, 12);
    await expect(button(page, 'One more star')).toBeDisabled();
    await expect(button(page, 'One more book per star')).toBeDisabled();
    await press('Line plot', true);
    await checkNails(page, [8, 12], 12);
    await press('Reset');
    sample.length = 0;
    await checkNails(page, [], 8);
    await expect(model.getByRole('status')).toContainText('Empty plot restored.');
    await select(10);
    for (let i = 0; i < 8; i++) await record(10);
    await press('Record nail');
    await expect(model.getByRole('status')).toContainText('Only 8 fit. Undo one first.');
    await checkNails(page, sample, 10);
    await undo();
    await select(12);
    await record(12);
    await activate(model.getByText('Counts by length', { exact: true }));
    await expect(model.getByRole('table', { name: 'Nail counts by length' })).toBeVisible();
    await checkNails(page, sample, 12);
    await press('Picture graph', true);
    await checkBooks(page, 6, 12);
    expect(await model.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    expect(await readSave(page)).toEqual(before);
    expect(before.complete).toEqual({});
    await expect(xp(page)).toHaveText('0 XP');
  });
}

test('all 25 quarter-inch pairs match the chart, counts and text including empty ticks', async ({ page }) => {
  await page.goto(lesson);
  await button(page, 'Explore').click();
  await button(page, 'Line plot').click();
  for (const a of lengths.keys()) {
    for (const b of lengths.keys()) {
      await button(page, 'Clear').click();
      for (const q of [a, b]) {
        await tick(page, q).check();
        await button(page, 'Record nail').click();
      }
      await checkNails(page, [a, b], b);
    }
  }
});

test('all 72 picture keys agree with the captions, star counts and products', async ({ page }) => {
  await page.goto(lesson);
  await button(page, 'Explore').click();
  for (let count = 1; count <= 6; count++) {
    await slider(page, 0).press(count === 1 ? 'Home' : 'ArrowRight');
    for (let scale = 1; scale <= 12; scale++) {
      await slider(page, 1).press(scale === 1 ? 'Home' : 'ArrowRight');
      await checkBooks(page, count, scale);
    }
  }
});

test('saved nail question survives using both graphs, retry, reload and replay', async ({ page }) => {
  const session = { step: 2, approach: 1, index: 1, solved: false };
  await page.addInitScript(({ key, session }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ sessions: { '3-data': session } }));
  }, { key, session });
  await page.goto(lesson);
  const question = page.locator('[data-quiz-question]');
  await expect(question).toContainText('Three Xs stand above 2½ inches');
  await button(page, 'Explore').click();
  await slider(page, 0).press('End');
  await slider(page, 1).press('ArrowLeft');
  await checkBooks(page, 6, 4);
  await button(page, 'Line plot').click();
  await tick(page, 10).click();
  for (let i = 0; i < 3; i++) await button(page, 'Record nail').click();
  await checkNails(page, [10, 10, 10], 10);
  await button(page, 'Start challenge').click();
  await page.reload();
  await expect(question).toContainText('Three Xs stand above 2½ inches');
  expect((await readSave(page)).sessions['3-data']).toEqual(session);
  await button(page, /Two nails measure 3 inches/).click();
  await expect(page.locator('.feedback.retry')).toBeFocused();
  await expect(page.locator('.feedback.retry')).toContainText('Try again');
  await expect(xp(page)).toHaveText('0 XP');
  async function complete() {
    await button(page, /Three nails measure 2½ inches/).click();
    await button(page, 'Complete quest').click();
    await expect(page).toHaveURL(/#victory\/3-data$/);
    await expect(xp(page)).toHaveText('50 XP');
  }
  await complete();
  const completion = (await readSave(page)).complete;
  expect(completion['3-data']).toBeTruthy();
  await page.reload();
  await expect(xp(page)).toHaveText('50 XP');
  await page.goto('/#journal');
  await page.getByRole('searchbox', { name: 'Search quests' }).fill('The Scaled Map Key');
  await button(page, /The Scaled Map Key.*Completed/).click();
  await button(page, 'Challenge').click();
  await expect(question).toContainText('How many books?');
  await button(page, /24$/).click();
  await button(page, 'Next challenge').click();
  await complete();
  await expect(page.getByText('Practice complete', { exact: true })).toBeVisible();
  expect((await readSave(page)).complete).toEqual(completion);
});
