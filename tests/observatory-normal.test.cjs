const assert = require('node:assert/strict');
const test = require('node:test');
const { browserModules, snapshot } = require('./browser-module.cjs');

const { ObservatoryCalibration: model } = browserModules('models.js');
const read = (a, b, band, region) => snapshot(model.read([a, b], band, region));

test('the observatory puts different raw readings on the same signed scale', () => {
  const a = [40, 50, 55, 60].map(value => read(value, 80, 1).readings[0]);
  assert.deepEqual(a.map(({ raw, mean, sd, z }) => [raw, mean, sd, z]), [
    [40, 50, 5, -2], [50, 50, 5, 0], [55, 50, 5, 1], [60, 50, 5, 2],
  ]);
  assert.deepEqual(read(60, 88, 2).readings.map(({ z }) => z), [2, 2]);
  const outlier = read(55, 72, 2).readings;
  assert.deepEqual(outlier.map(({ raw, mean, sd, z }) => [raw, mean, sd, z]), [[55, 50, 5, 1], [72, 80, 4, -2]]);
  assert.ok(Math.abs(outlier[1].z) > Math.abs(outlier[0].z));
});

test('each coverage band converts to both raw intervals independently of the selected readings', () => {
  const models = [1, 2, 3].map(band => read(55, 72, band));
  assert.deepEqual(models.map(({ endpoints, coverage, readings }) =>
    [endpoints, coverage, ...readings.map(({ interval }) => interval)]), [
    [[-1, 1], 68, [45, 55], [76, 84]],
    [[-2, 2], 95, [40, 60], [72, 88]],
    [[-3, 3], 99.7, [35, 65], [68, 92]],
  ]);
  for (const { band, readings } of models) {
    for (const { mean, sd, interval } of readings) {
      assert.deepEqual(interval.map(value => (value - mean) / sd), [-band, band]);
    }
  }
  assert.deepEqual(models.map(result => result.readings.map(({ z }) => z)), [[1, -2], [1, -2], [1, -2]]);
});

test('normal coverage, its complement, and each symmetric tail select the correct spans', () => {
  for (const [band, inside, outside, tail] of [[1, 68, 32, 16], [2, 95, 5, 2.5], [3, 99.7, 0.3, 0.15]]) {
    const regions = [
      ['center', inside, [[-band, band]]],
      ['outside', outside, [[-4, -band], [band, 4]]],
      ['lower', tail, [[-4, -band]]],
      ['upper', tail, [[band, 4]]],
    ];
    for (const [region, percentage, spans] of regions) {
      const data = read(55, 72, band, region);
      assert.equal(data.coverage, inside);
      assert.equal(data.outsideCoverage, outside);
      assert.equal(data.tailCoverage, tail);
      assert.equal(data.regionCoverage, percentage);
      assert.deepEqual(data.spans, spans);
      assert.deepEqual(data.readings.map(({ z }) => z), [1, -2]);
    }
  }
});
