const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const playerKey = 'mathlands-player-v1';
const summit = 'g12-derivative';
const summitTitle = 'Instant Speed at the Summit';
const reservoir = 'g12-integral';
const reservoirTitle = 'The Reservoir Accumulator';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const card = page => page.locator('.next-card');
const action = page => card(page).getByRole('button');
const xp = page => page.getByRole('group', { name: 'Experience earned' });
const grade = page => page.getByRole('combobox', { name: 'Filter by grade' });
const mapFrame = page => page.getByRole('region', { name: 'Interactive world map of the six realms' });
const snapshot = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), playerKey);
const scroll = page => page.evaluate(() => [scrollX, scrollY]);
const activate = (control, touch) => touch ? control.tap() : control.press('Enter');
const speed = page => page.getByRole('spinbutton', { name: 'Instantaneous speed (m/s)' });
const liters = page => page.getByRole('spinbutton', { name: 'Net change (liters)' });
const feedback = page => page.getByRole('status', { name: 'Answer feedback' });
const lastStorageSave = page => page.evaluate(() => window.lastMapStorageSave);
const mapAnnouncements = page => page.evaluate(() => window.mapAnnouncements);
const mapStatus = page => page.locator('#map-recommendation-status');

async function seedProfile(page, profile) {
  await page.addInitScript(({ key, profile }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify(profile));
  }, { key: playerKey, profile });
}

async function watchMapProgress(page) {
  await page.evaluate(key => {
    window.mapCompletionEvents = [];
    window.lastMapStorageSave = null;
    window.addEventListener('storage', event => {
      if (event.storageArea !== localStorage || event.key !== key || !event.newValue) return;
      const previous = event.oldValue ? JSON.parse(event.oldValue).complete : {};
      const current = JSON.parse(event.newValue);
      window.lastMapStorageSave = current;
      for (const [id, time] of Object.entries(current.complete)) {
        if (!previous[id]) window.mapCompletionEvents.push({ id, time });
      }
    });
  }, playerKey);
}

async function expectRecommendation(page, title, id, label, realm) {
  await expect(card(page).getByRole('heading', { name: title, exact: true })).toBeVisible();
  await expect(action(page)).toHaveText(label);
  await expect(action(page)).toHaveAccessibleName(label + ' ' + title);
  await expect(action(page)).toHaveAttribute('data-lesson', id);
  const current = mapFrame(page).locator('.map-point.current');
  await expect(current).toHaveCount(1);
  await expect(current).toHaveAttribute('data-realm', String(realm));
  await expect(current).toHaveAttribute('aria-current', 'true');
}

async function watchMapAnnouncements(page) {
  await expect(mapStatus(page)).toHaveAttribute('role', 'status');
  await expect(mapStatus(page)).toHaveAttribute('aria-live', 'polite');
  await expect(mapStatus(page)).toHaveAttribute('aria-atomic', 'true');
  await expect(mapStatus(page)).toBeEmpty();
  await mapStatus(page).evaluate(node => {
    const announcements = [];
    window.mapAnnouncements = announcements;
    new MutationObserver(() => announcements.push(node.textContent)).observe(node, {
      childList: true, characterData: true, subtree: true
    });
  });
}

