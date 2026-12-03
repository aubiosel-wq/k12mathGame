const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const playerKey = 'mathlands-player-v1';
const reservoir = { id: 'g12-integral', input: 'Net change (liters)', guided: -1, first: 0, fresh: 8 };
const summit = { id: 'g12-derivative', input: 'Instantaneous speed (m/s)', guided: 18, first: 9, fresh: 20 };
const button = (page, name) => page.getByRole('button', { name, exact: true });
const xp = page => page.getByRole('group', { name: 'Experience earned' });
const evidence = page => page.getByText('Independently demonstrated', { exact: true });
const feedback = page => page.getByRole('status', { name: 'Answer feedback' });
const snapshot = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), playerKey);
const answerInput = (page, lesson) => page.getByRole('spinbutton', { name: lesson.input });
const lessonURL = lesson => '/#lesson/' + lesson.id;
const startingSession = { step: 0, approach: 0, index: 0, solved: false };
const finishedSession = { ...startingSession, step: 2, finished: true, reward: 50 };

async function tabTo(page, control, key = 'Tab') {
  for (let i = 0; i < 18 && !(await control.evaluate(element => element === document.activeElement)); i++) {
    await page.keyboard.press(key);
  }
  await expect(control).toBeFocused();
}

async function activate(page, name, touch, key) {
  const control = button(page, name);
  if (touch) {
    await control.tap();
    return;
  }
  await tabTo(page, control, key);
  await page.keyboard.press('Enter');
}

async function solve(page, lesson, number, touch) {
  const input = answerInput(page, lesson);
  if (touch) {
    await input.fill(String(number));
    await button(page, 'Check answer').tap();
  } else {
    await tabTo(page, input);
    await page.keyboard.type(String(number));
    await page.keyboard.press('Enter');
  }
  await expect(feedback(page)).toBeFocused();
  await expect(feedback(page)).toContainText('Correct.');
}

async function watchProgress(page) {
  await page.evaluate(key => {
    window.observedCompletions = [];
    window.observedRewards = [];
    window.addEventListener('storage', event => {
      if (event.key !== key || !event.newValue) return;
      const before = event.oldValue ? JSON.parse(event.oldValue).complete : {};
      const after = JSON.parse(event.newValue).complete;
      window.observedCompletions.push(...Object.keys(after).filter(id => !before[id]));
    });
    const notice = document.querySelector('#notice');
    new MutationObserver(() => {
      if (notice.textContent.includes('You earned 50 XP.')) window.observedRewards.push(notice.textContent);
    }).observe(notice, { childList: true });
  }, playerKey);
}

async function enterFirstTransfer(page, lesson, touch) {
  await activate(page, 'Explore', touch);
  await expect(page.getByRole('heading', { name: /experiment$/, exact: false })).toBeFocused();
  await activate(page, 'Start challenge', touch);
  await expect(page.getByRole('heading', { name: 'Guided practice' })).toBeFocused();
  await solve(page, lesson, lesson.guided, touch);
  await activate(page, 'Start transfer', touch);
  await expect(page.getByRole('heading', { name: 'Transfer problem 1' })).toBeFocused();
}

