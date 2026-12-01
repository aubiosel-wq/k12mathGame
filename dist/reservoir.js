(() => {
  'use strict';

  const lessonId = 'g12-integral';
  const storageKey = 'mathlands-reservoir-v1';
  const endpointLimit = 4;
  const partitionLimit = 64;
  const samplePositions = { left: 0, midpoint: 0.5, right: 1 };
  const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const format = value => String(Number(value.toFixed(6)));
  const rate = (t, constant) => 2 * t + constant;
  const formula = constant => 'r(t) = 2t' + (constant ? ' − ' + Math.abs(constant) : '');
  // Serialize progress writes across open tabs where the browser provides Web Locks.
  const writeProgress = update => window.navigator?.locks ? window.navigator.locks.request(storageKey, update) : update();

  function modelSettings(raw) {
    const { b, n, method, flow } = raw ?? {};
    return {
      b: Number.isFinite(b) && b >= 0 && b <= endpointLimit ? Math.round(b * 4) / 4 : 3,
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
    const { b, n, method, flow } = settings;
    const constant = flow === 'signed' ? -3 : 0;
    const width = b / n;
    const rectangles = b === 0 ? [] : Array.from({ length: n }, (_, i) => {
      const left = i * width;
      const right = i === n - 1 ? b : (i + 1) * width;
      const sample = left + samplePositions[method] * width;
      const height = rate(sample, constant);
      return { left, right, sample, height, area: height * width };
    });
    const estimate = rectangles.reduce((sum, rectangle) => sum + rectangle.area, 0);
    const totals = volumes(0, b, constant);
    return {
      ...settings, ...totals, width, rectangles, estimate, error: Math.abs(estimate - totals.exact),
      formula: formula(constant), startRate: rate(0, constant), endRate: rate(endpointLimit, constant)
    };
  }

  function question(index) {
    if (index < 0) return { id: 'guided', a: 0, b: 2, constant: -3, ...volumes(0, 2, -3) };
    // Each new interval has a unique length. Alternate whether inflow or outflow wins.
    const a = index % 2;
    const b = a + index + 3;
    const constant = -(a + b) + (a ? 1 : -1);
    return { id: 'transfer-' + (index + 1), a, b, constant, ...volumes(a, b, constant) };
  }

  function attempt(raw) {
    const firstAnswer = Number.isFinite(raw?.firstAnswer) ? raw.firstAnswer : null;
    const lastAnswer = firstAnswer !== null && Number.isFinite(raw?.lastAnswer) ? raw.lastAnswer : firstAnswer;
    return { firstAnswer, lastAnswer, hintUsed: raw?.hintUsed === true };
  }

  function restore(raw) {
    const saved = raw?.version === 1 ? raw : {};
    const guided = attempt(saved.guided);
    const transfers = guided.lastAnswer === question(-1).exact && Array.isArray(saved.transfers)
      ? saved.transfers.map(attempt) : [];
    return { version: 1, model: modelSettings(saved.model), guided, transfers };
  }

  function createSession({ storage, onStorageError } = {}) {
    if (storage === undefined) {
      try { storage = window.localStorage; } catch { storage = null; }
    }
    let lastRead;
    let state = restore();
    let sessionOnly = false;

    function sync() {
      if (!storage || sessionOnly) return;
      try {
        const serialized = storage.getItem(storageKey);
        if (serialized !== lastRead) {
          lastRead = serialized;
          state = restore(JSON.parse(serialized));
        }
      } catch { /* Keep the current session usable. */ }
    }

    function save() {
      if (sessionOnly) return;
      try {
        if (storage) {
          const serialized = JSON.stringify(state);
          storage.setItem(storageKey, serialized);
          lastRead = serialized;
          return;
        }
      } catch { /* Continue with in-memory progress. */ }
      sessionOnly = true;
      onStorageError?.();
    }

    function view() {
      sync();
      const index = state.transfers.length - 1;
      const item = question(index);
      const current = index < 0 ? state.guided : state.transfers[index];
      let completed = false;
      let independent = false;
      state.transfers.forEach((record, i) => {
        const exact = question(i).exact;
        if (record.lastAnswer === exact) {
          completed = true;
          if (!record.hintUsed && record.firstAnswer === exact) independent = true;
        }
      });
      return {
        model: state.model, index, item, attempt: current, solved: current.lastAnswer === item.exact,
        completed, evidence: independent ? 'independently-demonstrated' : completed ? 'practiced' : null
      };
    }

    function setModel(change) {
      sync();
      state.model = modelSettings({ ...state.model, ...change });
      save();
    }

    function submit(id, rawValue) {
      const current = view();
      if (id !== current.item.id || current.solved) return 'stale';
      const text = String(rawValue ?? '').trim();
      const value = Number(text);
      if (!text || !Number.isFinite(value)) return 'invalid';
      current.attempt.firstAnswer ??= value;
      current.attempt.lastAnswer = value;
      save();
      return 'saved';
    }

    function reveal(id) {
      const current = view();
      if (id !== current.item.id || current.solved || current.attempt.hintUsed) return;
      current.attempt.hintUsed = true;
      save();
    }

    function next(id) {
      const current = view();
      if (id !== current.item.id) return;
      const canContinue = current.index < 0 ? current.solved : current.attempt.hintUsed || current.attempt.firstAnswer !== null;
      if (canContinue) {
        state.transfers.push(attempt());
        save();
      }
    }

    return { view, setModel, submit, reveal, next };
  }

  function graph(result) {
    const x = t => 49 + 293 * t / endpointLimit;
    const y = height => 24 + (8 - height) * 146 / 11;
    const zero = y(0);
    const grid = [-3, 0, 3, 6, 8].map(value =>
      `<line x1="49" x2="342" y1="${y(value)}" y2="${y(value)}" class="${value === 0 ? 'rv-axis' : 'rv-gridline'}"/><text x="40" y="${y(value) + 4}" text-anchor="end">${value}</text>`).join('');
    const ticks = [0, 1, 2, 3, 4].map(value => `<text x="${x(value)}" y="187" text-anchor="middle">${value}</text>`).join('');
    const rectangles = result.rectangles.map(rectangle => {
      const top = y(rectangle.height);
      return `<rect class="rv-rectangle ${rectangle.height < 0 ? 'rv-out' : 'rv-in'}" x="${x(rectangle.left)}" y="${Math.min(top, zero)}" width="${x(rectangle.right) - x(rectangle.left)}" height="${Math.abs(top - zero)}"/>`;
    }).join('');
    const endpoint = x(result.b);
    const label = `${result.formula} in liters per minute. Interval zero to ${result.b} minutes with ${result.n} ${result.method} partitions. Negative rectangle areas fall below zero.`;
    return `<svg class="rv-graph" viewBox="0 0 362 211" role="img" aria-label="${escape(label)}">
      ${grid}${ticks}<text x="50" y="14">r(t) in L/min</text><text x="342" y="205" text-anchor="end">t in min</text>
      ${rectangles}<line class="rv-axis" x1="49" x2="49" y1="24" y2="170"/>
      <line class="rv-rate" x1="49" x2="342" y1="${y(result.startRate)}" y2="${y(result.endRate)}"/>
      <line class="rv-endpoint" x1="${endpoint}" x2="${endpoint}" y1="24" y2="170"/>
    </svg>`;
  }

  function mountExperiment(root, session) {
    const controller = new AbortController();
    const initial = session.view().model;
    root.innerHTML = `<div class="rv-experiment">
      <h2 data-reservoir-heading tabindex="-1">Reservoir flow experiment</h2>
      <p>Compare the signed area of the rate curve with a sum of rectangles on [0, b].</p>
      <div class="rv-controls">
        <fieldset class="rv-options"><legend>Flow rate</legend><div class="rv-choices">
          <label><input data-rv-control="flow" type="radio" name="rv-flow" value="inflow">Inflow only (r(t) = 2t)</label>
          <label><input data-rv-control="flow" type="radio" name="rv-flow" value="signed">Signed flow (r(t) = 2t − 3)</label>
        </div></fieldset>
        <label><span class="rv-control-label">Endpoint b (minutes)<span aria-hidden="true" data-rv-value="b"></span></span>
          <input data-rv-control="b" type="range" min="0" max="${endpointLimit}" step="0.25" value="${initial.b}"></label>
        <label><span class="rv-control-label">Partition count N<span aria-hidden="true" data-rv-value="n"></span></span>
          <input data-rv-control="n" type="range" min="1" max="${partitionLimit}" step="1" value="${initial.n}"></label>
        <fieldset class="rv-options"><legend>Rectangle method</legend><div class="rv-choices">
          <label><input data-rv-control="method" type="radio" name="rv-method" value="left">Left</label>
          <label><input data-rv-control="method" type="radio" name="rv-method" value="midpoint">Midpoint</label>
          <label><input data-rv-control="method" type="radio" name="rv-method" value="right">Right</label>
        </div></fieldset>
      </div>
      <figure class="rv-figure"><div data-rv-graph></div>
        <figcaption><span>Above zero adds water. Below zero subtracts water.</span><span data-rv-interval></span></figcaption>
      </figure>
      <div class="rv-readout" role="status" aria-label="Volume results" aria-atomic="true"></div>
    </div>`;
    const fields = root.querySelectorAll('[data-rv-control]');
    const values = root.querySelectorAll('[data-rv-value]');
    const readout = root.querySelector('.rv-readout');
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
      interval.textContent = `Each rectangle has width ${format(result.width)} min. Exact net change is inflow minus outflow.`;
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
      await writeProgress(() => session.setModel({ [key]: value }));
      if (root.isConnected) draw();
    }, { signal: controller.signal });
    draw();
    return { destroy: () => controller.abort() };
  }

  function solution(item) {
    return `${format(item.inflow)} L enter and ${format(item.outflow)} L leave. Net change is ${format(item.inflow)} − ${format(item.outflow)} = ${format(item.exact)} L.`;
  }

  function feedback(item, answer, solved) {
    if (solved) return 'Correct. ' + solution(item);
    if (answer === null) return '';
    if (answer === item.inflow + item.outflow || (item.exact < 0 && answer === -item.exact)) {
      return 'Area below the zero-rate line is negative. Water leaving decreases the volume. Subtract outflow from inflow.';
    }
    return 'Use F(b) − F(a), where F′(t) = r(t). Keep the negative contribution from the intervals when water leaves.';
  }

  function mountChallenge(root, session, onComplete) {
    const controller = new AbortController();
    let displayedId;

    function draw(focus, message, draft) {
      const current = session.view();
      const { index, item, attempt: record, solved, completed, evidence } = current;
      displayedId = item.id;
      const guided = index < 0;
      const practice = !guided && (record.hintUsed || (record.firstAnswer !== null && record.firstAnswer !== item.exact));
      const canContinue = guided ? solved : practice || solved;
      const status = message ?? feedback(item, record.lastAnswer, solved);
      const result = status + (practice ? ' This item counts as practice.' : '');
      root.innerHTML = `<div class="rv-challenge">
        <h2 data-reservoir-heading tabindex="-1">${guided ? 'Guided practice' : 'Transfer problem ' + (index + 1)}</h2>
        <p>The flow meter reads ${formula(item.constant)} L/min. Find the exact net volume change from minute ${item.a} to minute ${item.b}.</p>
        ${guided ? `<p>Before the flow reverses, ${format(item.outflow)} L leave. After it reverses, ${format(item.inflow)} L enter.</p>` :
          '<p>A correct first try without the answer hint records independent evidence.</p>'}
        ${solved ? '' : `<form class="rv-answer" novalidate>
          <label>Net change (liters)<input name="net-change" type="number" step="1" inputmode="text" value="${escape(draft ?? record.lastAnswer ?? '')}" required></label>
          <button class="btn" type="submit">Check answer</button>
          ${record.hintUsed ? '' : '<button class="btn-outline" type="button" data-rv-action="hint">Show answer hint</button>'}
        </form>`}
        <div class="rv-feedback" role="status" aria-atomic="true" tabindex="-1" data-rv-status>${record.hintUsed && !solved
          ? `<p><strong>Solution.</strong> ${solution(item)}</p>` : ''}${result ? `<p>${escape(result.trim())}</p>` : ''}</div>
        ${evidence === 'independently-demonstrated' ? '<p class="rv-evidence" data-rv-evidence>Independently demonstrated</p>' : ''}
        ${canContinue ? `<button class="btn-outline" type="button" data-rv-action="next">${guided ? 'Start transfer' : 'Try a fresh problem'}</button>` : ''}
      </div>`;
      if (completed) onComplete?.();
      if (focus) root.querySelector(focus)?.focus();
    }

    root.addEventListener('submit', async event => {
      event.preventDefault();
      const id = displayedId;
      const value = event.target.elements.namedItem('net-change').value;
      const result = await writeProgress(() => session.submit(id, value));
      if (root.isConnected) draw('[data-rv-status]', result === 'invalid' ? 'Enter the net change in liters before checking.' : undefined);
    }, { signal: controller.signal });
    root.addEventListener('click', async event => {
      const action = event.target.closest('[data-rv-action]')?.dataset.rvAction;
      const id = displayedId;
      if (action === 'hint') {
        const draft = root.querySelector('input[name="net-change"]')?.value;
        await writeProgress(() => session.reveal(id));
        if (root.isConnected) draw('[data-rv-status]', undefined, draft);
      } else if (action === 'next') {
        await writeProgress(() => session.next(id));
        if (root.isConnected) draw('[data-reservoir-heading]');
      }
    }, { signal: controller.signal });
    draw();
    return { destroy: () => controller.abort() };
  }

  window.ReservoirAccumulator = Object.freeze({ lessonId, storageKey, calculate, createSession, mountExperiment, mountChallenge });
})();
