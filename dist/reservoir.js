(() => {
  'use strict';

  const calculus = window.CalculusLesson;
  const lessonId = 'g12-integral';
  const storageKey = 'mathlands-reservoir-v1';
  const curvedStorageKey = 'mathlands-reservoir-curved-v1';
  const endpointLimit = 3;
  const partitionLimit = 64;
  const samplePositions = { left: 0, midpoint: 0.5, right: 1 };
  const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const format = value => String(Number(value.toFixed(6)));
  const formula = constant => 'r(t) = 2t' + (constant ? ' − ' + Math.abs(constant) : '');
  const roundingNote = '≈ marks values rounded to six decimal places.';
  const rates = {
    inflow: linearRate(0),
    signed: linearRate(-3),
    curved: {
      formula: 'r(t) = t² − 1',
      at: t => t * t - 1,
      zero: 1,
      integral: (a, b) => curvedPrimitive(b) - curvedPrimitive(a)
    }
  };

  function linearRate(constant) {
    return {
      formula: formula(constant),
      at: t => 2 * t + constant,
      zero: -constant / 2,
      // The antiderivative difference factors into interval width times average rate.
      integral: (a, b) => a === b ? 0 : (b - a) * (a + b + constant)
    };
  }

  function curvedPrimitive(t) {
    return t * (t * t - 3) / 3;
  }

  function measured(value, unit) {
    const decimal = format(value);
    const rounded = Math.abs(value - Number(decimal)) > 8 * Number.EPSILON * Math.max(1, Math.abs(value));
    return `${rounded ? '≈ ' : ''}${decimal} ${unit}`;
  }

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
      flow: Object.hasOwn(rates, flow) ? flow : 'inflow'
    };
  }

  function volumes(a, b, { zero, integral }) {
    const split = Math.max(a, Math.min(b, zero));
    const inflow = integral(split, b);
    const outflow = Math.abs(integral(a, split));
    return { inflow, outflow, moved: inflow + outflow, exact: integral(a, b) };
  }

  function calculate(raw) {
    const settings = modelSettings(raw);
    const { a, b, n, method, flow } = settings;
    const rate = rates[flow];
    const width = (b - a) / n;
    const position = samplePositions[method];
    const rectangles = a === b ? [] : Array.from({ length: n }, (_, i) => {
      const left = a + i * width;
      const right = i === n - 1 ? b : a + (i + 1) * width;
      const sample = (1 - position) * left + position * right;
      const height = rate.at(sample);
      return { left, right, sample, height, area: height * width };
    });
    const estimate = rectangles.reduce((sum, rectangle) => sum + rectangle.area, 0);
    const totals = volumes(a, b, rate);
    return {
      ...settings, ...totals, width, rectangles, estimate, error: Math.abs(estimate - totals.exact),
      formula: rate.formula
    };
  }

  function previousQuestion(index) {
    if (index < 0) return { id: 'guided', a: 0, b: 2, constant: -3, ...volumes(0, 2, rates.signed) };
    // Each new interval has a unique length. Alternate whether inflow or outflow wins.
    const a = index % 2;
    const b = a + index + 3;
    const constant = -(a + b) + (a ? 1 : -1);
    return { id: 'transfer-' + (index + 1), a, b, constant, ...volumes(a, b, linearRate(constant)) };
  }

  function question(index, position) {
    const intervals = [[0.5, 1.5, -3], [1, 2, -3], [1, 3, 0]];
    const [a, b, constant] = intervals[index + 1] ?? [2 - index % 2, 3, -index - 1];
    const id = index < 0 ? 'guided' : 'transfer-' + (position + 1);
    return { id, a, b, constant, ...volumes(a, b, linearRate(constant)) };
  }

  function createSession(options) {
    const linear = calculus.createSession({ ...options, storageKey, modelSettings, question, previousQuestion });
    const curved = calculus.createSession({
      ...options, storageKey: curvedStorageKey, modelSettings: () => ({}), question: curvedQuestion
    });
    return { ...linear, curved };
  }

  function graph(result) {
    const x = t => 49 + 293 * t / endpointLimit;
    const y = height => 24 + (8 - height) * 146 / 11;
    const zero = y(0);
    const rate = rates[result.flow];
    // A quadratic Bézier through the endpoints and midpoint also draws the linear rates.
    function ratePath(start, end) {
      const mid = (start + end) / 2;
      const firstY = y(rate.at(start));
      const lastY = y(rate.at(end));
      const controlY = 2 * y(rate.at(mid)) - (firstY + lastY) / 2;
      return `M ${x(start)} ${firstY} Q ${x(mid)} ${controlY} ${x(end)} ${lastY}`;
    }
    const grid = [-3, 0, 4, 8].map(value =>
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
      : `with ${result.n} ${result.method} partitions. Negative rectangle areas fall below zero.` +
        (rate.zero > result.a && rate.zero < result.b ? ` The flow changes from outflow to inflow at minute ${rate.zero}.` : '');
    const label = `${result.formula} in liters per minute. Interval ${result.a} to ${result.b} minutes ${partitionLabel}`;
    return `<svg class="calculus-graph" viewBox="0 0 362 223" role="img" aria-label="${escape(label)}">
      ${grid}${ticks}<text x="50" y="14">r(t) in L/min</text><text x="342" y="220" text-anchor="end">t in min</text>
      ${rectangles}<line class="rv-axis" x1="49" x2="49" y1="24" y2="170"/>
      <path class="rv-rate-context" d="${ratePath(0, endpointLimit)}"/>
      <path class="rv-rate" d="${ratePath(result.a, result.b)}"/>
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
          <label><input data-rv-control="flow" type="radio" name="rv-flow" value="curved">Curved signed flow (r(t) = t² − 1)</label>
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
        <figcaption><span>Above zero adds water. Below zero subtracts water.</span><span data-rv-interval></span>
          <span data-rv-primitive hidden>For the curved rate, use F(t) = t³/3 − t to find the exact net change F(b) − F(a).</span>
        </figcaption>
      </figure>
      <div class="calculus-readout" role="status" aria-label="Volume results" aria-atomic="true"></div>
    </div>`;
    const fields = root.querySelectorAll('[data-rv-control]');
    const values = root.querySelectorAll('[data-rv-value]');
    const readout = root.querySelector('.calculus-readout');
    const endpointFeedback = root.querySelector('.rv-endpoint-feedback');
    const interval = root.querySelector('[data-rv-interval]');
    const antiderivative = root.querySelector('[data-rv-primitive]');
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
      const rectangleWidth = measured(result.width, 'min');
      interval.textContent = `Interval [${format(result.a)}, ${format(result.b)}] min. ${result.a === result.b
        ? 'The interval has zero width.' : `Rectangle width ${rectangleWidth}.`}`;
      antiderivative.hidden = result.flow !== 'curved';
      const quantities = [
        ['inflow', 'Inflow'], ['outflow', 'Outflow'], ['moved', 'Total volume moved'], ['estimate', 'Estimated net change'],
        ['exact', 'Exact net change'], ['error', 'Absolute error']
      ].map(([key, name]) => ({ key, name, reading: measured(result[key], 'L') }));
      const rounded = rectangleWidth.startsWith('≈') || quantities.some(({ reading }) => reading.startsWith('≈'));
      readout.innerHTML = '<dl>' + quantities.map(({ key, name, reading }) =>
        `<div><dt>${name}</dt><dd data-rv-result="${key}">${reading}</dd></div>`).join('') + '</dl>' +
        (rounded ? `<p class="rv-rounding">${roundingNote} Absolute error uses the unrounded values.</p>` : '');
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

  const exactChangeChoice = 1;
  const estimateChoice = 2;
  const totalMovedChoice = 3;
  const transferCases = [[0, 1.5, 'right'], [0.5, 2, 'left'], [0.25, 1.5, 'right']];

  function curvedQuestion(index) {
    const guided = index < 0;
    const [a, b, method] = guided ? [0, 2, 'left'] : transferCases[index % transferCases.length];
    const scale = guided ? 1 : 1 + Math.floor(index / transferCases.length);
    const { inflow, outflow, moved, estimate, exact, n } = calculate({ a, b, flow: 'curved', method, n: guided ? 4 : 2 });
    const actualChange = exact > 0 ? 'gained' : 'lost';
    const sampledRate = method === 'left' ? 'lowest' : 'highest';
    const methodExplanation = `${method === 'left' ? 'Left' : 'Right'} rectangles sample the ${sampledRate} rate on each subinterval.`;
    const choices = [
      { value: estimateChoice, label: `The reservoir ${estimate > 0 ? 'gained' : 'lost'} water. The ${method} estimate gives the actual change.` },
      { value: exactChangeChoice, label: `The reservoir ${actualChange} water because ${exact > 0 ? 'inflow exceeds outflow' : 'outflow exceeds inflow'}. ${methodExplanation}` },
      { value: totalMovedChoice, label: 'The reservoir gained water. Adding inflow and outflow gives the amount gained.' }
    ];
    const offset = guided ? 0 : (index + 2) % choices.length;
    return {
      id: guided ? 'guided' : 'transfer-' + (index + 1), a, b, n, method, actualChange, methodExplanation, exact: exactChangeChoice,
      formula: scale === 1 ? rates.curved.formula : `r(t) = ${scale}(t² − 1)`,
      estimate: measured(scale * estimate, 'L'),
      inflow: measured(scale * inflow, 'L'),
      outflow: measured(scale * outflow, 'L'),
      net: measured(scale * exact, 'L'),
      moved: measured(scale * moved, 'L'),
      choices: [...choices.slice(offset), ...choices.slice(0, offset)]
    };
  }

  function mountCurvedChallenge(root, session, onComplete) {
    return calculus.mountChallenge(root, session, onComplete, {
      inputName: 'reservoir-change-explanation',
      inputLabel: 'Explanation of the reservoir change',
      missing: 'Choose an explanation before checking.',
      choices: item => item.choices,
      prompt: item => {
        const measurements = [item.estimate, item.inflow, item.outflow];
        const note = measurements.some(reading => reading.startsWith('≈')) ? ' ' + roundingNote : '';
        return `The meter uses ${item.formula} L/min on [${item.a}, ${item.b}]. With ${item.n} ${item.method} rectangles, the estimated net change is ${item.estimate}. ` +
          `The meter records ${item.inflow} entering and ${item.outflow} leaving. Did the reservoir gain or lose water, and what explains the estimate?${note}`;
      },
      guide: () => 'Compare inflow minus outflow with the rectangle estimate. The rate rises over this interval. On each subinterval, where is the rate lowest?',
      solution: item => {
        const note = [item.net, item.moved].some(reading => reading.startsWith('≈')) ? ' ' + roundingNote : '';
        return `The exact net change is ${item.net}, found by subtracting outflow from inflow, so the reservoir ${item.actualChange} water. ` +
          `${item.methodExplanation} They ${item.method === 'left' ? 'underestimate' : 'overestimate'} the net change here and give ${item.estimate}. ` +
          `Total volume moved is ${item.moved}, the sum of inflow and outflow.${note}`;
      },
      mistake: (item, answer) => answer === estimateChoice
        ? `The ${item.method} estimate comes from sampled rates. ${item.methodExplanation} Compare inflow and outflow to decide what actually happened.`
        : 'Adding inflow and outflow gives the total volume moved. Outflow lowers the water level, so subtract it from inflow to find the exact net change.'
    });
  }

  function mountChallenge(root, session, onComplete) {
    if (session.view().model.flow === 'curved') return mountCurvedChallenge(root, session.curved, onComplete);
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
