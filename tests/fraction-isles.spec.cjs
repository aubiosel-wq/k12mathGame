const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 } });

for (const { order, bands, flag, dye } of [
  { order: 'Moon Bay', bands: 2, flag: [5, 10], dye: [2, 8] },
  { order: 'Sunrise Shoal', bands: 3, flag: [9, 12], dye: [6, 16] }
]) {
  test(`${order} grades fractions through the standalone island voyage`, async ({ page }) => {
    test.setTimeout(90_000);
    const dialog = page.locator('.fi-dialog');
    const button = (name) => dialog.getByRole('button', { name, exact: true });
    const numerator = dialog.getByRole('spinbutton', { name: 'Numerator' });
    const denominator = dialog.getByRole('spinbutton', { name: 'Denominator' });
    const feedback = dialog.locator('.iw-feedback');
    const xp = page.locator('.head-stat.xp');
    const visitNeri = () => page.getByRole('button', { name: 'Visit Neri at Sailcloth Quay' }).press('Enter');
    async function answer(n, d) {
      await numerator.fill(String(n));
      await denominator.fill(String(d));
      await denominator.press('Enter');
    }
    async function count(value) {
      await dialog.locator(`[data-iw-built] [data-iw-set="${value}"]`).last().click();
      await button('Check my work').press('Enter');
    }

    await page.goto('/#realm/3');
    await visitNeri();
    await dialog.getByRole('button', { name: new RegExp(order) }).press('Enter');
    await expect(numerator).toBeFocused();
    await expect(dialog.getByText(/what fraction of the whole flag is teal/i)).toBeVisible();
    await answer(1, 0);
    await expect(feedback).toBeFocused();
    await expect(feedback).toContainText('The denominator must be greater than zero');
    await answer(1, 8);
    await expect(feedback).toContainText('Count the teal bands');
    await expect(xp).toHaveText('0 XP');
    await answer(...flag);
    await expect(dialog.getByRole('heading', { name: 'Flag pattern' })).toBeVisible();
    await expect(button('Continue with Neri')).toBeFocused();
    await button('Continue with Neri').press('Enter');

    await expect(dialog.getByText(/in eighths.*use 8 as the denominator/i)).toBeVisible();
    await answer(bands, 4);
    await expect(feedback).toContainText(/correct.*rewrite it in eighths/i);
    await expect(xp).toHaveText('25 XP');
    await page.reload();
    await visitNeri();
    await expect(numerator).toHaveValue(String(bands));
    await expect(denominator).toHaveValue('4');
    await answer(bands * 2, 8);
    await button('Meet Pip at Tide Garden').press('Enter');

    await expect(dialog.getByText(/in hundredths.*use 100 as the denominator/i)).toBeVisible();
    await answer(bands, 4);
    await expect(feedback).toContainText(/correct.*rewrite it in hundredths/i);
    await count(bands * 25);
    await button('Continue with Pip').press('Enter');
    await button(`${(bands / 4).toFixed(2)} m²`).press('Enter');
    await button('Check my work').press('Enter');
    await button('Continue with Pip').press('Enter');
    await answer(...dye);
    await expect(dialog.getByRole('heading', { name: 'Pressed indigo' })).toBeVisible();
    await button('Meet Sol at Paint Loft').press('Enter');

    await answer((bands + 1) * 2, 16);
    await expect(feedback).toContainText(/correct.*rewrite it in eighths/i);
    await count(bands + 1);
    await button('Continue with Sol').press('Enter');
    await answer((bands + 3) * 2, 16);
    await expect(feedback).toContainText(/correct.*rewrite it in eighths/i);
    await answer(bands + 3, 8);
    await expect(dialog.getByRole('heading', { name: 'Blue-base recipe' })).toBeVisible();
    await button('Continue with Sol').press('Enter');

    const liters = bands + 3;
    await button(`${liters} L`).press('Enter');
    await button('Check my work').press('Enter');
    await button('Continue with Sol').press('Enter');
    await count(liters * 2);
    await button('Continue with Sol').press('Enter');
    await button(`${liters} yellow tins`).press('Enter');
    await button('Check my work').press('Enter');
    await button('Meet Neri at Sailcloth Quay').press('Enter');
    await count(liters * 2);
    await button('Meet Aya at Chart House').press('Enter');
    await count(liters * 3);
    await button('Continue with Aya').press('Enter');
    await button(`${liters * 9} coins`).press('Enter');
    await button('Check my work').press('Enter');
    await expect(dialog.getByRole('heading', { name: 'Sailing clearance' })).toBeVisible();
    await expect(xp).toHaveText('325 XP');
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Voyage complete' })).toBeVisible();
    await expect(xp).toHaveText('325 XP');
  });
}
