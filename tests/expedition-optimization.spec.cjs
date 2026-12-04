const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const key = 'mathlands-player-v1';
const id = 'g12-optimize';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const model = page => page.getByRole('region', { name: 'Expedition reward line experiment' });
const slider = page => model(page).getByRole('slider', { name: 'Objective value' });
const graph = page => model(page).getByRole('img');
const xp = page => page.getByRole('group', { name: 'Experience earned' });
const snapshot = page => page.evaluate(playerKey => JSON.parse(localStorage.getItem(playerKey)), key);
const packingFields = form => ['Water kits (x)', 'Food kits (y)', 'Reward points'].map(name => form.getByRole('textbox', { name, exact: true }));

async function tabTo(page, control) {
  for (let i = 0; i < 40 && !(await control.evaluate(node => document.activeElement === node)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(control).toBeFocused();
}

async function activate(page, control, touch) {
  if (touch) await control.tap();
  else {
    await tabTo(page, control);
    await page.keyboard.press('Enter');
  }
}

async function replacePackingEntry(page, field, value, touch) {
  if (touch) await field.tap();
  else {
    await tabTo(page, field);
    expect(await field.evaluate(node => node.matches(':focus-visible') && getComputedStyle(node).outlineStyle !== 'none')).toBe(true);
  }
  await page.keyboard.press('ControlOrMeta+a');
  if (value) await page.keyboard.type(value);
  else await page.keyboard.press('Backspace');
}

async function expectPackingError(field, message) {
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(field).toHaveAccessibleDescription(message);
  const description = await field.getAttribute('aria-describedby');
  await expect(field.page().locator('#' + description)).toBeVisible();
}

async function chooseReward(page, value, touch) {
  const control = slider(page);
  const [min, max, step] = await control.evaluate(node => [node.min, node.max, node.step].map(Number));
  if (touch) {
    await control.scrollIntoViewIfNeeded();
    const box = await control.boundingBox();
    await control.tap({ position: { x: 8 + (box.width - 16) * (value - min) / (max - min), y: box.height / 2 } });
  } else {
    await tabTo(page, control);
    const initial = Number(await control.inputValue());
    for (let i = 0; i < Math.abs(initial - value) / step; i++) await page.keyboard.press(value > initial ? 'ArrowRight' : 'ArrowLeft');
    expect(await control.evaluate(node => node.matches(':focus-visible') && getComputedStyle(node).outlineStyle === 'solid')).toBe(true);
  }
  await expect(control).toHaveValue(String(value));
  await expect(control).toHaveAttribute('aria-valuetext', value + ' reward points');
}

async function answerFirst(page, touch, fromExplore) {
  await activate(page, button(page, fromExplore ? 'Start challenge' : 'Challenge'), touch);
  await activate(page, button(page, 'A (2, 4)'), touch);
  await expect(button(page, 'Next challenge')).toBeFocused();
  await activate(page, button(page, 'Next challenge'), touch);
}

async function finishChallenge(page, touch) {
  await activate(page, button(page, 'B (0,4) and (3,2) tie'), touch);
  await expect(button(page, 'Complete quest')).toBeFocused();
  await activate(page, button(page, 'Complete quest'), touch);
  await expect(page).toHaveURL(/#victory\/g12-optimize$/);
}

for (const input of ['keyboard', 'touch']) {
  test('the expedition reward line and saved challenge work by ' + input + ' at 390 px', async ({ page }) => {
    const touch = input === 'touch';
    const oldCompletion = 1710000000000;
    if (touch) {
      await page.addInitScript(({ key, oldCompletion }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
          complete: { 'k-count': oldCompletion },
          sessions: { 'g12-optimize': { step: 0, approach: 0, index: 0, solved: false } }
        }));
      }, { key, oldCompletion });
    }
    const startingXP = touch ? 50 : 0;
    await page.goto('/#lesson/' + id);
    await expect(xp(page)).toHaveText(startingXP + ' XP');
    await activate(page, button(page, 'Picture it'), touch);
    await expect(page.locator('.explanation')).toContainText('3x + 2y = R');
    await activate(page, button(page, 'Math rule'), touch);
    await expect(page.locator('.explanation')).toContainText('every point on that edge ties');
    await activate(page, button(page, 'Explore'), touch);
    await expect(model(page)).toBeVisible();
    await expect(model(page)).toContainText('Kit limit x + y ≤ 6');
    await expect(model(page)).toContainText('Weight limit 2x + y ≤ 8');
    await expect(model(page)).toContainText('x ≥ 0 and y ≥ 0');
    const vertices = model(page).getByRole('group', { name: 'Feasible corner' });
    await expect(vertices.getByRole('button')).toHaveText(['(0, 0)', '(0, 6)', '(2, 4)', '(4, 0)', 'Play steps']);

    await chooseReward(page, 12, touch);
    await expect(graph(page)).toHaveAccessibleName(/3x \+ 2y = 12\. The line crosses the feasible region/);
    await expect(graph(page).locator('[data-objective-line]')).toHaveAttribute('d', 'M35 67L119 193');
    await expect(graph(page).locator('[data-feasible-segment]')).toHaveAttribute('d', 'M35 67L119 193');
    await chooseReward(page, 14, touch);
    await expect(graph(page)).toHaveAccessibleName(/3x \+ 2y = 14\. Last contact at \(2, 4\)/);
    await expect(model(page).getByText('3x + 2y = 14', { exact: true })).toBeVisible();
    await expect(graph(page).locator('[data-contact-point]')).toHaveAttribute('cx', '77');
    await expect(graph(page).locator('[data-contact-point]')).toHaveAttribute('cy', '109');
    await activate(page, vertices.getByRole('button', { name: '(2, 4)', exact: true }), touch);
    await expect(model(page).getByText('Reward 14', { exact: true })).toBeVisible();
    await expect(model(page)).toContainText('(2, 4) uses 6 kits and 8 weight units.');
    await chooseReward(page, 15, touch);
    await expect(model(page).getByText('3x + 2y = 15', { exact: true })).toBeVisible();
    await expect(graph(page)).toHaveAccessibleName(/No feasible intersection at reward 15/);
    await expect(graph(page).locator('[data-objective-line]')).toHaveAttribute('d', 'M35 35.5L140 193');
    await expect(graph(page).locator('[data-contact-point], [data-feasible-segment]')).toHaveCount(0);

    await activate(page, button(page, 'Tied vertices'), touch);
    await expect(button(page, 'Tied vertices')).toHaveAttribute('aria-pressed', 'true');
    await expect(model(page)).toContainText('Space limit 2x + 3y ≤ 12');
    await expect(model(page)).toContainText('Weight limit 2x + y ≤ 8');
    await expect(model(page)).not.toContainText('Kit limit x + y ≤ 6');
    await expect(vertices.getByRole('button')).toHaveText(['(0, 0)', '(0, 4)', '(3, 2)', '(4, 0)', 'Play steps']);
    await expect(model(page).getByText('2x + 3y = 15', { exact: true })).toBeVisible();
    await chooseReward(page, 12, touch);
    await expect(graph(page)).toHaveAccessibleName(/2x \+ 3y = 12\. The line lies along the optimal edge from \(0, 4\) to \(3, 2\)/);
    await expect(graph(page).locator('[data-feasible-segment]')).toHaveAttribute('d', 'M35 109L98 151');
    await expect(model(page)).toContainText('The midpoint (1.5, 3) also earns reward 12 in the continuous model.');
    await expect(model(page)).toContainText('(0, 4) and (3, 2) are the only optimal whole-kit plans.');
    await activate(page, vertices.getByRole('button', { name: '(3, 2)', exact: true }), touch);
    await expect(model(page).getByText('Reward 12', { exact: true })).toBeVisible();
    await activate(page, button(page, 'Play steps'), touch);
    await expect(button(page, 'Pause steps')).toBeVisible();
    await activate(page, button(page, 'Pause steps'), touch);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

    await page.reload();
    await expect(button(page, 'Explore')).toHaveAttribute('aria-pressed', 'true');
    await expect(model(page)).toBeVisible();
    await answerFirst(page, touch, true);
    await page.reload();
    await expect(page.getByRole('heading', { name: /At feasible corners/ })).toBeVisible();
    await finishChallenge(page, touch);
    await expect(page.getByText('+50 XP earned', { exact: true })).toBeVisible();
    await expect(xp(page)).toHaveText((startingXP + 50) + ' XP');
    const firstAward = await snapshot(page);
    expect(firstAward.complete[id]).toBeGreaterThan(0);
    expect(firstAward.sessions[id]).toMatchObject({ finished: true, reward: 50 });
    if (touch) expect(firstAward.complete['k-count']).toBe(oldCompletion);

    await page.goto('/#journal');
    await page.getByRole('searchbox', { name: 'Search quests' }).fill('Stock the Expedition');
    await activate(page, page.getByRole('button', { name: /Stock the Expedition.*Completed/ }), touch);
    await answerFirst(page, touch, false);
    await finishChallenge(page, touch);
    await expect(page.getByText('Practice complete', { exact: true })).toBeVisible();
    await expect(xp(page)).toHaveText((startingXP + 50) + ' XP');
    expect((await snapshot(page)).complete).toEqual(firstAward.complete);
  });
}

