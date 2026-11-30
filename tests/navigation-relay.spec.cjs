const { test, expect } = require('@playwright/test');

test('only the open mobile drawer exposes navigation to the keyboard and accessibility tree', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#realm/1');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  const opener = page.getByRole('button', { name: 'Open navigation' });
  const home = page.getByRole('button', { name: 'Mathlands home' });
  const ax = await page.context().newCDPSession(page);
  async function navigationExposed() {
    const { nodes } = await ax.send('Accessibility.getFullAXTree');
    return nodes.some(node => !node.ignored && node.role?.value === 'navigation' && node.name?.value === 'Main navigation');
  }

  await page.keyboard.press('Tab');
  await expect(skip).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(opener).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(skip).toBeFocused();
  expect(await navigationExposed()).toBe(false);

  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await expect(opener).toHaveAttribute('aria-expanded', 'true');
  await expect(home).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('navigation', { name: 'Main navigation' }).getByRole('button', { name: 'World Map' })).toBeFocused();
  expect(await navigationExposed()).toBe(true);
  await page.keyboard.press('Escape');
  await expect(opener).toHaveAttribute('aria-expanded', 'false');
  await expect(opener).toBeFocused();
  expect(await navigationExposed()).toBe(false);

  await page.setViewportSize({ width: 1280, height: 800 });
  await expect.poll(navigationExposed).toBe(true);
  await skip.focus();
  await page.keyboard.press('Tab');
  await expect(home).toBeFocused();

  await page.setViewportSize({ width: 390, height: 844 });
  await expect(opener).toBeFocused();
  expect(await navigationExposed()).toBe(false);
  await ax.detach();
});

test('Nell returns focus to the banner or scene that actually started the encounter', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/#relay');
  await page.getByRole('button', { name: 'Set out for Numberwood' }).press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Nell' });
  const visit = page.getByRole('region', { name: 'The Starlight Relay' }).getByRole('button', { name: 'Visit Nell' });
  const close = dialog.getByRole('button', { name: 'Close relay encounter' });
  const canvas = page.locator('#numberwood canvas');

  await visit.press('Enter');
  await expect(dialog).toBeVisible({ timeout: 15_000 });
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(visit).toBeFocused();

  await visit.click();
  await close.click();
  await expect(visit).toBeFocused();

  await canvas.press('Space');
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(canvas).toBeFocused();

  await page.evaluate(() => {
    const opener = document.querySelector('[data-ra-visit]');
    opener.click();
    document.querySelector('.ra-dialog').close();
    opener.click();
  });
  await expect(dialog.getByRole('button', { name: 'Pack the stones' })).toBeVisible();
  await close.click();
  await expect(visit).toBeFocused();

  const oldVisit = await visit.elementHandle();
  await visit.press('Enter');
  await dialog.getByRole('spinbutton', { name: /how many glowstones altogether/i }).fill('12');
  await dialog.getByRole('button', { name: 'Pack the stones' }).press('Enter');
  await expect(dialog.getByRole('link', { name: 'Carry it to Measure Mesa' })).toBeVisible();
  expect(await oldVisit.evaluate(element => element.isConnected)).toBe(false);
  await oldVisit.dispose();
  await close.click();
  await expect(visit).toBeFocused();
});

async function reachOrinOnFirefly(page, activate) {
  await page.goto('/#relay');
  await expect(page.getByRole('radio', { name: 'Firefly' })).toBeChecked();
  await activate(page.getByRole('button', { name: 'Set out for Numberwood' }));
  const banner = page.getByRole('region', { name: 'The Starlight Relay' });
  const dialog = page.locator('.ra-dialog');
  const stops = [
    { visit: 'Visit Nell', answers: { stones: 12 }, submit: 'Pack the stones', next: 'Measure Mesa' },
    { visit: 'Visit the timber yard', answers: { rail: 36 }, submit: 'Cut the rail', next: 'Fraction Isles' },
    {
      visit: 'Visit Neri',
      answers: { width: 9, baseNumerator: 9, baseDenominator: 36, eighthsNumerator: 2, eighthsDenominator: 8 },
      submit: 'Pack the four bases',
      next: 'Algebra Highlands'
    }
  ];
  for (const stop of stops) {
    await activate(banner.getByRole('button', { name: stop.visit, exact: true }));
    await expect(dialog).toBeVisible({ timeout: 15_000 });
    for (const [key, value] of Object.entries(stop.answers)) {
      await dialog.locator(`[data-rqe-number="${key}"]`).fill(String(value));
    }
    await activate(dialog.getByRole('button', { name: stop.submit, exact: true }));
    await activate(dialog.getByRole('link', { name: 'Carry it to ' + stop.next }));
  }
  await expect(page).toHaveURL(/#realm\/4\/relay$/);
}

for (const viewport of [{ width: 1280, height: 800 }, { width: 390, height: 844 }]) {
  for (const input of ['keyboard', 'pointer']) {
    test(`Orin submits once by ${input} at ${viewport.width} × ${viewport.height}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      const activate = control => input === 'keyboard' ? control.press('Enter') : control.click();
      await reachOrinOnFirefly(page, activate);
      const dialog = page.getByRole('dialog', { name: 'Orin' });
      const visit = page.getByRole('region', { name: 'The Starlight Relay' }).getByRole('button', { name: 'Visit Orin' });
      const close = dialog.getByRole('button', { name: 'Close relay encounter' });
      const rule = dialog.getByRole('button', { name: '2 × w + 3', exact: true });
      const height = dialog.getByRole('spinbutton', { name: /height for your 9 cm base/i });
      const submit = dialog.getByRole('button', { name: 'Set the height' });
      const xp = page.locator('.head-stat.xp');

      await activate(visit);
      await expect(dialog).toBeVisible({ timeout: 15_000 });
      await expect(close).toBeInViewport({ ratio: 1 });
      await expect(submit).toBeInViewport({ ratio: 1 });
      await dialog.locator('.rqe-orin-body').evaluate(body => { body.scrollTop = body.scrollHeight; });
      await expect(close).toBeInViewport({ ratio: 1 });
      await expect(submit).toBeInViewport({ ratio: 1 });
      await expect(xp).toHaveText('75 XP');
      if (input === 'keyboard') await page.keyboard.press('Escape');
      else await close.click();
      await expect(dialog).toBeHidden();

      await activate(visit);
      await expect(dialog.getByRole('heading', { name: 'Set the frame height' })).toBeVisible();
      await activate(rule);
      if (input === 'keyboard') {
        await height.focus();
        await page.keyboard.type('21');
        await page.keyboard.press('Tab');
        await expect(dialog.getByText('Try a hint', { exact: true })).toBeFocused();
        await page.keyboard.press('Tab');
        await expect(submit).toBeFocused();
        await page.keyboard.press('Enter');
      } else {
        await height.fill('21');
        await expect(submit).toBeInViewport({ ratio: 1 });
        await expect(close).toBeInViewport({ ratio: 1 });
        await submit.click();
      }
      await expect(dialog.getByRole('link', { name: 'Carry it to Geometria' })).toBeFocused();
      await expect(xp).toHaveText('100 XP');
      await activate(close);
      await activate(visit);
      await expect(dialog.getByText('21 cm high')).toBeVisible();
      await expect(submit).toHaveCount(0);
      await expect(xp).toHaveText('100 XP');
      const records = await page.evaluate(() => JSON.parse(localStorage.getItem('mathlands-starlight-relay-v1')).records);
      expect(records).toHaveLength(4);
      expect(records[3]).toEqual({ rule: '2w+3', height: 21 });
    });
  }
}
