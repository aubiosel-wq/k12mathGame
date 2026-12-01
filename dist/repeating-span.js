(() => {
  'use strict';

  const calculus = window.CalculusLesson;
  const lessonId = 'g12-series';
  const storageKey = 'mathlands-series-v1';
  const firstLength = 8;
  const ratio = 1 / 2;
  const limit = firstLength / (1 - ratio);
  const previewLimit = 12;

  function modelSettings(raw) {
    const count = raw?.count;
    return { count: Number.isInteger(count) && count >= 0 && count <= previewLimit ? count : 0 };
  }

  function calculate(raw) {
    const { count } = modelSettings(raw);
    let sum = 0;
    const spans = Array.from({ length: count }, (_, i) => {
      const length = firstLength * ratio ** i;
      const start = sum;
      sum += length;
      return { length, start, end: sum };
    });
    return { count, spans, sum, limit, gap: limit - sum };
  }

  function question(index) {
    if (index < 0) {
      const { spans, sum } = calculate({ count: 3 });
      return { id: 'guided', terms: spans.map(span => span.length), exact: sum };
    }
    const denominator = index % 2 === 0 ? 3 : 4;
    const numerator = denominator - 1;
    const scale = Math.floor(index / 2) + 1;
    const terms = [denominator ** 2 * scale, denominator * numerator * scale, numerator ** 2 * scale];
    return {
      id: 'transfer-' + (index + 1), terms, numerator, denominator,
      exact: terms[0] * denominator / (denominator - numerator)
    };
  }

  function createSession(options) {
    return calculus.createSession({ ...options, storageKey, modelSettings, question });
  }

  function graph({ spans, count, sum, gap, limit }) {
    const left = 49;
    const right = 345;
    const width = right - left;
    const deckX = meters => left + width * meters / limit;
    const x = n => left + width * n / previewLimit;
    const y = meters => 184 - 88 * meters / limit;
    const deck = spans.map(({ start, end }, index) => `<rect class="series-segment${index === count - 1 ? ' series-newest' : ''}"
      x="${deckX(start)}" y="23" width="${deckX(end) - deckX(start)}" height="18"/>`).join('');
    const sums = [0, ...spans.map(span => span.end)].map((total, n) =>
      `<circle class="series-sum-dot${n === count ? ' series-newest' : ''}" cx="${x(n)}" cy="${y(total)}" r="${n === count ? 4.5 : 3}"/>`).join('');
    const grid = [0, limit / 2, limit].map(meters =>
      `<line class="${meters === limit ? 'series-limit-line' : 'series-grid'}" x1="${left}" x2="${right}" y1="${y(meters)}" y2="${y(meters)}"/>
      <text x="42" y="${y(meters) + 4}" text-anchor="end">${meters}</text>`).join('');
    const ticks = [0, 4, 8, previewLimit].map(n => `<text x="${x(n)}" y="202" text-anchor="middle">${n}</text>`).join('');
    const label = `Bridge and partial sums chart. After ${count} terms the sum is ${sum} meters, the gap is ${gap} meters, and the limit is ${limit} meters.`;
    return `<svg class="calculus-graph" viewBox="0 0 361 224" role="img" aria-label="${label}">
      <text x="${left}" y="15">Bridge deck</text>
      <rect class="series-deck" x="${left}" y="22" width="${width}" height="20"/>
      ${deck}
      <text x="${left}" y="60">0 m</text><text x="${right}" y="60" text-anchor="end">${limit} m</text>
      <text x="${left}" y="82">Partial sum (m)</text>
      ${grid}${ticks}
      <path class="series-axis" d="M${left} ${y(limit)}V${y(0)}H${right}"/>
      ${sums}
      <text x="${right}" y="219" text-anchor="end">Terms added</text>
    </svg>`;
  }

  function mountExperiment(root, session) {
    const controller = new AbortController();
    root.innerHTML = `<div class="calculus-activity">
      <h2 data-calculus-heading tabindex="-1">Repeating Span experiment</h2>
      <p>Start the bridge with an 8 m span. Each new span is half as long as the last. Add spans and watch the total approach 16 m.</p>
      <div class="series-controls">
        <button type="button" class="btn" data-series-change="1">Add next span</button>
        <button type="button" class="btn-outline" data-series-change="-1">Remove last span</button>
      </div>
      <div class="calculus-readout" role="status" aria-label="Series results" aria-atomic="true"></div>
      <figure class="calculus-figure"><div data-series-graph></div>
        <figcaption>Each dot shows a partial sum. The dashed line marks the infinite sum.</figcaption>
      </figure>
    </div>`;
    const add = root.querySelector('[data-series-change="1"]');
    const remove = root.querySelector('[data-series-change="-1"]');
    const readout = root.querySelector('.calculus-readout');
    const picture = root.querySelector('[data-series-graph]');

    function draw() {
      const result = calculate(session.view().model);
      const { count, spans, sum, limit, gap } = result;
      add.setAttribute('aria-disabled', String(count === previewLimit));
      remove.setAttribute('aria-disabled', String(count === 0));
      const last = spans.at(-1);
      const detail = count === previewLimit ? `The preview shows ${previewLimit} terms. Every finite partial sum leaves a positive gap.`
        : last ? `Span ${count} contributes ${last.length} m. Each new span halves the remaining gap.` : 'The first span will contribute 8 m.';
      readout.innerHTML = `<dl>
        <div><dt>Partial sum Sₙ</dt><dd data-series-result="sum">${sum} m</dd></div>
        <div><dt>Infinite sum</dt><dd data-series-result="limit">${limit} m</dd></div>
        <div><dt>Remaining gap</dt><dd data-series-result="gap">${gap} m</dd></div>
        <div><dt>Terms added</dt><dd data-series-result="count">${count}</dd></div>
      </dl><p class="series-explanation">${detail}</p>`;
      picture.innerHTML = graph(result);
    }

    root.addEventListener('click', async event => {
      const button = event.target.closest('[data-series-change]');
      if (!button || button.getAttribute('aria-disabled') === 'true') return;
      const change = Number(button.dataset.seriesChange);
      await session.update(() => {
        const count = session.view().model.count + change;
        if (count >= 0 && count <= previewLimit) session.setModel({ count });
      });
      if (root.isConnected) draw();
    }, { signal: controller.signal });
    draw();
    return { destroy: () => controller.abort() };
  }

  function solution(item) {
    if (item.id === 'guided') return `The first three lengths add to ${item.terms.join(' + ')} = ${item.exact} m. The remaining gap is ${limit - item.exact} m.`;
    const ratio = `${item.numerator}/${item.denominator}`;
    return `The first term is ${item.terms[0]} m and the ratio is ${ratio}. The infinite sum is ${item.terms[0]} ÷ (1 − ${ratio}) = ${item.exact} m.`;
  }

  function mistake(item, answer) {
    if (item.id === 'guided') {
      return answer === limit ? '16 m is the infinite sum. This partial sum includes the first three lengths.' : 'Add the three listed span lengths.';
    }
    if (answer === item.terms.reduce((sum, term) => sum + term, 0)) {
      return 'That is the partial sum of the first three moves. Use a ÷ (1 − r) to include every move.';
    }
    return 'Use the first move for a and the ratio between consecutive moves for r. Then calculate a ÷ (1 − r).';
  }

  function mountChallenge(root, session, onComplete) {
    return calculus.mountChallenge(root, session, onComplete, {
      inputName: 'series-sum',
      inputLabel: 'Sum (meters)',
      missing: 'Enter the sum in meters before checking.',
      prompt: item => {
        const [first, second, third] = item.terms;
        if (item.id === 'guided') return `The first three spans measure ${first} m, ${second} m, and ${third} m. What is their partial sum in meters?`;
        return `A survey rover moves ${first} m, then ${second} m, then ${third} m. Each move is ${item.numerator}/${item.denominator} as long as the previous one. If this pattern continues indefinitely, what is the total distance in meters?`;
      },
      guide: () => 'A partial sum adds the terms placed so far. The graph shows a dot for each partial sum.',
      solution,
      mistake
    });
  }

  window.RepeatingSpan = Object.freeze({ lessonId, storageKey, previewLimit, calculate, createSession, mountExperiment, mountChallenge });
})();