for (const input of ['keyboard', 'touch']) {
  test('compare fractional and whole-kit optima and practice by ' + input + ' at 390 px', async ({ page }) => {
    const touch = input === 'touch';
    await page.goto('/#lesson/' + id);
    await activate(page, button(page, 'Math rule'), touch);
    await expect(page.locator('.explanation')).toContainText('Choose Whole-kit comparison to see why rounding the continuous optimum');
    await activate(page, button(page, 'Explore'), touch);
    await activate(page, button(page, 'Whole-kit comparison'), touch);
    await expect(button(page, 'Whole-kit comparison')).toHaveAttribute('aria-pressed', 'true');
    await expect(model(page)).toContainText('Kit limit x + y ≤ 5');
    await expect(model(page)).toContainText('Weight limit 4x + 2y ≤ 15');
    await expect(model(page)).toContainText('Water kits weigh 4 units each and food kits weigh 2.');
    await expect(slider(page)).toHaveAttribute('step', '0.5');
    const vertices = model(page).getByRole('group', { name: 'Feasible corner' });
    await expect(vertices.getByRole('button')).toHaveText(['(0, 0)', '(0, 5)', '(2.5, 2.5)', '(3.75, 0)', 'Play steps']);

    await chooseReward(page, 12, touch);
    await expect(graph(page)).toHaveAccessibleName(/3x \+ 2y = 12\. At reward 12, the feasible segment runs from \(2, 3\) to \(3, 1.5\).*unique optimal whole-kit plan/);
    await expect(graph(page).locator('[data-feasible-segment]')).toHaveAttribute('d', 'M77 130L98 161.5');
    await expect(graph(page).locator('[data-whole-kit-optimum]')).toBeVisible();
    await expect(graph(page).getByText('4x + 2y ≤ 15', { exact: true })).toBeVisible();
    await chooseReward(page, 12.5, touch);
    await expect(graph(page)).toHaveAccessibleName(/3x \+ 2y = 12.5\. Last contact at \(2.5, 2.5\).*fractional kit counts/);
    await expect(model(page).getByText('3x + 2y = 12.5', { exact: true })).toBeVisible();
    await expect(graph(page).locator('[data-objective-line]')).toHaveAttribute('d', 'M35 61.75L122.5 193');
    await expect(graph(page).locator('[data-contact-point]')).toHaveAttribute('cx', '87.5');
    await expect(graph(page).locator('[data-contact-point]')).toHaveAttribute('cy', '140.5');
    await expect(graph(page).locator('[data-whole-kit-optimum]')).toHaveCount(0);
    await activate(page, vertices.getByRole('button', { name: '(2.5, 2.5)', exact: true }), touch);
    await expect(model(page)).toContainText('(2.5, 2.5) uses 5 kits and 15 weight units.');
    await chooseReward(page, 13, touch);
    await expect(graph(page)).toHaveAccessibleName(/3x \+ 2y = 13\. No feasible intersection at reward 13/);
    await expect(graph(page).locator('[data-feasible-segment], [data-contact-point]')).toHaveCount(0);

    const comparison = model(page).getByRole('region', { name: 'Compare the two optima' });
    await expect(comparison).toContainText('Continuous maximum 12.5 points at (2.5, 2.5)');
    await expect(comparison).toContainText('Half the weight limit gives 2x + y ≤ 7.5. Add x + y ≤ 5 to get 3x + 2y ≤ 12.5.');
    await expect(comparison).toContainText('Whole-kit maximum 12 points at (2, 3)');
    await expect(comparison).toContainText('Four water kits alone weigh 16 units');
    await expect(comparison).toContainText('12.5 − 12 = 0.5 points');
    const table = comparison.getByRole('table', { name: 'Largest feasible y for each whole x' });
    const rows = await table.locator('tbody tr').evaluateAll(nodes => nodes.map(row => [...row.cells].map(cell => Number(cell.textContent))));
    expect(rows).toEqual([[0, 5, 10], [1, 4, 11], [2, 3, 12], [3, 1, 11]]);

    const plan = name => comparison.getByRole('button', { name, exact: true });
    const feedback = comparison.getByRole('status');
    const beforePractice = await snapshot(page);
    await activate(page, plan('(3, 3)'), touch);
    await expect(feedback).toContainText('uses 6 kits and 18 weight units. It breaks both limits.');
    await activate(page, plan('(2, 2)'), touch);
    await expect(feedback).toContainText('fits both limits. It earns just 3 × 2 + 2 × 2 = 10 points.');
    await activate(page, plan('(2, 3)'), touch);
    await expect(feedback).toContainText('(2, 3) fits both limits and earns 12 points.');
    expect(await snapshot(page)).toEqual(beforePractice);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

    await chooseReward(page, 12.5, touch);
    await activate(page, button(page, 'Tied vertices'), touch);
    await expect(slider(page)).toHaveAttribute('step', '1');
    await expect(slider(page)).toHaveAttribute('aria-valuetext', '13 reward points');
    await expect(graph(page)).toHaveAccessibleName(/2x \+ 3y = 13\. No feasible intersection/);
    await expect(model(page)).not.toContainText('Weight limit 4x + 2y ≤ 15');
    await expect(comparison).toHaveCount(0);
    await chooseReward(page, 12, touch);
    await expect(graph(page).locator('[data-feasible-segment]')).toHaveAttribute('d', 'M35 109L98 151');
    await activate(page, button(page, 'Packing limits'), touch);
    await expect(slider(page)).toHaveAttribute('step', '1');
    await chooseReward(page, 14, touch);
    await expect(graph(page)).toHaveAccessibleName(/Last contact at \(2, 4\)/);

    await answerFirst(page, touch, true);
    await finishChallenge(page, touch);
    await expect(page.getByText('+50 XP earned', { exact: true })).toBeVisible();
    const completion = (await snapshot(page)).complete;

    await page.goto('/#journal');
    await page.getByRole('searchbox', { name: 'Search quests' }).fill('Stock the Expedition');
    await activate(page, page.getByRole('button', { name: /Stock the Expedition.*Completed/ }), touch);
    await activate(page, button(page, 'Explore'), touch);
    await activate(page, button(page, 'Whole-kit comparison'), touch);
    await activate(page, plan('(2, 3)'), touch);
    await expect(feedback).toContainText('fits both limits and earns 12 points');
    await answerFirst(page, touch, true);
    await finishChallenge(page, touch);
    await expect(page.getByText('Practice complete', { exact: true })).toBeVisible();
    await expect(xp(page)).toHaveText('50 XP');
    expect((await snapshot(page)).complete).toEqual(completion);
  });
}

