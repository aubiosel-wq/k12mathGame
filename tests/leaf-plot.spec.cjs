const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });

const lesson = '/#lesson/2-graphs';
const key = 'mathlands-player-v1';
const readSave = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
const xp = page => page.getByRole('group', { name: 'Experience earned' });
const button = (scope, name) => scope.getByRole('button', { name, exact: typeof name === 'string' });
const tick = (scope, n) => scope.getByRole('radio', { name: n + ' cm', exact: true });

async function tabTo(page, control, backwards = false) {
  for (let i = 0; i < 44 && !await control.evaluate(el => el === document.activeElement); i++) {
    await page.keyboard.press(backwards ? 'Shift+Tab' : 'Tab');
  }
  await expect(control).toBeFocused();
  expect(await control.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none')).toBe(true);
}

// Count the individual Xs and read the numeric table independently of the lesson's tally.
async function checkPlot(page, lab, observations) {
  const lengths = Array.from({ length: 10 }, (_, i) => i + 1);
  const counts = lengths.map(cm => observations.filter(value => value === cm).length);
  const plot = lab.getByRole('img', { name: 'Leaf length line plot' });
  const stacks = await plot.locator('[data-length]').evaluateAll(nodes => nodes.map(node => ({
    cm: Number(node.dataset.length),
    marks: [...node.children].map(mark => {
      const { x, y, width, height } = mark.getBoundingClientRect();
      return { text: mark.innerText, center: x + width / 2, y, width, height };
    }),
  })));
  const centers = await lab.getByRole('radio').evaluateAll(nodes => nodes.map(node => {
    const { x, width } = node.getBoundingClientRect();
    return x + width / 2;
  }));
  expect(stacks.map(stack => stack.cm)).toEqual(lengths);
  expect(stacks.map(stack => stack.marks.length)).toEqual(counts);
  for (const [i, { marks }] of stacks.entries()) {
    for (const [j, mark] of marks.entries()) {
      expect(mark.text).toBe('X');
      expect(mark.width).toBeGreaterThan(0);
      expect(mark.height).toBeGreaterThan(0);
      expect(Math.abs(mark.center - centers[i])).toBeLessThan(1);
      if (j) expect(marks[j - 1].y - mark.y).toBeGreaterThanOrEqual(14);
    }
  }
  const rows = await lab.locator('tbody tr').evaluateAll(nodes => nodes.map(row =>
    [...row.cells].map(cell => Number(cell.textContent))));
  expect(rows).toEqual(lengths.map((cm, i) => [cm, counts[i]]));
  await expect(lab.locator('tfoot td')).toHaveText(String(observations.length));
  const total = observations.length === 1 ? '1 leaf in all.' : observations.length + ' leaves in all.';
  await expect(lab.getByRole('status')).toContainText(total);
  await expect(plot).toHaveAccessibleDescription(new RegExp(total));
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
}

for (const input of ['keyboard', 'touch']) {
  test('whole-centimeter leaf stacks, undo and reset by ' + input, async ({ page }) => {
    const touch = input === 'touch';
    const lab = page.getByRole('region', { name: 'Interactive mathematics model' });
    const plot = lab.getByRole('img', { name: 'Leaf length line plot' });
    const status = lab.getByRole('status');
    const observations = [4, 6];
    const check = () => checkPlot(page, lab, observations);
    async function activate(control) {
      if (touch) await control.tap();
      else {
        await tabTo(page, control);
        await page.keyboard.press('Enter');
      }
    }
    async function select(cm, backwards = true) {
      const target = tick(lab, cm);
      if (touch) await target.tap();
      else {
        const checked = lab.getByRole('radio', { checked: true });
        await tabTo(page, checked, backwards);
        const from = Number(await checked.inputValue());
        for (let i = 0; i < Math.abs(from - cm); i++) await page.keyboard.press(from > cm ? 'ArrowLeft' : 'ArrowRight');
        await tabTo(page, target);
      }
      await expect(target).toBeChecked();
      await check();
    }
    async function record(cm) {
      await activate(button(lab, 'Record leaf'));
      observations.push(cm);
      await expect(status).toContainText('Recorded ' + cm + ' cm.');
      await check();
    }
    async function undo() {
      const last = observations.pop();
      await activate(button(lab, 'Undo'));
      await expect(status).toContainText(last ? 'Removed ' + last + ' cm.' : 'Nothing to undo.');
      if (last) await expect(tick(lab, last)).toBeChecked();
      await check();
    }
    async function reset() {
      await activate(button(lab, 'Reset'));
      observations.splice(0, observations.length, 4, 6);
      await expect(tick(lab, 4)).toBeChecked();
      await expect(status).toContainText('Back to 4 cm and 6 cm.');
      await check();
    }

    await page.goto(lesson);
    await activate(button(page, 'Picture it'));
    await expect(page.getByText(/Stack Xs when lengths match/)).toBeVisible();
    await activate(button(page, 'Explore'));
    const before = await readSave(page);
    await expect(lab.getByText('Each X stands for one leaf.', { exact: true })).toBeVisible();
    await expect(lab.getByText('Leaf length (cm)')).toBeVisible();
    const group = lab.getByRole('radiogroup', { name: 'Leaf length (cm)' });
    await expect(group.getByRole('radio')).toHaveCount(10);
    for (let n = 1; n <= 10; n++) await expect(tick(group, n)).toBeVisible();
    await expect(status).toHaveAttribute('aria-live', 'polite');
    await expect(lab.getByRole('slider')).toHaveCount(0);
    await check();
    await select(5, false);
    await expect(status).toContainText('No leaves are 5 cm long.');
    for (let i = 0; i < 3; i++) await record(5);
    await expect(plot).toHaveAccessibleDescription(/One leaf is 4 cm long\. Three leaves are each 5 cm long\. One leaf is 6 cm long\./);
    await expect(status).toContainText('Three leaves are each 5 cm long.');
    await expect(status).toContainText('5 leaves in all.');
    await undo();
    await expect(status).toContainText('Two leaves are each 5 cm long.');
    await select(4);
    await record(4);
    await select(9);
    await undo();
    await reset();
    await select(1);
    await record(1);
    await select(10);
    await record(10);
    await reset();
    // Remove the two starting leaves, then fill every space at one tick.
    await undo();
    await undo();
    await undo();
    await select(5);
    for (let i = 0; i < 10; i++) await record(5);
    await activate(button(lab, 'Record leaf'));
    await expect(status).toContainText('Only 10 fit. Undo one first.');
    await check();
    await undo();
    await select(10);
    await record(10);
    await reset();
    await activate(lab.getByText('Counts by length', { exact: true }));
    await expect(lab.getByRole('table', { name: 'Leaf counts by length' })).toBeVisible();
    await check();
    expect(await lab.evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
    expect(await readSave(page)).toEqual(before);
    expect(before.complete).toEqual({});
    await expect(xp(page)).toHaveText('0 XP');
  });
}

test('a saved Birdwatchers question survives plotting, retry, completion, reload and replay', async ({ page }) => {
  // Question two after Picture it and the owl answer on 671a659.
  const session = { step: 2, approach: 1, index: 1, solved: false };
  await page.addInitScript(({ key, session }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ sessions: { '2-graphs': session } }));
  }, { key, session });
  await page.goto(lesson);
  const leaves = page.getByRole('heading', { name: /three Xs above 5 cm/ });
  await expect(leaves).toBeVisible();
  await button(page, 'Explore').click();
  await tick(page, 5).click();
  for (let i = 0; i < 3; i++) await button(page, 'Record leaf').click();
  await expect(page.getByRole('img', { name: 'Leaf length line plot' })).toHaveAccessibleDescription(/Three leaves are each 5 cm long/);
  await button(page, 'Start challenge').click();
  await expect(leaves).toBeVisible();
  expect((await readSave(page)).sessions['2-graphs']).toEqual(session);
  await button(page, /Five leaves are 3 cm long/).click();
  await expect(page.locator('.feedback.retry')).toBeFocused();
  await expect(page.locator('.feedback.retry')).toContainText('Try again');
  await expect(xp(page)).toHaveText('0 XP');
  async function finish() {
    await button(page, /Three leaves are 5 cm long/).click();
    await button(page, 'Complete quest').click();
    await expect(page).toHaveURL(/#victory\/2-graphs$/);
    await expect(xp(page)).toHaveText('50 XP');
  }
  await finish();
  const first = (await readSave(page)).complete;
  expect(first['2-graphs']).toBeTruthy();
  await page.reload();
  await expect(xp(page)).toHaveText('50 XP');
  await page.goto('/#journal');
  await page.getByRole('searchbox', { name: 'Search quests' }).fill('The Birdwatchers’ Chart');
  await button(page, /The Birdwatchers’ Chart.*Completed/).click();
  await button(page, 'Challenge').click();
  await expect(page.getByRole('heading', { name: /How many owls/ })).toBeVisible();
  await button(page, /D\s*6$/).click();
  await button(page, 'Next challenge').click();
  await expect(leaves).toBeVisible();
  await finish();
  await expect(page.getByText('Practice complete', { exact: true })).toBeVisible();
  expect((await readSave(page)).complete).toEqual(first);
});

test('the Carpenter’s Ruler still compares the two marks', async ({ page }) => {
  await page.goto('/#lesson/2-rulers');
  await button(page, 'Explore').click();
  const lab = page.getByRole('region', { name: 'Interactive mathematics model' });
  const first = lab.getByRole('slider', { name: 'First mark' });
  await expect(first).toHaveValue('2');
  await expect(lab.getByRole('slider', { name: 'Second mark' })).toHaveValue('9');
  await expect(lab).toContainText('The two marks are 7 units apart.');
  await first.press('ArrowRight');
  await expect(lab).toContainText('The two marks are 6 units apart.');
  await expect(button(lab, 'Record leaf')).toHaveCount(0);
});
