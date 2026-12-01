(() => {
  'use strict';

  const calculus = window.CalculusLesson;
  const lessonId = 'g12-integral';
  const storageKey = 'mathlands-reservoir-v1';
  const endpointLimit = 3;
  const partitionLimit = 64;
  const samplePositions = { left: 0, midpoint: 0.5, right: 1 };
  const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const format = value => String(Number(value.toFixed(6)));
  const rate = (t, constant) => 2 * t + constant;
  const formula = constant => 'r(t) = 2t' + (constant ? ' − ' + Math.abs(constant) : '');

  function normalizeEndpoint(value, fallback) {
    return Number.isFinite(value) ? Math.max(0, Math.min(endpointLimit, Math.round(value * 4) / 4)) : fallback;
  }

  function modelSettings(raw) {
    const { n, method, flow } = raw ?? {};
    const b = normalizeEndpoint(raw?.b, endpointLimit);
    return {
      a: Math.min(normalizeEndpoint(raw?.a, 0), b),
      b,
      n: Number.isInteger(n) && n >= 1 && n <= partitionLimit ? n : 4,
      method: Object.hasOwn(samplePositions, method) ? method : 'midpoint',
      flow: flow === 'signed' ? flow : 'inflow'
    };
  }

  // The antiderivative difference factors into interval width times average rate.
  function volumes(a, b, constant) {
    const split = Math.max(a, Math.min(b, -constant / 2));
    const integral = (start, end) => end === start ? 0 : (end - start) * (start + end + constant);
    return { inflow: integral(split, b), outflow: Math.abs(integral(a, split)), exact: integral(a, b) };
  }

  function calculate(raw) {
    const settings = modelSettings(raw);
    const { a, b, n, method, flow } = settings;
    const constant = flow === 'signed' ? -3 : 0;
    const width = (b - a) / n;
    const position = samplePositions[method];
    const rectangles = a === b ? [] : Array.from({ length: n }, (_, i) => {
      const left = a + i * width;
      const right = i === n - 1 ? b : a + (i + 1) * width;
      const sample = (1 - position) * left + position * right;
      const height = rate(sample, constant);
      return { left, right, sample, height, area: height * width };
    });
    const estimate = rectangles.reduce((sum, rectangle) => sum + rectangle.area, 0);
    const totals = volumes(a, b, constant);
    return {
      ...settings, ...totals, width, rectangles, estimate, error: Math.abs(estimate - totals.exact),
      constant, formula: formula(constant), startRate: rate(a, constant), endRate: rate(b, constant)
    };
  }

  function previousQuestion(index) {
    if (index < 0) return { id: 'guided', a: 0, b: 2, constant: -3, ...volumes(0, 2, -3) };
    // Each new interval has a unique length. Alternate whether inflow or outflow wins.
    const a = index % 2;
    const b = a + index + 3;
    const constant = -(a + b) + (a ? 1 : -1);
    return { id: 'transfer-' + (index + 1), a, b, constant, ...volumes(a, b, constant) };
  }

  function question(index, position) {
    const intervals = [[0.5, 1.5, -3], [1, 2, -3], [1, 3, 0]];
    const [a, b, constant] = intervals[index + 1] ?? [2 - index % 2, 3, -index - 1];
    const id = index < 0 ? 'guided' : 'transfer-' + (position + 1);
    return { id, a, b, constant, ...volumes(a, b, constant) };
  }

  function createSession(options) {
    return calculus.createSession({ ...options, storageKey, modelSettings, question, previousQuestion });
  }

  function graph(result) {
    const x = t => 49 + 293 * t / endpointLimit;
    const y = height => 24 + (6 - height) * 146 / 9;
    const zero = y(0);
    const grid = [-3, 0, 3, 6].map(value =>
      `<line x1="49" x2="342" y1="${y(value)}" y2="${y(value)}" class="${value === 0 ? 'rv-axis' : 'rv-gridline'}"/><text x="40" y="${y(value) + 4}" text-anchor="end">${value}</text>`).join('');
    const ticks = [0, 1, 2, 3].map(value => `<text x="${x(value)}" y="202" text-anchor="middle">${value}</text>`).join('');
    const rectangles = result.rectangles.map(rectangle => {
      const top = y(rectangle.height);
      return `<rect class="rv-rectangle ${rectangle.height < 0 ? 'rv-out' : 'rv-in'}" x="${x(rectangle.left)}" y="${Math.min(top, zero)}" width="${x(rectangle.right) - x(rectangle.left)}" height="${Math.abs(top - zero)}"/>`;
    }).join('');
    const bounds = result.a === result.b ? [[result.a, 'a = b']] : [[result.a, 'a'], [result.b, 'b']];
    const endpoints = bounds.map(([time, name]) =>
      `<line class="rv-endpoint" x1="${x(time)}" x2="${x(time)}" y1="24" y2="170"/><text x="${x(time)}" y="185" text-anchor="middle">${name}</text>`).join('');
    const partitionLabel = result.a === result.b
      ? 'has zero width and no rectangles.'
      : `with ${result.n} ${result.method} partitions. Negative rectangle areas fall below zero.`;
    const label = `${result.formula} in liters per minute. Interval ${result.a} to ${result.b} minutes ${partitionLabel}`;
    return `<svg class="calculus-graph" viewBox="0 0 362 223" role="img" aria-label="${escape(label)}">
      ${grid}${ticks}<text x="50" y="14">r(t) in L/min</text><text x="342" y="220" text-anchor="end">t in min</text>
      ${rectangles}<line class="rv-axis" x1="49" x2="49" y1="24" y2="170"/>
      <line class="rv-rate-context" x1="49" x2="342" y1="${y(rate(0, result.constant))}" y2="${y(rate(endpointLimit, result.constant))}"/>
      <line class="rv-rate" x1="${x(result.a)}" x2="${x(result.b)}" y1="${y(result.startRate)}" y2="${y(result.endRate)}"/>
      ${endpoints}
    </svg>`;
  }

  function mountExperiment(root, session) {
    const controller = new AbortController();
    const initial = session.view().model;
    const endpointRule = 'Endpoint a must be at or before endpoint b.';
    root.innerHTML = `<div class="calculus-activity">
      <h2 data-calculus-heading tabindex="-1">Reservoir flow experiment</h2>
      <p>Compare the signed area of the rate curve with a sum of rectangles on [a, b].</p>
      <div class="calculus-controls">
        <fieldset class="calculus-options"><legend>Flow rate</legend><div class="calculus-choices">
          <label><input data-rv-control="flow" type="radio" name="rv-flow" value="inflow">Inflow only (r(t) = 2t)</label>
          <label><input data-rv-control="flow" type="radio" name="rv-flow" value="signed">Signed flow (r(t) = 2t − 3)</label>
        </div></fieldset>
        <label><span class="calculus-control-label">Endpoint a (minutes)<span class="calculus-control-value" aria-hidden="true" data-rv-value="a"></span></span>
          <input data-rv-control="a" type="range" min="0" max="${endpointLimit}" step="0.25" value="${initial.a}"></label>
        <label><span class="calculus-control-label">Endpoint b (minutes)<span class="calculus-control-value" aria-hidden="true" data-rv-value="b"></span></span>
          <input data-rv-control="b" type="range" min="0" max="${endpointLimit}" step="0.25" value="${initial.b}"></label>
        <label><span class="calculus-control-label">Partition count N<span class="calculus-control-value" aria-hidden="true" data-rv-value="n"></span></span>
          <input data-rv-control="n" type="range" min="1" max="${partitionLimit}" step="1" value="${initial.n}"></label>
        <fieldset class="calculus-options"><legend>Rectangle method</legend><div class="calculus-choices">
          <label><input data-rv-control="method" type="radio" name="rv-method" value="left">Left</label>
          <label><input data-rv-control="method" type="radio" name="rv-method" value="midpoint">Midpoint</label>
          <label><input data-rv-control="method" type="radio" name="rv-method" value="right">Right</label>
        </div></fieldset>
      </div>
      <p class="rv-endpoint-feedback" role="status" aria-label="Endpoint feedback" aria-atomic="true">${endpointRule}</p>
      <figure class="calculus-figure"><div data-rv-graph></div>
        <figcaption><span>Above zero adds water. Below zero subtracts water.</span><span data-rv-interval></span></figcaption>
      </figure>
      <div class="calculus-readout" role="status" aria-label="Volume results" aria-atomic="true"></div>
    </div>`;
    const fields = root.querySelectorAll('[data-rv-control]');
    const values = root.querySelectorAll('[data-rv-value]');
    const readout = root.querySelector('.calculus-readout');
    const endpointFeedback = root.querySelector('.rv-endpoint-feedback');
    const interval = root.querySelector('[data-rv-interval]');
    const picture = root.querySelector('[data-rv-graph]');

    function draw() {
      const result = calculate(session.view().model);
      for (const field of fields) {
        const value = result[field.dataset.rvControl];
        if (field.type === 'radio') field.checked = field.value === value;
        else field.value = value;
      }
      for (const value of values) value.textContent = format(result[value.dataset.rvValue]);
      picture.innerHTML = graph(result);
      interval.textContent = `Interval [${format(result.a)}, ${format(result.b)}] min. ${result.a === result.b
        ? 'The interval has zero width.' : `Each rectangle has width ${format(result.width)} min.`}`;
      readout.innerHTML = '<dl>' + [
        ['inflow', 'Inflow'], ['outflow', 'Outflow'], ['estimate', 'Estimated net change'],
        ['exact', 'Exact net change'], ['error', 'Absolute error']
      ].map(([key, name]) => `<div><dt>${name}</dt><dd data-rv-result="${key}">${format(result[key])} L</dd></div>`).join('') + '</dl>';
    }

    root.addEventListener('input', async event => {
      const field = event.target;
      const key = field.dataset.rvControl;
      if (!key) return;
      const value = field.type === 'range' ? field.valueAsNumber : field.value;
      const feedback = await session.update(() => {
        if (key !== 'a' && key !== 'b') {
          session.setModel({ [key]: value });
          return null;
        }
        const { a, b } = session.view().model;
        const next = key === 'a' ? Math.min(value, b) : Math.max(value, a);
        session.setModel({ [key]: next });
        const other = key === 'a' ? 'b' : 'a';
        return next === value ? endpointRule : `Endpoint ${key} stopped at endpoint ${other} (${format(next)} min).`;
      });
      if (root.isConnected) {
        if (feedback && endpointFeedback.textContent !== feedback) endpointFeedback.textContent = feedback;
        draw();
      }
    }, { signal: controller.signal });
    draw();
    return { destroy: () => controller.abort() };
  }

  function primitive(t, constant) {
    return t * (t + constant);
  }

  function guide(item) {
    const linearTerm = item.constant ? ` − ${Math.abs(item.constant)}t` : '';
    return `An antiderivative is F(t) = t²${linearTerm}. ` +
      `At the start, F(${item.a}) = ${format(primitive(item.a, item.constant))}. ` +
      `At the end, F(${item.b}) = ${format(primitive(item.b, item.constant))}. ` +
      'Subtract the starting value from the ending value.';
  }

  function solution(item) {
    const start = primitive(item.a, item.constant);
    const end = primitive(item.b, item.constant);
    const subtract = start < 0 ? `(${format(start)})` : format(start);
    return `${format(item.inflow)} L enter and ${format(item.outflow)} L leave. ` +
      `Net change is ${format(item.inflow)} − ${format(item.outflow)} = ${format(item.exact)} L. ` +
      `Using the antiderivative, F(${item.b}) − F(${item.a}) = ${format(end)} − ${subtract} = ${format(item.exact)} L.`;
  }

  function mistake(item, answer) {
    if (answer === primitive(item.b, item.constant)) {
      return `You found F(b) alone. Subtract the starting value F(a) from F(b) to find the change over [${item.a}, ${item.b}]. Use F(b) − F(a).`;
    }
    if (answer === item.inflow + item.outflow || (item.exact < 0 && answer === -item.exact)) {
      return 'Area below the zero-rate line is negative. Water leaving decreases the volume. Subtract outflow from inflow over the given interval, or use F(b) − F(a).';
    }
    return 'Evaluate the antiderivative at both endpoints. Subtract the starting value F(a) from the ending value F(b) to find F(b) − F(a).';
  }

  function mountChallenge(root, session, onComplete) {
    return calculus.mountChallenge(root, session, onComplete, {
      inputName: 'net-change',
      inputLabel: 'Net change (liters)',
      missing: 'Enter the net change in liters before checking.',
      prompt: item => `The flow meter reads ${formula(item.constant)} L/min. Find the exact net volume change from minute ${item.a} to minute ${item.b}.`,
      guide,
      solution,
      mistake
    });
  }

  window.ReservoirAccumulator = Object.freeze({ lessonId, storageKey, calculate, createSession, mountExperiment, mountChallenge });
})();