async function expectMapAccessibilityTree(page, name) {
  const connection = await page.context().newCDPSession(page);
  try {
    const { root } = await connection.send('DOM.getDocument');
    const inspect = async selector => {
      const { nodeId } = await connection.send('DOM.querySelector', { nodeId: root.nodeId, selector });
      const { nodes } = await connection.send('Accessibility.getPartialAXTree', { nodeId, fetchRelatives: false });
      return nodes[0];
    };
    const control = await inspect('.next-card button');
    expect(control.ignored).toBe(false);
    expect(control.role.value).toBe('button');
    expect(control.name.value).toBe(name);
    const status = await inspect('#map-recommendation-status');
    expect(status.ignored).toBe(false);
    expect(status.role.value).toBe('status');
    expect(status.properties.find(property => property.name === 'live').value.value).toBe('polite');
  } finally {
    await connection.detach();
  }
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
    await watchMapProgress(page);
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
  await watchMapProgress(page);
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
  await watchMapProgress(page);
  await watchMapAnnouncements(page);
  const lesson = await context.newPage();
  await action(page).focus();
  const saved = await completeQuest(page, lesson, 'k-count', ['B 3', 'C 5'], 400);
  await expectRecommendation(page, 'Counting the Meadow', 'k-count', 'Replay quest', 1);
  await expectMapAccessibilityTree(page, 'Replay quest Counting the Meadow');
  await expect(mapStatus(page)).toHaveText('Counting the Meadow. Replay quest.');
  await expect(action(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#lesson\/k-count$/);
  await expect(button(page, 'Learn')).toHaveAttribute('aria-pressed', 'true');
  await expect(xp(page)).toHaveText('400 XP');
  expect((await snapshot(page)).complete).toEqual(saved.complete);
});

async function openJournalQuest(page, title, touch) {
  await page.goto('/#journal');
  await grade(page).selectOption('all');
  await page.getByRole('searchbox', { name: 'Search quests' }).fill(title);
  await activate(page.locator('#results').getByRole('button', { name: new RegExp(title) }), touch);
}

async function startTransfer(page, { id, title, answer, guided }, touch) {
  await openJournalQuest(page, title, touch);
  await expect(page).toHaveURL(new RegExp('#lesson/' + id + '$'));
  await activate(button(page, 'Explore'), touch);
  await activate(button(page, 'Start challenge'), touch);
  await answer.fill(guided);
  await activate(touch ? button(page, 'Check answer') : answer, touch);
  await expect(feedback(page)).toContainText('Correct.');
  await activate(button(page, 'Start transfer'), touch);
  await expect(page.getByRole('heading', { name: 'Transfer problem 1' })).toBeFocused();
}

function startSummitTransfer(page, touch) {
  return startTransfer(page, { id: summit, title: summitTitle, answer: speed(page), guided: '18' }, touch);
}

for (const input of ['keyboard', 'touch']) {
  test('the open map resumes Summit from a shared unfinished save by ' + input, async ({ page, context }) => {
    const touch = input === 'touch';
    await page.goto('/#map');
    await expectRecommendation(page, 'Counting the Meadow', 'k-count', 'Begin quest', 1);
    await expect(xp(page)).toHaveText('0 XP');
    await watchMapProgress(page);
    const quest = await context.newPage();
    await action(page).focus();
    const originalAction = await action(page).elementHandle();
    const originalScroll = await scroll(page);
    await quest.bringToFront();
    await startSummitTransfer(quest, touch);
    await speed(quest).fill('9');
    const originalDraft = await speed(quest).elementHandle();
    await expect.poll(async () => (await lastStorageSave(page))?.sessions[summit]?.step).toBe(2);

    await page.bringToFront();
    await expect(page).toHaveURL(/#map$/);
    await expectRecommendation(page, summitTitle, summit, 'Resume quest', 6);
    await expect(xp(page)).toHaveText('0 XP');
    expect(await originalAction.evaluate(node => node === document.activeElement)).toBe(true);
    expect(await scroll(page)).toEqual(originalScroll);
    const unfinished = await snapshot(page);
    expect(unfinished.last).toBe(summit);
    expect(unfinished.sessions[summit]).toEqual({ step: 2, approach: 0, index: 0, solved: false });
    expect(unfinished.complete).toEqual({});

    if (touch) await action(page).tap();
    else await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#lesson\/g12-derivative$/);
    await expect(page.getByRole('heading', { name: 'Transfer problem 1' })).toBeVisible();
    expect((await snapshot(page)).sessions[summit]).toEqual(unfinished.sessions[summit]);
    expect(await originalDraft.evaluate(node => node === document.activeElement && node.value === '9')).toBe(true);
    const observer = touch ? quest : page;
    const learner = touch ? page : quest;
    if (touch) {
      await observer.goto('/#map');
      await watchMapProgress(observer);
      await speed(learner).fill('9');
    } else {
      await observer.goBack();
    }
    await expectRecommendation(observer, summitTitle, summit, 'Resume quest', 6);
    await action(observer).focus();
    const resumeAction = await action(observer).elementHandle();
    await activate(touch ? button(learner, 'Check answer') : speed(learner), touch);
    await expect(feedback(learner)).toContainText('Correct.');
    await expect(learner.getByText('Independently demonstrated', { exact: true })).toBeVisible();
    await expect(xp(learner)).toHaveText('50 XP');
    await expect(xp(observer)).toHaveText('50 XP');
    await expect(learner.locator('#notice')).toHaveText('Lesson complete. You earned 50 XP.');
    await expect(observer.locator('#notice')).toBeEmpty();
    const finished = await snapshot(observer);
    expect(Object.keys(finished.complete)).toEqual([summit]);
    expect(finished.complete[summit]).toBeGreaterThan(0);
    expect(finished.sessions[summit]).toEqual({ ...unfinished.sessions[summit], finished: true, reward: 50 });
    await expect.poll(() => observer.evaluate(() => window.mapCompletionEvents))
      .toEqual([{ id: summit, time: finished.complete[summit] }]);
    await expectRecommendation(observer, 'Counting the Meadow', 'k-count', 'Begin quest', 1);
    expect(await resumeAction.evaluate(node => node === document.activeElement)).toBe(true);
    await observer.keyboard.press('Enter');
    await expect(observer).toHaveURL(/#lesson\/k-count$/);
    await expect(xp(observer)).toHaveText('50 XP');
    expect((await snapshot(observer)).complete).toEqual(finished.complete);
  });
}

test('a same-quest resume label survives stale saves and an outside-grade unfinished quest', async ({ page, context }) => {
  await page.goto('/#map');
  await grade(page).selectOption('K');
  await expectRecommendation(page, 'Counting the Meadow', 'k-count', 'Begin quest', 1);
  await expectMapAccessibilityTree(page, 'Begin quest Counting the Meadow');
  await watchMapProgress(page);
  await watchMapAnnouncements(page);
  const stale = await context.newPage();
  await stale.goto('/#lesson/g12-integral');
  const quest = await context.newPage();
  await action(page).focus();
  const originalAction = await action(page).elementHandle();
  const originalScroll = await scroll(page);

  await startSummitTransfer(quest, true);
  await expect.poll(async () => (await lastStorageSave(page))?.sessions[summit]?.step).toBe(2);
  await expectRecommendation(page, 'Counting the Meadow', 'k-count', 'Begin quest', 1);
  await expect(grade(page)).toHaveValue('K');
  expect(await mapAnnouncements(page)).toEqual([]);
  expect(await originalAction.evaluate(node => node === document.activeElement)).toBe(true);
  const outside = await snapshot(page);
  expect(outside.last).toBe(summit);
  expect(outside.grade).toBe('all');

  await openJournalQuest(quest, 'Counting the Meadow', true);
  await button(quest, 'Challenge').tap();
  await button(quest, 'B 3').tap();
  await button(quest, 'Next challenge').tap();
  await expect.poll(async () => (await lastStorageSave(page))?.sessions['k-count']?.index).toBe(1);
  await expectRecommendation(page, 'Counting the Meadow', 'k-count', 'Resume quest', 1);
  await expectMapAccessibilityTree(page, 'Resume quest Counting the Meadow');
  await expect.poll(() => mapAnnouncements(page)).toEqual(['Counting the Meadow. Resume quest.']);
  const both = await snapshot(page);
  expect(both.last).toBe('k-count');
  expect(both.sessions['k-count']).toMatchObject({ step: 2, index: 1, solved: false });
  expect(both.sessions[summit]).toEqual(outside.sessions[summit]);

  for (const [panel, step] of [['Explore', 1], ['Learn', 0]]) {
    await button(stale, panel).press('Enter');
    await expect.poll(async () => (await lastStorageSave(page))?.sessions['g12-integral']?.step).toBe(step);
    await expectRecommendation(page, 'Counting the Meadow', 'k-count', 'Resume quest', 1);
    expect(await mapAnnouncements(page)).toEqual(['Counting the Meadow. Resume quest.']);
    expect(await originalAction.evaluate(node => node === document.activeElement)).toBe(true);
    expect(await scroll(page)).toEqual(originalScroll);
    await expect(xp(page)).toHaveText('0 XP');
    const updated = await snapshot(page);
    expect(updated.last).toBe(both.last);
    expect(updated.sessions['k-count']).toEqual(both.sessions['k-count']);
    expect(updated.sessions[summit]).toEqual(both.sessions[summit]);
    expect(updated.complete).toEqual({});
  }
  await page.bringToFront();
  await page.evaluate(() => {
    document.dispatchEvent(new Event('visibilitychange'));
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
  });
  expect(await mapAnnouncements(page)).toEqual(['Counting the Meadow. Resume quest.']);
  await expect(action(page)).toBeFocused();
  await expect(grade(page)).toHaveValue('K');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#lesson\/k-count$/);
  await expect(page.getByRole('heading', { name: /You count five pebbles/ })).toBeVisible();
  await expect(xp(page)).toHaveText('0 XP');
});

for (const input of ['keyboard', 'touch']) {
  test('the focused map names and announces the new unfinished quest by ' + input, async ({ page, context }) => {
    const touch = input === 'touch';
    const summitTab = await context.newPage();
    await startSummitTransfer(summitTab, touch);
    await speed(summitTab).fill('9');
    const summitDraft = await speed(summitTab).elementHandle();
    await page.goto('/#map');
    await expectRecommendation(page, summitTitle, summit, 'Resume quest', 6);
    await watchMapProgress(page);
    await watchMapAnnouncements(page);
    await action(page).focus();
    await expectMapAccessibilityTree(page, 'Resume quest ' + summitTitle);
    const originalAction = await action(page).elementHandle();
    const originalScroll = await scroll(page);
    const reservoirTab = await context.newPage();
    await startTransfer(reservoirTab, { id: reservoir, title: reservoirTitle, answer: liters(reservoirTab), guided: '-1' }, touch);
    await liters(reservoirTab).fill('0');
    const reservoirDraft = await liters(reservoirTab).elementHandle();
    await expect.poll(async () => (await lastStorageSave(page))?.sessions[reservoir]?.step).toBe(2);
    await page.bringToFront();

    await expectRecommendation(page, reservoirTitle, reservoir, 'Resume quest', 6);
    await expectMapAccessibilityTree(page, 'Resume quest ' + reservoirTitle);
    await expect.poll(() => mapAnnouncements(page)).toEqual([reservoirTitle + '. Resume quest.']);
    expect(await originalAction.evaluate(node => node === document.activeElement)).toBe(true);
    expect(await scroll(page)).toEqual(originalScroll);
    await expect(xp(page)).toHaveText('0 XP');
    await expect(grade(page)).toHaveValue('all');
    await expect(page).toHaveURL(/#map$/);
    const unfinished = await snapshot(page);
    expect(unfinished.last).toBe(reservoir);
    expect(unfinished.sessions[summit]).toMatchObject({ step: 2 });
    expect(unfinished.sessions[reservoir]).toMatchObject({ step: 2 });
    expect(unfinished.complete).toEqual({});

    if (touch) await action(page).tap();
    else await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#lesson\/g12-integral$/);
    await expect(page.getByRole('heading', { name: 'Transfer problem 1' })).toBeVisible();
    expect((await snapshot(page)).sessions).toEqual(unfinished.sessions);
    expect(await summitDraft.evaluate(node => node === document.activeElement && node.value === '9')).toBe(true);
    expect(await reservoirDraft.evaluate(node => node === document.activeElement && node.value === '0')).toBe(true);

    await page.goBack();
    await expectRecommendation(page, reservoirTitle, reservoir, 'Resume quest', 6);
    await watchMapAnnouncements(page);
    await action(page).focus();
    const beforeAward = await action(page).elementHandle();
    await activate(touch ? button(reservoirTab, 'Check answer') : liters(reservoirTab), touch);
    await expect(reservoirTab.getByText('Independently demonstrated', { exact: true })).toBeVisible();
    await expect(xp(reservoirTab)).toHaveText('50 XP');
    await expect(xp(page)).toHaveText('50 XP');
    await expectRecommendation(page, 'Counting the Meadow', 'k-count', 'Begin quest', 1);
    await expectMapAccessibilityTree(page, 'Begin quest Counting the Meadow');
    await expect.poll(() => mapAnnouncements(page)).toEqual(['Counting the Meadow. Begin quest.']);
    await expect(page.locator('#notice')).toBeEmpty();
    expect(await beforeAward.evaluate(node => node === document.activeElement)).toBe(true);
    expect(await summitDraft.evaluate(node => node === document.activeElement && node.value === '9')).toBe(true);
    const finished = await snapshot(page);
    expect(Object.keys(finished.complete)).toEqual([reservoir]);
    expect(finished.sessions[summit]).toEqual(unfinished.sessions[summit]);
    expect(finished.sessions[reservoir]).toEqual({ ...unfinished.sessions[reservoir], finished: true, reward: 50 });
    if (touch) await action(page).tap();
    else await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#lesson\/k-count$/);
    await expect(xp(page)).toHaveText('50 XP');
    expect((await snapshot(page)).complete).toEqual(finished.complete);
  });
}