for (const [description, firstLesson, secondLesson, touch] of [
  ['Reservoir then Summit by keyboard', reservoir, summit, false],
  ['Summit then Reservoir by touch', summit, reservoir, true]
]) {
  test(description + ' updates open tabs and preserves both sessions across stale saves and cold reopen', async ({ page, context }) => {
    const second = await context.newPage();
    await page.goto(lessonURL(firstLesson));
    await second.goto(lessonURL(secondLesson));
    await expect(xp(page)).toHaveText('0 XP');
    await expect(xp(second)).toHaveText('0 XP');
    await watchProgress(page);
    await watchProgress(second);
    await enterFirstTransfer(page, firstLesson, touch);
    await enterFirstTransfer(second, secondLesson, touch);
    const draft = answerInput(second, secondLesson);
    if (touch) await draft.tap();
    else await tabTo(second, draft);
    await second.keyboard.type(String(secondLesson.first));
    await expect(draft).toBeFocused();
    const originalInput = await draft.elementHandle();
    const scrollBefore = await second.evaluate(() => [scrollX, scrollY]);

    await solve(page, firstLesson, firstLesson.first, touch);
    await expect(evidence(page)).toBeVisible();
    await expect(xp(page)).toHaveText('50 XP');
    await expect.poll(() => second.evaluate(() => window.observedCompletions)).toEqual([firstLesson.id]);
    await expect(xp(second)).toHaveText('50 XP');
    await expect(draft).toHaveValue(String(secondLesson.first));
    expect(await originalInput.evaluate(node => node === document.activeElement)).toBe(true);
    await originalInput.dispose();
    expect(await second.evaluate(() => [scrollX, scrollY])).toEqual(scrollBefore);
    await expect(button(second, 'Challenge')).toHaveAttribute('aria-pressed', 'true');
    expect(await second.evaluate(() => window.observedRewards)).toEqual([]);
    const firstCompletion = await snapshot(page);
    expect(firstCompletion.sessions[firstLesson.id]).toEqual(finishedSession);
    expect(firstCompletion.complete[firstLesson.id]).toBeGreaterThan(0);
    expect(firstCompletion.sessions[secondLesson.id]).toMatchObject({ step: 2 });

    await second.keyboard.press('Enter');
    await expect(feedback(second)).toBeFocused();
    await expect(feedback(second)).toContainText('Correct.');
    await expect(evidence(second)).toBeVisible();
    await expect(xp(second)).toHaveText('100 XP');
    await expect.poll(() => page.evaluate(() => window.observedCompletions)).toEqual([secondLesson.id]);
    await expect(xp(page)).toHaveText('100 XP');
    const both = await snapshot(second);
    expect(both.sessions[firstLesson.id]).toEqual(firstCompletion.sessions[firstLesson.id]);
    expect(both.sessions[secondLesson.id]).toEqual(finishedSession);
    expect(both.complete[firstLesson.id]).toBe(firstCompletion.complete[firstLesson.id]);
    expect(both.complete[secondLesson.id]).toBeGreaterThan(0);

    for (const lesson of [firstLesson, secondLesson]) {
      const cold = await context.newPage();
      await cold.goto(lessonURL(lesson));
      await expect(button(cold, 'Challenge')).toHaveAttribute('aria-pressed', 'true');
      await expect(cold.getByRole('heading', { name: 'Transfer problem 1' })).toBeVisible();
      await expect(evidence(cold)).toBeVisible();
      await expect(xp(cold)).toHaveText('100 XP');
      expect(await cold.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
      await cold.close();
    }

    await activate(page, 'Explore', touch, 'Shift+Tab');
    await expect(page.getByRole('heading', { name: /experiment$/ })).toBeFocused();
    const edited = await snapshot(page);
    expect(edited.sessions[firstLesson.id]).toEqual({ ...finishedSession, step: 1 });
    expect(edited.sessions[secondLesson.id]).toEqual(both.sessions[secondLesson.id]);
    expect(edited.complete).toEqual(both.complete);
    await activate(page, 'Start challenge', touch);
    await expect(evidence(page)).toBeVisible();
    await activate(page, 'Try a fresh problem', touch);
    await solve(page, firstLesson, firstLesson.fresh, touch);
    await expect(xp(page)).toHaveText('100 XP');
    const replay = await snapshot(page);
    expect(replay.sessions).toEqual(both.sessions);
    expect(replay.complete).toEqual(both.complete);
    for (const tab of [page, second]) {
      expect(await tab.evaluate(() => window.observedRewards)).toEqual(['Lesson complete. You earned 50 XP.']);
    }
  });
}

test('open achievements and rank reflect a quest and a relay reward while navigation keeps focus', async ({ page, context }) => {
  await page.goto('/#achievements');
  const quests = page.locator('.badge-card').filter({ has: page.getByRole('heading', { name: 'Field scholar' }) });
  const treasure = page.locator('.badge-card').filter({ has: page.getByRole('heading', { name: 'Treasure keeper' }) });
  await expect(quests.getByText('0 / 10', { exact: true })).toBeVisible();
  await button(page, 'Open navigation').tap();
  const home = button(page, 'Mathlands home');
  await expect(home).toBeFocused();
  const worker = await context.newPage();
  await worker.goto(lessonURL(summit));
  await enterFirstTransfer(worker, summit, true);
  await solve(worker, summit, summit.first, true);
  await expect(xp(page)).toHaveText('50 XP');
  await expect(quests.getByText('1 / 10', { exact: true })).toHaveCount(1);
  await expect(home).toBeFocused();

  await worker.goto('/#relay');
  await button(worker, 'Set out for Numberwood').tap();
  await button(worker, 'Visit Nell').tap();
  const dialog = worker.getByRole('dialog', { name: 'Nell' });
  await dialog.getByRole('spinbutton', { name: /how many glowstones altogether/i }).fill('12');
  await dialog.getByRole('button', { name: 'Pack the stones' }).tap();
  await expect(xp(page)).toHaveText('75 XP');
  await expect(page.locator('.rank-meta')).toContainText('75 / 250 XP');
  await expect(treasure.getByText('75 / 2500', { exact: true })).toHaveCount(1);
  await expect(quests.getByText('1 / 10', { exact: true })).toHaveCount(1);
  await expect(home).toBeFocused();
  await expect(page.locator('#notice')).toBeEmpty();
  expect(Object.keys((await snapshot(page)).trailWins)).toEqual(['starlight:1']);
});

test('a tab with session-only progress keeps its local XP when another tab earns a reward', async ({ page, context }) => {
  await page.addInitScript(key => {
    const setItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new DOMException('Storage is unavailable', 'QuotaExceededError');
      return setItem.call(this, name, value);
    };
  }, playerKey);
  await page.goto(lessonURL(reservoir));
  await watchProgress(page);
  await enterFirstTransfer(page, reservoir, true);
  const worker = await context.newPage();
  await worker.goto(lessonURL(summit));
  await enterFirstTransfer(worker, summit, true);
  await solve(worker, summit, summit.first, true);
  await expect(xp(worker)).toHaveText('50 XP');
  await expect.poll(() => page.evaluate(() => window.observedCompletions)).toEqual([summit.id]);
  await expect(xp(page)).toHaveText('0 XP');

  await solve(page, reservoir, reservoir.first, true);
  await expect(evidence(page)).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  expect(Object.keys((await snapshot(worker)).complete)).toEqual([summit.id]);
});

