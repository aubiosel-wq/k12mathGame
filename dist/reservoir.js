(() => {
  'use strict';

  const calculus = window.CalculusLesson;
  const lessonId = 'g12-integral';
  const storageKey = 'mathlands-reservoir-v1';
  const curvedStorageKey = 'mathlands-reservoir-curved-v1';
  const accumulationStorageKeys = {
    inflow: 'mathlands-reservoir-accumulation-inflow-v1',
    signed: 'mathlands-reservoir-accumulation-signed-v1',
    curved: 'mathlands-reservoir-accumulation-v1'
  };
  const endpointLimit = 3;
  const endpointStep = 0.25;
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

  function measured(value, unit, signed = false) {
    const decimal = format(value);
    const rounded = Math.abs(value - Number(decimal)) > 8 * Number.EPSILON * Math.max(1, Math.abs(value));
    const sign = signed && value > 0 ? '+' : '';
    return `${rounded ? '≈ ' : ''}${sign}${decimal} ${unit}`;
  }

  function normalizeEndpoint(value, fallback) {
    return Number.isFinite(value) ? Math.max(0, Math.min(endpointLimit, Math.round(value / endpointStep) * endpointStep)) : fallback;
  }

  function modelSettings(raw) {
    const { n, method, flow, graphView } = raw ?? {};
    const b = normalizeEndpoint(raw?.b, endpointLimit);
    return {
      a: Math.min(normalizeEndpoint(raw?.a, 0), b),
      b,
      n: Number.isInteger(n) && n >= 1 && n <= partitionLimit ? n : 4,
      method: Object.hasOwn(samplePositions, method) ? method : 'midpoint',
      flow: Object.hasOwn(rates, flow) ? flow : 'inflow',
      graphView: graphView === 'accumulation' ? 'accumulation' : 'rate'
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

  function calculateAccumulation(raw) {
    const { a, b, flow } = modelSettings(raw);
    const rate = rates[flow];
    const at = time => ({ time, change: rate.integral(a, time), slope: rate.at(time) });
    const readings = Array.from({ length: (b - a) / endpointStep + 1 }, (_, i) => at(a + i * endpointStep));
    const minimum = at(Math.max(a, Math.min(b, rate.zero)));
    // The rates can switch signs only from outflow to inflow. A later zero follows a negative reading.
    const firstReturn = readings.findIndex((reading, i) => i > 0 && reading.change >= 0 && readings[i - 1].change < 0);
    const recovery = firstReturn < 0 ? null : { before: readings[firstReturn - 1], after: readings[firstReturn] };
    return { a, b, readings, minimum, recovery };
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
    const accumulation = Object.fromEntries(Object.entries(accumulationStorageKeys).map(([flow, key]) => [
      flow, calculus.createSession({
        ...options, storageKey: key, modelSettings: () => ({}),
        question: (_index, position) => accumulationQuestion(flow, position),
        previousQuestion: flow === 'curved' ? index => accumulationQuestion(flow, index, 4) : undefined,
        transferBank: {
          items: accumulationCases[flow].transfers.map((_, index) => accumulationQuestion(flow, index)),
          previousQuestion: index => accumulationQuestion(flow, index, 5)
        }
      })
    ]));
    let pendingModel = null;

    function experimentModel() {
      const { model } = linear.view();
      return pendingModel ? modelSettings({ ...model, ...pendingModel }) : model;
    }

    function changeExperiment(patch) {
      const saving = pendingModel !== null;
      pendingModel = { ...pendingModel, ...patch };
      // Apply controls immediately and merge rapid changes into the next locked save.
      if (!saving) linear.update(() => {
        linear.setModel(pendingModel);
        pendingModel = null;
      });
    }

    return { ...linear, curved, accumulation, experimentModel, changeExperiment };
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

  function accumulationGraph({ a, b, readings, minimum, recovery }) {
    const start = readings[0];
    const end = readings.at(-1);
    const low = Math.min(-1, Math.floor(minimum.change));
    const high = Math.max(1, Math.ceil(end.change));
    const step = Math.max(1, Math.ceil((high - low) / 6));
    const floor = Math.floor(low / step) * step;
    const ceiling = Math.ceil(high / step) * step;
    const x = t => 49 + 293 * t / endpointLimit;
    const y = change => 24 + (ceiling - change) * 146 / (ceiling - floor);
    const point = (time, change) => `${x(time)} ${y(change)}`;
    const grid = Array.from({ length: (ceiling - floor) / step + 1 }, (_, i) => floor + i * step).map(value =>
      `<line x1="49" x2="342" y1="${y(value)}" y2="${y(value)}" class="${value === 0 ? 'rv-axis' : 'rv-gridline'}"/><text x="40" y="${y(value) + 4}" text-anchor="end">${value}</text>`).join('');
    const ticks = [0, 1, 2, 3].map(value => `<text x="${x(value)}" y="192" text-anchor="middle">${value}</text>`).join('');
    const dot = ({ time, change }, style, size) =>
      `<circle class="${style}" cx="${x(time)}" cy="${y(change)}" r="${size}"/>`;
    let returnMarker = '';
    if (recovery) {
      const { before, after } = recovery;
      returnMarker = after.change === 0
        ? dot(after, 'rv-return-point', 5)
        : `<rect class="rv-return-band" x="${x(before.time)}" y="24" width="${x(after.time) - x(before.time)}" height="146"/>`;
    }
    // Endpoint slopes give the control points of the cubic antiderivative.
    const third = (b - a) / 3;
    const curve = b === a ? '' : `<path class="rv-accumulation-curve" d="M ${point(a, start.change)} C
      ${point(a + third, start.change + third * start.slope)} ${point(b - third, end.change - third * end.slope)} ${point(b, end.change)}"/>`;
    const label = `Accumulated change graph in liters, from minute ${a} to minute ${b}`;
    return `<svg class="calculus-graph" viewBox="0 0 362 215" role="img" aria-label="${label}" aria-describedby="rv-accumulation-values">
      ${grid}${ticks}<text x="50" y="14">Cₐ(t) in L</text><text x="342" y="210" text-anchor="end">t in min</text>
      <line class="rv-axis" x1="49" x2="49" y1="24" y2="170"/>
      ${returnMarker}${curve}
      ${dot(start, 'rv-accumulation-point', 3)}${dot(end, 'rv-accumulation-point', 4)}
      ${dot(minimum, 'rv-minimum-point', 5)}
    </svg>`;
  }

  function recoveryText({ a, b, minimum, recovery }) {
    if (recovery) {
      const { before, after } = recovery;
      if (after.change === 0) return `The reservoir returns to its starting amount at minute ${after.time}.`;
      return `The reservoir returns to its starting amount between minutes ${before.time} and ${after.time}. ` +
        `The change goes from ${measured(before.change, 'L')} to ${measured(after.change, 'L')}.`;
    }
    if (a === b) return 'The start and end are the same instant.';
    if (minimum.time === a) return 'Accumulated change increases from the start. There is no later return in this interval.';
    return `The reservoir stays below its starting amount through minute ${b}. There is no later return in this interval.`;
  }

  function drawAccumulation(panel, settings) {
    const result = calculateAccumulation(settings);
    const { a, b, minimum, readings } = result;
    const end = readings.at(-1);
    const values = readings.map(({ time, change }) => ({ time, volume: measured(change, 'L') }));
    const rounded = values.some(({ volume }) => volume.startsWith('≈'));
    panel.querySelector('[data-rv-accumulation-graph]').innerHTML = accumulationGraph(result);
    panel.querySelector('#rv-accumulation-values').innerHTML = `<dl>
      <div><dt>Change at minute ${b}</dt><dd data-rv-change>${values.at(-1).volume}</dd></div>
      <div><dt>Minimum at minute ${minimum.time}</dt><dd data-rv-minimum>${measured(minimum.change, 'L')}</dd></div>
      <div><dt>Slope at minute ${b}</dt><dd data-rv-slope>${measured(end.slope, 'L/min', true)}</dd></div>
    </dl><p class="rv-accumulation-note" data-rv-return>${recoveryText(result)}</p>` +
      (a !== b && minimum.slope === 0
        ? `<p class="rv-accumulation-note">At minute ${minimum.time} the rate is 0 L/min. The accumulated change is momentarily flat at its minimum.</p>` : '') +
      (rounded ? `<p class="rv-rounding">${roundingNote}</p>` : '');
    panel.querySelector('tbody').innerHTML = values.map(({ time, volume }) =>
      `<tr><th scope="row">${time}</th><td>${volume}</td></tr>`).join('');
  }

  function mountExperiment(root, session) {
    const controller = new AbortController();
    const initial = session.experimentModel();
    const endpointRule = 'Endpoint a must be at or before endpoint b.';
    root.innerHTML = `<div class="calculus-activity">
      <h2 data-calculus-heading tabindex="-1">Reservoir flow experiment</h2>
      <p>Compare signed areas with a rectangle estimate, or follow how the amount of water changes from the start of the interval.</p>
      <div class="calculus-controls">
        <fieldset class="calculus-options"><legend>Flow rate</legend><div class="calculus-choices">
          <label><input data-rv-control="flow" type="radio" name="rv-flow" value="inflow">Inflow only (r(t) = 2t)</label>
          <label><input data-rv-control="flow" type="radio" name="rv-flow" value="signed">Signed flow (r(t) = 2t − 3)</label>
          <label><input data-rv-control="flow" type="radio" name="rv-flow" value="curved">Curved signed flow (r(t) = t² − 1)</label>
        </div></fieldset>
        <label><span class="calculus-control-label">Endpoint a (minutes)<span class="calculus-control-value" aria-hidden="true" data-rv-value="a"></span></span>
          <input data-rv-control="a" type="range" min="0" max="${endpointLimit}" step="${endpointStep}" value="${initial.a}"></label>
        <label><span class="calculus-control-label">Endpoint b (minutes)<span class="calculus-control-value" aria-hidden="true" data-rv-value="b"></span></span>
          <input data-rv-control="b" type="range" min="0" max="${endpointLimit}" step="${endpointStep}" value="${initial.b}"></label>
        <label><span class="calculus-control-label">Partition count N<span class="calculus-control-value" aria-hidden="true" data-rv-value="n"></span></span>
          <input data-rv-control="n" type="range" min="1" max="${partitionLimit}" step="1" value="${initial.n}"></label>
        <fieldset class="calculus-options"><legend>Rectangle method</legend><div class="calculus-choices">
          <label><input data-rv-control="method" type="radio" name="rv-method" value="left">Left</label>
          <label><input data-rv-control="method" type="radio" name="rv-method" value="midpoint">Midpoint</label>
          <label><input data-rv-control="method" type="radio" name="rv-method" value="right">Right</label>
        </div></fieldset>
        <fieldset class="calculus-options"><legend>Graph view</legend><div class="calculus-choices">
          <label><input data-rv-control="graphView" type="radio" name="rv-view" value="rate">Signed rate</label>
          <label><input data-rv-control="graphView" type="radio" name="rv-view" value="accumulation">Accumulated change</label>
        </div></fieldset>
      </div>
      <p class="rv-endpoint-feedback" role="status" aria-label="Endpoint feedback" aria-atomic="true">${endpointRule}</p>
      <div data-rv-rate-panel>
        <figure class="calculus-figure"><div data-rv-graph></div>
          <figcaption><span>Above zero adds water. Below zero subtracts water.</span><span data-rv-interval></span>
            <span data-rv-primitive hidden>For the curved rate, use F(t) = t³/3 − t to find the exact net change F(b) − F(a).</span>
          </figcaption>
        </figure>
        <div class="calculus-readout" role="status" aria-label="Volume results" aria-atomic="true"></div>
      </div>
      <div data-rv-accumulation-panel hidden>
        <figure class="calculus-figure"><div data-rv-accumulation-graph></div>
          <figcaption>
            <span>Cₐ(t) = F(t) − F(a) measures the change since minute a. Its slope Cₐ′(t) = r(t) is the signed flow rate. The reservoir returns to its starting amount when Cₐ(t) reaches 0 L again.</span>
            <span>Move a to reset the starting amount and b to follow the change. Partition controls apply to the signed rate graph.</span>
          </figcaption>
        </figure>
        <div class="calculus-readout" role="status" aria-label="Accumulated change results" aria-atomic="true"><div id="rv-accumulation-values"></div></div>
        <details class="rv-readings">
          <summary>Quarter-minute readings</summary>
          <table><caption>Volume change since endpoint a</caption>
            <thead><tr><th scope="col">Time (min)</th><th scope="col">Accumulated change (L)</th></tr></thead>
            <tbody></tbody>
          </table>
        </details>
      </div>
    </div>`;
    const fields = root.querySelectorAll('[data-rv-control]');
    const values = root.querySelectorAll('[data-rv-value]');
    const ratePanel = root.querySelector('[data-rv-rate-panel]');
    const accumulationPanel = root.querySelector('[data-rv-accumulation-panel]');
    const readout = ratePanel.querySelector('.calculus-readout');
    const endpointFeedback = root.querySelector('.rv-endpoint-feedback');
    const interval = root.querySelector('[data-rv-interval]');
    const antiderivative = root.querySelector('[data-rv-primitive]');
    const picture = root.querySelector('[data-rv-graph]');

    function draw() {
      const model = session.experimentModel();
      for (const field of fields) {
        const value = model[field.dataset.rvControl];
        if (field.type === 'radio') field.checked = field.value === value;
        else field.value = value;
      }
      for (const value of values) value.textContent = format(model[value.dataset.rvValue]);
      const showAccumulation = model.graphView === 'accumulation';
      ratePanel.hidden = showAccumulation;
      accumulationPanel.hidden = !showAccumulation;
      if (showAccumulation) {
        drawAccumulation(accumulationPanel, model);
        return;
      }
      const result = calculate(model);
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

    root.addEventListener('input', event => {
      const field = event.target;
      const key = field.dataset.rvControl;
      if (!key) return;
      let value = field.type === 'range' ? field.valueAsNumber : field.value;
      if (key === 'a' || key === 'b') {
        const { a, b } = session.experimentModel();
        const next = key === 'a' ? Math.min(value, b) : Math.max(value, a);
        const other = key === 'a' ? 'b' : 'a';
        const feedback = next === value ? endpointRule : `Endpoint ${key} stopped at endpoint ${other} (${format(next)} min).`;
        if (endpointFeedback.textContent !== feedback) endpointFeedback.textContent = feedback;
        value = next;
      }
      session.changeExperiment({ [key]: value });
      draw();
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

  const recoveryChoice = 1;
  const zeroRateChoice = 2;
  const sampleChoice = 3;
  const accumulationCases = {
    inflow: { guided: [0.5, 1.5], transfers: [[1, 2], [0.25, 1.25], [0.75, 2.25], [0.5, 2], [1.5, 2.5], [0.25, 2.5]] },
    signed: { guided: [0.5, 2.5], transfers: [[0.75, 2.25], [0.25, 2.75], [1, 2], [0, 3], [1.25, 1.75], [0.5, 2.75], [0.25, 2.5]] },
    curved: { guided: [0, 2], transfers: [[0.5, 2], [0.75, 2], [0.25, 2], [0.5, 1.75], [0.75, 1.5], [0.25, 1.75]] }
  };

  function recoveryExplanations({ a, b, minimum, recovery, readings }, reading) {
    const least = `Least water at minute ${minimum.time}.`;
    const end = readings.at(-1);
    if (!recovery && minimum.change < 0 && end.slope > 0) {
      const terminalRate = measured(end.slope, 'L/min', true);
      const rising = `At minute ${b}, the rate is ${terminalRate}, so the amount is rising. The accumulated change is still ${reading(end)}. A return requires 0 L of change.`;
      return {
        terminalRate,
        choices: [
          { value: zeroRateChoice, label: `${least} It returned at that minute because the flow rate was zero.` },
          { value: recoveryChoice, label: `${least} It is rising at minute ${b}, and the accumulated change is still ${reading(end)}. There is no return in this interval.` },
          { value: sampleChoice, label: `${least} It has returned by minute ${b} because the rate is positive at ${terminalRate}.` }
        ],
        solution: `The minimum is ${reading(minimum)} at minute ${minimum.time}. ${rising} There is no return in [${a}, ${b}].`,
        mistakes: {
          [zeroRateChoice]: `The slope is zero at minute ${minimum.time} and the change there is ${reading(minimum)}. Look for a change of 0 L to find a return.`,
          [sampleChoice]: rising
        }
      };
    }
    if (!recovery) {
      const rising = `The change starts at 0 L at minute ${a} and rises to ${reading(end)} at minute ${b}. Positive flow keeps the change above 0 L after the start.`;
      return {
        choices: [
          { value: zeroRateChoice, label: `${least} It returns at minute ${b} because the change began at 0 L.` },
          { value: recoveryChoice, label: `${least} There is no later return because positive flow keeps adding water.` },
          { value: sampleChoice, label: `Least water at minute ${b}. It returns between the first and last readings because the change rises.` }
        ],
        solution: `${rising} The minimum is at the start, and there is no later return in [${a}, ${b}].`,
        mistakes: { [zeroRateChoice]: rising, [sampleChoice]: rising }
      };
    }

    const { before, after } = recovery;
    const bracket = `between minutes ${before.time} and ${after.time}`;
    const exactReturn = after.change === 0;
    const location = exactReturn ? `exactly at minute ${after.time}` : bracket;
    const reason = exactReturn ? 'because the accumulated change is 0 L at that reading' : 'because the accumulated change crosses zero there';
    const sampleMistake = exactReturn
      ? `${least} It returns before minute ${after.time}, between the last two readings, because the change rises.`
      : `Least water at minute ${a}, when the change is 0 L. It returns to the starting amount at minute ${after.time}, the first positive reading.`;
    const zeroRateCorrection = `At minute ${minimum.time}, the flow rate is zero and the accumulated change is ${reading(minimum)}. To recover the starting amount, look for the accumulated change to reach 0 L.`;
    const sampleCorrection = exactReturn
      ? `The earlier reading at minute ${before.time} is below 0 L. The reading at minute ${after.time} is exactly 0 L, so the return occurs at that sample time.`
      : `At minute ${after.time}, the change is already above 0 L. The previous reading is below 0 L. The continuous curve reaches zero between those readings.`;
    const conclusion = exactReturn
      ? `The reservoir returns to its starting amount ${location}, when the reading equals 0 L.`
      : `It crosses 0 L ${bracket}, when the reservoir recovers its starting amount.`;
    return {
      bracket,
      choices: [
        { value: zeroRateChoice, label: `${least} It returns to the starting amount at the same time because the flow rate is zero.` },
        { value: recoveryChoice, label: `${least} It returns ${location} ${reason}.` },
        { value: sampleChoice, label: sampleMistake }
      ],
      solution: `The rate changes from negative to positive at minute ${minimum.time}, giving a flat minimum of ${reading(minimum)}. ` +
        `The accumulated change rises from ${reading(before)} at minute ${before.time} to ${reading(after)} at minute ${after.time}. ${conclusion}`,
      mistakes: { [zeroRateChoice]: zeroRateCorrection, [sampleChoice]: sampleCorrection }
    };
  }

  function accumulationQuestion(flow, index, previousVersion) {
    const guided = index < 0;
    const cases = accumulationCases[flow];
    // Older positions used six cases, or three scalable curved cases before rate-specific practice.
    const scaled = previousVersion === 4;
    const transfers = scaled ? cases.transfers.slice(0, 3)
      : previousVersion === 5 ? cases.transfers.slice(0, 6) : cases.transfers;
    const [a, b] = guided ? cases.guided : transfers[index % transfers.length];
    const scale = scaled && !guided ? 1 + Math.floor(index / transfers.length) : 1;
    const model = calculateAccumulation({ a, b, flow });
    const reading = point => measured(scale * point.change, 'L');
    const points = [model.minimum];
    if (model.recovery) {
      const { before, after } = model.recovery;
      if (before.time !== model.minimum.time) points.push(before);
      points.push(after);
    } else {
      points.push(model.readings.at(-1));
    }
    const readings = points.map(point => `At minute ${point.time}, the change is ${reading(point)}.`);
    const { choices, ...explanations } = recoveryExplanations(model, reading);
    const offset = guided ? 0 : (index + 2) % choices.length;
    return {
      id: guided ? 'guided' : 'transfer-' + (index + 1), a, b, exact: recoveryChoice, ...explanations, readings,
      taskKey: JSON.stringify(['minimum-and-first-return', flow, scale, a, b]),
      formula: scale === 1 ? rates[flow].formula : `r(t) = ${scale}(t² − 1)`,
      choices: [...choices.slice(offset), ...choices.slice(0, offset)]
    };
  }

  function mountAccumulationChallenge(root, session, onComplete) {
    return calculus.mountChallenge(root, session, onComplete, {
      inputName: 'reservoir-recovery',
      inputLabel: 'Minimum and return to the starting amount',
      missing: 'Choose an explanation before checking.',
      choices: item => item.choices,
      prompt: item => {
        const note = item.readings.some(reading => reading.includes('≈')) ? ' ' + roundingNote : '';
        const rateAtEnd = item.terminalRate ? `At minute ${item.b}, the rate is ${item.terminalRate}. ` : '';
        return `The meter uses ${item.formula} L/min on [${item.a}, ${item.b}] minutes. The starting amount is measured at minute ${item.a}. ` +
          item.readings.join(' ') + ' ' + rateAtEnd +
          `When does the reservoir have the least water, and when does it return to its starting amount?${note}`;
      },
      guide: () => 'Use the sign of the rate to find the minimum. Then look for a later reading of 0 L or two adjacent readings on opposite sides of 0 L.',
      solution: item => item.solution,
      mistake: (item, answer) => item.mistakes[answer] ?? 'Compare the accumulated changes with 0 L.'
    });
  }

  function mountChallenge(root, session, onComplete) {
    const { flow, graphView } = session.experimentModel();
    if (graphView === 'accumulation') return mountAccumulationChallenge(root, session.accumulation[flow], onComplete);
    if (flow === 'curved') return mountCurvedChallenge(root, session.curved, onComplete);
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

  window.ReservoirAccumulator = Object.freeze({ lessonId, storageKey, calculate, calculateAccumulation, createSession, mountExperiment, mountChallenge });
})();
