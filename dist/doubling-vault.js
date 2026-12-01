(() => {
  'use strict';

  const calculus = window.CalculusLesson;
  const lessonId = 'g9-exponential';
  const storageKey = 'mathlands-vault-v1';
  const startingBalance = 3;
  const lastDay = 5;
  const additionRule = { addition: 3 };
  const doublingRule = { numerator: 2, denominator: 1 };
  const transferCases = [
    { type: 'decay', initial: 625, periods: 3, rule: { numerator: 4, denominator: 5 } },
    { type: 'growth', initial: 64, periods: 3, rule: { numerator: 5, denominator: 4 } },
    { type: 'fixed', initial: 23, periods: 5, rule: { addition: 8 } }
  ];

  function modelSettings(raw) {
    const day = raw?.day;
    return {
      day: Number.isInteger(day) && day >= 0 && day <= lastDay ? day : 0,
      loss: raw?.loss === 25 ? 25 : 50
    };
  }

  function balance(initial, periods, { addition, numerator, denominator }) {
    if (addition !== undefined) return initial + periods * addition;
    return initial * numerator ** periods / denominator ** periods;
  }

  function calculate(raw) {
    const settings = modelSettings(raw);
    const retained = 100 - settings.loss;
    const decayRule = { numerator: retained, denominator: 100 };
    const timeline = Array.from({ length: settings.day + 1 }, (_, day) => ({
      day,
      fixed: balance(startingBalance, day, additionRule),
      growth: balance(startingBalance, day, doublingRule),
      decay: balance(startingBalance, day, decayRule)
    }));
    return { ...settings, retained, timeline };
  }

  function question(index) {
    if (index < 0) {
      const periods = lastDay + 1;
      return { id: 'guided', type: 'growth', initial: startingBalance, periods, rule: doublingRule,
        exact: balance(startingBalance, periods, doublingRule) };
    }
    const example = transferCases[index % transferCases.length];
    const initial = example.initial * (Math.floor(index / transferCases.length) + 1);
    const exact = balance(initial, example.periods, example.rule);
    return { ...example, id: 'transfer-' + (index + 1), initial, exact };
  }

  function createSession(options) {
    return calculus.createSession({ ...options, storageKey, modelSettings, question });
  }

  function graph({ timeline, day, retained }) {
    const latest = timeline.at(-1);
    const ceiling = Math.max(6, Math.ceil(latest.growth / 6) * 6);
    const x = day => 48 + day * 58;
    const y = credits => 164 - credits * 130 / ceiling;
    const grid = [0, ceiling / 2, ceiling].map(credits =>
      `<line class="vault-grid" x1="48" x2="338" y1="${y(credits)}" y2="${y(credits)}"/>
      <text x="41" y="${y(credits) + 4}" text-anchor="end">${credits}</text>`).join('');
    const ticks = Array.from({ length: lastDay + 1 }, (_, day) =>
      `<text x="${x(day)}" y="182" text-anchor="middle">${day}</text>`).join('');
    const points = timeline.map(row => {
      const cx = x(row.day);
      return `<circle class="vault-fixed" cx="${cx}" cy="${y(row.fixed)}" r="6"/>
        <path class="vault-growth" d="M${cx} ${y(row.growth) - 5}l 5 5 -5 5 -5 -5 Z"/>
        <rect class="vault-decay" x="${cx - 3}" y="${y(row.decay) - 3}" width="6" height="6"/>`;
    }).join('');
    const label = `Vault balances by day. On day ${day}, fixed addition has ${latest.fixed} credits, growth has ${latest.growth}, and decay has ${latest.decay}. The decay vault keeps ${retained} percent each day.`;
    return `<svg class="calculus-graph" viewBox="0 0 360 205" role="img" aria-label="${label}">
      <text x="48" y="16">Balance (credits)</text>
      ${grid}${ticks}<path class="vault-axis" d="M48 34V164H338"/>
      ${points}<text x="338" y="199" text-anchor="end">Day</text>
    </svg>`;
  }

  function mountExperiment(root, session) {
    const controller = new AbortController();
    root.innerHTML = `<div class="calculus-activity">
      <h2 data-calculus-heading tabindex="-1">Vault balance experiment</h2>
      <p>All three vaults start with 3 credits on day 0. One adds 3 each day, one doubles, and one loses a percentage of its balance.</p>
      <div class="calculus-controls vault-controls">
        <label><span class="calculus-control-label">Days elapsed<span class="calculus-control-value" data-vault-day-value aria-hidden="true"></span></span>
          <input type="range" min="0" max="${lastDay}" step="1" data-vault-day></label>
        <fieldset class="calculus-options"><legend>Daily loss</legend><div class="calculus-choices">
          <label><input type="radio" name="vault-loss" value="25">25% loss</label>
          <label><input type="radio" name="vault-loss" value="50">50% loss</label>
        </div></fieldset>
      </div>
      <div class="calculus-readout vault-readout" role="status" aria-label="Vault balances in credits" aria-atomic="true"></div>
      <figure class="calculus-figure vault-figure"><div data-vault-graph></div>
        <figcaption><span><b aria-hidden="true">○</b> Add 3</span><span><b aria-hidden="true">◆</b> Double</span><span><b aria-hidden="true">■</b> Decay</span></figcaption>
      </figure>
      <table class="vault-table"><caption class="visually-hidden">Vault balance history in credits</caption>
        <thead><tr><th scope="col">Day</th><th scope="col">Add 3</th><th scope="col">Double</th><th scope="col">Decay</th></tr></thead>
        <tbody></tbody>
      </table>
    </div>`;
    const slider = root.querySelector('[data-vault-day]');
    const dayValue = root.querySelector('[data-vault-day-value]');
    const losses = root.querySelectorAll('input[name="vault-loss"]');
    const readout = root.querySelector('.calculus-readout');
    const picture = root.querySelector('[data-vault-graph]');
    const table = root.querySelector('tbody');

    function draw() {
      const result = calculate(session.view().model);
      const { day, loss, retained, timeline } = result;
      const { fixed, growth, decay } = timeline.at(-1);
      slider.value = day;
      slider.setAttribute('aria-valuetext', 'Day ' + day);
      dayValue.textContent = day;
      for (const field of losses) field.checked = Number(field.value) === loss;
      readout.innerHTML = `<dl>
        <div><dt>Fixed addition</dt><dd data-vault-result="fixed">${fixed}</dd></div>
        <div><dt>Growth</dt><dd data-vault-result="growth">${growth}</dd></div>
        <div><dt>Decay</dt><dd data-vault-result="decay">${decay}</dd></div>
      </dl><p class="vault-explanation">Balances in credits on day ${day}. A ${loss}% loss leaves ${retained}% of the current balance each day.</p>`;
      picture.innerHTML = graph(result);
      table.innerHTML = timeline.map(row =>
        `<tr><th scope="row">${row.day}</th><td>${row.fixed}</td><td>${row.growth}</td><td>${row.decay}</td></tr>`).join('');
    }

    root.addEventListener('input', async event => {
      const field = event.target;
      const change = field === slider ? { day: field.valueAsNumber } : { loss: Number(field.value) };
      await session.update(() => session.setModel(change));
      if (root.isConnected) draw();
    }, { signal: controller.signal });
    draw();
    return { destroy: () => controller.abort() };
  }

  function solution(item) {
    const { initial, periods, rule, exact } = item;
    if (item.type === 'fixed') {
      return `Each deposit adds ${rule.addition} credits. The balance is ${initial} + ${periods} × ${rule.addition} = ${exact} credits.`;
    }
    const factor = rule.numerator / rule.denominator;
    return `Multiply the balance by ${factor} once per period. After ${periods} periods, ${initial} × ${factor}^${periods} = ${exact} credits.`;
  }

  function mistake(item, answer) {
    const { initial, periods, rule, type } = item;
    if (answer === balance(initial, periods - 1, rule)) {
      return `That balance is one step early. Apply the rule ${periods} times after the starting balance.`;
    }
    if (type !== 'fixed') {
      const firstChange = initial * (rule.numerator - rule.denominator) / rule.denominator;
      if (answer === initial + periods * firstChange) {
        return 'That repeats the change from the first period. The amount changes with the current balance, so multiply by the same factor each period.';
      }
    }
    return 'Start with the given balance and apply the stated rule once for every period that passes.';
  }

  function mountChallenge(root, session, onComplete) {
    return calculus.mountChallenge(root, session, onComplete, {
      inputName: 'future-balance',
      inputLabel: 'Balance (credits)',
      missing: 'Enter the future balance in credits before checking.',
      prompt: item => {
        const { initial, periods, rule, type } = item;
        if (item.id === 'guided') return `The growth vault starts with ${initial} credits on day 0 and doubles at the end of each day. What is the balance at the end of day ${periods}?`;
        if (type === 'fixed') return `A club account starts with ${initial} credits. It receives a fixed deposit of ${rule.addition} credits each week. What is the balance after ${periods} weeks?`;
        const percent = Math.abs(rule.numerator - rule.denominator) * 100 / rule.denominator;
        if (type === 'decay') return `A workshop fund starts with ${initial} credits. The crew spends ${percent}% of the current balance each week. What is the balance after ${periods} weeks?`;
        return `A trail reward pool starts with ${initial} credits. Each week it gains ${percent}% of its current balance. What is the balance after ${periods} weeks?`;
      },
      guide: item => `Day 0 is the starting balance. Count one doubling for each of the ${item.periods} completed days.`,
      solution,
      mistake
    });
  }

  window.DoublingVault = Object.freeze({ lessonId, storageKey, calculate, createSession, mountExperiment, mountChallenge });
})();
