const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 } });

async function activate(control) {
  await control.focus();
  await control.press('Enter');
}

async function typeNumber(page, control, value) {
  await control.focus();
  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type(String(value));
}

for (const [pattern, stones] of [['Firefly', 12], ['Dragonfly', 16]]) {
  test(pattern + ' relay keeps workshop work, advances by keyboard, and lights the observatory', async ({ page }) => {
    test.setTimeout(90_000);
    const rail = stones * 3;
    const width = rail / 4;
    const [numerator, denominator] = pattern === 'Firefly' ? [width, rail] : [2, 8];
    const height = 2 * width + 3;
    const cord = 2 * (width + height);
    const dialog = page.locator('.ra-dialog');
    const banner = page.getByRole('region', { name: 'The Starlight Relay' });
    const entry = key => dialog.locator('[data-rqe-number="' + key + '"]');
    const press = action => activate(dialog.locator('[data-rqe="' + action + '"]'));
    const carry = async (name, realm) => {
      await activate(dialog.getByRole('link', { name: 'Carry it to ' + name }));
      await expect(page).toHaveURL(new RegExp('#realm/' + realm + '/relay$'));
    };
    const visit = async name => {
      await activate(banner.getByRole('button', { name, exact: true }));
      await expect(dialog).toBeVisible({ timeout: 15_000 });
    };

    await page.goto('/#relay');
    const radio = page.getByRole('radio', { name: pattern });
    await radio.focus();
    await radio.press('Space');
    await expect(radio).toBeChecked();
    await activate(page.getByRole('button', { name: 'Set out for Numberwood' }));
    await visit('Visit Nell');
    await typeNumber(page, entry('stones'), stones);
    await press('submit');
    await carry('Measure Mesa', 2);

    await visit('Visit the timber yard');
    await expect(dialog).toContainText(stones + ' glowstones');
    await typeNumber(page, entry('rail'), rail);
    await page.reload();
    await visit('Visit the timber yard');
    await expect(entry('rail')).toHaveValue(String(rail));
    await press('submit');
    await carry('Fraction Isles', 3);

    await visit('Visit Neri');
    const railModel = dialog.locator('[data-fr-model]');
    await expect(dialog.getByRole('group', { name: /What fraction of the whole rail does one base use/ })).toBeVisible();
    await expect(dialog.getByRole('group', { name: /in eighths.*using 8 as the denominator/ })).toBeVisible();
    await expect(railModel).toHaveAttribute('data-fr-whole', String(rail));
    const overflow = await dialog.evaluate(node => ({
      page: document.documentElement.scrollWidth - window.innerWidth,
      dialog: node.scrollWidth - node.clientWidth
    }));
    expect(overflow.page).toBeLessThanOrEqual(1);
    expect(overflow.dialog).toBeLessThanOrEqual(1);
    await typeNumber(page, entry('width'), width - 1);
    await typeNumber(page, entry('baseNumerator'), numerator);
    await typeNumber(page, entry('baseDenominator'), denominator);
    await typeNumber(page, entry('eighthsNumerator'), 1);
    await typeNumber(page, entry('eighthsDenominator'), 4);
    await expect(railModel).toHaveAttribute('data-fr-mark', String((width - 1) / rail));
    await page.keyboard.press('Enter');
    const feedback = dialog.getByRole('status');
    await expect(feedback).toBeFocused();
    await expect(feedback).toContainText('Lay four copies of your piece end to end');
    const help = dialog.getByText('Try a hint or open a fraction lesson');
    await page.keyboard.press('Tab');
    await expect(help).toBeFocused();
    await page.keyboard.press('Enter');
    await page.keyboard.press('Tab');
    await expect(dialog.getByRole('link', { name: 'Build and place a unit fraction' })).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/#lesson\/3-fractions\/relay$/);
    await expect(page.getByRole('heading', { name: 'The First Fraction Ferry', level: 1 })).toBeVisible();
    await expect(page.locator('[data-fraction-lesson] [data-fr-model]')).toBeVisible();
    await activate(page.getByRole('link', { name: 'Return to Neri’s rail' }));
    await expect(page).toHaveURL(/#realm\/3\/relay\/workshop$/);
    await expect(dialog).toBeVisible();
    await expect(entry('width')).toBeFocused();
    await expect(entry('width')).toHaveValue(String(width - 1));
    await page.reload();
    await expect(entry('width')).toHaveValue(String(width - 1));
    await expect(entry('baseNumerator')).toHaveValue(String(numerator));
    await expect(entry('baseDenominator')).toHaveValue(String(denominator));
    await expect(entry('eighthsNumerator')).toHaveValue('1');
    await expect(entry('eighthsDenominator')).toHaveValue('4');
    await typeNumber(page, entry('width'), width);
    await expect(railModel).toHaveAttribute('data-fr-mark', '0.25');
    await page.keyboard.press('Enter');
    await expect(feedback).toBeFocused();
    await expect(feedback).toContainText(/correct.*in eighths.*8 as the denominator/);
    await expect(page.locator('.head-stat.xp')).toHaveText('50 XP');

    await typeNumber(page, entry('baseDenominator'), 0);
    await page.keyboard.press('Enter');
    await expect(feedback).toContainText('The denominator must be greater than zero.');
    await typeNumber(page, entry('baseDenominator'), denominator);
    await typeNumber(page, entry('eighthsNumerator'), 2);
    await typeNumber(page, entry('eighthsDenominator'), 8);
    await page.keyboard.press('Enter');
    await expect(dialog.getByRole('link', { name: 'Carry it to Algebra Highlands' })).toBeFocused();
    await carry('Algebra Highlands', 4);

    await visit('Visit Orin');
    await expect(dialog).toContainText('four bases, each ' + width + ' cm wide');
    await press('rule-2w+3');
    await typeNumber(page, entry('height'), height);
    await press('submit');
    await carry('Geometria', 5);

    await visit('Visit Bram');
    await expect(dialog).toContainText(height + ' cm tall on Neri’s ' + width + ' cm base');
    await typeNumber(page, entry('cord'), cord);
    await press('submit');
    await carry('Infinity Reach', 6);

    await visit('Visit Vega');
    await expect(dialog).toContainText(cord + ' cm of cord around one frame');
    await expect(dialog).toContainText('Four ' + width + ' × ' + height + ' cm frames');
    await typeNumber(page, entry('perPanel'), stones / 4);
    await typeNumber(page, entry('height'), height);
    await typeNumber(page, entry('totalCord'), 4 * cord);
    for (let hour = 0; hour < 4; hour++) await press('test');
    const clear = await dialog.getByRole('list', { name: 'Four simulated observing hours' })
      .getByText('Clear', { exact: true }).count();
    await press(clear >= 3 ? 'venue-terrace' : 'venue-gallery');
    await press('submit');
    await expect(dialog).toContainText('Vega’s constellation lantern');
    await expect(dialog).toContainText(4 * cord + ' cm of cord');
    await press('close');
    await expect(dialog).toBeHidden();
    await expect(page.locator('.head-stat.xp')).toHaveText('150 XP');
    await activate(page.getByRole('link', { name: 'Explore Infinity Reach freely' }));
    await page.reload();
    await expect(page.getByRole('main')).toContainText('Your ' + pattern + ' lantern lights');
    await page.goto('/#tree/3-fractions');
    await expect(page.getByRole('listitem').filter({ hasText: 'The First Fraction Ferry' }))
      .toContainText('Practiced');
    await expect(page.locator('.head-stat.xp')).toHaveText('150 XP');
  });
}
