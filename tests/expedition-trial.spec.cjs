const { test, expect } = require('@playwright/test');

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

const id = 'g11-inference';
const key = 'mathlands-player-v1';
const save = page => page.evaluate(key => JSON.parse(localStorage.getItem(key)), key);
const button = (page, name) => page.getByRole('button', { name, exact: typeof name === 'string' });
const xp = page => page.getByRole('group', { name: 'Experience earned' });
const explorer = page => page.getByRole('region', { name: 'Expedition Trial randomization' });
const simulation = page => page.getByRole('region', { name: 'Expedition Trial simulation' });
const signedPlot = page => explorer(page).getByRole('img', { name: 'Signed assignment dot plot' });
const frequencyTable = page => simulation(page).getByRole('table', { name: 'Exact and simulated frequencies' });
const seedTable = page => simulation(page).getByRole('table', { name: 'Seed comparison' });
const seedRows = table => table.locator('tbody tr').evaluateAll(nodes => nodes.map(row =>
  Array.from(row.cells, cell => cell.textContent.trim())));
const frequencyRows = table => table.locator('tbody tr').evaluateAll(nodes => nodes.map(row => {
  const cells = Array.from(row.cells, cell => cell.textContent.trim());
  const bars = Array.from(row.querySelectorAll('.mlm-trial-frequency-track'), track => ({
    track: track.getBoundingClientRect().width,
    fill: track.firstElementChild.getBoundingClientRect().width,
  }));
  return { cells, bars };
}));
const signedBins = ['−3', '−7/3', '−5/3', '−1', '−1/3', '+1/3', '+1', '+5/3', '+7/3', '+3'];
const exactFrequencies = [1, 1, 2, 3, 3, 3, 3, 2, 1, 1];
const thirdCase = [
  { question: 0, direction: 'Upper', cutoff: /D ≥ \+1/, count: 7, p: 35,
    qualifying: ['+1', '+5/3', '+7/3', '+3'], sum: '3 + 2 + 1 + 1 = 7' },
  { question: 1, direction: 'Lower', cutoff: /D ≤ \+1/, count: 16, p: 80,
    qualifying: ['−3', '−7/3', '−5/3', '−1', '−1/3', '+1/3', '+1'], sum: '1 + 1 + 2 + 3 + 3 + 3 + 3 = 16' },
  { question: 2, direction: 'Two-sided', cutoff: /\|D\| ≥ 1/, count: 14, p: 70,
    qualifying: ['−3', '−7/3', '−5/3', '−1', '+1', '+5/3', '+7/3', '+3'], sum: '1 + 1 + 2 + 3 + 3 + 2 + 1 + 1 = 14' },
];
const seededFrequencies = {
  7: {
    10: [1, 1, 1, 1, 4, 1, 0, 0, 0, 1],
    100: [6, 4, 5, 16, 25, 14, 15, 6, 3, 6],
    1000: [64, 53, 110, 160, 150, 139, 127, 97, 46, 54],
  },
  2: {
    10: [0, 0, 1, 2, 1, 2, 1, 3, 0, 0],
    100: [5, 1, 8, 17, 12, 14, 25, 12, 4, 2],
    1000: [51, 43, 96, 150, 153, 168, 153, 92, 41, 53],
  },
};

function numeratorInThirds(value) {
  const [numerator, denominator] = value.replace('−', '-').split('/').map(Number);
  return denominator ? numerator : 3 * numerator;
}

const plotDots = plot => plot.locator('[data-assignment-dot]').evaluateAll(nodes => nodes.map(node => {
  const { e: x, f: y } = node.transform.baseVal.getItem(0).matrix;
  return { numerator: Number(node.dataset.numerator), x, y, counted: node.dataset.inTail === 'true',
    tied: node.dataset.tied === 'true', shape: node.firstElementChild.localName, fill: node.firstElementChild.getAttribute('fill') };
}));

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

async function selectRadio(page, group, index, touch) {
  const radios = group.getByRole('radio');
  const target = radios.nth(index);
  if (touch) await target.tap();
  else {
    const checked = group.getByRole('radio', { checked: true });
    await tabTo(page, await checked.count() ? checked : radios.first());
    await page.keyboard.press('Space');
    const count = await radios.count();
    for (let step = 0; step < count && !await target.isChecked(); step++) await page.keyboard.press('ArrowRight');
    await expect(target).toBeFocused();
  }
  await expect(target).toBeChecked();
}

