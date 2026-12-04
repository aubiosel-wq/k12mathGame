const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const id = 'g11-inference';
const key = 'mathlands-player-v1';
const save = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
const xp = page => page.getByRole('group', { name: 'Experience earned' });
const explorer = page => page.getByRole('region', { name: 'Expedition Trial randomization' });

async function tabTo(page, control) {
  for (let i = 0; i < 44 && !(await control.evaluate(node => node === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(control).toBeFocused();
  expect(await control.evaluate(node => node.matches(':focus-visible') && getComputedStyle(node).outlineStyle !== 'none')).toBe(true);
}

async function activate(page, control, touch) {
  if (touch) await control.tap();
  else {
    await tabTo(page, control);
    await page.keyboard.press('Enter');
  }
}

async function answerFirst(page, touch, fromExplore) {
  await activate(page, button(page, fromExplore ? 'Start challenge' : 'Challenge'), touch);
  await expect(page.getByRole('heading', { name: /Which design best supports/ })).toBeVisible();
  await activate(page, button(page, /Randomly assign comparable crossings/), touch);
  await expect(button(page, 'Next challenge')).toBeFocused();
  await activate(page, button(page, 'Next challenge'), touch);
}

async function finish(page, touch) {
  await expect(page.getByRole('heading', { name: /A randomization test finds 8/ })).toBeVisible();
  await activate(page, button(page, /0\.02$/), touch);
  await expect(button(page, 'Complete quest')).toBeFocused();
  await activate(page, button(page, 'Complete quest'), touch);
  await expect(page).toHaveURL(/#victory\/g11-inference$/);
}

for (const input of ['keyboard', 'touch']) {
  test('the Expedition Trial reshuffles fixed scores and counts inclusive tails by ' + input + ' at 390 px', async ({ page }) => {
    const touch = input === 'touch';
    await page.goto('/#lesson/' + id);
    await activate(page, button(page, 'Picture it'), touch);
    await expect(page.locator('.explanation')).toContainText('browse all 20 assignments');
    await activate(page, button(page, 'Explore'), touch);
    const lab = explorer(page);
    const observed = lab.getByRole('region', { name: 'Observed assignment result' });
    const reshuffled = lab.getByRole('region', { name: 'Selected reshuffle' });
    const slider = lab.getByRole('slider', { name: 'Reshuffle assignment' });
    const distribution = lab.getByRole('table', { name: 'Signed differences from all 20 assignments' });
    const saved = await save(page);
    await expect(lab).toContainText('20 equally likely assignments');
    await expect(observed).toContainText('Observed A − B = 5 − 2 = +3');
    await expect(observed).toContainText('Two-sided tail 2/20 = 0.10 under random assignment and no effect');
    await expect(observed).toContainText('2 assignments are exactly at the threshold, with differences −3 and +3.');
    await expect(observed).toContainText('0 assignments are farther away.');
    const rows = () => distribution.locator('tbody tr').evaluateAll(nodes => nodes.map(row =>
      [...row.cells].map(cell => cell.textContent)));
    const firstRows = await rows();
    expect(firstRows.map(row => row.slice(0, 2))).toEqual([
      ['−3', '1'], ['−7/3', '1'], ['−5/3', '2'], ['−1', '3'], ['−1/3', '3'],
      ['+1/3', '3'], ['+1', '3'], ['+5/3', '2'], ['+7/3', '1'], ['+3', '1'],
    ]);
    expect(firstRows.filter(row => row[2] !== 'Closer').map(row => row[0])).toEqual(['−3', '+3']);
    await expect(distribution.locator('tfoot td').first()).toHaveText('20');
    await expect(reshuffled).toContainText('Reshuffle 1 of 20');
    await expect(reshuffled).toContainText('Reshuffled A − B = −3');

    if (touch) await activate(page, button(page, 'Next reshuffle'), true);
    else {
      await tabTo(page, slider);
      await page.keyboard.press('ArrowRight');
    }
    await expect(slider).toHaveAttribute('aria-valuetext', '2 of 20');
    await expect(reshuffled).toContainText('Reshuffle 2 of 20');
    await expect(reshuffled.locator('.mlm-trial-scores')).toHaveText(['1 2 4', '3 5 6']);
    await expect(reshuffled).toContainText('Mean 7/3');
    await expect(reshuffled).toContainText('Mean 14/3');
    await expect(reshuffled).toContainText('Reshuffled A − B = −7/3');
    await expect(observed).toContainText('Observed A − B = 5 − 2 = +3');

    await activate(page, observed.getByRole('button', { name: 'A = [1, 5, 6]', exact: true }), touch);
    await expect(observed).toContainText('Observed A − B = 4 − 3 = +1');
    await expect(observed).toContainText('Two-sided tail 14/20 = 0.70');
    await expect(observed).toContainText('6 assignments are exactly at the threshold, with differences −1 and +1.');
    await expect(observed).toContainText('8 assignments are farther away.');
    const moderateRows = await rows();
    expect(moderateRows.map(row => row.slice(0, 2))).toEqual(firstRows.map(row => row.slice(0, 2)));
    expect(moderateRows.filter(row => row[2] === 'At threshold').map(row => row[0])).toEqual(['−1', '+1']);
    expect(moderateRows.filter(row => row[2] !== 'Closer').reduce((sum, row) => sum + Number(row[1]), 0)).toBe(14);
    await expect(reshuffled).toContainText('Reshuffled A − B = −7/3');
    await expect(slider).toHaveValue('2');
    if (touch) {
      await activate(page, button(page, 'Previous reshuffle'), true);
      await activate(page, button(page, 'Previous reshuffle'), true);
    } else {
      await tabTo(page, slider);
      await page.keyboard.press('End');
    }
    await expect(slider).toHaveAttribute('aria-valuetext', '20 of 20');
    await expect(reshuffled).toContainText('Reshuffled A − B = +3');
    await expect(observed).toContainText('14/20 = 0.70');

    const example = lab.locator('.mlm-trial-simulation');
    await activate(page, example.locator('summary'), touch);
    const examples = example.getByRole('group', { name: 'Extreme trials out of 1,000' });
    for (const [n, estimate] of [[5, '0.005'], [50, '0.05'], [300, '0.30']]) {
      await activate(page, examples.getByRole('button', { name: String(n), exact: true }), touch);
      await expect(example.locator('.mlm-result')).toHaveText('Estimated tail probability ' + estimate);
      await expect(example.locator('.mlm-note')).toHaveText(n + '/1,000 = ' + estimate);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    expect(await save(page)).toEqual(saved);

    await answerFirst(page, touch, true);
    await page.reload();
    await finish(page, touch);
    await expect(page.getByText('+50 XP earned', { exact: true })).toBeVisible();
    await expect(xp(page)).toHaveText('50 XP');
    const completed = (await save(page)).complete;
    await page.goto('/#journal');
    await page.getByRole('searchbox', { name: 'Search quests' }).fill('The Expedition Trial');
    await activate(page, button(page, /The Expedition Trial.*Completed/), touch);
    await answerFirst(page, touch, false);
    await finish(page, touch);
    await expect(page.getByText('Practice complete', { exact: true })).toBeVisible();
    await expect(xp(page)).toHaveText('50 XP');
    expect((await save(page)).complete).toEqual(completed);
  });
}

test('a saved second Expedition Trial question survives opening and using the exact lab', async ({ page }) => {
  await page.addInitScript(({ key, id }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
      complete: { 'k-count': 1710000000000 },
      sessions: { [id]: { step: 2, approach: 1, index: 1, solved: false } },
    }));
  }, { key, id });
  await page.goto('/#lesson/' + id);
  const second = page.getByRole('heading', { name: /A randomization test finds 8/ });
  await expect(second).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  await activate(page, button(page, 'Explore'), false);
  await activate(page, button(page, 'A = [1, 5, 6]'), false);
  await activate(page, button(page, 'Next reshuffle'), false);
  expect((await save(page)).sessions[id]).toMatchObject({ index: 1, solved: false });
  await activate(page, button(page, 'Start challenge'), false);
  await expect(second).toBeVisible();
  await finish(page, false);
  await expect(xp(page)).toHaveText('100 XP');
  expect((await save(page)).complete['k-count']).toBe(1710000000000);
});
