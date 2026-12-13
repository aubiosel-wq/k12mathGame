const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce' });

const url = '/#lesson/2-place';
const key = 'mathlands-player-v1';
const saved = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
const xp = page => page.getByRole('group', { name: 'Experience earned' });
const lab = page => page.getByRole('region', { name: 'Interactive mathematics model' });
const button = (scope, name) => scope.getByRole('button', { name, exact: typeof name === 'string' });

// Count marks in the rendered model. A flat needs ten strips and a rod needs ten cells.
function readCrate(root) {
  const visible = el => el.offsetWidth > 0 && el.offsetHeight > 0 && getComputedStyle(el).visibility === 'visible';
  const separate = boxes => boxes.every((a, i) => boxes.slice(i + 1).every(b =>
    a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top));
  const controls = [...root.querySelectorAll('button,input')].filter(visible);
  const boxes = controls.map(el => el.getBoundingClientRect());
  const places = [...root.querySelectorAll('[role=img]')].map((place, i) => {
    const digit = place.querySelector('strong');
    const frame = place.querySelector('.mlm-crate-units');
    const bounds = frame.getBoundingClientRect();
    const marks = [...frame.children];
    const rects = marks.map(mark => mark.getBoundingClientRect());
    return {
      title: place.firstChild.textContent.trim(), digit: visible(digit) ? digit.innerText : '',
      description: place.getAttribute('aria-label'),
      count: marks.filter(visible).length,
      parts: marks.every(mark => [...mark.children].filter(visible).length === (i === 2 ? 0 : 10)),
      fit: separate(rects) && rects.every(r => r.left >= bounds.left && r.right <= bounds.right &&
        r.top >= bounds.top && r.bottom <= bounds.bottom && r.width >= [24, 7, 18][i] && r.height >= [24, 75, 18][i])
    };
  });
  const status = root.querySelector('[role=status]');
  const result = root.querySelector('.mlm-crate-compare');
  return {
    places, width: document.documentElement.scrollWidth, motion: root.getAnimations({ subtree: true }).length,
    controlsFit: separate(boxes) && controls.every(el => el.scrollWidth <= el.clientWidth) &&
      boxes.every(b => b.width >= 44 && b.height >= 44 && b.left >= 0 && b.right <= 390),
    expanded: root.querySelector('.mlm-crate-sum').innerText,
    sequence: root.querySelector('.mlm-crate-walk strong').innerText,
    by: root.querySelector('[aria-pressed=true]').innerText,
    comparison: result.querySelector('strong').innerText, reason: result.querySelector('span').innerText,
    feedback: status.innerText, readable: status.getBoundingClientRect().top >= 0 && result.getBoundingClientRect().bottom <= 844
  };
}

function expectedView(n) {
  const digits = Array.from(String(n).padStart(3, '0'), Number);
  return {
    width: 390, motion: 0, controlsFit: true, readable: true,
    expanded: n + ' = ' + digits[0] * 100 + ' + ' + digits[1] * 10 + ' + ' + digits[2],
    places: ['Hundred', 'Ten', 'One'].map((name, i) => ({
      title: name + 's', digit: String(digits[i]), count: digits[i], parts: true, fit: true,
      description: digits[i] + ' ' + name.toLowerCase() + (digits[i] === 1 ? '' : 's') +
        (digits[i] ? '' : ', empty place')
    }))
  };
}

