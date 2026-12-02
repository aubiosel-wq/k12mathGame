const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const lesson = '/#lesson/g12-integral';
const signedKey = 'mathlands-reservoir-accumulation-signed-v1';
const curvedKey = 'mathlands-reservoir-accumulation-v1';
const playerKey = 'mathlands-player-v1';
const completedAt = 1700000000000;
const correctAttempt = { firstAnswer: 1, lastAnswer: 1, hintUsed: false };
const emptyAttempt = { firstAnswer: null, lastAnswer: null, hintUsed: false };
const button = (page, name) => page.getByRole('button', { name, exact: true });
const question = page => page.locator('[data-calculus-question] p').first();
const options = page => page.getByRole('group', { name: 'Minimum and return to the starting amount' });
const feedback = page => page.getByRole('status', { name: 'Answer feedback' });
const volumes = page => page.getByRole('status', { name: 'Accumulated change results' });
const evidence = page => page.getByText('Independently demonstrated', { exact: true });
const xp = page => page.locator('.head-stat.xp');

async function tabTo(page, target) {
  for (let count = 0; count < 18 && !(await target.evaluate(element => element === document.activeElement)); count++) {
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}

async function activate(page, name) {
  await tabTo(page, button(page, name));
  await page.keyboard.press('Enter');
}

async function answerByKeyboard(page, name) {
  const target = options(page).getByRole('radio', { name });
  const checked = options(page).locator('input:checked');
  await tabTo(page, await checked.count() ? checked : options(page).getByRole('radio').first());
  await page.keyboard.press('Space');
  for (let i = 0; i < 3 && !(await target.isChecked()); i++) await page.keyboard.press('ArrowDown');
  await expect(target).toBeChecked();
  await activate(page, 'Check answer');
  await expect(feedback(page)).toBeFocused();
}

async function loadEarlierSave(page, earned) {
  const player = {
    sessions: { 'g12-integral': { step: 2, finished: earned, reward: earned ? 50 : 0 } },
    complete: earned ? { 'g12-integral': completedAt } : {}
  };
  await page.addInitScript(saves => {
    if (localStorage.getItem('mathlands-player-v1')) return;
    for (const [key, save] of Object.entries(saves)) localStorage.setItem(key, JSON.stringify(save));
  }, {
    [playerKey]: player,
    'mathlands-reservoir-v1': {
      version: 1, model: { a: 0.25, b: 2.5, n: 4, method: 'midpoint', flow: 'signed', graphView: 'accumulation' }
    },
    [signedKey]: {
      version: 1, model: {}, guided: correctAttempt,
      transfers: [...Array(6).fill({ ...emptyAttempt, hintUsed: true }), earned ? correctAttempt : emptyAttempt]
    },
    [curvedKey]: {
      version: 1, model: {}, guided: correctAttempt,
      transfers: [correctAttempt, { firstAnswer: 2, lastAnswer: 2, hintUsed: false }]
    }
  });
  await page.goto(lesson);
}

test('keyboard traversal finds a genuinely new seventh transfer and then labels the original as review', async ({ page }) => {
  await page.goto(lesson);
  await activate(page, 'Explore');
  await tabTo(page, page.getByRole('radio', { name: /^Inflow only/ }));
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: /^Signed flow/ })).toBeChecked();
  const lower = page.getByRole('slider', { name: 'Endpoint a (minutes)' });
  const upper = page.getByRole('slider', { name: 'Endpoint b (minutes)' });
  await tabTo(page, lower);
  await page.keyboard.press('ArrowRight');
  await expect(lower).toHaveValue('0.25');
  await tabTo(page, upper);
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await expect(upper).toHaveValue('2.5');
  await tabTo(page, page.getByRole('radio', { name: 'Signed rate', exact: true }));
  await page.keyboard.press('ArrowRight');
  const accumulated = page.getByRole('radio', { name: 'Accumulated change', exact: true });
  await expect(accumulated).toBeFocused();
  expect(await accumulated.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none')).toBe(true);
  await expect(volumes(page)).toContainText('Minimum at minute 1.5');
  await expect(volumes(page).locator('[data-rv-minimum]')).toHaveText('-1.5625 L');
  await expect(volumes(page).locator('[data-rv-change]')).toHaveText('-0.5625 L');
  await expect(volumes(page).locator('[data-rv-slope]')).toHaveText('+2 L/min');
  await expect(volumes(page)).toContainText('no later return in this interval');
  await upper.press('ArrowRight');
  await expect(volumes(page).locator('[data-rv-change]')).toHaveText('0 L');
  await expect(volumes(page)).toContainText('returns to its starting amount at minute 2.75');
  await activate(page, 'Start challenge');
  await answerByKeyboard(page, /returns exactly at minute 2.5/);
  await activate(page, 'Start transfer');
  await expect(question(page)).toContainText('[0.75, 2.25]');
  const firstPrompt = await question(page).textContent();
  for (let number = 1; number <= 6; number++) {
    await expect(page.getByRole('heading', { name: 'Transfer problem ' + number })).toBeFocused();
    await activate(page, 'Show answer hint');
    await expect(feedback(page)).toContainText('This item counts as practice');
    if (number === 1) {
      await page.reload();
      await expect(question(page)).toHaveText(firstPrompt);
      await expect(feedback(page)).toContainText('Solution.');
      await expect(button(page, 'Show answer hint')).toBeHidden();
    }
    await activate(page, 'Try a fresh problem');
  }
  await expect(page.getByRole('heading', { name: 'Transfer problem 7' })).toBeFocused();
  await expect(question(page)).toContainText('[0.25, 2.5]');
  await expect(question(page)).toContainText('the rate is +2 L/min');
  await expect(question(page)).toContainText('the change is -0.5625 L');
  await expect(xp(page)).toHaveText('0 XP');
  await answerByKeyboard(page, /accumulated change is still -0.5625 L.*no return/);
  await expect(feedback(page)).toContainText('There is no return in [0.25, 2.5]');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  const award = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).complete['g12-integral'], playerKey);
  await activate(page, 'Review a problem');
  await expect(page.getByRole('heading', { name: 'Review problem 8' })).toBeFocused();
  await expect(question(page)).toHaveText(firstPrompt);
  await expect(feedback(page)).toContainText('This item counts as practice');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Review problem 8' })).toBeVisible();
  await expect(question(page)).toHaveText(firstPrompt);
  await answerByKeyboard(page, /returns exactly at minute 2.25/);
  await expect(feedback(page)).toContainText('This item counts as practice');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).complete['g12-integral'], playerKey)).toBe(award);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});

