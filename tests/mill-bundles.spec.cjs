const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });

const url = '/#lesson/1-tens';
const key = 'mathlands-player-v1';
const saved = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
const xp = page => page.getByRole('group', { name: 'Experience earned' });
const lab = page => page.getByRole('region', { name: 'Interactive mathematics model' });
const button = (scope, name) => scope.getByRole('button', { name, exact: typeof name === 'string' });
const piles = ['First pile', 'Second pile'];
const picker = (page, i) => button(lab(page), new RegExp('^' + piles[i] + ', \\d+\\. Choose a number$'));
const step = (page, i, by) => button(lab(page),
  (by > 0 ? 'Add ' + by + ' to ' : 'Take ' + -by + ' from ') + piles[i].toLowerCase());
const word = (n, name) => n + ' ' + name + (n === 1 ? '' : 's');

// Measure the marks on the page, independently of the totals and comparison text.
function readMill(root) {
  const buttons = [...root.querySelectorAll('button')].filter(b => b.offsetWidth).map(b => b.getBoundingClientRect());
  const controlsFit = buttons.every((a, i) => a.width >= 44 && a.height >= 44 && a.left >= 0 && a.right <= 390 &&
    buttons.slice(i + 1).every(b => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top));
  const rows = [...root.querySelectorAll('.mlm-mill-pile')].map(row => {
    const picture = row.querySelector('[role=img]');
    const frame = picture.querySelector('.mlm-mill-tens');
    const rods = [...frame.children];
    const ones = [...picture.querySelector('.mlm-mill-ones').children];
    const visible = (el, w, h) => el.offsetWidth >= w && el.offsetHeight >= h && getComputedStyle(el).visibility === 'visible';
    return {
      name: row.getAttribute('aria-label'), value: Number(row.querySelector('strong').innerText),
      label: row.querySelector('.mlm-mill-head b').innerText,
      digits: row.querySelector('.mlm-mill-place:not([hidden])')?.innerText || '',
      description: picture.getAttribute('aria-label'), hundred: frame.classList.contains('hundred'),
      origin: [frame.offsetLeft, picture.querySelector('.mlm-mill-ones').offsetLeft],
      units: rods.map(rod => [...rod.children].filter(unit => visible(unit, 8, 5)).length),
      loose: ones.filter(dot => visible(dot, 14, 14)).length,
      trade: picture.dataset.trade
    };
  });
  const status = root.querySelector('[role=status]');
  return {
    rows, controlsFit, width: document.documentElement.scrollWidth, motion: root.getAnimations({ subtree: true }).length,
    symbol: status.querySelector('strong').innerText, reason: status.querySelector('.mlm-mill-reason').innerText,
    feedback: status.querySelector('.mlm-mill-feedback').innerText,
    statusVisible: status.getBoundingClientRect().bottom <= 844 && status.getBoundingClientRect().top >= 0
  };
}

async function check(page, values) {
  const view = await lab(page).evaluate(readMill);
  const [a, b] = values;
  const sign = Math.sign(a - b);
  const words = ['is less than', 'equals', 'is greater than'][sign + 1];
  const left = String(a).padStart(3, '0'), right = String(b).padStart(3, '0');
  const d = [...left].findIndex((ch, k) => ch !== right[k]);
  const reason = d < 0 ? 'All the digits match.' :
    'Look at the ' + ['hundreds', 'tens', 'ones'][d] + '. ' + left[d] + ' ' + words + ' ' + right[d] + '.';
  expect(view).toMatchObject({
    controlsFit: true, width: 390, motion: 0, statusVisible: true,
    symbol: a + [' < ', ' = ', ' > '][sign + 1] + b,
    reason: a + ' ' + words + ' ' + b + '. ' + reason,
    rows: values.map((n, i) => {
      const number = String(n).padStart(3, '0');
      const tens = Number(number.slice(0, 2)), ones = Number(number[2]), digit = Number(number[1]);
      const digits = n < 100 ? '' : '1 hundred, ' + word(digit, 'ten') + ', ' + word(ones, 'one') + '. The tens digit is ' + digit + '.';
      return {
        name: piles[i], value: n, label: word(tens, 'ten') + ' and ' + word(ones, 'one'), digits,
        units: Array(tens).fill(10), loose: ones, hundred: n >= 100,
        description: piles[i] + ', ' + n + '. ' + word(tens, 'bundle') + ' of 10 and ' + word(ones, 'loose one') + '.' +
          (digits ? ' 10 tens make 1 hundred. ' + digits : '')
      };
    })
  });
  expect(view.rows[0].origin).toEqual(view.rows[1].origin);
  return view;
}

