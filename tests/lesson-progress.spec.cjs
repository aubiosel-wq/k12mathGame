const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const playerKey = 'mathlands-player-v1';
const reservoir = { id: 'g12-integral', input: 'Net change (liters)', guided: -1, first: 0, fresh: 8 };
const summit = { id: 'g12-derivative', input: 'Instantaneous speed (m/s)', guided: 18, first: 9, fresh: 20 };
const button = (page, name) => page.getByRole('button', { name, exact: true });
const xp = page => page.locator('.head-stat.xp');
const evidence = page => page.getByText('Independently demonstrated', { exact: true });
const feedback = page => page.getByRole('status', { name: 'Answer feedback' });
const snapshot = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), playerKey);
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
  const input = page.getByRole('spinbutton', { name: lesson.input });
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
  test(description + ' preserve both completed sessions across stale saves and cold reopen', async ({ page, context }) => {
    const second = await context.newPage();
    await page.goto(lessonURL(firstLesson));
    await second.goto(lessonURL(secondLesson));
    await expect(xp(page)).toHaveText('0 XP');
    await expect(xp(second)).toHaveText('0 XP');
    await enterFirstTransfer(second, secondLesson, touch);
    await enterFirstTransfer(page, firstLesson, touch);

    await solve(page, firstLesson, firstLesson.first, touch);
    await expect(evidence(page)).toBeVisible();
    await expect(xp(page)).toHaveText('50 XP');
    const firstCompletion = await snapshot(page);
    expect(firstCompletion.sessions[firstLesson.id]).toEqual(finishedSession);
    expect(firstCompletion.complete[firstLesson.id]).toBeGreaterThan(0);
    expect(firstCompletion.sessions[secondLesson.id]).toMatchObject({ step: 2 });

    await solve(second, secondLesson, secondLesson.first, touch);
    await expect(evidence(second)).toBeVisible();
    await expect(xp(second)).toHaveText('100 XP');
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
  });
}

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
