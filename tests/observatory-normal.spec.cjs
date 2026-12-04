const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const id = 'g12-normal';
const lesson = '/#lesson/' + id;
const key = 'mathlands-player-v1';
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
const model = page => page.getByRole('region', { name: 'Observatory normal model' });
const xp = page => page.getByRole('group', { name: 'Experience earned' });
const save = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);

async function activate(page, locator, touch) {
  if (touch) {
    await locator.tap();
  } else {
    for (let i = 0; i < 40 && !(await locator.evaluate(node => document.activeElement === node)); i++) {
      await page.keyboard.press('Tab');
    }
    await expect(locator).toBeFocused();
    expect(await locator.evaluate(node => node.matches(':focus-visible') && getComputedStyle(node).outlineStyle !== 'none')).toBe(true);
    await page.keyboard.press('Enter');
  }
}

async function startChallenge(page, touch, fromExplore) {
  await activate(page, button(page, fromExplore ? 'Start challenge' : 'Challenge'), touch);
  await expect(page.getByRole('heading', { name: /A roughly normal set of measurements/ })).toBeVisible();
  await activate(page, button(page, /72 to 88$/), touch);
  await expect(button(page, 'Next challenge')).toBeFocused();
  await activate(page, button(page, 'Next challenge'), touch);
}

