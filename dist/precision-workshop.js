(() => {
  'use strict';

  const calculus = window.CalculusLesson;
  const lessonId = '5-decimals';
  const storageKey = 'mathlands-precision-v1';
  const places = [
    { title: 'Ones', weight: 10000, unit: '1' },
    { title: 'Tenths', weight: 1000, unit: '0.1' },
    { title: 'Hundredths', weight: 100, unit: '0.01' },
    { title: 'Thousandths', weight: 10, unit: '0.001' },
    { title: 'Ten-thousandths', weight: 1, unit: '0.0001' }
  ];
  const transferCases = [
    { items: 'ribbons', lengths: [14067, 14096] },
    { items: 'wooden strips', lengths: [31286, 31277] },
    { items: 'cords', lengths: [23005, 23054] }
  ];
  const format = (units, digits) => (units / 10000).toFixed(digits);
  const measurement = units => format(units, units % 10 === 0 ? 3 : 4);
  const digitAt = (value, weight) => Math.floor(value / weight) % 10;

  function modelSettings(raw) {
    const valid = value => Number.isInteger(value) && value >= 0 && value <= 99999;
    return {
      value: valid(raw?.value) ? raw.value : 23470,
      comparison: valid(raw?.comparison) ? raw.comparison : 23400,
      precision: [1, 2, 3].includes(raw?.precision) ? raw.precision : 3
    };
  }

  function rounding(value, precision) {
    const step = 10 ** (4 - precision);
    const lower = Math.floor(value / step) * step;
    const upper = lower + step;
    const midpoint = lower + step / 2;
    return { lower, midpoint, upper, rounded: value < midpoint ? lower : upper };
  }

  function calculate(raw) {
    const settings = modelSettings(raw);
    const { value, comparison, precision } = settings;
    const digits = places.map(({ weight }) => digitAt(value, weight));
    const comparisonDigits = places.map(({ weight }) => digitAt(comparison, weight));
    const firstDifference = digits.findIndex((digit, index) => digit !== comparisonDigits[index]);
    const relation = value === comparison ? '=' : value < comparison ? '<' : '>';
    return { ...settings, digits, comparisonDigits, firstDifference, relation, ...rounding(value, precision) };
  }

  function question(index) {
    if (index < 0) {
      const value = 23475;
      const result = rounding(value, 3);
      return { id: 'guided', value, ...result, exact: result.rounded / 10000 };
    }
    const example = transferCases[index % transferCases.length];
    const offset = Math.floor(index / transferCases.length) * 10000;
    const lengths = example.lengths.map(length => length + offset);
    const value = Math.max(...lengths);
    const result = rounding(value, 3);
    return { id: 'transfer-' + (index + 1), items: example.items, lengths, value, ...result, exact: result.rounded / 10000 };
  }

  function createSession(options) {
    return calculus.createSession({ ...options, storageKey, modelSettings, question });
  }

  function comparisonReason(result) {
    const { digits, comparisonDigits, firstDifference } = result;
    if (firstDifference === -1) return 'Both lengths have the same value in every place.';
    const place = places[firstDifference].title.toLowerCase();
    return `The first different place is ${place}. Compare ${digits[firstDifference]} with ${comparisonDigits[firstDifference]} in that place.`;
  }

  function roundingReason(result, precision) {
    const { value, lower, midpoint, rounded } = result;
    if (value === lower) return 'The built length is the lower endpoint.';
    if (value === midpoint) return 'The length is exactly halfway. Use the greater endpoint.';
    const side = value < midpoint ? 'below' : 'above';
    return `The length is ${side} the halfway point, so the nearest endpoint is ${format(rounded, precision)}.`;
  }

  function numberLine(result) {
    const { value, lower, midpoint, upper, rounded, precision } = result;
    const x = position => 38 + 284 * (position - lower) / (upper - lower);
    const ticks = [lower, midpoint, upper].map(position => {
      const label = format(position, precision + (position === midpoint ? 1 : 0));
      return `<line class="precision-tick" x1="${x(position)}" x2="${x(position)}" y1="36" y2="57"/>
        <text x="${x(position)}" y="78" text-anchor="middle">${label}</text>`;
    }).join('');
    const label = `Number line from ${format(lower, precision)} to ${format(upper, precision)}. Halfway is ${format(midpoint, precision + 1)}. The length is ${measurement(value)} and rounds to ${format(rounded, precision)}.`;
    return `<svg class="calculus-graph" viewBox="0 0 360 91" role="img" aria-label="${label}">
      <line class="precision-axis" x1="38" x2="322" y1="47" y2="47"/>
      ${ticks}
      <circle class="precision-rounded-mark" cx="${x(rounded)}" cy="47" r="8"/>
      <line class="precision-marker" x1="${x(value)}" x2="${x(value)}" y1="24" y2="47"/>
      <circle class="precision-marker" cx="${x(value)}" cy="47" r="4"/>
      <text x="${x(value)}" y="16" text-anchor="middle">${measurement(value)}</text>
    </svg>`;
  }

  function mountExperiment(root, session) {
    const controller = new AbortController();
    root.innerHTML = `<div class="calculus-activity">
      <h2 data-calculus-heading tabindex="-1">Build a decimal length</h2>
      <p>Change the digits to build a length in meters. Save a length to compare later. Use the ten-thousandths digit to decide which thousandth is nearer.</p>
      <div class="calculus-controls precision-places" role="group" aria-label="Place-value chart">
        ${places.map(({ title, unit }, index) => `<label class="precision-place">
          <span class="calculus-control-label">${title}<strong aria-hidden="true" data-precision-digit-value></strong></span>
          <input type="range" min="0" max="9" step="1" data-precision-place="${index}" aria-label="${title} digit">
          <span class="precision-unit">Units of ${unit}</span>
        </label>`).join('')}
      </div>
      <button class="btn-outline" type="button" data-precision-save>Save for comparison</button>
      <div class="precision-comparison calculus-readout" role="status" aria-label="Length comparison" aria-atomic="true"></div>
      <fieldset class="calculus-options precision-round-to"><legend>Round to</legend><div class="calculus-choices">
        ${places.slice(1, 4).map(({ title }, index) => `<label><input type="radio" name="precision-target" value="${index + 1}">${title}</label>`).join('')}
      </div></fieldset>
      <div class="precision-rounding" role="status" aria-label="Rounding result" aria-atomic="true"></div>
      <figure class="calculus-figure precision-figure" data-precision-line></figure>
    </div>`;
    const controls = root.querySelectorAll('[data-precision-place]');
    const comparisons = root.querySelector('.precision-comparison');
    const targets = root.querySelectorAll('input[name="precision-target"]');
    const roundResult = root.querySelector('.precision-rounding');
    const line = root.querySelector('[data-precision-line]');

    function draw() {
      const result = calculate(session.view().model);
      const { digits, firstDifference, value, comparison, relation, rounded, precision } = result;
      for (const [index, field] of controls.entries()) {
        const card = field.closest('label');
        const digit = digits[index];
        field.value = digit;
        field.setAttribute('aria-valuetext', digit + ' ' + places[index].title.toLowerCase());
        card.querySelector('[data-precision-digit-value]').textContent = digit;
        card.classList.toggle('precision-difference', index === firstDifference);
      }
      comparisons.innerHTML = `<dl>
        <div><dt>Built length</dt><dd data-precision-value>${measurement(value)} m</dd></div>
        <div><dt>Saved length</dt><dd data-precision-saved>${measurement(comparison)} m</dd></div>
      </dl><p><strong data-precision-relation>${measurement(value)} ${relation === '<' ? '&lt;' : relation} ${measurement(comparison)}</strong>. ${comparisonReason(result)}</p>`;
      for (const target of targets) target.checked = Number(target.value) === precision;
      roundResult.innerHTML = `<div><span>Rounded length</span><strong data-precision-rounded>${format(rounded, precision)} m</strong></div>
        <p>${roundingReason(result, precision)}</p>`;
      line.innerHTML = numberLine(result);
    }

    root.addEventListener('input', async event => {
      const field = event.target;
      if (field.hasAttribute('data-precision-place')) {
        const { weight } = places[Number(field.dataset.precisionPlace)];
        const digit = Number(field.value);
        await session.update(() => {
          const { value } = session.view().model;
          session.setModel({ value: value + (digit - digitAt(value, weight)) * weight });
        });
      } else if (field.name === 'precision-target') {
        await session.update(() => session.setModel({ precision: Number(field.value) }));
      }
      if (root.isConnected) draw();
    }, { signal: controller.signal });
    root.addEventListener('click', async event => {
      if (!event.target.closest('[data-precision-save]')) return;
      await session.update(() => session.setModel({ comparison: session.view().model.value }));
      if (root.isConnected) draw();
    }, { signal: controller.signal });
    draw();
    return { destroy: () => controller.abort() };
  }

  function solution(item) {
    const longer = item.lengths ? `The longer length is ${measurement(item.value)} m. ` : '';
    return longer + `The halfway point between ${format(item.lower, 3)} and ${format(item.upper, 3)} is ${format(item.midpoint, 4)}. ${roundingReason(item, 3)} The rounded length is ${format(item.rounded, 3)} m.`;
  }

  function mistake(item, answer) {
    if (item.lengths && answer === rounding(Math.min(...item.lengths), 3).rounded / 10000) {
      return 'Compare the lengths place by place from the left. Round the longer length.';
    }
    if (item.value === item.midpoint) return 'The length is exactly halfway between two thousandths. Use the greater endpoint.';
    if (answer === item.value / 10000) return 'Round the length to thousandths. Use the fourth decimal digit to decide which thousandth is nearer.';
    return 'Find the two neighboring thousandths and their halfway point. Use the endpoint nearest the length.';
  }

  function mountChallenge(root, session, onComplete) {
    return calculus.mountChallenge(root, session, onComplete, {
      inputName: 'rounded-length',
      inputLabel: 'Rounded length (meters)',
      inputStep: '0.001',
      inputMode: 'decimal',
      missing: 'Enter the length in meters rounded to the nearest thousandth before checking.',
      prompt: item => item.lengths
        ? `Two ${item.items} measure ${item.lengths.map(measurement).join(' m and ')} m. What is the longer length rounded to the nearest thousandth of a meter?`
        : `A maker measures ${measurement(item.value)} m. What is the length rounded to the nearest thousandth of a meter?`,
      guide: item => `Compare ${measurement(item.value)} with the point halfway between ${format(item.lower, 3)} and ${format(item.upper, 3)}.`,
      solution,
      mistake
    });
  }

  window.PrecisionWorkshop = Object.freeze({ lessonId, storageKey, calculate, createSession, mountExperiment, mountChallenge });
})();