test('a save made on the second Challenge before the whole-kit update resumes that question', async ({ page }) => {
  await page.addInitScript(({ key, id }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
      complete: { 'k-count': 1710000000000 },
      sessions: { [id]: { step: 2, approach: 2, index: 1, solved: false } }
    }));
  }, { key, id });
  await page.goto('/#lesson/' + id);
  await expect(page.getByRole('heading', { name: /At feasible corners/ })).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  await finishChallenge(page, false);
  await expect(xp(page)).toHaveText('100 XP');
  const player = await snapshot(page);
  expect(player.complete['k-count']).toBe(1710000000000);
  expect(player.sessions[id]).toMatchObject({ finished: true, reward: 50 });
});

for (const input of ['keyboard', 'touch']) {
  test('fresh packing gives specific feedback and keeps Challenge credit by ' + input + ' at 390 px', async ({ page }) => {
    const touch = input === 'touch';
    const questionTwo = page.getByRole('heading', { name: /At feasible corners/ });
    if (touch) {
      await page.addInitScript(({ key, id }) => {
        if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
          sessions: { [id]: { step: 2, approach: 0, index: 1, solved: false } }
        }));
      }, { key, id });
    }
    await page.goto('/#lesson/' + id);
    if (touch) await expect(questionTwo).toBeVisible();
    await activate(page, button(page, 'Explore'), touch);
    await activate(page, button(page, 'Whole-kit comparison'), touch);
    const beforePractice = await snapshot(page);
    const transfer = page.locator('.mlm-expedition-transfer');
    const open = transfer.locator(':scope > summary');
    const form = transfer.getByRole('form', { name: 'Fresh packing problem' });
    const solution = transfer.locator('.mlm-expedition-solution');
    await activate(page, open, touch);
    await expect(form).toBeVisible();
    await expect(transfer.getByText('Kit limit x + y ≤ 6', { exact: true })).toBeVisible();
    await expect(transfer.getByText('Weight limit 4x + 2y ≤ 17', { exact: true })).toBeVisible();
    await expect(transfer.getByText('Reward 5x + 3y', { exact: true })).toBeVisible();
    await expect(solution.locator(':scope > div')).toBeEmpty();
    await expect(transfer.getByRole('table')).toHaveCount(0);
    expect(await snapshot(page)).toEqual(beforePractice);
    const fields = packingFields(form);
    const submit = form.getByRole('button', { name: 'Check packing plan' });
    const feedback = form.getByRole('status');
    await activate(page, submit, touch);
    await expect(feedback).toHaveText('Check water kits (x), food kits (y), and reward points.');
    await expect(fields[0]).toBeFocused();
    for (const field of fields) await expectPackingError(field, 'Enter a number.');
    const enter = async (values, focusAfter = feedback) => {
      for (const [i, field] of fields.entries()) await replacePackingEntry(page, field, values[i], touch);
      await activate(page, submit, touch);
      await expect(focusAfter).toBeFocused();
      for (const [i, field] of fields.entries()) await expect(field).toHaveValue(values[i]);
    };
    await enter(['bad', '4', '22'], fields[0]);
    await expect(feedback).toHaveText('Check water kits (x).');
    await expectPackingError(fields[0], 'Enter a valid number.');
    for (const [values, message] of [
      [['2.5', '3.5', '23'], /Use nonnegative whole numbers for both kit counts/],
      [['3', '3', '24'], /The weight limit is 17 weight units. This plan uses 18 weight units/],
      [['2', '3', '19'], /\(2, 3\) fits both limits and earns 19 points. A feasible whole-kit plan earns more/],
      [['2', '4', '23'], /\(2, 4\) is the best whole-kit plan. Its reward is 5 × 2 \+ 3 × 4 = 22 points/],
      [['2', '4', '22'], /Correct. \(2, 4\) uses 6 kits and 16 weight units.*22 points. It is the unique best whole-kit plan/],
    ]) {
      await enter(values);
      await expect(feedback).toHaveText(message);
      await expect(solution.locator(':scope > div')).toBeEmpty();
    }
    await activate(page, solution.getByText('Show worked solution', { exact: true }), touch);
    await expect(solution).toContainText('Continuous maximum 23 points at (2.5, 3.5)');
    await expect(solution).toContainText('Add x + y ≤ 6 and 4x + 2y ≤ 17 to get 5x + 3y ≤ 23');
    await expect(solution).toContainText('Both limits are tight');
    await expect(solution).toContainText('Five water kits alone weigh 20 units');
    await expect(solution).toContainText('Whole-kit maximum 22 points at (2, 4). The gap is 23 − 22 = 1 point');
    const rows = await solution.getByRole('table').locator('tbody tr')
      .evaluateAll(nodes => nodes.map(row => [...row.cells].map(cell => Number(cell.textContent))));
    expect(rows).toEqual([[0, 6, 18], [1, 5, 20], [2, 4, 22], [3, 2, 21], [4, 0, 20]]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

    await activate(page, button(page, 'Tied vertices'), touch);
    await expect(graph(page)).toHaveAccessibleName(/2x \+ 3y = 12\. The line lies along the optimal edge/);
    await expect(fields[2]).toHaveValue('22');
    await expect(feedback).toContainText('Correct.');
    expect(await snapshot(page)).toEqual(beforePractice);
    if (touch) {
      await activate(page, button(page, 'Start challenge'), touch);
      await expect(questionTwo).toBeVisible();
    } else {
      await answerFirst(page, touch, true);
    }
    await finishChallenge(page, touch);
    await expect(page.getByText('+50 XP earned', { exact: true })).toBeVisible();
    await expect(xp(page)).toHaveText('50 XP');

    await page.goto('/#journal');
    await page.getByRole('searchbox', { name: 'Search quests' }).fill('Stock the Expedition');
    await activate(page, page.getByRole('button', { name: /Stock the Expedition.*Completed/ }), touch);
    await activate(page, button(page, 'Explore'), touch);
    const completed = await snapshot(page);
    await activate(page, open, touch);
    await enter(['2', '4', '22']);
    await expect(feedback).toContainText('Correct.');
    expect(await snapshot(page)).toEqual(completed);
    await answerFirst(page, touch, true);
    await finishChallenge(page, touch);
    await expect(page.getByText('Practice complete', { exact: true })).toBeVisible();
    await expect(xp(page)).toHaveText('50 XP');
    expect((await snapshot(page)).complete).toEqual(completed.complete);
  });
}

