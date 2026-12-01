(() => {
  'use strict';

  const calculus = window.CalculusLesson;
  const lessonId = 'g12-limits';
  const storageKey = 'mathlands-limits-v1';
  const target = 1;
  const distances = [0.001, 0.01, 0.05, 0.1, 0.25, 0.5];
  const cases = {
    missing: { rightOffset: 1, value: null, label: 'Missing reading' },
    assigned: { rightOffset: 1, value: 3, label: 'Reading of 3' },
    matched: { rightOffset: 1, value: 2, label: 'Reading of 2' },
    jump: { rightOffset: 3, value: 3, label: 'Jump in readings' }
  };
  const round = value => Number(value.toFixed(3));

  function modelSettings(raw) {
    return {
      distance: distances.includes(raw?.distance) ? raw.distance : 0.25,
      example: Object.hasOwn(cases, raw?.example) ? raw.example : 'missing'
    };
  }

  function calculate(raw) {
    const settings = modelSettings(raw);
    const { distance, example } = settings;
    const { rightOffset, value } = cases[example];
    const sample = (input, offset) => ({ x: round(input), y: round(input + offset), limit: target + offset });
    const left = sample(target - distance, 1);
    const right = sample(target + distance, rightOffset);
    const limit = left.limit === right.limit ? left.limit : null;
    return { ...settings, target, left, right, rightOffset, value, limit, continuous: limit !== null && limit === value };
  }

  function question(index) {
    if (index < 0) return { id: 'guided', at: 3, value: 2, exact: 6 };
    const at = index + 4;
    const slope = 2 + index % 2;
    const intercept = 1 + index % 3;
    const exact = slope * at + intercept;
    return {
      id: 'transfer-' + (index + 1), at, slope, intercept, exact,
      value: exact + (index % 2 ? 2 : -2)
    };
  }

  function createSession(options) {
    return calculus.createSession({ ...options, storageKey, modelSettings, question });
  }

  function describe(result) {
    const { left, right, limit, value, continuous } = result;
    if (limit === null) return `The left approaches ${left.limit} and the right approaches ${right.limit}. Different one-sided limits give no two-sided limit.`;
    if (value === null) return `Both sides approach ${limit}. The open point shows that f(1) is undefined.`;
    return continuous ? `Both sides approach ${limit} and f(1) equals ${value}. The function is continuous at 1.`
      : `Both sides approach ${limit}. The filled point gives f(1) = ${value}, so the function is discontinuous at 1.`;
  }

  function graph(result) {
    const { left, right, target, value, continuous } = result;
    const start = 0.45;
    const end = 1.55;
    const x = input => 52 + (input - start) * 268;
    const y = output => 174 - (output - 1) * 37;
    const grid = [1, 2, 3, 4, 5].map(output =>
      `<line class="limits-grid" x1="${x(start)}" x2="${x(end)}" y1="${y(output)}" y2="${y(output)}"/>
      <text x="43" y="${y(output) + 4}" text-anchor="end">${output}</text>`).join('');
    const ticks = [0.5, 1, 1.5].map(input => `<text x="${x(input)}" y="193" text-anchor="middle">${input}</text>`).join('');
    const open = output => `<circle class="limits-open" cx="${x(target)}" cy="${y(output)}" r="5"/>`;
    const rightProbeX = x(right.x), rightProbeY = y(right.y);
    const label = `Sensor graph. Left sample (${left.x}, ${left.y}) and right sample (${right.x}, ${right.y}). ${describe(result)}`;
    return `<svg class="calculus-graph" viewBox="0 0 363 215" role="img" aria-label="${label}">
      ${grid}${ticks}<text x="52" y="16">Reading f(x)</text><text x="347" y="208" text-anchor="end">Input x</text>
      <path class="limits-axis" d="M${x(start)} ${y(5)}V${y(1)}H${x(end)}"/>
      <line class="limits-target" x1="${x(target)}" x2="${x(target)}" y1="${y(5)}" y2="${y(1)}"/>
      <line class="limits-left" x1="${x(start)}" x2="${x(target)}" y1="${y(start + 1)}" y2="${y(left.limit)}"/>
      <line class="limits-right" x1="${x(target)}" x2="${x(end)}" y1="${y(right.limit)}" y2="${y(end + result.rightOffset)}"/>
      <rect class="limits-left-probe" x="${x(left.x) - 4}" y="${y(left.y) - 4}" width="8" height="8"/>
      <path class="limits-right-probe" d="M${rightProbeX} ${rightProbeY - 5}l 5 5 -5 5 -5 -5 Z"/>
      ${continuous ? '' : open(left.limit)}
      ${left.limit === right.limit ? '' : open(right.limit)}
      ${value === null ? '' : `<circle class="limits-point" cx="${x(target)}" cy="${y(value)}" r="5"/>`}
    </svg>`;
  }

  function mountExperiment(root, session) {
    const controller = new AbortController();
    root.innerHTML = `<div class="calculus-activity missing-point">
      <h2 data-calculus-heading tabindex="-1">Missing Point experiment</h2>
      <p>Move the sensor probes toward x = 1 from both sides. Compare what the readings approach with the reading at 1.</p>
      <div class="calculus-controls">
        <label><span class="calculus-control-label">Distance to x = 1<span class="calculus-control-value" data-limits-distance-value aria-hidden="true"></span></span>
          <input data-limits-distance type="range" min="0" max="${distances.length - 1}" step="1"></label>
        <fieldset class="calculus-options"><legend>Sensor case</legend><div class="calculus-choices limits-cases">
          ${Object.entries(cases).map(([id, example]) => `<label><input type="radio" name="limits-example" value="${id}">${example.label}</label>`).join('')}
        </div></fieldset>
      </div>
      <div class="calculus-readout" role="status" aria-label="Limit results" aria-atomic="true"></div>
      <figure class="calculus-figure"><div data-limits-graph></div>
        <figcaption class="limits-key">
          <span><b aria-hidden="true">■</b> Left probe</span>
          <span><b aria-hidden="true">◆</b> Right probe</span>
          <span><b aria-hidden="true">○</b> Open endpoint</span>
          <span><b aria-hidden="true">●</b> Reading at 1</span>
        </figcaption>
      </figure>
    </div>`;
    const slider = root.querySelector('[data-limits-distance]');
    const distanceValue = root.querySelector('[data-limits-distance-value]');
    const examples = root.querySelectorAll('input[name="limits-example"]');
    const picture = root.querySelector('[data-limits-graph]');
    const readout = root.querySelector('.calculus-readout');

    function draw() {
      const result = calculate(session.view().model);
      const { distance, example, left, right, value, limit } = result;
      slider.value = distances.indexOf(distance);
      slider.setAttribute('aria-valuetext', distance + ' from x = 1');
      distanceValue.textContent = distance;
      for (const field of examples) field.checked = field.value === example;
      readout.innerHTML = `<dl>
        <div><dt>Two-sided limit at 1</dt><dd data-limits-result="limit">${limit ?? 'Does not exist'}</dd></div>
        <div><dt>Function value f(1)</dt><dd data-limits-result="value">${value ?? 'Undefined'}</dd></div>
        <div><dt>Left at x = ${left.x}</dt><dd data-limits-result="left">${left.y}</dd></div>
        <div><dt>Right at x = ${right.x}</dt><dd data-limits-result="right">${right.y}</dd></div>
      </dl><p class="limits-explanation">${describe(result)}</p>`;
      picture.innerHTML = graph(result);
    }

    root.addEventListener('input', async event => {
      const field = event.target;
      const change = field === slider ? { distance: distances[field.valueAsNumber] } : { example: field.value };
      await session.update(() => session.setModel(change));
      if (root.isConnected) draw();
    }, { signal: controller.signal });
    draw();
    return { destroy: () => controller.abort() };
  }

  function solution(item) {
    if (item.id === 'guided') return 'For x ≠ 3, cancel x − 3 to get x + 3. The nearby values approach 6. At x = 3 the assigned value is 2.';
    return `Both nearby rules approach ${item.exact} cm as t approaches ${item.at}. The value recorded at that exact time is ${item.value} cm.`;
  }

  function mistake(item, answer) {
    if (answer === item.value) return 'That is the recorded value at the point. Use the nearby rule on each side to find what the readings approach.';
    return 'Find what the nearby readings approach from the left and from the right. If both sides approach the same number, that number is the two-sided limit.';
  }

  function mountChallenge(root, session, onComplete) {
    return calculus.mountChallenge(root, session, onComplete, {
      inputName: 'two-sided-limit',
      inputLabel: 'Two-sided limit',
      missing: 'Enter the number the readings approach before checking.',
      prompt: item => {
        if (item.id === 'guided') return 'For x ≠ 3, f(x) = (x² − 9)/(x − 3). An assigned point gives f(3) = 2. What is the two-sided limit as x approaches 3?';
        const { at, slope, intercept, value } = item;
        const right = slope === 2 ? 't' : (slope - 1) + 't';
        return `A water gauge changes calibration at t = ${at} minutes. Before ${at} it reads ${slope}t + ${intercept} cm and after ${at} it reads ${right} + ${intercept + at} cm. Its stored reading at t = ${at} is ${value} cm. What is the two-sided limit in centimeters as t approaches ${at}?`;
      },
      guide: () => 'Factor the numerator and simplify the fraction for x ≠ 3. Then find the value this nearby rule approaches.',
      solution,
      mistake
    });
  }

  window.MissingPoint = Object.freeze({ lessonId, storageKey, calculate, createSession, mountExperiment, mountChallenge });
})();