test('the same hinted task stays practice in two tabs and a wrong fresh answer survives reload', async ({ page, context }) => {
  await loadEarlierSave(page, false);
  await expect(page.getByRole('heading', { name: 'Review problem 7' })).toBeVisible();
  await expect(question(page)).toContainText('[0.75, 2.25]');
  await page.reload();
  const second = await context.newPage();
  await second.goto(lesson);
  for (const tab of [page, second]) {
    await expect(tab.getByRole('heading', { name: 'Review problem 7' })).toBeVisible();
    await expect(feedback(tab)).toContainText('This item counts as practice');
    await expect(evidence(tab)).toBeHidden();
    await options(tab).getByRole('radio', { name: /returns exactly at minute 2.25/ }).tap();
  }
  await Promise.all([button(page, 'Check answer').tap(), button(second, 'Check answer').tap()]);
  for (const tab of [page, second]) {
    await expect(feedback(tab)).toContainText('Correct.');
    await expect(feedback(tab)).toContainText('This item counts as practice');
    await expect(evidence(tab)).toBeHidden();
    await expect(xp(tab)).toHaveText('0 XP');
  }
  const saved = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), signedKey);
  expect(saved.transfers).toHaveLength(7);
  expect(saved.transfers[6]).toEqual(correctAttempt);
  expect(Object.values(saved.bank.history).find(task => task.firstPosition === 0)).toEqual({
    firstPosition: 0, firstAnswer: 1, hintUsed: true
  });
  await button(page, 'Try a fresh problem').tap();
  await expect(page.getByRole('heading', { name: 'Transfer problem 8' })).toBeFocused();
  const misconception = options(page).getByRole('radio', { name: /returned by minute 2.5 because the rate is positive/ });
  await misconception.tap();
  await button(page, 'Check answer').tap();
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('the rate is +2 L/min');
  await expect(feedback(page)).toContainText('the accumulated change is still -0.5625 L', { ignoreCase: true });
  await page.reload();
  await expect(misconception).toBeChecked();
  await expect(feedback(page)).toContainText('This item counts as practice');
  await options(page).getByRole('radio', { name: /accumulated change is still -0.5625 L.*no return/ }).tap();
  await button(page, 'Check answer').tap();
  await expect(evidence(page)).toBeHidden();
  await expect(xp(page)).toHaveText('50 XP');
  const award = await page.evaluate(key => JSON.parse(localStorage.getItem(key)).complete['g12-integral'], playerKey);
  await button(second, 'Try a fresh problem').tap();
  await expect(second.getByRole('heading', { name: 'Transfer problem 8' })).toBeFocused();
  await expect(evidence(second)).toBeHidden();
  await expect(xp(second)).toHaveText('50 XP');
  expect(await second.evaluate(key => JSON.parse(localStorage.getItem(key)).complete['g12-integral'], playerKey)).toBe(award);
  await expect(second.locator('#notice')).not.toContainText('earned 50 XP');
});

test('earned v5 evidence and a pre-v5 curved draft reopen at their original tasks', async ({ page }) => {
  await loadEarlierSave(page, true);
  await expect(page.getByRole('heading', { name: 'Review problem 7' })).toBeVisible();
  await expect(question(page)).toContainText('r(t) = 2t − 3 L/min on [0.75, 2.25]');
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  await button(page, 'Explore').tap();
  await page.getByRole('radio', { name: /^Curved signed flow/ }).tap();
  await button(page, 'Start challenge').tap();
  await expect(page.getByRole('heading', { name: 'Transfer problem 2' })).toBeFocused();
  await expect(question(page)).toContainText('r(t) = t² − 1 L/min on [0.75, 2]');
  await expect(options(page).getByRole('radio', { name: /at the same time because the flow rate is zero/ })).toBeChecked();
  await page.reload();
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).complete['g12-integral'], playerKey)).toBe(completedAt);
});
