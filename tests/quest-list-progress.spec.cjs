const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const playerKey = 'mathlands-player-v1';
const reservoir = 'g12-integral';
const button = (page, name) => page.getByRole('button', { name, exact: true });
const search = page => page.getByRole('searchbox', { name: 'Search quests' });
const grade = page => page.getByRole('combobox', { name: 'Filter by grade' });
const count = page => page.locator('#results').getByRole('status');
const row = page => page.locator('.quest-row[data-lesson="' + reservoir + '"]');
const rowStatus = page => row(page).locator('.quest-state');
const xp = page => page.getByRole('group', { name: 'Experience earned' });
const snapshot = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), playerKey);
const scroll = page => page.evaluate(() => window.scrollY);

const activate = (control, touch) => touch ? control.tap() : control.press('Enter');

async function answer(page, value, touch) {
  const input = page.getByRole('spinbutton', { name: 'Net change (liters)' });
  await input.fill(String(value));
  await activate(touch ? button(page, 'Check answer') : input, touch);
  const feedback = page.getByRole('status', { name: 'Answer feedback' });
  await expect(feedback).toBeFocused();
  await expect(feedback).toContainText('Correct.');
}

async function openReservoirTransfer(page, touch = false) {
  await page.goto('/#lesson/' + reservoir);
  await activate(button(page, 'Explore'), touch);
  await activate(button(page, 'Start challenge'), touch);
  await answer(page, -1, touch);
  await activate(button(page, 'Start transfer'), touch);
  await expect(page.getByRole('heading', { name: 'Transfer problem 1' })).toBeFocused();
}

async function watchCompletion(page) {
  await page.evaluate(({ key, lesson }) => {
    window.receivedQuestCompletions = [];
    window.addEventListener('storage', event => {
      if (event.storageArea !== localStorage || event.key !== key || !event.newValue) return;
      const previous = event.oldValue ? JSON.parse(event.oldValue).complete : {};
      const current = JSON.parse(event.newValue).complete;
      if (current[lesson] && !previous[lesson]) window.receivedQuestCompletions.push(current[lesson]);
    });
  }, { key: playerKey, lesson: reservoir });
}

async function completeInOtherTab(observer, lesson, touch = false) {
  const before = await snapshot(lesson);
  expect(before.complete[reservoir]).toBeUndefined();
  expect(before.sessions[reservoir]).toMatchObject({ step: 2 });
  await answer(lesson, 0, touch);
  await expect(lesson.getByText('Independently demonstrated', { exact: true })).toBeVisible();
  await expect(xp(lesson)).toHaveText('50 XP');
  await expect(xp(observer)).toHaveText('50 XP');
  const saved = await snapshot(observer);
  expect(Object.keys(saved.complete)).toEqual([reservoir]);
  expect(saved.complete[reservoir]).toBeGreaterThan(0);
  expect(saved.sessions[reservoir]).toEqual({ ...before.sessions[reservoir], finished: true, reward: 50 });
  await expect.poll(() => observer.evaluate(() => window.receivedQuestCompletions)).toEqual([saved.complete[reservoir]]);
}

