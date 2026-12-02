(() => {
  'use strict';

  const escape = value => String(value).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  function attempt(raw) {
    const firstAnswer = Number.isFinite(raw?.firstAnswer) ? raw.firstAnswer : null;
    const lastAnswer = firstAnswer !== null && Number.isFinite(raw?.lastAnswer) ? raw.lastAnswer : firstAnswer;
    return { firstAnswer, lastAnswer, hintUsed: raw?.hintUsed === true };
  }

  function createSession({ storageKey, modelSettings, question, previousQuestion, transferBank, storage, onStorageError }) {
    if (storage === undefined) {
      try { storage = window.localStorage; } catch { storage = null; }
    }
    const bankItems = transferBank?.items;
    const bankByKey = bankItems && new Map(bankItems.map(item => [item.taskKey, item]));
    let lastRead;
    let state = restore();
    let sessionOnly = false;

    function itemAt(index, data) {
      const legacyItemCount = data.legacyItemCount ?? 0;
      if (index + 1 < legacyItemCount) return previousQuestion(index);
      if (bankItems && index >= 0) {
        const { priorCount, keys } = data.bank;
        if (index < priorCount) return transferBank.previousQuestion(index);
        return { ...bankByKey.get(keys[index - priorCount]), id: 'transfer-' + (index + 1) };
      }
      const legacyTransfers = Math.max(0, legacyItemCount - 1);
      return question(index < 0 ? index : index - legacyTransfers, index);
    }

    function isReview(data, item, position) {
      return Boolean(data.bank && position >= 0 && data.bank.history[item.taskKey]?.firstPosition < position);
    }

    function transferEvidence(data, preservePastAwards = false) {
      let evidence = data.bank?.priorEvidence ?? null;
      for (const [position, record] of data.transfers.entries()) {
        const item = itemAt(position, data);
        if (record.lastAnswer !== item.exact || (!preservePastAwards && isReview(data, item, position))) continue;
        if (!record.hintUsed && record.firstAnswer === item.exact) return 'independently-demonstrated';
        evidence ??= 'practiced';
      }
      return evidence;
    }

    function refreshHistory(data) {
      const history = Object.create(null);
      function record(position, answer) {
        const { taskKey } = itemAt(position, data);
        const task = history[taskKey] ??= { firstPosition: position, firstAnswer: null, hintUsed: false };
        task.firstAnswer ??= answer.firstAnswer;
        task.hintUsed ||= answer.hintUsed;
      }
      if (data.guided.firstAnswer !== null || data.guided.hintUsed) record(-1, data.guided);
      data.transfers.forEach((answer, position) => record(position, answer));
      data.bank.history = history;
    }

    function restoreBank(data, savedBank) {
      const saved = savedBank?.version === 1 && Number.isInteger(savedBank.priorCount) && Array.isArray(savedBank.keys);
      const priorCount = saved ? Math.max(0, Math.min(savedBank.priorCount, data.transfers.length)) : data.transfers.length;
      const keys = [];
      if (saved) {
        for (const key of savedBank.keys.slice(0, data.transfers.length - priorCount)) {
          if (!bankByKey.has(key)) break;
          keys.push(key);
        }
        data.transfers.length = priorCount + keys.length;
      }
      const priorEvidence = ['practiced', 'independently-demonstrated'].includes(savedBank?.priorEvidence)
        ? savedBank.priorEvidence : null;
      data.bank = { version: 1, priorCount, keys, priorEvidence: saved ? priorEvidence : null };
      refreshHistory(data);
      // Keep awards already recorded before review eligibility was tracked.
      if (!saved) data.bank.priorEvidence = transferEvidence(data, true);
    }

    function restore(raw) {
      const saved = raw?.version === 1 ? raw : {};
      const guided = attempt(saved.guided);
      const savedTransfers = Array.isArray(saved.transfers) ? saved.transfers : [];
      let legacyItemCount = 0;
      if (previousQuestion && (guided.firstAnswer !== null || guided.hintUsed)) {
        // Unmarked saves used the previous question at every persisted position.
        legacyItemCount = Number.isInteger(saved.legacyItemCount)
          ? Math.max(0, Math.min(saved.legacyItemCount, savedTransfers.length + 1))
          : savedTransfers.length + 1;
      }
      const data = {
        version: 1, model: modelSettings(saved.model), guided, transfers: [],
        ...(previousQuestion ? { legacyItemCount } : {})
      };
      if (guided.lastAnswer === itemAt(-1, data).exact) data.transfers = savedTransfers.map(attempt);
      if (bankItems) restoreBank(data, saved.bank);
      return data;
    }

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
      if (bankItems) refreshHistory(state);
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
      const item = itemAt(index, state);
      const current = index < 0 ? state.guided : state.transfers[index];
      const evidence = transferEvidence(state);
      const bank = state.bank;
      let nextTaskKey;
      let nextReview = false;
      if (bank) {
        const fresh = bankItems.find(candidate => !Object.hasOwn(bank.history, candidate.taskKey));
        if (fresh) nextTaskKey = fresh.taskKey;
        else {
          const distinctTransfers = Object.values(bank.history).filter(task => task.firstPosition >= 0).length;
          const reviews = state.transfers.length - distinctTransfers;
          nextTaskKey = bankItems[reviews % bankItems.length].taskKey;
          nextReview = true;
        }
      }
      return {
        model: state.model, index, item, attempt: current, solved: current.lastAnswer === item.exact,
        completed: evidence !== null, evidence, review: isReview(state, item, index), nextReview, nextTaskKey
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
        if (state.bank) state.bank.keys.push(current.nextTaskKey);
        state.transfers.push(attempt());
        save();
      }
    }

    function update(action) {
      // Keep first attempts and hint use consistent across open tabs.
      return window.navigator?.locks ? window.navigator.locks.request(storageKey, action) : action();
    }

    return { view, setModel, submit, reveal, next, update };
  }

  function mountChallenge(root, session, onComplete, content) {
    const { inputName, inputLabel, inputStep = '1', inputMode = 'text', choices, missing, prompt, guide, solution, mistake } = content;
    const controller = new AbortController();
    root.innerHTML = `<div class="calculus-activity">
      <h2 data-calculus-heading tabindex="-1"></h2>
      <div data-calculus-question></div>
      <div class="calculus-feedback" role="status" aria-label="Answer feedback" aria-atomic="true" tabindex="-1"></div>
      <div data-calculus-actions></div>
    </div>`;
    const heading = root.querySelector('[data-calculus-heading]');
    const question = root.querySelector('[data-calculus-question]');
    const feedback = root.querySelector('.calculus-feedback');
    const actions = root.querySelector('[data-calculus-actions]');
    let displayedId;

    function answerField(item, value) {
      if (!choices) {
        return `<label>${escape(inputLabel)}<input name="${escape(inputName)}" type="number" step="${escape(inputStep)}" inputmode="${escape(inputMode)}" value="${escape(value)}" required></label>`;
      }
      return `<fieldset class="calculus-options calculus-answer-options"><legend>${escape(inputLabel)}</legend>
        <div class="calculus-choices">${choices(item).map(choice =>
          `<label><input name="${escape(inputName)}" type="radio" value="${escape(choice.value)}"${String(choice.value) === String(value) ? ' checked' : ''} required>${escape(choice.label)}</label>`).join('')}</div>
      </fieldset>`;
    }

    function draw(focus, message, draft) {
      const { index, item, attempt: record, solved, completed, evidence, review, nextReview } = session.view();
      displayedId = item.id;
      const guided = index < 0;
      const practice = !guided && (review || record.hintUsed || (record.firstAnswer !== null && record.firstAnswer !== item.exact));
      const canContinue = solved || (!guided && (record.hintUsed || record.firstAnswer !== null));
      const result = solved ? 'Correct. ' + solution(item) : record.lastAnswer === null ? '' : mistake(item, record.lastAnswer);
      const status = [message ?? result, practice ? 'This item counts as practice.' : ''].filter(Boolean).join(' ');
      heading.textContent = guided ? 'Guided practice' : (review ? 'Review problem ' : 'Transfer problem ') + (index + 1);
      const instruction = review
        ? 'You’ve already seen this mathematical task. Use this replay for practice.'
        : 'A correct first try without the answer hint records independent evidence.';
      const nextLabel = guided ? 'Start transfer' : nextReview ? 'Review a problem' : 'Try a fresh problem';
      question.innerHTML = `<p>${escape(prompt(item))}</p>
        <p>${escape(guided ? guide(item) : instruction)}</p>
        ${solved ? '' : `<form class="calculus-answer" novalidate>
          ${answerField(item, draft ?? record.lastAnswer ?? '')}
          <button class="btn" type="submit">Check answer</button>
          ${record.hintUsed ? '' : '<button class="btn-outline" type="button" data-calculus-action="hint">Show answer hint</button>'}
        </form>`}`;
      feedback.innerHTML = (record.hintUsed && !solved ? `<p><strong>Solution.</strong> ${escape(solution(item))}</p>` : '') +
        (status ? `<p>${escape(status)}</p>` : '');
      actions.innerHTML = (evidence === 'independently-demonstrated' ? '<p class="calculus-evidence">Independently demonstrated</p>' : '') +
        (canContinue ? `<button class="btn-outline" type="button" data-calculus-action="next">${nextLabel}</button>` : '');
      if (completed) onComplete?.();
      focus?.focus();
    }

    root.addEventListener('submit', async event => {
      event.preventDefault();
      const id = displayedId;
      const value = event.target.elements.namedItem(inputName).value;
      const result = await session.update(() => session.submit(id, value));
      if (root.isConnected) draw(feedback, result === 'invalid' ? missing : undefined);
    }, { signal: controller.signal });
    root.addEventListener('click', async event => {
      const action = event.target.closest('[data-calculus-action]')?.dataset.calculusAction;
      const id = displayedId;
      if (action === 'hint') {
        const draft = question.querySelector('form')?.elements.namedItem(inputName).value;
        await session.update(() => session.reveal(id));
        if (root.isConnected) draw(feedback, undefined, draft);
      } else if (action === 'next') {
        await session.update(() => session.next(id));
        if (root.isConnected) draw(heading);
      }
    }, { signal: controller.signal });
    draw();
    return { destroy: () => controller.abort() };
  }

  window.CalculusLesson = Object.freeze({ createSession, mountChallenge });
})();