async function finishChallenge(page, touch) {
  await expect(page.getByRole('heading', { name: /A reading of 86/ })).toBeVisible();
  await activate(page, button(page, /^[A-D] 2$/), touch);
  await expect(button(page, 'Complete quest')).toBeFocused();
  await activate(page, button(page, 'Complete quest'), touch);
  await expect(page).toHaveURL(/#victory\/g12-normal$/);
}

for (const input of ['keyboard', 'touch']) {
  test('the two instruments use one signed bell curve and three bands by ' + input + ' at 390 px', async ({ page }) => {
    const touch = input === 'touch';
    await page.goto(lesson);
    await activate(page, button(page, 'Picture it'), touch);
    await expect(page.locator('.explanation')).toContainText('both markers on this shared scale');
    await activate(page, button(page, 'Math rule'), touch);
    await expect(page.locator('.explanation')).toContainText('68%, 95%, and 99.7%');
    await expect(page.locator('.explanation')).toContainText('band width times its standard deviation');
    await activate(page, button(page, 'Explore'), touch);
    const explorer = model(page);
    const graph = explorer.getByRole('img');
    const aReadout = explorer.getByRole('region', { name: 'Instrument A readout' });
    const bReadout = explorer.getByRole('region', { name: 'Instrument B readout' });
    const marker = instrument => graph.locator('[data-instrument="' + instrument + '"]');
    const reading = (instrument, raw) => explorer.getByRole('group', { name: 'Instrument ' + instrument + ' readings' })
      .getByRole('button', { name: String(raw), exact: true });
    const band = size => explorer.getByRole('group', { name: 'Standard deviation band' })
      .getByRole('button', { name: size + (size === 1 ? ' standard deviation' : ' standard deviations'), exact: true });
    const before = await save(page);
    await expect(aReadout).toContainText('Reading 50 · Mean 50 · SD 5');
    await expect(bReadout).toContainText('Reading 80 · Mean 80 · SD 4');
    await expect(reading('A', 50)).toHaveAttribute('aria-pressed', 'true');
    await expect(reading('B', 80)).toHaveAttribute('aria-pressed', 'true');
    await expect(graph.locator('[data-z-axis]')).toHaveAttribute('d', 'M36 132H324');
    await expect(graph.locator('[data-z-zero]')).toHaveAttribute('d', 'M180 28V132');
    await activate(page, button(page, 'Play steps'), touch);
    await expect(button(page, 'Pause steps')).toBeVisible();
    await expect(reading('A', 40)).toHaveAttribute('aria-pressed', 'true');
    await expect(reading('B', 80)).toHaveAttribute('aria-pressed', 'true');
    await activate(page, button(page, 'Pause steps'), touch);

    for (const [raw, z, shown, x] of [[40, -2, '−2', 108], [50, 0, '0', 180], [55, 1, '+1', 216], [60, 2, '+2', 252]]) {
      const control = reading('A', raw);
      await activate(page, control, touch);
      await expect(control).toHaveAttribute('aria-pressed', 'true');
      await expect(aReadout).toContainText('z = (' + raw + ' − 50) / 5 = ' + shown);
      await expect(marker('A')).toHaveAttribute('data-z', String(z));
      expect((await marker('A').getAttribute('transform')).startsWith('translate(' + x + ' ')).toBe(true);
      await expect(graph.locator('[data-z-axis]')).toHaveAttribute('d', 'M36 132H324');
      await expect(graph.locator('[data-z-zero]')).toHaveAttribute('d', 'M180 28V132');
    }

    await activate(page, reading('B', 88), touch);
    await expect(aReadout).toContainText('2 standard deviations above its mean');
    await expect(bReadout).toContainText('z = (88 − 80) / 4 = +2');
    await expect(graph).toHaveAccessibleName(/Instrument A reading 60 has z = \+2\. Instrument B reading 88 has z = \+2/);
    await expect(marker('B')).toHaveAttribute('transform', await marker('A').getAttribute('transform'));
    await expect(marker('A').locator('circle')).toBeVisible();
    await expect(marker('B').locator('path')).toBeVisible();
    await expect(explorer.getByText('Both readings share z = +2 and are equally far from their means.')).toBeVisible();

    await activate(page, reading('A', 55), touch);
    await activate(page, reading('B', 72), touch);
    await expect(aReadout).toContainText('z = (55 − 50) / 5 = +1');
    await expect(bReadout).toContainText('z = (72 − 80) / 4 = −2');
    await expect(bReadout).toContainText('2 standard deviations below its mean');
    await expect(explorer.getByText(/Instrument B is farther from its mean/)).toBeVisible();
    await expect(graph).toHaveAccessibleName(/Instrument A reading 55 has z = \+1\. Instrument B reading 72 has z = −2/);
    const aPosition = await marker('A').getAttribute('transform');
    const bPosition = await marker('B').getAttribute('transform');
    const shading = graph.locator('[data-normal-band]');
    for (const [size, coverage, intervalA, intervalB, xMin, xMax] of [
      [1, 68, '[45, 55]', '[76, 84]', 144, 216],
      [2, 95, '[40, 60]', '[72, 88]', 108, 252],
      [3, 99.7, '[35, 65]', '[68, 92]', 72, 288],
    ]) {
      await activate(page, band(size), touch);
      await expect(band(size)).toHaveAttribute('aria-pressed', 'true');
      await expect(aReadout).toContainText('Raw interval ' + intervalA);
      await expect(bReadout).toContainText('Raw interval ' + intervalB);
      await expect(explorer.locator('.mlm-result')).toContainText('About ' + coverage + '%');
      await expect(explorer.locator('.mlm-note')).toContainText('the shaded band spans z = −' + size + ' to +' + size);
      const name = await graph.getAttribute('aria-label');
      expect(name).toContain('Shaded band from z = −' + size + ' to z = +' + size + ' contains about ' + coverage + '%');
      await expect(shading).toHaveAttribute('data-lo', String(-size));
      await expect(shading).toHaveAttribute('data-hi', String(size));
      const geometry = await shading.getAttribute('d');
      expect(geometry.startsWith('M' + xMin + ' 132L')).toBe(true);
      expect(geometry.endsWith('L' + xMax + ' 132Z')).toBe(true);
      await expect(marker('A')).toHaveAttribute('transform', aPosition);
      await expect(marker('B')).toHaveAttribute('transform', bPosition);
      await expect(graph.locator('[data-z-zero]')).toHaveAttribute('d', 'M180 28V132');
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    expect(await save(page)).toEqual(before);

    await page.reload();
    await expect(button(page, 'Explore')).toHaveAttribute('aria-pressed', 'true');
    await expect(explorer).toBeVisible();
    await activate(page, reading('A', 40), touch);
    await activate(page, reading('B', 84), touch);
    await activate(page, band(2), touch);
    await expect(graph).toHaveAccessibleName(/Instrument A reading 40 has z = −2\. Instrument B reading 84 has z = \+1/);
    await expect(explorer.getByText(/Instrument A is farther from its mean/)).toBeVisible();

    await startChallenge(page, touch, true);
    await page.reload();
    await finishChallenge(page, touch);
    await expect(page.getByText('+50 XP earned', { exact: true })).toBeVisible();
    await expect(xp(page)).toHaveText('50 XP');
    const completed = await save(page);

    await page.goto('/#journal');
    await page.getByRole('searchbox', { name: 'Search quests' }).fill('Calibrate the Observatory');
    await activate(page, button(page, /Calibrate the Observatory.*Completed/), touch);
    await startChallenge(page, touch, false);
    await finishChallenge(page, touch);
    await expect(page.getByText('Practice complete', { exact: true })).toBeVisible();
    await expect(xp(page)).toHaveText('50 XP');
    expect((await save(page)).complete).toEqual(completed.complete);
  });
}

for (const input of ['keyboard', 'touch']) {
  test('each normal region matches the graph and raw alert thresholds by ' + input + ' at 390 px', async ({ page }) => {
    const touch = input === 'touch';
    await page.goto(lesson);
    await activate(page, button(page, 'Math rule'), touch);
    await expect(page.locator('.explanation')).toContainText('Subtract the center’s share from 100%');
    await activate(page, button(page, 'Explore'), touch);
    const explorer = model(page);
    const graph = explorer.getByRole('img');
    const a = explorer.getByRole('region', { name: 'Instrument A readout' });
    const b = explorer.getByRole('region', { name: 'Instrument B readout' });
    const example = explorer.getByRole('region', { name: 'Instrument B alert example' });
    const region = name => explorer.getByRole('group', { name: 'Shaded region' }).getByRole('button', { name, exact: true });
    const choice = (label, name) => explorer.getByRole('group', { name: label }).getByRole('button', { name, exact: true });
    await expect(region('Center')).toHaveAttribute('aria-pressed', 'true');
    await activate(page, choice('Instrument A readings', '55'), touch);
    await activate(page, choice('Instrument B readings', '72'), touch);
    const markerA = graph.locator('[data-instrument="A"]');
    const markerB = graph.locator('[data-instrument="B"]');
    const initialPositions = await Promise.all([markerA.getAttribute('transform'), markerB.getAttribute('transform')]);
    const saved = await save(page);
    for (const [band, inside, outside, tail, aBounds, bBounds] of [
      [1, 68, 32, 16, [45, 55], [76, 84]],
      [2, 95, 5, 2.5, [40, 60], [72, 88]],
      [3, 99.7, 0.3, 0.15, [35, 65], [68, 92]],
    ]) {
      await activate(page, button(page, band + (band === 1 ? ' standard deviation' : ' standard deviations')), touch);
      const [aLo, aHi] = aBounds, [bLo, bHi] = bBounds;
      await expect(example).toContainText('Mean 80 and SD 4 give cutoffs ' + bLo + ' and ' + bHi);
      await expect(example).toContainText('100% − ' + inside + '% ≈ ' + outside + '%');
      await expect(example).toContainText(outside + '% ÷ 2 ≈ ' + tail + '%');
      await expect(example).toContainText('The same z-cutoffs for Instrument A are ' + aLo + ' and ' + aHi);
      await expect(example.locator('dd')).toHaveText([
        'Above ' + bHi + ', about ' + tail + '%.',
        'Below ' + bLo + ', about ' + tail + '%.',
        'Below ' + bLo + ' or above ' + bHi + ', about ' + outside + '%.',
      ]);
      for (const [name, share, description, spans, tails, thresholdA, thresholdB] of [
        ['Both tails', outside, 'below z = −' + band + ' or above z = +' + band,
          [[-4, -band], [band, 4]], ['lower', 'upper'], 'below ' + aLo + ' or above ' + aHi, 'below ' + bLo + ' or above ' + bHi],
        ['Lower tail', tail, 'below z = −' + band,
          [[-4, -band]], ['lower'], 'below ' + aLo, 'below ' + bLo],
        ['Upper tail', tail, 'above z = +' + band,
          [[band, 4]], ['upper'], 'above ' + aHi, 'above ' + bHi],
        ['Center', inside, 'from z = −' + band + ' to z = +' + band,
          [[-band, band]], [], null, null],
      ]) {
        await activate(page, region(name), touch);
        await expect(region(name)).toHaveAttribute('aria-pressed', 'true');
        await expect(explorer.locator('.mlm-result')).toContainText('About ' + share + '%');
        expect(await graph.getAttribute('aria-label')).toContain(description + ' contains about ' + share + '%');
        await expect(a).toContainText('Raw interval [' + aBounds.join(', ') + ']');
        await expect(b).toContainText('Raw interval [' + bBounds.join(', ') + ']');
        if (tails.length) {
          await expect(explorer.locator('.mlm-note')).toContainText(description);
          await expect(explorer.locator('.mlm-note')).toContainText('continues beyond the plotted scale');
          await expect(a).toContainText('Shaded raw readings ' + thresholdA);
          await expect(b).toContainText('Shaded raw readings ' + thresholdB);
        } else {
          await expect(a).not.toContainText('Shaded raw readings');
          await expect(b).not.toContainText('Shaded raw readings');
        }
        const parts = await graph.locator('[data-normal-band]').evaluateAll(paths => paths.map(p => ({
          bounds: [Number(p.dataset.lo), Number(p.dataset.hi)], path: p.getAttribute('d')
        })));
        expect(parts.map(p => p.bounds)).toEqual(spans);
        for (const { bounds: [lo, hi], path } of parts) {
          expect(path.startsWith('M' + (180 + 36 * lo) + ' 132L')).toBe(true);
          expect(path.endsWith('L' + (180 + 36 * hi) + ' 132Z')).toBe(true);
        }
        expect(await graph.locator('[data-tail-continuation]')
          .evaluateAll(marks => marks.map(mark => mark.dataset.tailContinuation))).toEqual(tails);
        await expect(graph.locator('[data-z-axis]')).toHaveAttribute('d', 'M36 132H324');
        await expect(graph.locator('[data-z-zero]')).toHaveAttribute('d', 'M180 28V132');
        await expect(markerA).toHaveAttribute('transform', initialPositions[0]);
        await expect(markerB).toHaveAttribute('transform', initialPositions[1]);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
      }
    }
    expect(await save(page)).toEqual(saved);
  });
}

for (const input of ['keyboard', 'touch']) {
  test('recorded counts and normal estimates share controls by ' + input + ' at 390 px', async ({ page }) => {
    const touch = input === 'touch';
    await page.goto(lesson);
    await activate(page, button(page, 'Math rule'), touch);
    await expect(page.locator('.explanation')).toContainText('the same cutoffs can give different coverage');
    await activate(page, button(page, 'Explore'), touch);
    const explorer = model(page);
    const option = (group, name) => explorer.getByRole('group', { name: group })
      .getByRole('button', { name, exact: true });
    const normalView = option('Observatory view', 'Normal model');
    const recordedView = option('Observatory view', 'Recorded readings');
    const region = name => option('Shaded region', name);
    const recorded = explorer.getByRole('region', { name: 'Recorded readings comparison' });
    const graph = explorer.getByRole('img');
    await expect(normalView).toHaveAttribute('aria-pressed', 'true');
    await expect(graph).toBeVisible();
    await expect(recorded).toHaveCount(0);
    await activate(page, option('Instrument A readings', '60'), touch);
    await activate(page, option('Instrument B readings', '88'), touch);
    await activate(page, region('Both tails'), touch);
    const markers = graph.locator('[data-instrument]');
    const positions = await markers.evaluateAll(nodes => nodes.map(node => node.getAttribute('transform')));
    const saved = await save(page);

    await activate(page, recordedView, touch);
    await expect(recordedView).toHaveAttribute('aria-pressed', 'true');
    await expect(region('Both tails')).toHaveAttribute('aria-pressed', 'true');
    await expect(recorded).toBeVisible();
    await expect(explorer.getByRole('group', { name: 'Instrument A readings' })).toHaveCount(0);
    await expect(graph).toHaveCount(0);
    await expect(recorded).toContainText('Mean = (78 + 78 + 78 + 78 + 88) ÷ 5 = 80');
    await expect(recorded).toContainText('Deviations from 80 are −2, −2, −2, −2, and +8');
    await expect(recorded).toContainText('Population variance = 80 ÷ 5 = 16. Population SD = √16 = 4.');
    await expect(recorded).toContainText('Expected coverage depends on the distribution’s shape');
    await expect(recorded).toContainText('88 is the upper endpoint and counts in the inclusive center');
    const samples = recorded.getByRole('list', { name: 'Five recorded observations' }).getByRole('listitem');
    await expect(samples).toHaveCount(5);
    await expect(samples.locator('strong')).toHaveText(['78', '78', '78', '78', '88']);
    for (let i = 0; i < 5; i++) {
      await expect(samples.nth(i)).toContainText('Reading ' + (i + 1));
      await expect(samples.nth(i)).toContainText(i === 4 ? 'z = +2' : 'z = −0.5');
    }

    for (const [band, lo, hi, inside, single, outside, counts] of [
      [1, 76, 84, 68, 16, 32, [4, 0, 1, 1]],
      [2, 72, 88, 95, 2.5, 5, [5, 0, 0, 0]],
      [3, 68, 92, 99.7, 0.15, 0.3, [5, 0, 0, 0]],
    ]) {
      const bandChoice = button(page, band + (band === 1 ? ' standard deviation' : ' standard deviations'));
      await activate(page, bandChoice, touch);
      const status = recorded.getByRole('status');
      for (const [i, [name, condition, normalPercent]] of [
        ['Center', 'from ' + lo + ' to ' + hi + ' inclusive', inside],
        ['Lower tail', 'below ' + lo, single],
        ['Upper tail', 'above ' + hi, single],
        ['Both tails', 'below ' + lo + ' or above ' + hi, outside],
      ].entries()) {
        await activate(page, region(name), touch);
        await expect(region(name)).toHaveAttribute('aria-pressed', 'true');
        await expect(status).toContainText('Raw interval [' + lo + ', ' + hi + ']');
        await expect(status).toContainText('Count readings ' + condition);
        await expect(status).toContainText('Recorded readings ' + counts[i] + '/5 (' + 20 * counts[i] + '%)');
        await expect(status).toContainText('Normal model About ' + normalPercent + '%');
        await expect(recorded.locator('[data-counted=true]')).toHaveCount(counts[i]);
        await expect(samples.last()).toContainText(band === 1 ? 'Upper tail' : 'Center');
        await expect(samples.last()).toHaveAttribute('data-counted', String(band === 1 ? i >= 2 : i === 0));
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
      await activate(page, normalView, touch);
      await expect(graph).toBeVisible();
      await expect(recorded).toHaveCount(0);
      await expect(bandChoice).toHaveAttribute('aria-pressed', 'true');
      await expect(region('Both tails')).toHaveAttribute('aria-pressed', 'true');
      await expect(option('Instrument A readings', '60')).toHaveAttribute('aria-pressed', 'true');
      await expect(option('Instrument B readings', '88')).toHaveAttribute('aria-pressed', 'true');
      await expect(graph).toHaveAccessibleName(/Instrument A reading 60 has z = \+2\. Instrument B reading 88 has z = \+2/);
      await expect(graph.locator('[data-z-axis]')).toHaveAttribute('d', 'M36 132H324');
      await expect(graph.locator('[data-z-zero]')).toHaveAttribute('d', 'M180 28V132');
      expect(await markers.evaluateAll(nodes => nodes.map(node => node.getAttribute('transform')))).toEqual(positions);
      await expect(explorer.getByRole('region', { name: 'Instrument B alert example' }))
        .toContainText('Above ' + hi + ', about ' + single + '%.');
      await activate(page, recordedView, touch);
      await expect(status).toContainText('Recorded readings ' + counts[3] + '/5');
    }
    await expect(xp(page)).toHaveText('0 XP');
    expect(await save(page)).toEqual(saved);
  });
}

test('a saved second observatory challenge resumes before and after exploring the comparison', async ({ page }) => {
  await page.addInitScript(({ key, id }) => {
    if (!localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({
      complete: { 'k-count': 1710000000000 },
      sessions: { [id]: { step: 2, approach: 2, index: 1, solved: false } },
    }));
  }, { key, id });
  await page.goto(lesson);
  const second = page.getByRole('heading', { name: /A reading of 86/ });
  await expect(second).toBeVisible();
  await expect(xp(page)).toHaveText('50 XP');
  await activate(page, button(page, 'Explore'), false);
  await expect(model(page).getByRole('img')).toBeVisible();
  await activate(page, button(page, '3 standard deviations'), false);
  await activate(page, button(page, 'Upper tail'), false);
  await activate(page, button(page, 'Recorded readings'), false);
  await expect(model(page).getByRole('region', { name: 'Recorded readings comparison' }))
    .toContainText('Recorded readings 0/5 (0%)');
  expect((await save(page)).sessions[id]).toMatchObject({ index: 1, solved: false });
  await activate(page, button(page, 'Start challenge'), false);
  await expect(second).toBeVisible();
  await finishChallenge(page, false);
  await expect(xp(page)).toHaveText('100 XP');
  expect((await save(page)).complete['k-count']).toBe(1710000000000);
});
