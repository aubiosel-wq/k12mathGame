(() => {
  'use strict';

  const calculus = window.CalculusLesson;
  const lessonId = 'g12-derivative';
  const storageKey = 'mathlands-summit-v1';
  const intervals = [0, 0.01, 0.05, 0.1, 0.25, 0.5, 1];
  const fixedTime = 3;
  const position = t => t * t;
  const format = value => String(Number(value.toFixed(4)));

  function modelSettings(raw) {
    return {
      interval: intervals.includes(raw?.interval) ? raw.interval : 1,
      side: raw?.side === 'earlier' ? 'earlier' : 'later'
    };
  }

  function calculate(raw) {
    const settings = modelSettings(raw);
    const { interval, side } = settings;
    const h = interval > 0 && side === 'earlier' ? -interval : interval;
    const movingTime = fixedTime + h;
    const tangent = 2 * fixedTime;
    // Factoring (3 + h)² − 3² keeps the quotient accurate for short intervals.
    const secant = h === 0 ? null : tangent + h;
    return {
      ...settings, h, fixedTime, movingTime, fixedPosition: position(fixedTime), movingPosition: position(movingTime),
      change: (tangent + h) * h, tangent, secant, difference: h === 0 ? null : Math.abs(h)
    };
  }

  function question(index) {
    const guided = index < 0;
    const time = guided ? 3 : index + 2;
    const quadratic = guided ? 3 : 2 + index % 2;
    const linear = guided ? 0 : 1 + index % 3;
    return {
      id: guided ? 'guided' : 'transfer-' + (index + 1),
      context: guided ? 'A summit cart’s position' : 'A service lift’s height',
      time, quadratic, linear, exact: 2 * quadratic * time + linear
    };
  }

  function createSession(options) {
    return calculus.createSession({ ...options, storageKey, modelSettings, question });
  }

  function graph(result) {
    const { fixedTime, fixedPosition, movingTime, movingPosition, tangent, secant } = result;
    const start = 1.75;
    const end = 4.25;
    const x = t => 47 + (t - start) * 122;
    const y = s => 178 - s * 7.6;
    const point = (t, s) => x(t) + ' ' + y(s);
    const curve = Array.from({ length: 51 }, (_, i) => {
      const t = start + i / 20;
      return point(t, position(t));
    }).join(' ');
    const line = slope => [start, end].map(t => point(t, fixedPosition + slope * (t - fixedTime))).join(' ');
    const grid = [0, 5, 10, 15, 20].map(s => `<line class="${s === 0 ? 'summit-axis' : 'summit-grid'}" x1="${x(start)}" x2="${x(end)}" y1="${y(s)}" y2="${y(s)}"/>
      <text x="40" y="${y(s) + 4}" text-anchor="end">${s}</text>`).join('');
    const ticks = [2, 3, 4].map(t => `<text x="${x(t)}" y="196" text-anchor="middle">${t}</text>`).join('');
    const fixed = `P at (${fixedTime} s, ${fixedPosition} m)`;
    const label = secant === null ? `Position versus time. P and Q coincide at (${fixedTime} s, ${fixedPosition} m). Only the tangent is drawn.`
      : `Position versus time. ${fixed} and Q at (${format(movingTime)} s, ${format(movingPosition)} m). Secant slope ${format(secant)} and tangent slope ${tangent} m/s.`;
    return `<svg class="calculus-graph" viewBox="0 0 367 221" role="img" aria-label="${label}">
      ${grid}${ticks}<text x="47" y="16">Position s (m)</text><text x="352" y="215" text-anchor="end">Time t (s)</text>
      <line class="summit-axis" x1="${x(start)}" x2="${x(start)}" y1="${y(20)}" y2="${y(0)}"/>
      <polyline class="summit-curve" points="${curve}"/>
      <polyline class="summit-tangent" points="${line(tangent)}"/>
      ${secant === null ? '' : `<polyline class="summit-secant" points="${line(secant)}"/>`}
      <circle class="summit-fixed" cx="${x(fixedTime)}" cy="${y(fixedPosition)}" r="4"/>
      ${secant === null ? '' : `<circle class="summit-moving" cx="${x(movingTime)}" cy="${y(movingPosition)}" r="5.5"/>`}
    </svg>`;
  }

  function mountExperiment(root, session) {
    const controller = new AbortController();
    root.innerHTML = `<div class="calculus-activity">
      <h2 data-calculus-heading tabindex="-1">Summit speed experiment</h2>
      <p>A cart travels s(t) = t² meters. Keep point P at (3 s, 9 m) and shorten the time from P to the moving point Q.</p>
      <div class="calculus-controls">
        <label><span class="calculus-control-label">Time gap (seconds)<span class="calculus-control-value" data-summit-gap-value aria-hidden="true"></span></span>
          <input data-summit-gap type="range" min="0" max="${intervals.length - 1}" step="1"></label>
        <fieldset class="calculus-options"><legend>Approach from</legend><div class="calculus-choices">
          <label><input type="radio" name="summit-side" value="earlier">Earlier times</label>
          <label><input type="radio" name="summit-side" value="later">Later times</label>
        </div></fieldset>
      </div>
      <div class="calculus-readout" role="status" aria-label="Slope results" aria-atomic="true"></div>
      <figure class="calculus-figure"><div data-summit-graph></div>
        <figcaption class="summit-key">
          <span>Cart path</span><span>Tangent at P</span><span>Secant through P and Q</span>
        </figcaption>
      </figure>
    </div>`;
    const slider = root.querySelector('[data-summit-gap]');
    const gap = root.querySelector('[data-summit-gap-value]');
    const sides = root.querySelectorAll('input[name="summit-side"]');
    const picture = root.querySelector('[data-summit-graph]');
    const readout = root.querySelector('.calculus-readout');

    function draw() {
      const result = calculate(session.view().model);
      const { interval, side, movingTime, movingPosition, h, change, secant, tangent, difference } = result;
      slider.value = intervals.indexOf(interval);
      slider.setAttribute('aria-valuetext', interval === 1 ? '1 second' : interval + ' seconds');
      gap.textContent = interval + ' s';
      for (const field of sides) field.checked = field.value === side;
      picture.innerHTML = graph(result);
      const unit = value => value === null ? 'Undefined' : format(value) + ' m/s';
      readout.innerHTML = `<dl>
        <div><dt>Secant slope</dt><dd data-summit-result="secant">${unit(secant)}</dd></div>
        <div><dt>Tangent slope</dt><dd data-summit-result="tangent">${unit(tangent)}</dd></div>
      </dl><p class="summit-equation">${secant === null
        ? 'P and Q coincide. The secant quotient is 0 ÷ 0, so it is undefined. The tangent slope is the limit as h approaches zero.'
        : `Q is at (${format(movingTime)} s, ${format(movingPosition)} m). Secant slope = change in position ÷ change in time = ${format(change)} m ÷ (${format(h)} s).
          The slopes differ by <strong data-summit-result="difference">${unit(difference)}</strong>.`}</p>`;
    }

    root.addEventListener('input', async event => {
      const field = event.target;
      const change = field === slider ? { interval: intervals[field.valueAsNumber] } : { side: field.value };
      await session.update(() => session.setModel(change));
      if (root.isConnected) draw();
    }, { signal: controller.signal });
    draw();
    return { destroy: () => controller.abort() };
  }

  function solution(item) {
    return `For h ≠ 0, the secant slope is (${item.exact} + ${item.quadratic}h) m/s. As h approaches zero, the tangent slope is ${item.exact} m/s.`;
  }

  function mistake(item, answer) {
    const positionAtTime = item.quadratic * item.time ** 2 + item.linear * item.time;
    if (answer === positionAtTime) return 'That is the position in meters. Use the slope of the tangent to find the speed in meters per second.';
    if (Math.abs(answer - item.exact) === item.quadratic) {
      return 'That is a secant slope over a one-second interval. Find the slope as the time gap approaches zero.';
    }
    return 'Take the derivative of the position rule and evaluate it at the given time.';
  }

  function mountChallenge(root, session, onComplete) {
    return calculus.mountChallenge(root, session, onComplete, {
      inputName: 'instantaneous-speed',
      inputLabel: 'Instantaneous speed (m/s)',
      missing: 'Enter the instantaneous speed in meters per second before checking.',
      prompt: item => `${item.context} is s(t) = ${item.quadratic}t²${item.linear ? ' + ' + (item.linear === 1 ? '' : item.linear) + 't' : ''} meters. What is its instantaneous speed at t = ${item.time} seconds?`,
      guide: item => `Write the secant slope between t = ${item.time} and t = ${item.time} + h, then let h approach zero. You can also use the power rule.`,
      solution,
      mistake
    });
  }

  window.SummitSpeed = Object.freeze({ lessonId, storageKey, calculate, createSession, mountExperiment, mountChallenge });
})();
