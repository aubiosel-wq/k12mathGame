(() => {
  'use strict';

  const calculus = window.CalculusLesson;
  const lessonId = 'g9-sequences';
  const storageKey = 'mathlands-beacons-v1';
  const firstStones = 5;
  const previewLimit = 5;

  function modelSettings(raw) {
    const count = raw?.count;
    return {
      count: Number.isInteger(count) && count >= 1 && count <= previewLimit ? count : 1,
      difference: raw?.difference === 2 ? 2 : 3,
      ratio: raw?.ratio === 3 ? 3 : 2
    };
  }

  function term(first, step, index, type) {
    const changes = index - 1;
    return type === 'geometric' ? first * step ** changes : first + changes * step;
  }

  function calculate(raw) {
    const settings = modelSettings(raw);
    const { count, difference, ratio } = settings;
    const beacons = Array.from({ length: count }, (_, i) => ({
      number: i + 1,
      arithmetic: term(firstStones, difference, i + 1, 'arithmetic'),
      geometric: term(firstStones, ratio, i + 1, 'geometric')
    }));
    return { ...settings, beacons };
  }

  function question(index) {
    if (index < 0) {
      return { id: 'guided', type: 'arithmetic', first: firstStones, step: 3, target: 8,
        exact: term(firstStones, 3, 8, 'arithmetic') };
    }
    const variant = Math.floor(index / 2);
    const type = index % 2 === 0 ? 'geometric' : 'arithmetic';
    const geometric = type === 'geometric';
    const first = (geometric ? 2 : 9) + variant;
    const step = geometric ? 3 : 4 + variant % 3;
    const target = geometric ? 6 : 7;
    const terms = [1, 2, 3].map(number => term(first, step, number, type));
    return { id: 'transfer-' + (index + 1), type, first, step, target, terms, exact: term(first, step, target, type) };
  }

  function createSession(options) {
    return calculus.createSession({ ...options, storageKey, modelSettings, question });
  }

  function graph(result) {
    const { beacons, count, difference, ratio } = result;
    const { arithmetic, geometric } = beacons.at(-1);
    const ceiling = Math.max(10, Math.ceil(Math.max(arithmetic, geometric) / 10) * 10);
    const x = number => 50 + (number - 1) * 72;
    const y = stones => 163 - stones * 130 / ceiling;
    const grid = [0, ceiling / 2, ceiling].map(stones =>
      `<line class="beacon-grid" x1="50" x2="338" y1="${y(stones)}" y2="${y(stones)}"/>
      <text x="42" y="${y(stones) + 4}" text-anchor="end">${stones}</text>`).join('');
    const ticks = Array.from({ length: previewLimit }, (_, i) =>
      `<text x="${x(i + 1)}" y="182" text-anchor="middle">${i + 1}</text>`).join('');
    const points = beacons.map(beacon => {
      const cx = x(beacon.number);
      return `<circle class="beacon-arithmetic" cx="${cx}" cy="${y(beacon.arithmetic)}" r="6"/>
        <path class="beacon-geometric" d="M${cx} ${y(beacon.geometric) - 4}l 4 4 -4 4 -4 -4 Z"/>`;
    }).join('');
    const label = `Stone counts by beacon. Arithmetic adds ${difference} stones each time. Geometric multiplies by ${ratio}. At beacon ${count}, arithmetic has ${arithmetic} stones and geometric has ${geometric} stones.`;
    return `<svg class="calculus-graph" viewBox="0 0 360 206" role="img" aria-label="${label}">
      <text x="50" y="16">Stones</text>
      ${grid}${ticks}<path class="beacon-axis" d="M50 33V163H338"/>
      ${points}<text x="338" y="200" text-anchor="end">Beacon number</text>
    </svg>`;
  }

  function mountExperiment(root, session) {
    const controller = new AbortController();
    root.innerHTML = `<div class="calculus-activity">
      <h2 data-calculus-heading tabindex="-1">Beacon trails experiment</h2>
      <p>Both trails start with 5 stones. Choose a rule for each trail, then build the next beacon and compare.</p>
      <div class="calculus-controls beacon-rules">
        <fieldset class="calculus-options"><legend>Arithmetic rule</legend><div class="calculus-choices">
          <label><input type="radio" name="beacon-difference" data-beacon-rule="difference" value="2">Add 2</label>
          <label><input type="radio" name="beacon-difference" data-beacon-rule="difference" value="3">Add 3</label>
        </div></fieldset>
        <fieldset class="calculus-options"><legend>Geometric rule</legend><div class="calculus-choices">
          <label><input type="radio" name="beacon-ratio" data-beacon-rule="ratio" value="2">Double</label>
          <label><input type="radio" name="beacon-ratio" data-beacon-rule="ratio" value="3">Triple</label>
        </div></fieldset>
      </div>
      <div class="beacon-controls">
        <button class="btn" type="button" data-beacon-step="1">Build next beacon</button>
        <button class="btn-outline" type="button" data-beacon-step="-1">Remove last beacon</button>
      </div>
      <div class="calculus-readout" role="status" aria-label="Beacon results" aria-atomic="true"></div>
      <figure class="calculus-figure beacon-figure"><div data-beacon-graph></div>
        <figcaption><span><b aria-hidden="true">○</b> Arithmetic</span><span><b aria-hidden="true">◆</b> Geometric</span></figcaption>
      </figure>
      <table class="beacon-table"><caption class="visually-hidden">Stones at each beacon</caption>
        <thead><tr><th scope="col">Beacon</th><th scope="col">Arithmetic</th><th scope="col">Geometric</th></tr></thead>
        <tbody></tbody>
      </table>
    </div>`;
    const add = root.querySelector('[data-beacon-step="1"]');
    const remove = root.querySelector('[data-beacon-step="-1"]');
    const rules = root.querySelectorAll('[data-beacon-rule]');
    const readout = root.querySelector('.calculus-readout');
    const picture = root.querySelector('[data-beacon-graph]');
    const table = root.querySelector('tbody');

    function draw() {
      const result = calculate(session.view().model);
      const { count, beacons, difference, ratio } = result;
      const { arithmetic, geometric } = beacons.at(-1);
      for (const field of rules) field.checked = Number(field.value) === result[field.dataset.beaconRule];
      add.setAttribute('aria-disabled', String(count === previewLimit));
      remove.setAttribute('aria-disabled', String(count === 1));
      readout.innerHTML = `<dl>
        <div><dt>Arithmetic at beacon ${count}</dt><dd data-beacon-result="arithmetic">${arithmetic} stones</dd></div>
        <div><dt>Geometric at beacon ${count}</dt><dd data-beacon-result="geometric">${geometric} stones</dd></div>
      </dl><p class="beacon-explanation">Each step adds ${difference} on the arithmetic trail and multiplies by ${ratio} on the geometric trail.${count === previewLimit ? ' Use the rule to predict a later beacon in the challenge.' : ''}</p>`;
      picture.innerHTML = graph(result);
      table.innerHTML = beacons.map(({ number, arithmetic, geometric }) =>
        `<tr><th scope="row">${number}</th><td>${arithmetic}</td><td>${geometric}</td></tr>`).join('');
    }

    root.addEventListener('change', async event => {
      const field = event.target;
      if (!field.dataset.beaconRule) return;
      await session.update(() => session.setModel({ [field.dataset.beaconRule]: Number(field.value) }));
      if (root.isConnected) draw();
    }, { signal: controller.signal });
    root.addEventListener('click', async event => {
      const button = event.target.closest('[data-beacon-step]');
      if (!button || button.getAttribute('aria-disabled') === 'true') return;
      const change = Number(button.dataset.beaconStep);
      await session.update(() => {
        const count = session.view().model.count + change;
        if (count >= 1 && count <= previewLimit) session.setModel({ count });
      });
      if (root.isConnected) draw();
    }, { signal: controller.signal });
    draw();
    return { destroy: () => controller.abort() };
  }

  function solution(item) {
    const { first, step, target, exact, type } = item;
    const changes = target - 1;
    if (type === 'geometric') return `The ratio is ${step}, so use ${changes} multiplications. ${first} × ${step}^${changes} = ${exact}.`;
    return `The common difference is ${step}, so use ${changes} additions. ${first} + ${changes} × ${step} = ${exact}.`;
  }

  function mistake(item, answer) {
    const { first, step, target, type } = item;
    if (answer === term(first, step, target + 1, type)) {
      return `Term 1 already has ${first}. There are ${target - 1} changes between term 1 and term ${target}.`;
    }
    if (type === 'geometric' && answer === term(first, item.terms[1] - first, target, 'arithmetic')) {
      return 'That extends the first difference. The differences change here, so compare the ratios between adjacent terms.';
    }
    if (type === 'arithmetic' && answer === term(first, step, target, 'geometric')) {
      return 'That repeats a multiplier. The adjacent terms have a constant difference, so repeat the addition.';
    }
    return 'Check the adjacent differences and ratios. Use the common difference or ratio for every change after term 1.';
  }

  function mountChallenge(root, session, onComplete) {
    return calculus.mountChallenge(root, session, onComplete, {
      inputName: 'target-term',
      inputLabel: 'Term value',
      missing: 'Enter the value of the requested term before checking.',
      prompt: item => {
        if (item.id === 'guided') return `Beacon 1 has ${item.first} stones. Each later beacon uses ${item.step} more stones than the previous beacon. How many stones will beacon ${item.target} use?`;
        const [first, second, third] = item.terms;
        return `A trail crew prints tags in batches. The first three batches contain ${first}, ${second}, and ${third} tags. The crew follows one rule throughout, adding a fixed number or multiplying by a fixed factor. How many tags will batch ${item.target} contain?`;
      },
      guide: item => `Count the changes from beacon 1 to beacon ${item.target}. The rule adds the same number at every change.`,
      solution,
      mistake
    });
  }

  window.BeaconSequences = Object.freeze({ lessonId, storageKey, calculate, createSession, mountExperiment, mountChallenge });
})();