async function expectCovered(page) {
  const lab = explorer(page);
  const outcome = /Observed (assignment|difference|result)|Exact (Upper|Lower|Two-sided) tail|Meets α|Above α|Group [AB]\s+Mean|d = \+1|1\s+5\s+6|2\s+3\s+4/;
  expect(await lab.ariaSnapshot()).not.toMatch(outcome);
  expect(await lab.innerText()).not.toMatch(outcome);
  await expect(lab.locator('#mlm-trial-plan .mlm-trial-scores')).toHaveCount(0);
  await expect(simulation(page)).toHaveCount(0);
  await expect(signedPlot(page)).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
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

  test('the Expedition Trial reuses seeded draws when either tail is selected by ' + input + ' at 390 px', async ({ page }) => {
    const touch = input === 'touch';
    await page.goto('/#lesson/' + id);
    await activate(page, button(page, 'Explore'), touch);
    const lab = simulation(page);
    const status = lab.getByRole('status');
    const trace = lab.getByRole('table', { name: 'First 10 simulated draws' });
    const distribution = explorer(page).getByRole('table', { name: 'Signed differences from all 20 assignments' });
    const rows = () => trace.locator('tbody tr').evaluateAll(nodes => nodes.map(row => [...row.cells].map(cell => cell.textContent)));
    const choose = name => activate(page, button(lab, name), touch);
    const saved = await save(page);
    await expect(button(lab, 'Seed 7')).toHaveAttribute('aria-pressed', 'true');
    await expect(button(lab, '10 draws')).toHaveAttribute('aria-pressed', 'true');
    await expect(status).toContainText('Simulated tail 2/10 = 0.20 (2 at the threshold, 0 farther away)');
    await expect(status).toContainText('Exact tail 2/20 = 0.10');
    const first = await rows();
    expect(first.map(row => row[1])).toEqual(['1, 2, 4', '1, 2, 5', '1, 4, 5', '1, 3, 6', '4, 5, 6',
      '2, 3, 5', '1, 2, 3', '2, 4, 5', '1, 3, 6', '1, 3, 5']);
    expect(first[0]).toEqual(['1', '1, 2, 4', '3, 5, 6', '−7/3', 'No (closer)']);
    expect(first.filter(row => row[4] === 'Yes (tie)').map(row => row[3])).toEqual(['+3', '−3']);

    await choose('100 draws');
    await expect(status).toContainText('Simulated tail 12/100 = 0.12');
    expect(await rows()).toEqual(first);
    await choose('1,000 draws');
    await expect(status).toContainText('Simulated tail 118/1,000 = 0.118');
    expect(await rows()).toEqual(first);
    await activate(page, button(page, 'A = [1, 5, 6]'), touch);
    await expect(status).toContainText('Two-sided rule |D| ≥ |d| with observed d = +1');
    await expect(status).toContainText('Simulated tail 711/1,000 = 0.711');
    await expect(status).toContainText('Exact tail 14/20 = 0.70');
    await expect(distribution.getByRole('row', { name: '−1 3 At threshold' })).toBeVisible();
    const reclassified = await rows();
    expect(reclassified.map(row => row.slice(0, 4))).toEqual(first.map(row => row.slice(0, 4)));
    expect(reclassified[9][4]).toBe('Yes (tie)');
    expect(reclassified[0][4]).toBe('Yes (farther)');

    await choose('Seed 2');
    await expect(status).toContainText('Simulated tail 679/1,000 = 0.679');
    const other = await rows();
    expect(other.map(row => row[1])).not.toEqual(first.map(row => row[1]));
    await choose('10 draws');
    expect(await rows()).toEqual(other);
    await expect(status).toContainText('Simulated tail 7/10 = 0.70');
    await activate(page, button(page, 'A = [4, 5, 6]'), touch);
    await expect(status).toContainText('Simulated tail 0/10 = 0.00');
    await expect(status).toContainText('Exact tail 2/20 = 0.10');
    await expect(lab).toContainText('count zero even when the exact tail is positive');
    expect((await rows()).every(row => row[4] === 'No (closer)')).toBe(true);
    expect(await save(page)).toEqual(saved);
    await expect(xp(page)).toHaveText('0 XP');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

    await page.reload();
    await activate(page, button(page, 'Explore'), touch);
    await activate(page, button(page, 'A = [1, 5, 6]'), touch);
    await choose('Seed 2');
    await choose('1,000 draws');
    await expect(status).toContainText('Simulated tail 679/1,000 = 0.679');
    expect(await rows()).toEqual(other);
    expect(await save(page)).toEqual(saved);
  });

  test('all three signed examples reclassify the dot plot and same draws by ' + input + ' at 390 px', async ({ page }) => {
    const touch = input === 'touch';
    await page.goto('/#lesson/' + id);
    await activate(page, button(page, 'Explore'), touch);
    const exact = explorer(page).getByRole('region', { name: 'Observed assignment result' });
    const choices = exact.getByRole('group', { name: 'Observed assignment' });
    const directions = exact.getByRole('group', { name: 'Tail direction' });
    const lab = simulation(page);
    const status = lab.getByRole('status');
    const seed = button(lab.getByRole('group', { name: 'Starting seed' }), 'Seed 2');
    const draws = button(lab.getByRole('group', { name: 'Number of draws' }), '100 draws');
    const table = explorer(page).getByRole('table', { name: 'Signed differences from all 20 assignments' });
    const histogram = frequencyTable(page);
    const trace = lab.getByRole('table', { name: 'First 10 simulated draws' });
    const plot = signedPlot(page);
    const rows = grid => grid.locator('tbody tr').evaluateAll(nodes => nodes.map(row => Array.from(row.cells, cell => cell.textContent)));
    const original = await save(page);
    await expect(button(directions, 'Two-sided')).toHaveAttribute('aria-pressed', 'true');
    await expect(exact).toContainText('before seeing the outcomes');
    await expect(plot).toBeVisible();
    await activate(page, button(page, 'Next reshuffle'), touch);
    await activate(page, seed, touch);
    await activate(page, draws, touch);
    const assignmentIds = (await rows(trace)).map(row => row.slice(0, 4));
    const frequencies = (await rows(table)).map(row => row.slice(0, 2));
    const fixedFrequencies = (await frequencyRows(histogram)).map(row => row.cells.slice(0, 3));
    const coordinates = (await plotDots(plot)).map(({ numerator, x, y }) => ({ numerator, x, y }));
    const ticks = await plot.locator('[data-tick]').evaluateAll(nodes => nodes.map(node => {
      const label = node.querySelector('text');
      return [Number(node.dataset.tick), label.textContent, Number(label.getAttribute('x'))];
    }));
    expect(ticks).toHaveLength(11);
    const zero = ticks.find(([numerator]) => numerator === 0);
    expect(zero[1]).toBe('0');
    for (const [numerator, , x] of ticks) expect(Math.sign(x - zero[2])).toBe(Math.sign(numerator));
    for (const { numerator, x } of coordinates) expect(x).toBeCloseTo(ticks.find(tick => tick[0] === numerator)[2]);
    const labelBounds = await plot.locator('[data-tick] text').evaluateAll(nodes => nodes.map(node => {
      const { left, right, top, bottom } = node.getBoundingClientRect();
      return { left, right, top, bottom };
    }).sort((a, b) => a.left - b.left));
    for (const [index, bounds] of labelBounds.slice(1).entries()) {
      const previous = labelBounds[index];
      expect(previous.right <= bounds.left || previous.bottom <= bounds.top || bounds.bottom <= previous.top).toBe(true);
    }

    const examples = [
      { name: 'A = [4, 5, 6]', d: '+3', exact: [1, 20, 2], simulated: [2, 100, 7] },
      { name: 'A = [1, 5, 6]', d: '+1', exact: [7, 16, 14], simulated: [43, 82, 74] },
      { name: 'A = [1, 2, 3]', d: '−3', exact: [20, 1, 2], simulated: [100, 5, 7] },
    ];
    const labels = [['Upper', 'D ≥ d'], ['Lower', 'D ≤ d'], ['Two-sided', '|D| ≥ |d|']];
    for (const example of examples) {
      await activate(page, button(choices, example.name), touch);
      await expect(button(choices, example.name)).toHaveAttribute('aria-pressed', 'true');
      for (const [i, [direction, formula]] of labels.entries()) {
        const choice = button(directions, direction);
        await activate(page, choice, touch);
        await expect(choice).toHaveAttribute('aria-pressed', 'true');
        const exactResult = example.exact[i] + '/20 = ' + (example.exact[i] / 20).toFixed(2);
        const simulatedResult = example.simulated[i] + '/100 = ' + (example.simulated[i] / 100).toFixed(2);
        const rule = direction + ' rule ' + formula + ' with observed d = ' + example.d + '.';
        await expect(exact).toContainText(direction + ' tail ' + exactResult);
        await expect(status).toContainText(rule);
        await expect(status).toContainText('Exact tail ' + exactResult);
        await expect(status).toContainText('Simulated tail ' + simulatedResult);
        await expect(table).toHaveAccessibleDescription(rule);
        await expect(trace).toHaveAccessibleDescription(rule);
        const classified = await rows(table);
        expect(classified.map(row => row.slice(0, 2))).toEqual(frequencies);
        expect(classified.filter(row => row[3] === 'Yes').reduce((sum, row) => sum + Number(row[1]), 0)).toBe(example.exact[i]);
        const compared = (await frequencyRows(histogram)).map(row => row.cells);
        expect(compared.map(row => row.slice(0, 3))).toEqual(fixedFrequencies);
        expect(compared.map(row => row[3])).toEqual(classified.map(row => row[2] === 'At threshold' ? 'Yes (tie)' : row[3]));
        const counted = compared.filter(row => row[3].startsWith('Yes'));
        expect(counted.reduce((sum, row) => sum + parseInt(row[1], 10), 0)).toBe(example.exact[i]);
        expect(counted.reduce((sum, row) => sum + parseInt(row[2], 10), 0)).toBe(example.simulated[i]);
        const paired = [7, 2].map(seed => {
          const hits = seededFrequencies[seed][100].reduce((sum, count, index) =>
            sum + (classified[index][3] === 'Yes' ? count : 0), 0);
          const error = hits - example.exact[i] * 5;
          return ['Seed ' + seed, hits + '/100 (' + hits + '%)', error > 0 ? '+' + error : String(error).replace('-', '−')];
        });
        expect(await seedRows(seedTable(page))).toEqual(paired);
        await expect(seedTable(page)).toHaveAccessibleDescription(rule + ' Exact tail ' + exactResult
          + ' (' + example.exact[i] * 5 + '%) under random assignment and no effect.');
        const dots = await plotDots(plot);
        expect(dots).toHaveLength(20);
        expect(dots.map(({ numerator, x, y }) => ({ numerator, x, y }))).toEqual(coordinates);
        expect(dots.filter(dot => dot.counted)).toHaveLength(example.exact[i]);
        for (const [difference, count, relation, included] of classified) {
          const stack = dots.filter(dot => dot.numerator === numeratorInThirds(difference));
          expect(stack).toHaveLength(Number(count));
          expect(new Set(stack.map(dot => dot.y)).size).toBe(Number(count));
          for (const dot of stack) {
            expect(dot.tied).toBe(relation === 'At threshold');
            expect(dot.counted).toBe(included === 'Yes');
            expect(dot.shape).toBe(dot.tied ? 'path' : 'circle');
            expect(dot.fill === 'none').toBe(!dot.counted);
          }
        }
        const d = numeratorInThirds(example.d);
        const boundary = direction === 'Two-sided' ? [-Math.abs(d), Math.abs(d)] : [d];
        expect(await plot.locator('[data-boundary]').evaluateAll(nodes => nodes.map(node => Number(node.dataset.boundary)))).toEqual(boundary);
        const ties = classified.filter(row => row[2] === 'At threshold')
          .map(([difference, n]) => `D = ${difference} (${n} assignment${n === '1' ? '' : 's'})`).join(' and ');
        await expect(plot).toHaveAccessibleDescription('Each dot is one assignment. ' + rule + ' '
          + example.exact[i] + ' of 20 assignments count. Included ties at ' + ties + '.');
        const both = example.exact[0] + example.exact[1] - 20;
        await expect(explorer(page).locator('.mlm-trial-overlap')).toContainText(`at D = ${example.d}, so ${example.exact[0]} + ${example.exact[1]} = 20 + ${both}`);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
        const sampleRows = await rows(trace);
        expect(sampleRows.map(row => row.slice(0, 4))).toEqual(assignmentIds);
        if (example.d === '+1') expect(sampleRows[1][4]).toBe('Yes (tie)');
        await expect(seed).toHaveAttribute('aria-pressed', 'true');
        await expect(draws).toHaveAttribute('aria-pressed', 'true');
      }
    }
    await activate(page, button(directions, 'Lower'), touch);
    await activate(page, button(lab, '10 draws'), touch);
    await expect(status).toContainText('Simulated tail 0/10 = 0.00');
    await expect(status).toContainText('Exact tail 1/20 = 0.05');
    await expect(histogram.getByRole('row', { name: '−3 1/20 0/10 Yes (tie)', exact: true })).toBeVisible();
    await expect(plot).toHaveAccessibleDescription(/1 of 20 assignments count\. Included ties at D = −3 \(1 assignment\)/);
    expect((await rows(trace)).map(row => row.slice(0, 4))).toEqual(assignmentIds);
    await expect(exact).toContainText('Observed A − B = 2 − 5 = −3');
    await expect(explorer(page).getByRole('slider', { name: 'Reshuffle assignment' })).toHaveValue('2');
    expect(await save(page)).toEqual(original);
    await expect(xp(page)).toHaveText('0 XP');
  });

  test('paired frequencies and draw prefixes survive changing settings and reopening by ' + input + ' at 390 px', async ({ page }) => {
    const touch = input === 'touch';
    await page.goto('/#lesson/' + id);
    const lab = simulation(page);
    const table = frequencyTable(page);
    const trace = lab.getByRole('table', { name: 'First 10 simulated draws' });
    const choose = name => activate(page, button(lab, name), touch);
    const firstTraces = new Map();

    async function checkSamples() {
      await expect(table).toHaveAccessibleDescription(/Bars share a 0% to 100% scale/);
      for (const seed of [7, 2]) {
        await choose('Seed ' + seed);
        for (const size of [10, 100, 1000]) {
          const sizeLabel = size.toLocaleString('en-US');
          await choose(sizeLabel + ' draws');
          const rows = await frequencyRows(table);
          expect(rows).toHaveLength(10);
          for (const [i, { cells, bars }] of rows.entries()) {
            const count = seededFrequencies[seed][size][i];
            expect(cells.slice(0, 3)).toEqual([signedBins[i], exactFrequencies[i] + '/20', count + '/' + sizeLabel]);
            expect(bars[0].track).toBeGreaterThan(30);
            expect(bars[0].track).toBe(bars[1].track);
            expect(bars[0].fill / bars[0].track).toBeCloseTo(exactFrequencies[i] / 20, 3);
            expect(bars[1].fill / bars[1].track).toBeCloseTo(count / size, 3);
          }
          await expect(table.locator('tfoot td').nth(1)).toHaveText(sizeLabel + '/' + sizeLabel);
          const assignments = await trace.locator('tbody tr').evaluateAll(nodes => nodes.map(row => row.cells[1].textContent));
          expect(assignments).toHaveLength(10);
          if (!firstTraces.has(seed)) firstTraces.set(seed, assignments);
          else expect(assignments).toEqual(firstTraces.get(seed));
          expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
        }
      }
    }

    await activate(page, button(page, 'Explore'), touch);
    const original = await save(page);
    await checkSamples();
    expect(firstTraces.get(7)).not.toEqual(firstTraces.get(2));
    await page.reload();
    await activate(page, button(page, 'Explore'), touch);
    await checkSamples();
    expect(await save(page)).toEqual(original);
  });

  test('seed estimates show signed errors with stable traces by ' + input + ' at 390 px', async ({ page }) => {
    const touch = input === 'touch';
    await page.goto('/#lesson/' + id);
    const lab = simulation(page);
    const table = seedTable(page);
    const status = lab.getByRole('status');
    const trace = lab.getByRole('table', { name: 'First 10 simulated draws' });
    const choose = name => activate(page, button(lab, name), touch);
    const prefixes = new Map();
    const cases = [
      ['10 draws', [['Seed 7', '1/10 (10%)', '+5'], ['Seed 2', '0/10 (0%)', '−5']]],
      ['100 draws', [['Seed 7', '6/100 (6%)', '+1'], ['Seed 2', '5/100 (5%)', '0']]],
      ['1,000 draws', [['Seed 7', '64/1,000 (6.4%)', '+1.4'], ['Seed 2', '51/1,000 (5.1%)', '+0.1']]],
    ];

    async function checkLower() {
      await activate(page, button(page, 'A = [1, 2, 3]'), touch);
      await activate(page, button(page, 'Lower'), touch);
      await expect(table.getByRole('columnheader', { name: 'Signed error percentage points' })).toBeVisible();
      await expect(status).toContainText('Exact tail 1/20 = 0.05 (5%)');
      for (const [draws, expected] of cases) {
        await choose(draws);
        for (const seed of [7, 2]) {
          await choose('Seed ' + seed);
          expect(await seedRows(table)).toEqual(expected);
          const assignments = await trace.locator('tbody tr').evaluateAll(nodes => nodes.map(row => row.cells[1].textContent));
          expect(assignments).toHaveLength(10);
          if (prefixes.has(seed)) expect(assignments).toEqual(prefixes.get(seed));
          else prefixes.set(seed, assignments);
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
      }
    }

    await activate(page, button(page, 'Explore'), touch);
    const original = await save(page);
    await checkLower();
    expect(prefixes.get(7)).not.toEqual(prefixes.get(2));
    await expect(lab).toContainText('Seed 7’s error grows from +1 to +1.4 percentage points between 100 and 1,000 draws');
    await activate(page, button(page, 'A = [1, 5, 6]'), touch);
    await activate(page, button(page, 'Upper'), touch);
    await choose('10 draws');
    await expect(status).toContainText('Exact tail 7/20 = 0.35 (35%)');
    expect(await seedRows(table)).toEqual([['Seed 7', '1/10 (10%)', '−25'], ['Seed 2', '4/10 (40%)', '+5']]);
    await page.reload();
    await activate(page, button(page, 'Explore'), touch);
    await checkLower();
    expect(await save(page)).toEqual(original);
    await expect(xp(page)).toHaveText('0 XP');
  });

  test('the Expedition Trial compares exact and sampled tails with α by ' + input + ' at 390 px', async ({ page }) => {
    const touch = input === 'touch';
    await page.goto('/#lesson/' + id);
    const lab = simulation(page);
    const section = lab.getByRole('region', { name: 'Significance comparison' });
    const levels = section.getByRole('group', { name: 'Significance level (α)' });
    const table = section.getByRole('table', { name: /^Tail probabilities at α/ });
    const exact = explorer(page).getByRole('table', { name: 'Signed differences from all 20 assignments' });
    const trace = lab.getByRole('table', { name: 'First 10 simulated draws' });
    const choose = (name, scope = page) => activate(page, button(scope, name), touch);
    const simulationData = () => Promise.all([exact, signedPlot(page), lab.getByRole('status'), seedTable(page),
      frequencyTable(page), trace].map(view => view.innerHTML()));
    const below = 'Meets α', equal = 'Meets α at equality', above = 'Above α';
    const lowerTen = ['1/20 (5%)', '1/10 (10%)', '0/10 (0%)'];

    async function check(level, probabilities, outcomes) {
      await expect(levels.getByRole('button', { pressed: true })).toHaveText(level + '%');
      await expect(table).toHaveAccessibleName(`Tail probabilities at α = ${level}%`);
      expect(await seedRows(table)).toEqual(['Exact (reference)', 'Seed 7', 'Seed 2'].map((name, i) =>
        [name, probabilities[i], outcomes[i]]));
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    }

    await choose('Explore');
    const original = await save(page);
    await expect(levels.getByRole('button')).toHaveText(['1%', '5%', '10%']);
    await expect(table).toHaveAccessibleDescription(/no-effect \(null\) model using p ≤ α/);
    await expect(section).toContainText('choose the significance level and tail direction before looking at results');
    await choose('A = [1, 2, 3]');
    await choose('Lower');
    await check(5, lowerTen, [equal, above, below]);
    await expect(section).toContainText('Seed 2 counted 0 qualifying assignments in 10 draws.');
    const seedSeven = await simulationData();
    await choose('1%', levels);
    await check(1, lowerTen, [above, above, below]);
    await choose('10%', levels);
    await check(10, lowerTen, [below, equal, below]);
    expect(await simulationData()).toEqual(seedSeven);

    await choose('Seed 2', lab);
    await check(10, lowerTen, [below, equal, below]);
    const seedTwo = await simulationData();
    expect(seedTwo.slice(0, 2)).toEqual(seedSeven.slice(0, 2));
    expect(seedTwo[3]).toBe(seedSeven[3]);
    expect(seedTwo[4]).not.toBe(seedSeven[4]);
    expect(seedTwo[5]).not.toBe(seedSeven[5]);
    await choose('5%', levels);
    await check(5, lowerTen, [equal, above, below]);
    expect(await simulationData()).toEqual(seedTwo);
    await choose('100 draws', lab);
    await check(5, ['1/20 (5%)', '6/100 (6%)', '5/100 (5%)'], [equal, above, equal]);
    await choose('1,000 draws', lab);
    await check(5, ['1/20 (5%)', '64/1,000 (6.4%)', '51/1,000 (5.1%)'], [equal, above, above]);
    expect(await trace.innerHTML()).toBe(seedTwo[5]);
    await expect(section).not.toContainText('counted 0 qualifying assignments');

    await choose('A = [4, 5, 6]');
    await choose('Two-sided');
    await choose('10 draws', lab);
    await choose('10%', levels);
    await check(10, ['2/20 (10%)', '2/10 (20%)', '0/10 (0%)'], [equal, above, below]);
    await choose('A = [1, 5, 6]');
    await choose('Upper');
    await check(10, ['7/20 (35%)', '1/10 (10%)', '4/10 (40%)'], [above, equal, above]);

    await page.reload();
    await choose('Explore');
    await choose('A = [1, 2, 3]');
    await choose('Lower');
    await check(5, lowerTen, [equal, above, below]);
    expect(await simulationData()).toEqual(seedSeven);
    await choose('Seed 2', lab);
    expect(await simulationData()).toEqual(seedTwo);
    await choose('10%', levels);
    await check(10, lowerTen, [below, equal, below]);
    expect(await save(page)).toEqual(original);
  });

  test('the Expedition Trial locks plans for both extreme cases before showing scores by ' + input + ' at 390 px', async ({ page }) => {
    const touch = input === 'touch';
    await page.goto('/#lesson/' + id);
    const lab = explorer(page);
    const plan = lab.getByRole('region', { name: 'Plan a test' });
    const title = plan.getByRole('heading', { name: 'Plan a test' });
    const cases = plan.getByRole('group', { name: 'Practice case' });
    const questions = plan.getByRole('group', { name: 'Research question' });
    const levels = plan.getByRole('group', { name: 'Significance level (α)' });
    const lock = button(plan, 'Lock plan');
    const reveal = button(plan, 'Reveal result');
    const restart = button(plan, 'Start a new plan');
    const choose = name => activate(page, button(page, name), touch);
    const questionNames = ['Does Group A score higher than Group B?', 'Does Group A score lower than Group B?',
      'Do the groups differ in either direction?'];
    const levelNames = ['1%', '5%', '10%'];
    const directions = ['Upper', 'Lower', 'Two-sided'];
    const equal = 'Meets α at equality', above = 'Above α';
    const outcomes = [
      { example: 0, question: 0, level: 1, exact: '1/20 (5%)', decision: equal, cutoff: 'D ≥ +3' },
      { example: 0, question: 2, level: 1, exact: '2/20 (10%)', decision: above, cutoff: '|D| ≥ 3' },
      { example: 0, question: 1, level: 1, exact: '20/20 (100%)', decision: above, cutoff: 'D ≤ +3' },
      { example: 0, question: 2, level: 2, exact: '2/20 (10%)', decision: equal, cutoff: '|D| ≥ 3' },
      { example: 0, question: 0, level: 0, exact: '1/20 (5%)', decision: above, cutoff: 'D ≥ +3' },
      { example: 1, question: 1, level: 1, exact: '1/20 (5%)', decision: equal, cutoff: 'D ≤ −3' },
      { example: 1, question: 0, level: 1, exact: '20/20 (100%)', decision: above, cutoff: 'D ≥ −3' },
      { example: 1, question: 2, level: 1, exact: '2/20 (10%)', decision: above, cutoff: '|D| ≥ 3' },
      { example: 1, question: 2, level: 2, exact: '2/20 (10%)', decision: equal, cutoff: '|D| ≥ 3' },
    ];

    const select = (group, index) => selectRadio(page, group, index, touch);

    await choose('Explore');
    const original = await save(page);
    await choose('A = [1, 2, 3]');
    await choose('Lower');
    await choose('Seed 2');
    await choose('100 draws');
    await choose('10%');
    const significance = simulation(page).getByRole('table', { name: 'Tail probabilities at α = 10%' });
    const originalRows = [['Exact (reference)', '1/20 (5%)', 'Meets α'],
      ['Seed 7', '6/100 (6%)', 'Meets α'], ['Seed 2', '5/100 (5%)', 'Meets α']];
    expect(await seedRows(significance)).toEqual(originalRows);
    const trace = simulation(page).getByRole('table', { name: 'First 10 simulated draws' });
    const originalTrace = await trace.innerHTML();
    const originalFrequencies = await frequencyTable(page).innerHTML();

    await choose('Plan a test');
    await expect(title).toBeFocused();
    for (const name of ['Case 1', 'Case 2', 'Case 3']) await expect(cases.getByRole('radio', { name })).toBeVisible();
    for (const name of questionNames) await expect(questions.getByRole('radio', { name })).toBeVisible();
    for (const name of levelNames) await expect(levels.getByRole('radio', { name })).toBeVisible();
    await expectCovered(page);
    await expect(reveal).toHaveCount(0);
    await activate(page, lock, touch);
    await expect(plan.getByRole('status')).toHaveText('Choose a research question and a significance level before locking the plan.');
    await expect(questions.getByRole('radio', { name: questionNames[0] })).toBeFocused();
    await expect(reveal).toHaveCount(0);

    for (const { example, question, level, exact, decision, cutoff } of outcomes) {
      await expect(plan.getByRole('radio', { checked: true })).toHaveCount(1);
      await expect(cases.getByRole('radio', { name: 'Case 1' })).toBeChecked();
      await select(cases, example);
      await select(questions, question);
      await activate(page, lock, touch);
      await expect(levels.getByRole('radio', { name: '1%' })).toBeFocused();
      await expect(reveal).toHaveCount(0);
      await select(levels, level);
      await activate(page, lock, touch);
      await expect(plan.getByRole('heading', { name: 'Locked plan' })).toBeVisible();
      const summary = plan.locator('.mlm-trial-plan-summary');
      const direction = directions[question];
      await expect(summary).toContainText(questionNames[question]);
      await expect(summary.getByText('Case ' + (example + 1), { exact: true })).toBeVisible();
      await expect(summary.getByText(direction, { exact: true })).toBeVisible();
      await expect(summary.getByText(levelNames[level], { exact: true })).toBeVisible();
      await expect(plan.getByRole('radio')).toHaveCount(0);
      await expectCovered(page);
      await expect(reveal).toBeFocused();

      await activate(page, reveal, touch);
      const result = plan.getByRole('heading', { name: 'Observed result' });
      await expect(result).toBeFocused();
      await expect(result).toHaveAccessibleDescription(new RegExp(decision));
      const difference = example ? '−3' : '+3';
      await expect(plan.locator('.mlm-trial-scores')).toHaveText(example ? ['1 2 3', '4 5 6'] : ['4 5 6', '1 2 3']);
      await expect(plan).toContainText('Observed difference d = ' + difference);
      await expect(plan).toContainText('Exact ' + direction + ' tail ' + exact);
      const boundary = direction === 'Two-sided' ? '−3 and +3' : difference;
      await expect(plan).toContainText(boundary + ' at the boundary');
      await expect(plan).toContainText(cutoff);
      if (exact === '20/20 (100%)') await expect(plan).toContainText('opposite your planned direction');
      await expect(plan).toContainText('at least as extreme as the observed difference');
      await expect(plan).toContainText('Under the no-effect model, all 20 assignments are equally likely.');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
      await activate(page, restart, touch);
      await expect(title).toBeFocused();
      await expect(plan.getByRole('radio', { checked: true })).toHaveCount(1);
      await expect(cases.getByRole('radio', { name: 'Case 1' })).toBeChecked();
      await expectCovered(page);
    }

    await activate(page, button(plan, 'Return to simulation'), touch);
    await expect(button(page, 'Plan a test')).toBeFocused();
    await expect(plan).toHaveCount(0);
    for (const name of ['Seed 2', '100 draws', '10%']) {
      await expect(button(simulation(page), name)).toHaveAttribute('aria-pressed', 'true');
    }
    expect(await seedRows(significance)).toEqual(originalRows);
    expect(await trace.innerHTML()).toBe(originalTrace);
    expect(await frequencyTable(page).innerHTML()).toBe(originalFrequencies);
    expect(await save(page)).toEqual(original);
    await expect(xp(page)).toHaveText('0 XP');
  });

  test('the Expedition Trial lets learners check their own significance decision by ' + input + ' at 390 px', async ({ page }) => {
    const touch = input === 'touch';
    await page.goto('/#lesson/' + id);
    const plan = explorer(page).getByRole('region', { name: 'Plan a test' });
    const practice = plan.getByRole('form', { name: 'Practice the decision' });
    const choices = practice.getByRole('group', { name: 'How does p compare with α?' });
    const feedback = practice.getByRole('status');
    const check = button(practice, 'Check decision');
    const choose = (name, scope = page) => activate(page, button(scope, name), touch);
    const select = (name, index, scope = plan) => selectRadio(page, scope.getByRole('group', { name }), index, touch);
    const lab = simulation(page);
    const trace = lab.getByRole('table', { name: 'First 10 simulated draws' });
    const settings = ['100 draws', 'Seed 2', '10%'];
    const trials = [
      { direction: 'Lower', question: 1, level: 1, alpha: 5, answer: 1, count: '1/20', p: 5, relation: '=', decision: 'Meets α at equality' },
      { direction: 'Lower', question: 1, level: 2, alpha: 10, answer: 0, count: '1/20', p: 5, relation: '<', decision: 'Meets α' },
      { direction: 'Lower', question: 1, level: 0, alpha: 1, answer: 2, count: '1/20', p: 5, relation: '>', decision: 'Above α' },
      { direction: 'Upper', question: 0, level: 1, alpha: 5, answer: 2, count: '20/20', p: 100, relation: '>', decision: 'Above α' },
    ];

    async function expectUnanswered() {
      expect(await plan.ariaSnapshot()).not.toMatch(/Meets α|Above α|p ≤ α|against no effect|no-effect model|Correct decision/);
      await expect(plan.locator('#mlm-trial-plan-outcome')).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    }

    await choose('Explore');
    const original = await save(page);
    await choose('A = [1, 2, 3]');
    await choose('Lower');
    for (const name of settings) await choose(name, lab);
    const originalFrequencies = await frequencyTable(page).innerHTML();
    const originalTrace = await trace.innerHTML();
    await choose('Plan a test');

    for (const [index, item] of trials.entries()) {
      await select('Practice case', 1);
      await select('Research question', item.question);
      await select('Significance level (α)', item.level);
      await choose('Lock plan', plan);
      await expect(button(plan, 'Reveal result')).toBeFocused();
      await expect(plan.getByRole('heading', { name: 'Observed result' })).toHaveCount(0);
      await choose('Practice the decision', plan);
      const observed = plan.getByRole('heading', { name: 'Observed result' });
      await expect(observed).toBeFocused();
      await expect(observed).toHaveAccessibleDescription(`Exact ${item.direction} tail ${item.count} (${item.p}%).`);
      const summary = plan.locator('.mlm-trial-plan-summary');
      await expect(summary).toContainText('Case 2');
      await expect(summary).toContainText(item.direction);
      await expect(summary).toContainText(item.alpha + '%');
      await expect(plan.locator('.mlm-trial-scores')).toHaveText(['1 2 3', '4 5 6']);
      await expect(plan).toContainText('Observed difference d = −3');
      const values = `Compare p = ${item.p}% with your locked α = ${item.alpha}%.`;
      await expect(practice).toContainText(values);
      await expect(feedback).toHaveText('');
      await expect(choices.getByRole('radio', { checked: true })).toHaveCount(0);
      for (const name of ['Below', 'Equal', 'Above']) await expect(choices.getByRole('radio', { name })).toBeVisible();
      await expectUnanswered();

      if (index === 0) {
        await activate(page, check, touch);
        await expect(feedback).toHaveText('Choose Below, Equal, or Above before checking your decision.');
        await expect(feedback).toBeFocused();
        await expectUnanswered();
        await selectRadio(page, choices, 2, touch);
        await activate(page, check, touch);
        await expect(feedback).toContainText('Start with p and compare it with your locked α');
        await expect(feedback).toBeFocused();
        await expect(choices.getByRole('radio', { name: 'Above' })).toBeChecked();
        await expect(observed).toHaveAccessibleDescription('Exact Lower tail 1/20 (5%).');
        await expect(practice).toContainText(values);
        await expectUnanswered();
      }

      await selectRadio(page, choices, item.answer, touch);
      await activate(page, check, touch);
      const correct = plan.getByRole('heading', { name: 'Correct decision' });
      await expect(correct).toBeFocused();
      await expect(correct).toHaveAccessibleDescription(new RegExp(item.decision));
      await expect(plan).toContainText(`${item.p}% ${item.relation} ${item.alpha}%`);
      await expect(plan).toContainText('Using p ≤ α');
      await expect(plan).toContainText(item.relation === '>'
        ? 'falls short of the chosen threshold against no effect' : 'meets the chosen threshold against no effect');
      await expect(plan).toContainText('Under the no-effect model, all 20 assignments are equally likely.');
      await expect(practice).toHaveCount(0);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
      await choose('Start a new plan', plan);
      await expect(plan.getByRole('heading', { name: 'Plan a test' })).toBeFocused();
      await expect(plan.getByRole('heading', { name: 'Observed result' })).toHaveCount(0);
      await expect(plan.getByRole('radio', { name: 'Case 1' })).toBeChecked();
      await expect(plan.locator('.mlm-trial-plan-check input:checked')).toHaveCount(0);
      await expect(plan.locator('.mlm-trial-plan-check [role=status]')).toHaveText('');
      await expectUnanswered();
    }

    await choose('Return to simulation', plan);
    await expect(button(page, 'Plan a test')).toBeFocused();
    await expect(plan).toHaveCount(0);
    for (const name of settings) await expect(button(lab, name)).toHaveAttribute('aria-pressed', 'true');
    expect(await frequencyTable(page).innerHTML()).toBe(originalFrequencies);
    expect(await trace.innerHTML()).toBe(originalTrace);
    expect(await save(page)).toEqual(original);
    await expect(xp(page)).toHaveText('0 XP');
  });

  test('Case 3 conceals scores until worked reveal or direct decision practice by ' + input + ' at 390 px', async ({ page }) => {
    const touch = input === 'touch';
    await page.goto('/#lesson/' + id);
    const plan = explorer(page).getByRole('region', { name: 'Plan a test' });
    const choose = (name, scope = plan) => activate(page, button(scope, name), touch);
    const select = (name, index) => selectRadio(page, plan.getByRole('group', { name }), index, touch);
    await choose('Explore', page);
    await choose('Plan a test', page);
    for (const route of ['Reveal result', 'Practice the decision']) {
      for (const item of thirdCase) {
        await expect(plan.getByRole('radio', { name: 'Case 1' })).toBeChecked();
        await select('Practice case', 2);
        await expect(plan.getByRole('radio', { name: 'Case 3' })).toBeChecked();
        await select('Research question', item.question);
        await select('Significance level (α)', 1);
        await expectCovered(page);
        await choose('Lock plan');
        await expect(plan.locator('.mlm-trial-plan-summary dd')).toHaveText(['Case 3', item.direction, '5%']);
        await expectCovered(page);
        await choose(route);
        await expect(plan.getByRole('heading', { name: 'Observed result' })).toBeFocused();
        await expect(plan.locator('.mlm-trial-scores')).toHaveText(['1 5 6', '2 3 4']);
        await expect(plan).toContainText('Observed difference d = +1');
        await expect(plan).toContainText(`Exact ${item.direction} tail ${item.count}/20 (${item.p}%)`);
        if (route === 'Practice the decision') {
          await expect(plan.locator('#mlm-trial-plan-outcome')).toHaveCount(0);
          await select('How does p compare with α?', 2);
          await choose('Check decision');
          await expect(plan.getByRole('heading', { name: 'Correct decision' })).toBeFocused();
        }
        await expect(plan).toContainText(item.cutoff);
        await expect(plan).toContainText(item.p + '% > 5%');
        await expect(plan).toContainText('falls short of the chosen threshold against no effect');
        await choose('Start a new plan');
      }
    }
  });

  test('the Expedition Trial counts a signed tail and checks the decision by ' + input + ' at 390 px', async ({ page }) => {
    const touch = input === 'touch';
    await page.goto('/#lesson/' + id);
    const lab = simulation(page);
    const plan = explorer(page).getByRole('region', { name: 'Plan a test' });
    const counter = plan.getByRole('region', { name: 'Count the tail' });
    const table = counter.getByRole('table', { name: 'Signed frequencies of possible assignments' });
    const field = counter.getByRole('textbox', { name: 'Assignments in the tail' });
    const feedback = counter.getByRole('status');
    const practice = plan.getByRole('form', { name: 'Practice the decision' });
    const choices = practice.getByRole('group', { name: 'How does p compare with α?' });
    const choose = (name, scope = plan) => activate(page, button(scope, name), touch);
    const select = (name, index) => selectRadio(page, plan.getByRole('group', { name }), index, touch);
    const trace = lab.getByRole('table', { name: 'First 10 simulated draws' });
    const settings = ['100 draws', 'Seed 2', '10%'];
    const signedRows = signedBins.map((difference, i) => [difference, String(exactFrequencies[i])]);
    const equality = 'Meets α at equality';
    const trials = [
      { example: 1, question: 1, level: 1, alpha: 5, direction: 'Lower', difference: '−3', cutoff: /D ≤ −3/,
        qualifying: ['−3'], count: 1, p: 5, choice: 1, decision: equality },
      { example: 1, question: 2, level: 2, alpha: 10, direction: 'Two-sided', difference: '−3', cutoff: /\|D\| ≥ 3/,
        qualifying: ['−3', '+3'], count: 2, p: 10, choice: 1, decision: equality },
      { example: 1, question: 0, level: 1, alpha: 5, direction: 'Upper', difference: '−3', cutoff: /D ≥ −3/,
        qualifying: signedBins, count: 20, p: 100, choice: 2, decision: 'Above α' },
      { example: 0, question: 0, level: 1, alpha: 5, direction: 'Upper', difference: '+3', cutoff: /D ≥ \+3/,
        qualifying: ['+3'], count: 1, p: 5, choice: 1, decision: equality },
      ...thirdCase.map(item => ({ ...item, example: 2, level: 1, alpha: 5, difference: '+1', choice: 2, decision: 'Above α' })),
    ];

    async function submitCount(value) {
      if (touch) {
        await field.tap();
        await field.fill(value);
        await choose('Check count', counter);
      } else {
        await tabTo(page, field);
        await page.keyboard.press('ControlOrMeta+A');
        await page.keyboard.type(value);
        await page.keyboard.press('Enter');
      }
    }

    async function expectCountHidden() {
      expect(await plan.ariaSnapshot()).not.toMatch(/Exact (Upper|Lower|Two-sided) tail|Qualifying D values|Meets α|Above α|Correct decision/);
      await expect(plan.locator('#mlm-trial-plan-tail')).toHaveCount(0);
      await expect(table.getByRole('columnheader')).toHaveCount(2);
      expect(await seedRows(table)).toEqual(signedRows);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    }

    await choose('Explore', page);
    const original = await save(page);
    await choose('A = [1, 2, 3]', page);
    await choose('Lower', page);
    for (const name of settings) await choose(name, lab);
    const originalFrequencies = await frequencyTable(page).innerHTML();
    const originalTrace = await trace.innerHTML();
    await choose('Plan a test', page);

    for (const [index, item] of trials.entries()) {
      await select('Practice case', item.example);
      await select('Research question', item.question);
      await select('Significance level (α)', item.level);
      await expectCovered(page);
      await choose('Lock plan');
      await expect(button(plan, 'Reveal result')).toBeFocused();
      await expect(button(plan, 'Practice the decision')).toBeVisible();
      await expect(plan.locator('.mlm-trial-plan-summary dd')).toHaveText(['Case ' + (item.example + 1), item.direction, item.alpha + '%']);
      await expectCovered(page);
      await choose('Count the tail');
      await expect(plan.getByRole('heading', { name: 'Observed result' })).toBeFocused();
      if (item.example === 2) await expect(plan.locator('.mlm-trial-scores')).toHaveText(['1 5 6', '2 3 4']);
      await expect(plan).toContainText('Observed difference d = ' + item.difference);
      await expect(plan.locator('.mlm-trial-plan-summary')).toContainText(item.alpha + '%');
      await expect(table).toHaveAccessibleDescription(item.cutoff);
      await expect(table).toHaveAccessibleDescription(/D is the mean difference A − B for a possible assignment. d is the observed mean difference/);
      await expect(table.locator('tfoot').getByRole('row', { name: 'Total 20' })).toBeVisible();
      await expect(field).toHaveAttribute('inputmode', 'numeric');
      await expect(field).toHaveValue('');
      await expect(feedback).toHaveText('');
      await expectCountHidden();

      if (index === 0) {
        for (const invalid of ['', '1.5', '21']) {
          await submitCount(invalid);
          await expect(feedback).toHaveText('Enter a whole number from 0 to 20.');
          await expect(feedback).toBeFocused();
          await expect(field).toHaveAttribute('aria-invalid', 'true');
          await expectCountHidden();
        }
        await submitCount('0');
        await expect(feedback).toContainText('Include differences equal to the cutoff');
        await expect(feedback).toBeFocused();
        await expectCountHidden();
      } else if (index === 1) {
        await submitCount('1');
        await expect(feedback).toContainText('Check both signs of D');
        await expect(feedback).toBeFocused();
        await expectCountHidden();
      } else if (item.example === 2 && item.direction === 'Upper') {
        await submitCount('4');
        await expect(feedback).toBeFocused();
        await expect(field).toHaveAccessibleDescription(/several assignments.*equal to the cutoff.*add the frequencies/);
        await expectCountHidden();
      }

      await submitCount(String(item.count));
      const confirmed = counter.getByRole('heading', { name: 'Tail count confirmed' });
      await expect(confirmed).toBeFocused();
      const exact = 'Exact ' + item.direction + ' tail ' + item.count + '/20 (' + item.p + '%)';
      await expect(confirmed).toHaveAccessibleDescription(new RegExp(exact.replace('(', '\\(').replace(')', '\\)')));
      expect(await seedRows(table)).toEqual(signedRows.map(row => [...row, item.qualifying.includes(row[0]) ? 'Yes' : 'No']));
      await expect(counter).toContainText(item.count === 20 ? 'All ten differences qualify.'
        : 'Qualifying D values are ' + item.qualifying.join(item.qualifying.length > 2 ? ', ' : ' and ') + '.');
      await expect(counter).toContainText('The rule includes equality at the boundary');
      if (item.example === 2) {
        await expect(counter).toContainText(item.sum);
        await expect(confirmed).toHaveAccessibleDescription(item.direction === 'Two-sided'
          ? /−1 and \+1.*3 \+ 3 = 6 assignments/ : /Both include the 3 assignments tied at \+1.*7 \+ 16 = 20 \+ 3/);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
      }
      await expect(plan.getByRole('heading', { name: 'Correct decision' })).toHaveCount(0);
      await choose('Continue to decision', counter);
      const observed = plan.getByRole('heading', { name: 'Observed result' });
      await expect(observed).toBeFocused();
      await expect(observed).toHaveAccessibleDescription(exact + '.');
      await expect(practice).toContainText('Compare p = ' + item.p + '% with your locked α = ' + item.alpha + '%.');
      await expect(counter).toHaveCount(0);
      await expect(plan.locator('#mlm-trial-plan-tail')).toHaveCount(1);
      await selectRadio(page, choices, item.choice, touch);
      await choose('Check decision', practice);
      const decision = plan.getByRole('heading', { name: 'Correct decision' });
      await expect(decision).toBeFocused();
      await expect(decision).toHaveAccessibleDescription(new RegExp(item.decision));
      await expect(plan).toContainText('Using p ≤ α');
      await expect(plan).toContainText('Under the no-effect model, all 20 assignments are equally likely.');
      if (item.example === 2) await expect(plan).toContainText('falls short of the chosen threshold against no effect');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);

      await choose('Start a new plan');
      await expect(plan.getByRole('heading', { name: 'Plan a test' })).toBeFocused();
      await expect(plan.getByRole('radio', { name: 'Case 1' })).toBeChecked();
      await expect(plan.getByRole('heading', { name: 'Observed result' })).toHaveCount(0);
      await expect(plan.locator('.mlm-trial-plan-count input')).toHaveValue('');
      await expect(plan.locator('.mlm-trial-plan-count [role=status]')).toHaveText('');
      await expect(plan.locator('.mlm-trial-plan-check input:checked')).toHaveCount(0);
    }

    await choose('Return to simulation');
    await expect(button(page, 'Plan a test')).toBeFocused();
    for (const name of settings) await expect(button(lab, name)).toHaveAttribute('aria-pressed', 'true');
    expect(await frequencyTable(page).innerHTML()).toBe(originalFrequencies);
    expect(await trace.innerHTML()).toBe(originalTrace);
    expect(await save(page)).toEqual(original);
    await expect(xp(page)).toHaveText('0 XP');
  });
}

