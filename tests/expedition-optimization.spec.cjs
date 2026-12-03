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

async function tabTo(page, control) {
  for (let i = 0; i < 28 && !(await control.evaluate(node => document.activeElement === node)); i++) {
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

async function chooseReward(page, value, touch) {
  const control = slider(page);
  if (touch) {
    await control.scrollIntoViewIfNeeded();
    const box = await control.boundingBox();
    await control.tap({ position: { x: 8 + (box.width - 16) * value / 16, y: box.height / 2 } });
  } else {
    await tabTo(page, control);
    const initial = Number(await control.inputValue());
    for (let i = 0; i < Math.abs(initial - value); i++) await page.keyboard.press(value > initial ? 'ArrowRight' : 'ArrowLeft');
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
