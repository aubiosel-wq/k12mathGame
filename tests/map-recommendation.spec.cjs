const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const playerKey = 'mathlands-player-v1';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const card = page => page.locator('.next-card');
const action = page => card(page).getByRole('button');
const xp = page => page.getByRole('group', { name: 'Experience earned' });
const grade = page => page.getByRole('combobox', { name: 'Filter by grade' });
const mapFrame = page => page.getByRole('region', { name: 'Interactive world map of the six realms' });
const snapshot = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), playerKey);
const scroll = page => page.evaluate(() => [scrollX, scrollY]);
const activate = (control, touch) => touch ? control.tap() : control.press('Enter');

async function seedProfile(page, profile) {
  await page.addInitScript(({ key, profile }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(profile));
  }, { key: playerKey, profile });
}

async function watchCompletions(page) {
  await page.evaluate(key => {
    window.mapCompletionEvents = [];
    window.addEventListener('storage', event => {
      if (event.storageArea !== localStorage || event.key !== key || !event.newValue) return;
      const previous = event.oldValue ? JSON.parse(event.oldValue).complete : {};
      const current = JSON.parse(event.newValue).complete;
      for (const [id, time] of Object.entries(current)) {
        if (!previous[id]) window.mapCompletionEvents.push({ id, time });
      }
    });
  }, playerKey);
}

async function expectRecommendation(page, title, id, label, realm) {
  await expect(card(page).getByRole('heading', { name: title, exact: true })).toBeVisible();
  await expect(action(page)).toHaveAccessibleName(label);
  await expect(action(page)).toHaveAttribute('data-lesson', id);
  const current = mapFrame(page).locator('.map-point.current');
  await expect(current).toHaveCount(1);
  await expect(current).toHaveAttribute('data-realm', String(realm));
  await expect(current).toHaveAttribute('aria-current', 'true');
}

async function completeQuest(map, lesson, id, answers, totalXP, touch = false) {
  await lesson.bringToFront();
  await lesson.goto('/#lesson/' + id);
  await activate(button(lesson, 'Challenge'), touch);
  await activate(button(lesson, answers[0]), touch);
  await activate(button(lesson, 'Next challenge'), touch);
  await activate(button(lesson, answers[1]), touch);
  const before = await snapshot(lesson);
  expect(before.complete[id]).toBeUndefined();
  await activate(button(lesson, 'Complete quest'), touch);
  await expect(lesson.getByText('+50 XP earned', { exact: true })).toBeVisible();
  await expect(xp(lesson)).toHaveText(totalXP + ' XP');
  await expect(xp(map)).toHaveText(totalXP + ' XP');
  const saved = await snapshot(map);
  expect(saved.complete[id]).toBeGreaterThan(0);
  expect(saved.complete).toEqual({ ...before.complete, [id]: saved.complete[id] });
  expect(saved.sessions[id]).toEqual({ ...before.sessions[id], finished: true, reward: 50 });
  await expect.poll(() => map.evaluate(quest => window.mapCompletionEvents.filter(event => event.id === quest), id))
    .toEqual([{ id, time: saved.complete[id] }]);
  return saved;
}