test('a saved second Expedition Trial question survives the exact lab and simulation', async ({ page }) => {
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
  await activate(page, button(page, 'A = [1, 2, 3]'), false);
  await activate(page, button(page, 'Lower'), false);
  await activate(page, button(page, 'Next reshuffle'), false);
  const sim = simulation(page);
  await activate(page, button(sim, 'Seed 2'), false);
  await activate(page, button(sim, '100 draws'), false);
  await expect(sim.getByRole('status')).toContainText('Simulated tail 5/100 = 0.05');
  expect(await seedRows(seedTable(page))).toEqual([['Seed 7', '6/100 (6%)', '+1'], ['Seed 2', '5/100 (5%)', '0']]);
  await activate(page, button(sim, '1%'), false);
  await expect(sim.getByRole('table', { name: 'Tail probabilities at α = 1%' }).getByRole('row', { name: /^Seed 2/ }))
    .toContainText('Above α');
  await expect(signedPlot(page)).toHaveAccessibleDescription(/Lower rule D ≤ d with observed d = −3/);
  await expect(xp(page)).toHaveText('50 XP');
  expect((await save(page)).sessions[id]).toMatchObject({ index: 1, solved: false });
  await activate(page, button(page, 'Start challenge'), false);
  await expect(second).toBeVisible();
  await finish(page, false);
  await expect(xp(page)).toHaveText('100 XP');
  expect((await save(page)).complete['k-count']).toBe(1710000000000);
});
