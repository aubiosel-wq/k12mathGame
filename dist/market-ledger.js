(() => {
  'use strict';

  const calculus = window.CalculusLesson;
  const lessonId = 'g6-decimals';
  const storageKey = 'mathlands-market-ledger-v1';
  const products = [
    { id: 'cord', name: 'Cord bundle', unit: 240 },
    { id: 'patch', name: 'Canvas patch', unit: 125 },
    { id: 'thread', name: 'Thread spool', unit: 60 }
  ];
  const payments = [500, 1000, 2000];
  const quantityLimit = 4;
  const transferBaskets = [
    { place: 'the camp pantry', payment: 1000, items: [
      { name: 'food tin', unit: 185, quantity: 2 }, { name: 'dry bag', unit: 275, quantity: 1 }
    ] },
    { place: 'the art booth', payment: 1000, items: [
      { name: 'chalk pack', unit: 75, quantity: 3 }, { name: 'map board', unit: 320, quantity: 1 }
    ] },
    { place: 'the harbor market', payment: 1000, items: [
      { name: 'signal marker', unit: 215, quantity: 2 }, { name: 'ferry map', unit: 120, quantity: 1 }
    ] }
  ];
  const coins = hundredths => (hundredths / 100).toFixed(2);

  function modelSettings(raw) {
    const quantities = Object.fromEntries(products.map(({ id }) => {
      const quantity = raw?.quantities?.[id];
      return [id, Number.isInteger(quantity) && quantity >= 0 && quantity <= quantityLimit ? quantity : 0];
    }));
    const payment = payments.includes(raw?.payment) ? raw.payment : payments[0];
    const checked = raw?.checked === true && Object.values(quantities).some(quantity => quantity > 0);
    return { quantities, payment, checked };
  }

  function receipt(items, payment) {
    const lines = items.map(item => ({ ...item, subtotal: item.unit * item.quantity }));
    const total = lines.reduce((sum, line) => sum + line.subtotal, 0);
    const difference = payment - total;
    return { lines, total, change: Math.max(0, difference), shortfall: Math.max(0, -difference) };
  }

  function calculate(raw) {
    const settings = modelSettings(raw);
    const items = products.map(product => ({ ...product, quantity: settings.quantities[product.id] }));
    return { ...settings, ...receipt(items, settings.payment) };
  }

  function question(index) {
    const guided = index < 0;
    const example = guided ? { place: 'the market stall', payment: 1000, items: [
      { name: 'cord bundle', unit: 240, quantity: 2 }, { name: 'canvas patch', unit: 125, quantity: 1 }
    ] } : transferBaskets[index % transferBaskets.length];
    const scale = guided ? 1 : Math.floor(index / transferBaskets.length) + 1;
    const payment = example.payment * scale;
    const result = receipt(example.items.map(item => ({ ...item, unit: item.unit * scale })), payment);
    return { ...result, payment, place: example.place, id: guided ? 'guided' : 'transfer-' + (index + 1), exact: result.change / 100 };
  }

  function createSession(options) {
    return calculus.createSession({ ...options, storageKey, modelSettings, question });
  }

  function mountExperiment(root, session) {
    const controller = new AbortController();
    root.innerHTML = `<div class="calculus-activity">
      <h2 data-calculus-heading tabindex="-1">Build a market basket</h2>
      <p>Add supplies to your basket. Then choose a payment and calculate the change.</p>
      <ul class="market-items" role="list" aria-label="Market basket">
        ${products.map(({ id, name, unit }) => `<li data-market-product="${id}">
          <div><strong>${name}</strong><p>${coins(unit)} coins each</p></div>
          <div class="market-quantity">
            <button class="btn-outline" type="button" data-market-adjust="-1" aria-label="Remove ${name.toLowerCase()}">−</button>
            <span><span class="visually-hidden">Quantity </span><span data-market-quantity></span></span>
            <button class="btn-outline" type="button" data-market-adjust="1" aria-label="Add ${name.toLowerCase()}">+</button>
          </div>
          <p class="market-line" data-market-line></p>
        </li>`).join('')}
      </ul>
      <div class="market-total" role="status" aria-label="Basket total" aria-atomic="true"></div>
      <fieldset class="calculus-options market-payment"><legend>Payment</legend><div class="calculus-choices">
        ${payments.map(amount => `<label><input type="radio" name="market-payment" value="${amount}">${amount / 100} coins</label>`).join('')}
      </div></fieldset>
      <button class="btn" type="button" data-market-check>Calculate change</button>
      <div class="market-change" role="status" aria-label="Change result" aria-atomic="true" tabindex="-1"></div>
    </div>`;
    const rows = new Map(Array.from(root.querySelectorAll('[data-market-product]'), row => [row.dataset.marketProduct, row]));
    const total = root.querySelector('.market-total');
    const changeResult = root.querySelector('.market-change');
    const paymentOptions = root.querySelectorAll('input[name="market-payment"]');
    const check = root.querySelector('[data-market-check]');

    function draw() {
      const { lines, total: amount, payment, checked, change, shortfall } = calculate(session.view().model);
      for (const { id, quantity, unit, subtotal } of lines) {
        const row = rows.get(id);
        row.querySelector('[data-market-quantity]').textContent = quantity;
        row.querySelector('[data-market-adjust="-1"]').setAttribute('aria-disabled', String(quantity === 0));
        row.querySelector('[data-market-adjust="1"]').setAttribute('aria-disabled', String(quantity === quantityLimit));
        row.querySelector('[data-market-line]').textContent = quantity ? `${quantity} × ${coins(unit)} = ${coins(subtotal)} coins` : '';
      }
      const prices = lines.filter(line => line.quantity > 0).map(line => coins(line.subtotal));
      total.innerHTML = `<div><span>Basket total</span><strong data-market-total>${coins(amount)} coins</strong></div>
        ${prices.length > 1 ? `<p>${prices.join(' + ')} = ${coins(amount)} coins</p>` : ''}`;
      for (const option of paymentOptions) option.checked = Number(option.value) === payment;
      check.setAttribute('aria-disabled', String(amount === 0));

      if (!checked) {
        changeResult.innerHTML = '';
      } else if (shortfall > 0) {
        changeResult.innerHTML = `<div><span>Payment shortfall</span><strong data-market-shortfall>${coins(shortfall)} coins</strong></div>
          <p>${coins(amount)} − ${coins(payment)} = ${coins(shortfall)} coins still needed. Choose a larger payment.</p>`;
      } else {
        changeResult.innerHTML = `<div><span>Change</span><strong data-market-change>${coins(change)} coins</strong></div>
          <p>${coins(payment)} − ${coins(amount)} = ${coins(change)} coins</p>`;
      }
    }

    root.addEventListener('change', async event => {
      if (event.target.name !== 'market-payment') return;
      await session.update(() => session.setModel({ payment: Number(event.target.value), checked: false }));
      if (root.isConnected) draw();
    }, { signal: controller.signal });
    root.addEventListener('click', async event => {
      const button = event.target.closest('[data-market-adjust], [data-market-check]');
      if (!button || button.getAttribute('aria-disabled') === 'true') return;
      await session.update(() => {
        if (button === check) {
          session.setModel({ checked: true });
          return;
        }
        const id = button.closest('[data-market-product]').dataset.marketProduct;
        const quantities = session.view().model.quantities;
        const quantity = quantities[id] + Number(button.dataset.marketAdjust);
        if (quantity >= 0 && quantity <= quantityLimit) {
          session.setModel({ quantities: { ...quantities, [id]: quantity }, checked: false });
        }
      });
      if (root.isConnected) {
        draw();
        if (button === check && changeResult.childElementCount) changeResult.focus();
      }
    }, { signal: controller.signal });
    draw();
    return { destroy: () => controller.abort() };
  }

  function solution({ lines, total, payment, change }) {
    const subtotals = lines.map(line => coins(line.subtotal)).join(' + ');
    return `The line totals add to ${subtotals} = ${coins(total)} coins. Subtract the basket total from the payment. ${coins(payment)} − ${coins(total)} = ${coins(change)} coins in change.`;
  }

  function mistake(item, answer) {
    if (answer === item.total / 100) return 'That is the basket total. Subtract it from the payment to find the change.';
    if (answer === -item.exact) return 'Subtract the basket total from the payment to find how much comes back.';
    const oneOfEach = item.lines.reduce((sum, line) => sum + line.unit, 0);
    if (answer === (item.payment - oneOfEach) / 100) {
      return 'Include every item you bought. Multiply each price by its quantity before adding the line totals.';
    }
    return 'Add the line totals with the decimal points aligned. Then subtract that total from the payment.';
  }

  function mountChallenge(root, session, onComplete) {
    return calculus.mountChallenge(root, session, onComplete, {
      inputName: 'change-due',
      inputLabel: 'Change (coins)',
      inputStep: '0.01',
      inputMode: 'decimal',
      missing: 'Enter the amount of change in coins before checking.',
      prompt: item => {
        const basket = item.lines.map(({ name, quantity, unit }) =>
          `${quantity} ${name}${quantity === 1 ? '' : 's'} at ${coins(unit)} coins each`).join(' and ');
        return `At ${item.place}, you buy ${basket}. You pay ${coins(item.payment)} coins. How much change should you get?`;
      },
      guide: () => 'Multiply each price by its quantity and add the results. Then subtract the basket total from the payment.',
      solution,
      mistake
    });
  }

  window.MarketLedger = Object.freeze({ lessonId, storageKey, calculate, createSession, mountExperiment, mountChallenge });
})();
