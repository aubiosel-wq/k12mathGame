(() => {
  'use strict';

  const key = 'mathlands-fraction-evidence-v1';
  const skillIds = Object.freeze([
    '3-fractions', '3-equivalence', '4-equivalent',
    '4-fraction-sum', '5-fraction-add', '5-fraction-product', '5-fraction-divide', '5-plots'
  ]);
  const levels = [null, 'introduced', 'practiced', 'independently-demonstrated'];

  window.FRACTION_SKILL_IDS = skillIds;
  window.createFractionEvidence = function createFractionEvidence({ storage, onChange } = {}) {
    if (storage === undefined) {
      try { storage = window.localStorage; } catch { storage = null; }
    }
    const skills = {};

    function sync() {
      let saved;
      try {
        saved = JSON.parse(storage?.getItem(key) || '{}');
      } catch {
        return false;
      }
      let changed = false;
      for (const id of skillIds) {
        const level = levels.indexOf(saved?.[id]);
        if (level > levels.indexOf(skills[id] ?? null)) {
          skills[id] = levels[level];
          changed = true;
        }
      }
      return changed;
    }

    function advance(id, level) {
      if (!skillIds.includes(id)) return false;
      sync();
      if (levels.indexOf(skills[id] ?? null) >= level) return false;
      skills[id] = levels[level];
      try { storage?.setItem(key, JSON.stringify(skills)); } catch { /* Keep the current session usable. */ }
      onChange?.(id, skills[id]);
      return true;
    }

    function record(id, state) {
      if (state !== 'introduced' && state !== 'practiced') return false;
      return advance(id, levels.indexOf(state));
    }

    function completeTransfer(id, result) {
      if (result?.correct !== true || result.aided !== false || result.attempts !== 1) return false;
      return advance(id, 3);
    }

    function get(id) {
      sync();
      return skillIds.includes(id) ? skills[id] ?? null : null;
    }

    function view() {
      sync();
      return { ...skills };
    }

    sync();
    return { key, get, record, completeTransfer, view, sync };
  };
})();