async function activate(page, control, input) {
  if (input === 'touch') return control.tap();
  const backwards = await control.evaluate(el =>
    !!(document.activeElement.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING));
  for (let i = 0; i < 40 && !await control.evaluate(el => el === document.activeElement); i++) {
    await page.keyboard.press(backwards ? 'Shift+Tab' : 'Tab');
  }
  await expect(control).toBeFocused();
  expect(await control.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none')).toBe(true);
  await page.keyboard.press('Enter');
}

for (const input of ['keyboard', 'touch']) {
  test('both piles, trades, hundreds and limits by ' + input, async ({ page }) => {
    await page.goto(url);
    const press = control => activate(page, control, input);
    await press(button(page, 'Explore'));
    if (input === 'keyboard') await expect(button(page, 'Explore')).toBeFocused();
    const before = await saved(page);
    const model = lab(page);
    await expect(model.getByRole('status')).toHaveAttribute('aria-live', 'polite');
    await expect(model.getByRole('slider')).toHaveCount(0);
    await expect(model).toContainText('10 tens = 1 hundred');
    expect(await model.ariaSnapshot()).not.toMatch(/Items per group|groups of|Three full bundles/);
    let amounts = [36, 42];
    async function inspect() {
      const view = await check(page, amounts);
      expect(await saved(page)).toEqual(before);
      await expect(xp(page)).toHaveText('0 XP');
      return view;
    }
    async function jump(i, n) {
      const toggle = picker(page, i);
      await press(toggle);
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      expect((await model.evaluate(readMill)).controlsFit).toBe(true);
      const options = model.getByRole('group', { name: 'Quick numbers for ' + piles[i].toLowerCase() });
      await press(button(options, String(n)));
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      if (input === 'keyboard') await expect(toggle).toBeFocused();
      amounts[i] = n;
      await inspect();
    }
    async function change(i, by) {
      const target = step(page, i, by);
      const old = amounts[i], next = old + by;
      await press(target);
      if (input === 'keyboard') await expect(target).toBeFocused();
      if (next < 0 || next > 120) {
        expect((await inspect()).feedback).toContain('stays at ' + old + '. Keep it between 0 and 120.');
        return;
      }
      amounts[i] = next;
      const view = await inspect();
      expect(view.feedback).toContain(old + (by < 0 ? ' − ' : ' + ') + Math.abs(by) + ' = ' + next + '.');
      const trade = Math.abs(by) === 1 && view.rows[i].units.length !== Math.floor(old / 10);
      expect(view.rows[i].trade).toBe(trade ? by > 0 ? 'join' : 'open' : '');
      if (trade) expect(view.feedback).toContain(by > 0 ? 'Trade 10 ones for 1 ten.' : 'Open 1 ten into 10 ones.');
      if (old < 100 && next >= 100) expect(view.feedback).toContain('10 tens make 1 hundred.');
      if (old >= 100 && next < 100) expect(view.feedback).toContain('Open 1 hundred into 10 tens.');
    }
    const initial = await inspect();
    await jump(0, 42);
    await change(0, 1);
    await change(0, -1);
    await change(0, 10);
    await change(0, 10); // Six bundles and two loose ones.
    for (const i of [0, 1]) {
      for (const low of [9, 39, 99, 100, 109, 119]) {
        await jump(i, low);
        await change(i, 1);
        await change(i, -1);
      }
      await jump(i, 99);
      await change(i, 10);
      await change(i, 1);
      await change(i, -10);
      await jump(i, 0);
      await change(i, -1);
      await change(i, -10);
      await jump(i, 120);
      await change(i, 1);
      await change(i, 10);
    }
    if (input === 'keyboard') {
      await press(picker(page, 0));
      await page.keyboard.press('Tab');
      await page.keyboard.press('Escape');
      await expect(picker(page, 0)).toBeFocused();
      await expect(picker(page, 0)).toHaveAttribute('aria-expanded', 'false');
    }
    await press(button(model, 'Reset'));
    amounts = [36, 42];
    expect((await inspect()).reason).toBe(initial.reason);
    expect(before.complete).toEqual({});
  });
}

test('all 121 values have ten marks per rod, separate loose ones and the right digit labels on both sides', async ({ page }) => {
  await page.goto(url);
  await button(page, 'Explore').click();
  const before = await saved(page);
  await picker(page, 0).click();
  await button(lab(page), '0').click();
  await picker(page, 1).click();
  await button(lab(page), '120').click();
  for (let n = 0; n <= 120; n++) {
    if (n) {
      await step(page, 0, 1).evaluate(b => b.click());
      await step(page, 1, -1).evaluate(b => b.click());
    }
    await check(page, [n, 120 - n]);
  }
  expect(await saved(page)).toEqual(before);
  await expect(xp(page)).toHaveText('0 XP');
});

test('the saved number after 109 survives exploration, retry, reload and replay', async ({ page }) => {
  const session = { step: 2, approach: 1, index: 1, solved: false };
  await page.addInitScript(({ key, session }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ sessions: { '1-tens': session } }));
  }, { key, session });
  await page.goto(url);
  const question = page.locator('[data-quiz-question]');
  await expect(question).toContainText('just after 109');
  await button(page, 'Explore').click();
  await picker(page, 0).click();
  await button(lab(page), '109').click();
  await step(page, 0, 1).click();
  await check(page, [110, 42]);
  await button(page, 'Start challenge').click();
  await page.reload();
  await expect(question).toContainText('just after 109');
  expect((await saved(page)).sessions['1-tens']).toEqual(session);
  await button(page, /100$/).click();
  await expect(page.locator('.feedback.retry')).toBeFocused();
  await expect(page.locator('.feedback.retry')).toContainText('Try again');
  await expect(xp(page)).toHaveText('0 XP');
  async function finish() {
    await button(page, /110$/).click();
    await button(page, 'Complete quest').click();
    await expect(page).toHaveURL(/#victory\/1-tens$/);
    await expect(xp(page)).toHaveText('50 XP');
  }
  await finish();
  const completion = (await saved(page)).complete;
  expect(completion['1-tens']).toBeTruthy();
  await page.reload();
  await expect(xp(page)).toHaveText('50 XP');
  await page.goto('/#journal');
  await page.getByRole('searchbox', { name: 'Search quests' }).fill('Bundles at the Mill');
  await button(page, /Bundles at the Mill.*Completed/).click();
  await button(page, 'Challenge').click();
  await expect(question).toContainText('six tens and two ones');
  await button(page, /62$/).click();
  await button(page, 'Next challenge').click();
  await finish();
  await expect(page.getByText('Practice complete', { exact: true })).toBeVisible();
  expect((await saved(page)).complete).toEqual(completion);
});