for (const input of ['keyboard', 'touch']) {
  test('the open World Map action follows the new recommendation by ' + input, async ({ page, context }) => {
    await page.goto('/#map');
    await expect(xp(page)).toHaveText('0 XP');
    await expectRecommendation(page, 'Counting the Meadow', 'k-count', 'Begin quest', 1);
    await watchCompletions(page);
    const lesson = await context.newPage();
    await action(page).focus();
    const original = await action(page).elementHandle();
    const originalScroll = await scroll(page);
    const touch = input === 'touch';
    const saved = await completeQuest(page, lesson, 'k-count', ['B 3', 'C 5'], 50, touch);

    await expectRecommendation(page, 'The Hundred-Step Trail', 'k-trail', 'Begin quest', 1);
    expect(await original.evaluate(element => element === document.activeElement)).toBe(true);
    expect(await scroll(page)).toEqual(originalScroll);
    await expect(grade(page)).toHaveValue('all');
    await expect(page).toHaveURL(/#map$/);
    if (touch) await action(page).tap();
    else await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#lesson\/k-trail$/);
    await expect(page.getByRole('heading', { name: 'The Hundred-Step Trail', exact: true })).toBeVisible();
    await expect(xp(page)).toHaveText('50 XP');
    expect((await snapshot(page)).complete).toEqual(saved.complete);
  });
}

test('the map keeps its open view and highlights the new realm when a saved recommendation changes', async ({ page, context }) => {
  const ribbonSession = { step: 1, approach: 2, index: 0, solved: false };
  await seedProfile(page, {
    grade: 'K', last: 'k-teens',
    complete: { 'k-count': 100, 'k-trail': 200, 'k-compare': 300, 'k-join': 400 },
    sessions: { 'k-size': ribbonSession }
  });
  await page.goto('/#map');
  await expect(grade(page)).toHaveValue('K');
  await expectRecommendation(page, 'Ten and Some More', 'k-teens', 'Begin quest', 1);
  await watchCompletions(page);
  const lesson = await context.newPage();

  const menu = button(page, 'Open navigation');
  await menu.tap();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  const home = button(page, 'Mathlands home');
  await expect(home).toBeFocused();
  await completeQuest(page, lesson, 'k-shapes', ['C Triangle', 'A A ball'], 250, true);
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(home).toBeFocused();
  await expectRecommendation(page, 'Ten and Some More', 'k-teens', 'Begin quest', 1);
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();

  await button(page, 'Expand world map').press('Enter');
  await button(page, 'Zoom in').press('Enter');
  const image = mapFrame(page).locator('.map-image');
  const frame = await mapFrame(page).boundingBox();
  const x = frame.x + frame.width * .39;
  const y = frame.y + frame.height * .57;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + 24, y + 13, { steps: 4 });
  await page.mouse.up();
  const transform = await image.evaluate(element => element.style.transform);
  expect(transform).toBe('translate(24px, 13px) scale(1.25)');
  const closeMap = button(page, 'Close expanded map');
  await closeMap.focus();
  const originalControl = await closeMap.elementHandle();
  const originalScroll = await scroll(page);
  const saved = await completeQuest(page, lesson, 'k-teens', ['C 15', 'B 8'], 300);
  await page.bringToFront();
  await expectRecommendation(page, 'The Ribbon Bench', 'k-size', 'Resume quest', 2);
  await expect(mapFrame(page)).toHaveClass(/map-expanded/);
  await expect(mapFrame(page).getByRole('button', { name: 'Explore realm 1, Numberwood' })).not.toHaveAttribute('aria-current', 'true');
  expect(await image.evaluate(element => element.style.transform)).toBe(transform);
  expect(await originalControl.evaluate(element => element === document.activeElement)).toBe(true);
  expect(await scroll(page)).toEqual(originalScroll);
  await expect(grade(page)).toHaveValue('K');
  await expect(menu).toHaveAttribute('aria-expanded', 'false');
  await expect(page).toHaveURL(/#map$/);
  expect(saved.sessions['k-size']).toEqual(ribbonSession);
  await page.keyboard.press('Escape');
  await action(page).tap();
  await expect(page).toHaveURL(/#lesson\/k-size$/);
  await expect(button(page, 'Explore')).toHaveAttribute('aria-pressed', 'true');
  expect((await snapshot(page)).sessions['k-size']).toEqual(ribbonSession);
});

test('finishing the last quest in a grade updates the same focused action to Replay quest', async ({ page, context }) => {
  await seedProfile(page, {
    grade: 'K',
    complete: Object.fromEntries(['k-trail', 'k-compare', 'k-join', 'k-teens', 'k-size', 'k-sort', 'k-shapes'].map((id, i) => [id, i + 1]))
  });
  await page.goto('/#map');
  await expectRecommendation(page, 'Counting the Meadow', 'k-count', 'Begin quest', 1);
  await watchCompletions(page);
  const lesson = await context.newPage();
  await action(page).focus();
  const saved = await completeQuest(page, lesson, 'k-count', ['B 3', 'C 5'], 400);
  await expectRecommendation(page, 'Counting the Meadow', 'k-count', 'Replay quest', 1);
  await expect(action(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#lesson\/k-count$/);
  await expect(button(page, 'Learn')).toHaveAttribute('aria-pressed', 'true');
  await expect(xp(page)).toHaveText('400 XP');
  expect((await snapshot(page)).complete).toEqual(saved.complete);
});