async function activate(page, control, input) {
  if (input === 'touch') return control.tap();
  const backwards = await control.evaluate(el =>
    !!(document.activeElement.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING));
  for (let i = 0; i < 40 && !await control.evaluate(el => el === document.activeElement); i++)
    await page.keyboard.press(backwards ? 'Shift+Tab' : 'Tab');
  await expect(control).toBeFocused();
  expect(await control.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none')).toBe(true);
  await page.keyboard.press('Enter');
}

for (const input of ['keyboard', 'touch']) {
  test('The Hundred Crate builds, compares, trades and counts in both directions by ' + input, async ({ page }) => {
    await page.goto(url);
    const model = lab(page), press = target => activate(page, target, input);
    await press(button(page, 'Explore'));
    if (input === 'keyboard') await expect(button(page, 'Explore')).toBeFocused();
    const before = await saved(page);
    expect(before.complete).toEqual({});
    await expect(model.getByRole('status')).toHaveAttribute('aria-live', 'polite');
    await expect(model).toContainText('1 hundred = 10 tens. 1 ten = 10 ones.');
    await expect(model.getByRole('slider')).toHaveCount(0);
    const build = button(model, /^Build /), compare = button(model, /^Compare with /);
    const form = model.locator('form');
    let value = 243, second = 205, by = 1, sequence = [243];

    async function inspect() {
      const view = await model.evaluate(readCrate);
      const sign = Math.sign(value - second);
      const words = ['is less than', 'equals', 'is greater than'][sign + 1];
      const a = String(value).padStart(3, '0'), b = String(second).padStart(3, '0');
      const index = [...a].findIndex((digit, i) => digit !== b[i]);
      expect(view).toMatchObject({
        ...expectedView(value), by: String(by), sequence: sequence.join(' → '),
        comparison: value + [' < ', ' = ', ' > '][sign + 1] + second
      });
      expect(view.reason).toContain(value + ' ' + words + ' ' + second + '.');
      expect(view.reason).toContain(index < 0 ? 'All the digits match.' :
        'Look at the ' + ['hundreds', 'tens', 'ones'][index] + '. ' + a[index] + ' ' + words + ' ' + b[index] + '.');
      if (index >= 0) expect(view.reason).toContain(['1 hundred is more than 99 ones.', '1 ten is more than 9 ones.',
        'Hundreds and tens match.'][index]);
      expect(await saved(page)).toEqual(before);
      await expect(xp(page)).toHaveText('0 XP');
      return view;
    }

    async function choose(n, other = false) {
      const toggle = other ? compare : build;
      await press(toggle);
      await expect(toggle).toHaveAttribute('aria-expanded', 'true');
      const field = form.getByRole('textbox', { name: other ? 'Number to compare' : 'Number to build' });
      await expect(field).toBeVisible();
      if (input === 'keyboard') await expect(field).toBeFocused();
      expect((await model.evaluate(readCrate)).controlsFit).toBe(true);
      if (!other && [125, 205, 406].includes(n)) {
        await press(button(form, String(n)));
      } else if (input === 'keyboard') {
        await page.keyboard.type(String(n));
        await page.keyboard.press('Enter');
      } else {
        for (const digit of String(n)) await press(button(form, digit));
        await expect(field).toHaveValue(String(n));
        await press(button(form, 'Use'));
      }
      await expect(toggle).toHaveAttribute('aria-expanded', 'false');
      if (input === 'keyboard') await expect(toggle).toBeFocused();
      if (other) second = n;
      else {
        value = n;
        sequence = [n];
      }
      const view = await inspect();
      if (!other && [205, 406].includes(n)) expect(view.feedback).toContain('no tens. The 0 holds their place.');
    }

    async function size(n) {
      await press(button(model.getByRole('group', { name: 'Count by' }), String(n)));
      by = n;
      sequence = [value];
      await inspect();
    }

    async function move(direction) {
      const target = button(model, (direction > 0 ? 'Add ' : 'Subtract ') + by);
      const old = value, next = value + by * direction;
      await press(target);
      if (input === 'keyboard') await expect(target).toBeFocused();
      if (next < 0 || next > 999) {
        expect((await inspect()).feedback).toContain(next < 0 ? 'below 0' : 'above 999');
        return;
      }
      value = next;
      sequence = [...sequence, next].slice(-3);
      const { feedback } = await inspect();
      expect(feedback).toContain(old + (direction > 0 ? ' + ' : ' − ') + by + ' = ' + next + '.');
      if (by < 10 && Math.floor(old / 10) !== Math.floor(next / 10))
        expect(feedback).toContain(direction > 0 ? 'Trade 10 ones for 1 ten.' : 'Open 1 ten into 10 ones.');
      if (by < 100 && Math.floor(old / 100) !== Math.floor(next / 100))
        expect(feedback).toContain(direction > 0 ? 'Trade 10 tens for 1 hundred.' : 'Open 1 hundred into 10 tens.');
    }

    const initial = await inspect();
    for (const n of [205, 460, 46, 600, 0]) await choose(n);
    await move(-1);
    await choose(406);
    await expect(model.getByRole('img', { name: '0 tens, empty place' })).toBeVisible();
    for (const n of [460, 46, 405, 406]) await choose(n, true);
    for (const low of [9, 99, 109, 399, 998]) {
      await choose(low);
      await move(1);
      if (low === 998) await move(1);
      await move(-1);
    }
    for (const [start, amount, count] of [[125, 100, 2], [95, 5, 2], [195, 10, 1]]) {
      await choose(start);
      await size(amount);
      for (let i = 0; i < count; i++) await move(1);
      for (let i = 0; i < count; i++) await move(-1);
    }
    await press(button(model, 'Clear sequence'));
    sequence = [value];
    expect((await inspect()).feedback).toBe('Start again at 195.');
    if (input === 'keyboard') {
      await press(build);
      await page.keyboard.type('1000');
      await page.keyboard.press('Enter');
      await expect(form.getByRole('alert')).toContainText('0 to 999');
      await page.keyboard.press('Escape');
      await expect(build).toBeFocused();
      await inspect();
    }
    await move(1);
    await press(button(model, 'Reset'));
    value = 243; second = 205; by = 1; sequence = [value];
    expect(await inspect()).toEqual(initial);
  });
}

test('all 1,000 crate drawings show the correct flats, rods, dots, digits and accessible descriptions', async ({ page }) => {
  await page.goto(url);
  await button(page, 'Explore').click();
  const model = lab(page), before = await saved(page);
  await button(model, /^Build /).click();
  await model.getByRole('textbox').fill('0');
  await button(model, 'Use').click();
  const add = button(model, 'Add 1');
  for (let n = 0; n < 1000; n++) {
    if (n) await add.evaluate(b => b.click());
    expect(await model.evaluate(readCrate), String(n)).toMatchObject(expectedView(n));
  }
  expect(await saved(page)).toEqual(before);
  await expect(xp(page)).toHaveText('0 XP');
});

test('the saved question after 225 survives exploration, retry, reload and replay', async ({ page }) => {
  const session = { step: 2, approach: 1, index: 1, solved: false };
  await page.addInitScript(({ key, session }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ sessions: { '2-place': session } }));
  }, { key, session });
  await page.goto(url);
  const question = page.locator('[data-quiz-question]');
  await expect(question).toContainText('after 225');
  await button(page, 'Explore').click();
  await button(lab(page), /^Build /).click();
  await button(lab(page), '125').click();
  await button(lab(page), '100').click();
  await button(lab(page), 'Add 100').click();
  await button(lab(page), 'Add 100').click();
  expect((await lab(page).evaluate(readCrate)).sequence).toBe('125 → 225 → 325');
  await button(page, 'Start challenge').click();
  await page.reload();
  await expect(question).toContainText('after 225');
  expect((await saved(page)).sessions['2-place']).toEqual(session);
  await button(page, /226$/).click();
  await expect(page.locator('.feedback.retry')).toBeFocused();
  await expect(page.locator('.feedback.retry')).toContainText('Try again');
  await expect(xp(page)).toHaveText('0 XP');
  async function finish() {
    await button(page, /325$/).click();
    await button(page, 'Complete quest').click();
    await expect(page).toHaveURL(/#victory\/2-place$/);
    await expect(xp(page)).toHaveText('50 XP');
  }
  await finish();
  const completion = (await saved(page)).complete;
  expect(completion['2-place']).toBeTruthy();
  await page.reload();
  await expect(xp(page)).toHaveText('50 XP');
  await page.goto('/#journal');
  await page.getByRole('searchbox', { name: 'Search quests' }).fill('The Hundred Crate');
  await button(page, /The Hundred Crate.*Completed/).click();
  await button(page, 'Challenge').click();
  await expect(question).toContainText('4 hundreds, 0 tens, and 6 ones');
  await button(page, /406$/).click();
  await button(page, 'Next challenge').click();
  await finish();
  await expect(page.getByText('Practice complete', { exact: true })).toBeVisible();
  expect((await saved(page)).complete).toEqual(completion);
});