test('an open Completed Journal adds the matching quest and keeps the keyboard in Search quests', async ({ page, context }) => {
  await page.goto('/#journal');
  await search(page).fill('Reservoir');
  await button(page, 'Completed').press('Enter');
  await search(page).focus();
  const originalSearch = await search(page).elementHandle();
  const originalFilter = await button(page, 'Completed').elementHandle();
  const originalCount = await count(page).elementHandle();
  await expect(count(page)).toHaveText('0 quests');
  await expect(row(page)).toHaveCount(0);
  await watchCompletion(page);
  const lesson = await context.newPage();
  await openReservoirTransfer(lesson);
  await completeInOtherTab(page, lesson);

  await expect(count(page)).toHaveText('1 quest');
  await expect(rowStatus(page)).toHaveText('Completed');
  await expect(rowStatus(page)).toBeVisible();
  await expect(row(page)).toHaveAccessibleName(/The Reservoir Accumulator.*Completed/);
  await expect(button(page, 'Completed')).toHaveAttribute('aria-pressed', 'true');
  await expect(search(page)).toHaveValue('Reservoir');
  expect(await originalSearch.evaluate(element => element === document.activeElement)).toBe(true);
  expect(await originalFilter.evaluate(element => element.isConnected)).toBe(true);
  expect(await originalCount.evaluate(element => element.isConnected)).toBe(true);
  await expect(page).toHaveURL(/#journal$/);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('combobox', { name: 'Filter by realm' })).toBeFocused();
});

test('All quests updates the mounted row at 390 px after a touch completion', async ({ page, context }) => {
  await page.goto('/#journal');
  await grade(page).selectOption('12');
  await search(page).fill('Reservoir ');
  await expect(count(page)).toHaveText('1 quest');
  await expect(rowStatus(page)).toHaveText('50 XP');
  await expect(rowStatus(page)).toBeVisible();
  await row(page).focus();
  const originalRow = await row(page).elementHandle();
  const originalScroll = await scroll(page);
  await watchCompletion(page);
  const lesson = await context.newPage();
  await openReservoirTransfer(lesson, true);
  await completeInOtherTab(page, lesson, true);

  await expect(count(page)).toHaveText('1 quest');
  await expect(rowStatus(page)).toHaveText('Completed');
  await expect(rowStatus(page)).toBeVisible();
  await expect(row(page)).toHaveAccessibleName(/The Reservoir Accumulator.*Completed/);
  expect(await originalRow.evaluate(element => element === document.activeElement)).toBe(true);
  await expect(rowStatus(page)).toBeInViewport({ ratio: 1 });
  expect(await scroll(page)).toBe(originalScroll);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await expect(grade(page)).toHaveValue('12');
  await expect(search(page)).toHaveValue('Reservoir ');
  await expect(button(page, 'All quests')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/#lesson\/g12-integral$/);
  await expect(button(page, 'Challenge')).toHaveAttribute('aria-pressed', 'true');
  await expect(xp(page)).toHaveText('50 XP');
});

test('the Infinity Reach list removes a completed In progress row and focuses the result count', async ({ page, context }) => {
  const lesson = await context.newPage();
  await openReservoirTransfer(lesson, true);
  await page.goto('/#realm/6/lessons');
  await grade(page).selectOption('12');
  await search(page).fill('Reservoir');
  await button(page, 'In progress').tap();
  await expect(count(page)).toHaveText('1 quest');
  await expect(rowStatus(page)).toHaveText('In progress');
  await expect(rowStatus(page)).toBeVisible();
  await row(page).focus();
  await expect(row(page)).toBeFocused();
  await watchCompletion(page);
  await completeInOtherTab(page, lesson, true);

  await page.bringToFront();
  await expect(count(page)).toHaveText('0 quests');
  await expect(count(page)).toBeFocused();
  await expect(row(page)).toHaveCount(0);
  await expect(grade(page)).toHaveValue('12');
  await expect(search(page)).toHaveValue('Reservoir');
  await expect(button(page, 'In progress')).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/#realm\/6\/lessons$/);
  await page.keyboard.press('Tab');
  await expect(button(page, 'Show all quests')).toBeFocused();
});

test('an off-filter completion leaves the expanded Numberwood results and scroll in place', async ({ page, context }) => {
  await page.goto('/#journal');
  const realm = page.getByRole('combobox', { name: 'Filter by realm' });
  await realm.selectOption('1');
  await expect(count(page)).toHaveText('30 quests');
  const rows = page.locator('.quest-row');
  await expect(rows).toHaveCount(24);
  await button(page, 'Show more quests').tap();
  await expect(rows).toHaveCount(30);
  await rows.last().focus();
  const beforeIds = await rows.evaluateAll(elements => {
    window.expandedQuestRows = elements;
    return elements.map(element => element.dataset.lesson);
  });
  const beforeScroll = await scroll(page);
  expect(beforeScroll).toBeGreaterThan(0);
  await watchCompletion(page);
  const lesson = await context.newPage();
  await openReservoirTransfer(lesson, true);
  await completeInOtherTab(page, lesson, true);

  await expect(count(page)).toHaveText('30 quests');
  await expect(rows).toHaveCount(30);
  const afterIds = await rows.evaluateAll(elements => {
    if (!elements.every((element, i) => element === window.expandedQuestRows[i])) throw new Error('An unaffected quest row was replaced');
    return elements.map(element => element.dataset.lesson);
  });
  expect(afterIds).toEqual(beforeIds);
  expect(await scroll(page)).toBe(beforeScroll);
  await expect(rows.last()).toBeFocused();
  await expect(row(page)).toHaveCount(0);
  await expect(realm).toHaveValue('1');
  await expect(button(page, 'All quests')).toHaveAttribute('aria-pressed', 'true');
  await expect(page).toHaveURL(/#journal$/);
});