test('a stale panel edit and an ordinary quest restart preserve neighboring legacy progress', async ({ page, context }) => {
  const earnedAt = 1700000000000;
  const legacy = {
    name: 'Returning Explorer',
    grade: 'all',
    complete: { 'k-count': earnedAt },
    sessions: { 'k-count': { ...finishedSession, index: 1, solved: true }, [reservoir.id]: { ...startingSession, approach: 2 } },
    fractionSessions: { '3-fractions': { version: 1, phase: 'practice', practiceIndex: 1 } },
    trailWins: { 'starlight:1': earnedAt },
    days: ['2025-04-12']
  };
  await page.addInitScript(progress => {
    if (!localStorage.getItem('mathlands-player-v1'))
      localStorage.setItem('mathlands-player-v1', JSON.stringify(progress));
  }, legacy);
  await page.goto(lessonURL(reservoir));
  const navigatorTab = await context.newPage();
  await navigatorTab.goto('/#tree/k-count');
  const freshSummit = await context.newPage();
  await freshSummit.goto(lessonURL(summit));
  await enterFirstTransfer(freshSummit, summit, true);
  await solve(freshSummit, summit, summit.first, true);
  await expect(xp(freshSummit)).toHaveText('125 XP');
  const completed = await snapshot(freshSummit);

  const freshReservoir = await context.newPage();
  await freshReservoir.goto(lessonURL(reservoir));
  await button(freshReservoir, 'Explore').tap();
  await expect(button(freshReservoir, 'Explore')).toHaveAttribute('aria-pressed', 'true');
  await expect(button(page, 'Learn')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Picture it').tap();
  await expect(page.getByRole('heading', { name: 'Reservoir flow experiment' })).toBeFocused();
  const edited = await snapshot(page);
  expect(edited.sessions[reservoir.id]).toEqual({ ...startingSession, step: 1, approach: 1 });
  expect(edited.sessions[summit.id]).toEqual(completed.sessions[summit.id]);
  expect(edited.complete).toEqual(completed.complete);

  await button(navigatorTab, 'Open quest').tap();
  await expect(navigatorTab.getByRole('heading', { name: 'Counting the Meadow' })).toBeVisible();
  await expect(button(navigatorTab, 'Learn')).toHaveAttribute('aria-pressed', 'true');
  const restarted = await snapshot(navigatorTab);
  expect(restarted.last).toBe('k-count');
  expect(restarted.sessions['k-count']).toEqual(startingSession);
  expect(restarted.sessions[reservoir.id]).toEqual(edited.sessions[reservoir.id]);
  expect(restarted.sessions[summit.id]).toEqual(completed.sessions[summit.id]);
  expect(restarted.complete).toEqual(completed.complete);
  expect(restarted.fractionSessions).toEqual(legacy.fractionSessions);
  expect(restarted.trailWins).toEqual(legacy.trailWins);
  expect(restarted.days).toContain(legacy.days[0]);
  await expect(xp(navigatorTab)).toHaveText('125 XP');

  await button(navigatorTab, 'Challenge').tap();
  await button(navigatorTab, 'B 3').tap();
  await expect(button(navigatorTab, 'Next challenge')).toBeFocused();
  await button(navigatorTab, 'Next challenge').tap();
  await expect(navigatorTab.getByRole('heading', { name: /You count five pebbles/ })).toBeFocused();
  await button(navigatorTab, 'C 5').tap();
  await button(navigatorTab, 'Complete quest').tap();
  await expect(navigatorTab.getByText('Practice complete', { exact: true })).toBeVisible();
  await expect(xp(navigatorTab)).toHaveText('125 XP');
  const replay = await snapshot(navigatorTab);
  expect(replay.sessions['k-count']).toMatchObject({ finished: true, reward: 0 });
  expect(replay.sessions[summit.id]).toEqual(completed.sessions[summit.id]);
  expect(replay.sessions[reservoir.id]).toEqual(edited.sessions[reservoir.id]);
  expect(replay.complete['k-count']).toBe(earnedAt);
  expect(replay.complete).toEqual(completed.complete);
});
