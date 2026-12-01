(() => {
  'use strict';

  const calculus = window.CalculusLesson;
  const lessonId = 'g7-percent';
  const storageKey = 'mathlands-discounts-v1';
  const originalPrice = 4000;
  const saleRates = [10, 25, 50];
  const nextActions = ['Apply sale discount', 'Apply 10% coupon', 'Apply 8% tax', 'Checkout complete'];
  const transferItems = [
    { name: 'trail pack', initial: 7200, sale: 20, coupon: 15, tax: 5 },
    { name: 'harbor lamp', initial: 5400, sale: 10, coupon: 25, tax: 6 },
    { name: 'rain cover', initial: 3750, sale: 15, coupon: 20, tax: 5 }
  ];
  const coins = hundredths => hundredths / 100;
  const price = hundredths => coins(hundredths).toFixed(2);

  function applyPercent(hundredths, percent) {
    // Prices are nonnegative. Round the updated price to the nearest hundredth.
    return Math.floor((hundredths * (100 + percent) + 50) / 100);
  }

  function receipt(initial, changes) {
    let total = initial;
    const lines = changes.map(({ label, percent }) => {
      const base = total;
      total = applyPercent(base, percent);
      return { label, percent, base, total };
    });
    return { initial, lines, total };
  }

  function changes(sale, coupon, tax) {
    return [
      { label: sale + '% sale discount', percent: -sale },
      { label: coupon + '% coupon', percent: -coupon },
      { label: tax + '% tax', percent: tax }
    ];
  }

  function modelSettings(raw) {
    const stage = raw?.stage;
    return {
      stage: Number.isInteger(stage) && stage >= 0 && stage <= 3 ? stage : 0,
      sale: saleRates.includes(raw?.sale) ? raw.sale : 25
    };
  }

  function calculate(raw) {
    const settings = modelSettings(raw);
    return { ...settings, ...receipt(originalPrice, changes(settings.sale, 10, 8).slice(0, settings.stage)) };
  }

  function question(index) {
    const guided = index < 0;
    const example = guided ? { name: 'lantern', initial: 8000, sale: 25, coupon: 10, tax: 8 }
      : transferItems[index % transferItems.length];
    const initial = guided ? example.initial : example.initial * (Math.floor(index / transferItems.length) + 1);
    const result = receipt(initial, changes(example.sale, example.coupon, example.tax));
    return { ...example, ...result, id: guided ? 'guided' : 'transfer-' + (index + 1), exact: coins(result.total) };
  }

  function createSession(options) {
    return calculus.createSession({ ...options, storageKey, modelSettings, question });
  }

  function equation(line) {
    const factor = 100 + line.percent;
    const relation = line.base * factor === line.total * 100 ? '=' : '≈';
    return `${price(line.base)} × ${price(factor)} ${relation} ${price(line.total)} coins`;
  }

  function mountExperiment(root, session) {
    const controller = new AbortController();
    root.innerHTML = `<div class="calculus-activity">
      <h2 data-calculus-heading tabindex="-1">Trading Post checkout</h2>
      <p>A tent costs 40.00 coins. Apply a sale discount, then a 10% coupon, then 8% tax. Round each new price to the nearest hundredth of a coin.</p>
      <fieldset class="calculus-options"><legend>Sale discount</legend><div class="calculus-choices discount-rates">
        ${saleRates.map(rate => `<label><input type="radio" name="sale-discount" value="${rate}">${rate}% off</label>`).join('')}
      </div></fieldset>
      <div class="discount-controls">
        <button type="button" class="btn" data-discount-step="1">Apply sale discount</button>
        <button type="button" class="btn-outline" data-discount-step="-1">Undo last change</button>
      </div>
      <div class="discount-current" role="status" aria-label="Checkout price" aria-atomic="true"></div>
      <ol class="discount-receipt" role="list" aria-label="Checkout receipt"></ol>
    </div>`;
    const apply = root.querySelector('[data-discount-step="1"]');
    const undo = root.querySelector('[data-discount-step="-1"]');
    const rates = root.querySelectorAll('input[name="sale-discount"]');
    const current = root.querySelector('.discount-current');
    const printed = root.querySelector('.discount-receipt');

    function draw() {
      const { stage, sale, initial, lines, total } = calculate(session.view().model);
      for (const field of rates) field.checked = Number(field.value) === sale;
      apply.textContent = nextActions[stage];
      apply.setAttribute('aria-disabled', String(stage === 3));
      undo.setAttribute('aria-disabled', String(stage === 0));
      const latest = lines.at(-1);
      current.innerHTML = `<div><span>${stage === 3 ? 'Final price' : 'Current price'}</span><strong data-discount-total>${price(total)} coins</strong></div>
        ${latest ? `<p>${latest.label} uses ${price(latest.base)} coins as its starting price.</p>` : ''}`;
      printed.innerHTML = [{ label: 'Original price', total: initial }, ...lines].map(line =>
        `<li><div class="discount-line"><b>${line.label}</b><span>${price(line.total)} coins</span></div>
          <div class="discount-track" aria-hidden="true"><span style="width:${100 * line.total / initial}%"></span></div>
          ${line.base === undefined ? '' : `<p>${equation(line)}</p>`}</li>`).join('');
    }

    root.addEventListener('change', async event => {
      const field = event.target;
      if (field.name !== 'sale-discount') return;
      await session.update(() => session.setModel({ sale: Number(field.value) }));
      if (root.isConnected) draw();
    }, { signal: controller.signal });
    root.addEventListener('click', async event => {
      const button = event.target.closest('[data-discount-step]');
      if (!button || button.getAttribute('aria-disabled') === 'true') return;
      const change = Number(button.dataset.discountStep);
      await session.update(() => {
        const stage = session.view().model.stage + change;
        if (stage >= 0 && stage <= 3) session.setModel({ stage });
      });
      if (root.isConnected) draw();
    }, { signal: controller.signal });
    draw();
    return { destroy: () => controller.abort() };
  }

  function solution(item) {
    const [sale, coupon, tax] = item.lines;
    return `The sale price is ${price(sale.total)} coins and the coupon brings it to ${price(coupon.total)}. After tax, ${price(tax.base)} × ${price(100 + tax.percent)} gives ${price(tax.total)} coins to the nearest hundredth.`;
  }

  function mistake(item, answer) {
    const subtotal = item.lines[1].total;
    if (answer === coins(subtotal)) return 'That is the subtotal after the discounts. Add tax to that subtotal to find the final price.';
    const taxOnOriginal = applyPercent(item.initial, item.tax) - item.initial;
    if (answer === coins(subtotal + taxOnOriginal)) return 'Calculate tax from the subtotal after both discounts. That subtotal is the price you are paying before tax.';
    if (answer === coins(applyPercent(item.initial, item.tax - item.sale - item.coupon))) {
      return 'Each percentage uses a different price. Apply one factor at a time and use its result as the next starting price.';
    }
    if (Math.round(answer * 100) === item.total) return 'Round the price to the nearest hundredth of a coin.';
    return 'Apply each discount to the current price. Then multiply the subtotal by 1 plus the tax rate.';
  }

  function mountChallenge(root, session, onComplete) {
    return calculus.mountChallenge(root, session, onComplete, {
      inputName: 'final-price',
      inputLabel: 'Final price (coins)',
      inputStep: '0.01',
      inputMode: 'decimal',
      missing: 'Enter the final price in coins before checking.',
      prompt: item => `A ${item.name} costs ${price(item.initial)} coins. Take ${item.sale}% off, then use a ${item.coupon}% coupon on the sale price. Add ${item.tax}% tax to the discounted subtotal. Round the price to the nearest hundredth after each change. What is the final price?`,
      guide: () => 'For each discount, multiply by the fraction of the price you keep. Then use the new subtotal to calculate tax.',
      solution,
      mistake
    });
  }

  window.TradingPostDiscounts = Object.freeze({ lessonId, storageKey, calculate, createSession, mountExperiment, mountChallenge });
})();