for (const input of ['keyboard', 'touch']) {
  test('packing edits retire the verdict and guide field error recovery by ' + input + ' at 390 px', async ({ page }) => {
    const touch = input === 'touch';
    await page.goto('/#lesson/' + id);
    await activate(page, button(page, 'Explore'), touch);
    const transfer = page.locator('.mlm-expedition-transfer');
    await activate(page, transfer.locator(':scope > summary'), touch);
    const form = transfer.getByRole('form', { name: 'Fresh packing problem' });
    const fields = packingFields(form);
    const [water, food, reward] = fields;
    const submit = form.getByRole('button', { name: 'Check packing plan' });
    const feedback = form.getByRole('status');
    const edit = (field, value) => replacePackingEntry(page, field, value, touch);
    const check = () => touch ? submit.tap() : page.keyboard.press('Enter');
    const pending = 'Answer changed. Check the plan again.';
    const original = ['2', '4', '22'];
    const saved = await snapshot(page);
    for (const [i, field] of fields.entries()) await edit(field, original[i]);
    await activate(page, submit, touch);
    await expect(feedback).toHaveText(/^Correct\./);
    await expect(feedback).toBeFocused();
    await feedback.evaluate(node => {
      window.packingAnnouncements = [];
      new MutationObserver(() => window.packingAnnouncements.push(node.textContent))
        .observe(node, { childList: true, characterData: true, subtree: true });
    });
    for (const [index, value, message] of [
      [2, '23', /Its reward is 5 × 2 \+ 3 × 4 = 22 points/],
      [0, '3', /kit limit is 6 kits/],
      [1, '3', /fits both limits. Its reward is 5 × 2 \+ 3 × 3 = 19 points/],
    ]) {
      const field = fields[index];
      await page.evaluate(() => { window.packingAnnouncements.length = 0; });
      await edit(field, value);
      await expect(field).toBeFocused();
      await expect(feedback).toHaveText(pending);
      expect(await page.evaluate(() => window.packingAnnouncements)).toEqual([pending]);
      await check();
      await expect(feedback).toHaveText(message);
      await expect(feedback).toBeFocused();
      await edit(field, original[index]);
      await expect(field).toBeFocused();
      await expect(feedback).toHaveText(pending);
      await check();
      await expect(feedback).toHaveText(/^Correct\./);
    }

    await edit(reward, '');
    await expectPackingError(reward, 'Enter a number.');
    await check();
    await expect(feedback).toHaveText('Check reward points.');
    await expect(reward).toBeFocused();
    await expect(water).toHaveValue('2');
    await expect(food).toHaveValue('4');
    await expect(reward).toHaveValue('');
    await edit(reward, '22');
    await expect(reward).not.toHaveAttribute('aria-invalid');
    await expect(reward).not.toHaveAttribute('aria-describedby');
    await expect(feedback).toHaveText(pending);

    await edit(water, 'bad');
    await check();
    await expect(feedback).toHaveText('Check water kits (x).');
    await expectPackingError(water, 'Enter a valid number.');
    await expect(water).toBeFocused();
    await expect(water).toHaveValue('bad');
    await expect(food).toHaveValue('4');
    await expect(reward).toHaveValue('22');
    await edit(food, '');
    await edit(reward, 'wrong');
    await check();
    await expect(feedback).toHaveText('Check water kits (x), food kits (y), and reward points.');
    await expect(water).toBeFocused();
    await expectPackingError(water, 'Enter a valid number.');
    await expectPackingError(food, 'Enter a number.');
    await expectPackingError(reward, 'Enter a valid number.');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await edit(water, '2');
    await expect(water).not.toHaveAttribute('aria-invalid');
    await expectPackingError(food, 'Enter a number.');
    await expectPackingError(reward, 'Enter a valid number.');
    await edit(food, '4');
    await edit(reward, '22');
    await check();
    await expect(feedback).toHaveText(/^Correct\./);
    for (const field of fields) {
      await expect(field).not.toHaveAttribute('aria-invalid');
      await expect(field).not.toHaveAttribute('aria-describedby');
    }
    expect(await snapshot(page)).toEqual(saved);
  });
}
