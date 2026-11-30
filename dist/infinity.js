(() => {
  'use strict';

  const crew = [
    {id:'forecast', label:'Aster', role:'Sky watcher', place:'Sky Lookout', x:-9, z:4, topic:'The prediction'},
    {id:'lab', label:'Pip', role:'Weather researcher', place:'Weather Lab', x:0, z:-5, topic:'The experiment'},
    {id:'dome', label:'Vega', role:'Observatory director', place:'Observatory', x:9, z:4, topic:'The night plan'}
  ].map(person => ({...person, kind:person.id, type:'npc'}));
  const people = new Map(crew.map(person => [person.id,person]));
  const spawn = {x:-6, z:4};
  const runKey = 'mathlands-infinity-expedition-v1', positionKey = 'mathlands-infinity-position-v1';
  const session = new Map(), sessionOnly = new Set();
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const portrait = person => `<span class="nw-portrait ir-face-${person.id}" aria-hidden="true"></span>`;

  function read(key) {
    if (sessionOnly.has(key)) return session.get(key);
    try {return JSON.parse(localStorage.getItem(key));}
    catch {return session.get(key);}
  }

  function screen() {
    const tools = [
      ['left','Rotate view left',icon('rotate',16)], ['right','Rotate view right',`<span class="nw-flip">${icon('rotate',16)}</span>`],
      ['out','Zoom out',icon('minus',15)], ['in','Zoom in',icon('plus',15)], ['expand','Expand observatory view',icon('expand',16)]
    ].map(([action,label,graphic]) =>
      `<button class="nw-tool" data-ir="${action}" aria-label="${label}" title="${label}">${graphic}</button>`).join('');
    const cards = crew.map(person => `<button class="nw-resident" data-visit="${person.id}" aria-label="Visit ${person.label} at ${person.place}">
      ${portrait(person)}<span><strong>${person.label}</strong><small>${person.place}</small></span>${icon('pin',16)}</button>`).join('');
    return `<header class="nw-header ir-header"><span class="ir-seal" aria-hidden="true">${icon('stars',31)}</span>
      <div><div class="eyebrow">Realm 06 · Probability</div><h1>Infinity Reach</h1>
      <p class="sub" data-ir-intro>Test the chance of clear skies and plan a night at the observatory.</p></div>
      <a class="btn-outline nw-lessons" href="#realm/6/lessons">${icon('book',16)} Realm lessons</a></header>
      <section class="nw-stage ir-stage" aria-label="Explore the 3D observatory"><div class="nw-viewport">
      <canvas class="nw-canvas" tabindex="0" aria-label="Explore Infinity Reach. Use WASD or the arrow keys to walk. Press Space to talk to a nearby crew member.">Choose a crew card below to visit a character.</canvas>
      <div class="nw-place">${icon('pin',15)}<span data-place>Sky Lookout</span></div>
      <div class="nw-scene-tools">${tools}</div>
      <div class="nw-spot-message" role="status"></div><button class="nw-near" data-ir="talk" hidden></button></div>
      <div class="nw-controls"><div class="nw-controls-line"><span class="nw-desktop-hint"><kbd>WASD</kbd> Move</span>
      <span class="nw-desktop-hint"><kbd>Space</kbd> Talk</span><span>${icon('pin',14)} Select a character to visit</span></div>
      <button class="nw-help" data-ir="help">${icon('compass',15)} Controls</button></div></section>
      <div class="nw-dashboard"><section class="nw-mission ir-mission" aria-label="Current observatory task">
      <span class="nw-quest-crest">${icon('stars',25)}</span><div class="nw-mission-info"><div class="tinycap" data-progress></div>
      <h2 data-title></h2><p data-objective></p></div><button class="btn nw-goal" data-ir="goal"></button></section>
      <button class="fi-ledger-tile ir-notebook" data-ir="notebook"><span class="fi-ledger-icon">${icon('guide',24)}</span>
      <span><strong>Observatory log</strong><small data-latest></small></span>${icon('right',15)}</button></div>
      <div class="section-heading"><h2>Observatory crew</h2></div><div class="nw-residents ir-crew">${cards}</div>
      <dialog class="nw-dialog ir-dialog" aria-labelledby="ir-dialog-title"><button class="nw-close" aria-label="Close dialog" data-ir="close">${icon('cross',17)}</button>
      <header class="nw-dialog-top"></header><div class="nw-dialog-body"></div></dialog>`;
  }

  function logEntries(state) {
    return `<ol class="ir-notes">${crew.map(person => {
      const entry = state.manifest.find(record => record.station === person.id);
      const trials = person.id === 'lab' && state.trials.length ? state.trials : null;
      const caption = trials ? `${state.observed.clear} clear and ${state.observed.total - state.observed.clear} cloudy` : '';
      const strip = trials ? `<figure class="ir-trial-record"><figcaption>Trial record · ${caption}</figcaption>
        <ol aria-label="Trial outcomes in order">${trials.map((value,i) =>
          `<li class="${value ? 'ir-clear' : 'ir-cloudy'}" aria-label="Trial ${i+1}, ${value ? 'clear' : 'cloudy'}" title="Trial ${i+1}, ${value ? 'clear' : 'cloudy'}"><span aria-hidden="true">${value ? '✦' : '☁'}</span></li>`).join('')}</ol></figure>` : '';
      return `<li class="ir-record${entry?' ir-recorded':''}"><span class="ir-note-mark">${icon(entry?'check':'pin',14)}</span><div>
        <small>${person.label} · ${person.place}</small><h3>${escape(entry?.label || person.topic)}</h3>
        ${entry ? `<strong>${escape(entry.display)}</strong><p>${escape(entry.description)}</p>` :
          `<p>${trials?'Continue your trials with Pip.':'Visit '+person.label+' to record this step.'}</p>`}
        ${strip}${entry ? `<a href="#lesson/${encodeURIComponent(entry.lessonId)}">Explore the lesson</a>` : ''}</div></li>`;
    }).join('')}</ol>`;
  }

  window.mountInfinityReach = function mountInfinityReach(root, options) {
    const relayStation = options.relayStation;
    root.innerHTML = screen();
    const find = selector => root.querySelector(selector);
    const canvas = find('canvas'), stage = find('.ir-stage'), dialog = find('dialog');
    const body = find('.nw-dialog-body'), heading = find('.nw-dialog-top');
    const events = new AbortController();
    const listen = (target,name,callback) => target.addEventListener(name,callback,{signal:events.signal});
    let scene, art, expedition, state, nearId, nextVisit, origin, messageTimer;
    let geometry = '', expanded = false, dead = false, storageFailed = false, revealPending = false, syncPending = false;
    let lastSave;

    function save(key,value) {
      session.set(key,value);
      try {
        localStorage.setItem(key,JSON.stringify(value));
        sessionOnly.delete(key);
      } catch {
        sessionOnly.add(key);
        if (!storageFailed) options.notify('Progress will be kept for this session.');
        storageFailed = true;
      }
    }
    function restore(saved) {
      return window.createInfinityExpedition({saved,onSave:saveProgress,onComplete:id=>{
        if (!syncPending) options.onComplete(id);
      }});
    }
    function syncFromStorage() {
      syncPending = false;
      if (dead) return;
      const saved = read(runKey);
      lastSave = JSON.stringify(saved);
      if (dialog.open) { nextVisit = null; dialog.close(); }
      expedition = restore(saved);
      refresh();
    }
    function saveProgress(data) {
      const saved = read(runKey);
      if (saved && JSON.stringify(saved) !== lastSave) {
        const current = window.createInfinityExpedition({saved}).view();
        const next = window.createInfinityExpedition({saved:data}).view();
        // Preserve the committed forecast and its actual sequence of trials if
        // another tab advanced while this player was choosing an answer.
        if (current.completed > next.completed || (current.prediction && current.scenarioId !== next.scenarioId) ||
            !current.trials.every((outcome,i) => outcome === next.trials[i])) {
          if (!syncPending) {
            syncPending = true;
            queueMicrotask(syncFromStorage);
          }
          return;
        }
      }
      save(runKey,data);
      lastSave = JSON.stringify(data);
    }
    function beginNight() {
      if (!revealPending) return;
      revealPending = false;
      art?.beginNight?.();
      scene?.setActive(relayStation?.id || state.activeId);
    }
    function setRelayReward(reward) {
      const names = {firefly:'Firefly', dragonfly:'Dragonfly'};
      const venue = reward?.venue === 'gallery' ? 'gallery' : 'terrace';
      const caption = reward && Object.hasOwn(names,reward.design)
        ? `Your ${names[reward.design]} lantern lights the ${venue}. Each of its four panels holds ${reward.perPanel} glowstones.` : '';
      find('[data-ir-intro]').textContent = caption || 'Test the chance of clear skies and plan a night at the observatory.';
      art?.setRelayReward?.(caption ? reward : null);
      scene?.refreshWorld();
    }
    function refresh() {
      const previous = state;
      state = expedition.view();
      const person = people.get(state.activeId), last = state.manifest.at(-1);
      if (previous && !previous.plan && state.plan) revealPending = true;
      find('[data-progress]').textContent = state.plan ? 'Stargazing night · ready' : `Stargazing night · ${state.completed} of ${state.total} steps`;
      find('[data-title]').textContent = state.title;
      find('[data-objective]').textContent = state.objective;
      find('[data-latest]').textContent = state.completed === 1 && state.trials.length ?
        `${state.trials.length} of ${window.InfinityWeather.trialCount} trials run` : last?.display || 'Start with Aster at Sky Lookout';
      find('[data-ir="goal"]').innerHTML = person ? icon('pin',15)+'Visit '+person.label : icon('guide',15)+'Open log';
      for (const card of root.querySelectorAll('[data-visit]')) {
        if (card.dataset.visit === state.activeId) card.setAttribute('aria-current','step');
        else card.removeAttribute('aria-current');
      }
      const key = [state.scenarioId, state.completed, state.trials.join(''), state.lastSector, state.plan?.mode].join('/');
      if (art && geometry !== key) {
        art.setProgress(state);
        scene?.refreshWorld();
      }
      geometry = key;
      scene?.setActive(relayStation?.id || state.activeId);
      if (!dialog.open) beginNight();
    }
    function showPlace(position) {
      const person = crew.find(p => Math.hypot(p.x-position.x,p.z-position.z)<4.5);
      find('[data-place]').textContent = person?.place || 'Observatory ridge';
    }
    function moved(position) {
      showPlace(position);
      save(positionKey,position);
    }
    function near(id) {
      nearId = id;
      const person = people.get(id), button = find('[data-ir="talk"]');
      button.hidden = !person;
      if (person) button.innerHTML = icon('person',15)+'Talk to '+person.label;
    }
    function blocked() {
      const message = find('.nw-spot-message');
      clearTimeout(messageTimer);
      message.textContent = 'Choose a spot on the ridge path, or select a crew member.';
      messageTimer = setTimeout(()=>{message.textContent='';},3200);
    }
    function open(title,kicker,graphic) {
      origin = document.activeElement;
      heading.innerHTML = `${graphic}<div><div class="tinycap">${kicker}</div><h2 id="ir-dialog-title">${title}</h2></div>`;
      body.replaceChildren();
      dialog.showModal();
      dialog.scrollTop = 0;
    }
    function clearEncounter() {
      body.onclick = body.oninput = body.onchange = body.onkeydown = null;
    }
    function meet(id,returnFocus) {
      const person = people.get(id);
      if (dead || !person || document.querySelector('dialog[open]')) return;
      if (relayStation?.id === id) return relayStation.onArrive(returnFocus);
      open(person.label,`${person.place} · ${person.role}`,portrait(person));
      window.mountInfinityEncounter(id,body,expedition,{close:()=>dialog.close(),update:refresh,travel:requestVisit});
    }
    function visit(id,returnFocus=document.activeElement) {
      const person = people.get(id);
      if (!person || dead) return;
      if (scene) {
        canvas.focus({preventScroll:true});
        if (!scene.goTo(id,returnFocus)) blocked();
      } else {
        moved({x:person.x,z:person.z});
        meet(id,returnFocus);
      }
    }
    function requestVisit(id) {
      if (!people.has(id)) return;
      nextVisit = id;
      dialog.close();
    }
    function notebook() {
      open('Observatory log','Infinity Reach',`<span class="nw-book-mark">${icon('guide',24)}</span>`);
      const person = people.get(state.activeId);
      body.innerHTML = `<p class="nw-log-summary">${escape(state.forecast?.label || 'Stargazing night')} · ${state.completed} of ${state.total} steps recorded</p>
        ${logEntries(state)}${person ? `<button class="btn ir-log-visit" data-ir="resume">${icon('pin',15)}Visit ${person.label}</button>` : ''}`;
    }
    function controls() {
      open('Ridge controls','Infinity Reach',`<span class="nw-book-mark">${icon('compass',24)}</span>`);
      body.innerHTML = `<dl class="nw-key-guide">
        <div><dt>Walk the ridge</dt><dd>Tap or click the ground to walk. With the ridge view focused, use WASD or the arrow keys.</dd></div>
        <div><dt>Speak to the crew</dt><dd>Select a character’s name in the scene or choose a crew card. Press Space or Enter when standing nearby.</dd></div>
        <div><dt>Look around</dt><dd>Drag to rotate or use Q and E. Pinch to zoom or use the + and − buttons.</dd></div>
        <div><dt>Review your evidence</dt><dd>The observatory log keeps your prediction, lab trials, and observing plan together.</dd></div></dl>`;
    }
    function toggleExpanded() {
      expanded = !expanded;
      stage.classList.toggle('nw-expanded',expanded);
      document.body.classList.toggle('nw-no-scroll',expanded);
      const button = find('[data-ir="expand"]');
      button.title = expanded ? 'Close expanded observatory view' : 'Expand observatory view';
      button.setAttribute('aria-label',button.title);
      button.setAttribute('aria-pressed',String(expanded));
      button.innerHTML = icon(expanded?'cross':'expand',16);
      scene?.resize();
      canvas.focus({preventScroll:true});
    }

    const saved = read(runKey);
    lastSave = JSON.stringify(saved);
    expedition = restore(saved);
    refresh();
    try {
      art = window.createInfinityArt(state);
      setRelayReward(options.relayReward);
      const position = read(positionKey);
      const initial = position && Number.isFinite(position.x) && Number.isFinite(position.z) && art.isWalkable(position.x,position.z) ? position : spawn;
      showPlace(initial);
      scene = window.mountMathlandsScene(canvas,{art,theme:'infinity',initial,spawn,entities:crew,
        reducedMotion:options.reducedMotion,onMove:moved,onNear:near,onInteract:meet,onBlocked:blocked});
      scene.setActive(relayStation?.id || state.activeId);
    } catch (error) {
      console.error('The 3D observatory could not start.',error);
      scene?.destroy();
      scene = null;
      art = null;
      stage.hidden = true;
      setRelayReward(options.relayReward);
      options.notify('Select a crew card to explore the observatory on this device.');
    }
    const actions = {
      left:()=>scene?.rotate(-1), right:()=>scene?.rotate(1), in:()=>scene?.zoomBy(1), out:()=>scene?.zoomBy(-1),
      expand:toggleExpanded, talk:()=>meet(nearId), help:controls, notebook, close:()=>dialog.close(),
      goal:()=>state.activeId?visit(state.activeId):notebook(), resume:()=>requestVisit(state.activeId)
    };
    listen(root,'click',event=>{
      if (event.target === dialog) {
        const r = dialog.getBoundingClientRect();
        if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) dialog.close();
        return;
      }
      const button = event.target.closest('button');
      if (!button || button.disabled) return;
      if (button.dataset.visit) visit(button.dataset.visit);
      else if (Object.hasOwn(actions,button.dataset.ir)) actions[button.dataset.ir]();
    });
    listen(dialog,'close',()=>{
      clearEncounter();
      if (origin?.isConnected) origin.focus({preventScroll:true});
      origin = null;
      beginNight();
      const destination = nextVisit;
      nextVisit = null;
      if (destination) visit(destination);
    });
    listen(window,'keydown',event=>{
      if (expanded && event.key === 'Escape' && !document.querySelector('dialog[open]')) toggleExpanded();
    });
    listen(window,'storage',event=>{
      if (event.key !== runKey && event.key !== null) return;
      if (JSON.stringify(read(runKey)) !== lastSave) syncFromStorage();
    });
    return {
      visitRelay(returnFocus) { if (relayStation) visit(relayStation.id,returnFocus); },
      setRelayReward,
      destroy(){
        dead = true;
        events.abort();
        clearEncounter();
        clearTimeout(messageTimer);
        if (dialog.open) dialog.close();
        scene?.destroy();
        document.body.classList.remove('nw-no-scroll');
      }
    };
  };
})();
