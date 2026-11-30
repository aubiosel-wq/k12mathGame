(function () {
  'use strict';

  const crew = [
    {id:'mosaic', label:'Iris', role:'Mosaic scholar', place:'Mosaic Court', x:-9, z:4, topic:'Identify the faces'},
    {id:'yard', label:'Bram', role:'Stone mason', place:'Mason’s Yard', x:0, z:-5, topic:'Build the solid'},
    {id:'temple', label:'Sela', role:'Temple keeper', place:'Temple Steps', x:9, z:4, topic:'Restore the temple'}
  ].map(person => ({...person, kind:person.id, type:'npc'}));
  const people = new Map(crew.map(person => [person.id,person]));
  const spawn = {x:-6,z:4};
  const runKey = 'mathlands-geometria-expedition-v1';
  const positionKey = 'mathlands-geometria-position-v1';
  const session = new Map();
  const sessionOnly = new Set();
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const portrait = person => `<span class="nw-portrait geo-face-${person.id}" aria-hidden="true"></span>`;

  function read(key) {
    if (sessionOnly.has(key)) return session.get(key);
    try {return JSON.parse(localStorage.getItem(key));}
    catch {return session.get(key);}
  }

  function sceneControls() {
    const buttons = [
      ['left','Rotate view left',icon('rotate',16)], ['right','Rotate view right',`<span class="nw-flip">${icon('rotate',16)}</span>`],
      ['out','Zoom out',icon('minus',15)], ['in','Zoom in',icon('plus',15)], ['expand','Expand valley view',icon('expand',16)]
    ];
    return buttons.map(([action,label,graphic]) =>
      `<button class="nw-tool" data-geo="${action}" aria-label="${label}" title="${label}">${graphic}</button>`).join('');
  }

  function screen() {
    const cards = crew.map(person => `<button class="nw-resident" data-visit="${person.id}" aria-label="Visit ${person.label} at ${person.place}">
      ${portrait(person)}<span><strong>${person.label}</strong><small>${person.place}</small></span>${icon('pin',16)}</button>`).join('');
    return `<header class="nw-header geo-header">
      <span class="geo-seal" aria-hidden="true">${icon('cube',32)}</span>
      <div><div class="eyebrow">Realm 05 · Plane and solid geometry</div><h1>Geometria</h1>
      <p class="sub">Rebuild an ancient temple, one stone face at a time.</p></div>
      <a class="btn-outline nw-lessons" href="#realm/5/lessons">${icon('book',16)} Realm lessons</a></header>
      <section class="nw-stage geo-stage" aria-label="Explore the 3D temple valley"><div class="nw-viewport">
      <canvas class="nw-canvas" tabindex="0" aria-label="Explore Geometria. Use WASD or the arrow keys to walk. Press Space to talk to a nearby crew member.">Use the crew buttons below to visit each character.</canvas>
      <div class="nw-place">${icon('pin',15)}<span data-place>Mosaic Court</span></div>
      <div class="nw-scene-tools">${sceneControls()}</div>
      <div class="nw-spot-message" role="status"></div><button class="nw-near" data-geo="talk" hidden></button></div>
      <div class="nw-controls"><div class="nw-controls-line"><span class="nw-desktop-hint"><kbd>WASD</kbd> Move</span>
      <span class="nw-desktop-hint"><kbd>Space</kbd> Talk</span><span>${icon('pin',14)} Select a character to visit</span></div>
      <button class="nw-help" data-geo="help">${icon('compass',15)} Controls</button></div></section>
      <div class="nw-dashboard"><section class="nw-mission geo-mission" aria-label="Current restoration task">
      <span class="nw-quest-crest">${icon('cube',25)}</span><div class="nw-mission-info"><div class="tinycap" data-progress></div>
      <h2 data-title></h2><p data-objective></p></div><button class="btn nw-goal" data-geo="goal"></button></section>
      <button class="fi-ledger-tile geo-notebook" data-geo="notebook"><span class="fi-ledger-icon">${icon('guide',24)}</span>
      <span><strong>Restoration journal</strong><small data-latest></small></span>${icon('right',15)}</button></div>
      <div class="section-heading geo-crew-heading"><h2>Temple crew</h2><small data-restored></small></div><div class="nw-residents geo-crew">${cards}</div>
      <dialog class="nw-dialog geo-dialog" aria-labelledby="geo-dialog-title"><button class="nw-close" aria-label="Close dialog" data-geo="close">${icon('cross',17)}</button>
      <header class="nw-dialog-top"></header><div class="nw-dialog-body"></div></dialog>`;
  }

  function notes(manifest) {
    return `<ol class="geo-notes">${crew.map(person => {
      const entry = manifest.find(record => record.station === person.id);
      return `<li class="${entry?'geo-recorded':''}"><span class="geo-note-mark">${icon(entry?'check':'pin',14)}</span><div>
        <small>${person.topic} · ${person.label}</small><h3>${escape(entry?.label || person.place)}</h3>
        ${entry ? `<strong>${escape(entry.display)}</strong><p>${escape(entry.description)}</p>
          <a href="#lesson/${encodeURIComponent(entry.lessonId)}">Explore the lesson</a>` : `<p>Visit ${person.place} to record this step.</p>`}
        </div></li>`;
    }).join('')}</ol>`;
  }

  window.mountGeometria = function mountGeometria(root, options) {
    const relayStation = options.relayStation;
    root.innerHTML = screen();
    const find = selector => root.querySelector(selector);
    const canvas = find('canvas'), stage = find('.geo-stage'), dialog = find('dialog');
    const body = find('.nw-dialog-body'), heading = find('.nw-dialog-top');
    const events = new AbortController();
    const listen = (target,name,callback) => target.addEventListener(name,callback,{signal:events.signal});
    let scene, art, expedition, state, nextStop, nearId, nextVisit, origin, messageTimer;
    let revealPending = false;
    let geometry = '', expanded = false, disposed = false, storageFailed = false;

    function save(key,value) {
      session.set(key,value);
      try {
        localStorage.setItem(key,JSON.stringify(value));
        sessionOnly.delete(key);
      }
      catch {
        sessionOnly.add(key);
        if (!storageFailed) options.notify('Progress will be kept for this session.');
        storageFailed = true;
      }
    }
    function saveProgress(data) {
      // A draft from another tab may have been saved since this meeting opened.
      // Keep the records earned on either temple project.
      const prior = read(runKey);
      if (prior?.version === data.version && prior.runs) {
        for (const [id, current] of Object.entries(data.runs)) {
          const earlier = prior.runs[id];
          if (!earlier) continue;
          const previousTrace = earlier.templates;
          const keepEarlier = Array.isArray(previousTrace) && previousTrace.length <= 2 &&
            previousTrace.length > current.templates.length && current.templates.every((kind,i) => previousTrace[i] === kind);
          const templates = keepEarlier ? previousTrace : current.templates;
          data.runs[id] = {...earlier, ...current, templates};
        }
      }
      save(runKey,data);
    }
    function restore(data) {
      return window.createGeometriaExpedition({saved:data,onSave:saveProgress,onComplete:options.onComplete});
    }
    function refresh() {
      const previous = state;
      state = expedition.view();
      if (previous && state.restoredIds.some(id => !previous.restoredIds.includes(id))) revealPending = true;
      const restored = state.restoredIds.length === 2;
      nextStop = restored ? null : state.activeId || (state.restoredIds.length === 1 ? 'mosaic' : null);
      const person = people.get(nextStop), last = state.manifest.at(-1);
      find('[data-progress]').textContent = restored ? 'Temple restoration · complete' :
        `${state.routeLabel || 'Temple restoration'} · ${state.completed} of ${state.total} steps`;
      find('[data-title]').textContent = restored ? 'The ancient temple is restored' : state.title;
      find('[data-objective]').textContent = restored ? 'Visit the Sun Lantern and Moon Gate, or open your journal to see how both stones fit.' : state.objective;
      find('[data-latest]').textContent = last ? last.display : 'Start with Iris at Mosaic Court';
      find('[data-restored]').textContent = `${state.restoredIds.length} of 2 temple pieces restored`;
      find('[data-geo="goal"]').innerHTML = person ? icon('pin',15)+'Visit '+person.label : icon('guide',15)+'Open journal';
      for (const card of root.querySelectorAll('[data-visit]')) {
        if (card.dataset.visit === nextStop) card.setAttribute('aria-current','step');
        else card.removeAttribute('aria-current');
      }
      const key = [state.routeId, state.completed, ...state.restoredIds].join('/');
      if (art && geometry !== key) {
        art.setProgress(state);
        scene?.refreshWorld();
      }
      geometry = key;
      scene?.setActive(relayStation?.id || nextStop);
      if (!dialog.open) revealTemple();
    }
    function revealTemple() {
      if (!revealPending) return;
      revealPending = false;
      art?.restoreTemple();
      // Repaint the newly installed stone even with motion turned off.
      scene?.setActive(relayStation?.id || nextStop);
    }
    function showPlace(position) {
      const nearby = crew.find(person=>Math.hypot(person.x-position.x,person.z-position.z)<4.5);
      find('[data-place]').textContent = nearby?.place || 'Temple gardens';
    }
    function moved(position) {
      showPlace(position);
      save(positionKey,position);
    }
    function near(id) {
      nearId = id;
      const person = people.get(id), button = find('[data-geo="talk"]');
      button.hidden = !person;
      if (person) button.innerHTML = icon('person',15)+'Talk to '+person.label;
    }
    function blocked() {
      const message = find('.nw-spot-message');
      clearTimeout(messageTimer);
      message.textContent = 'Choose a spot on the garden path, or select a crew member.';
      messageTimer = setTimeout(()=>{message.textContent='';},3200);
    }
    function open(title,kicker,graphic) {
      origin = document.activeElement;
      heading.innerHTML = `${graphic}<div><div class="tinycap">${kicker}</div><h2 id="geo-dialog-title">${title}</h2></div>`;
      body.replaceChildren();
      dialog.showModal();
      dialog.scrollTop = 0;
    }
    function clearWorkshopEvents() {
      body.onclick = body.oninput = body.onchange = body.onkeydown = null;
    }
    function meet(id,returnFocus) {
      const person = people.get(id);
      if (!person || disposed || document.querySelector('dialog[open]')) return;
      if (relayStation?.id === id) return relayStation.onArrive(returnFocus);
      open(person.label,`${person.place} · ${person.role}`,portrait(person));
      expedition.station(id,body,{close:()=>dialog.close(), update:refresh, travel:requestVisit});
    }
    function visit(id,returnFocus=document.activeElement) {
      const person = people.get(id);
      if (!person || disposed) return;
      if (scene) {
        canvas.focus({preventScroll:true});
        if (!scene.goTo(id,returnFocus)) blocked();
      } else {
        moved({x:person.x,z:person.z});
        meet(id,returnFocus);
      }
    }
    function requestVisit(id) {
      if (people.has(id)) {
        nextVisit = id;
        dialog.close();
      }
    }
    function notebook() {
      open('Restoration journal','Geometria',`<span class="nw-book-mark">${icon('guide',24)}</span>`);
      const archived = (state.expeditions || []).filter(run=>run.routeId!==state.routeId);
      const previous = archived.map(run=>`<details class="geo-archive"><summary>${escape(run.routeLabel)}${state.restoredIds.includes(run.routeId) ? ' · restored' : ''}</summary>${notes(run.manifest)}</details>`).join('');
      const next = people.get(nextStop) || crew[0];
      const hint = state.completed === 0 ? 'Meet Iris at Mosaic Court to study the temple tiles.' :
        state.restoredIds.length === 1 && !state.activeId ? 'Iris has a second carving for you at Mosaic Court.' : '';
      body.innerHTML = `<p class="nw-log-summary">${escape(state.routeLabel || 'Temple restoration')} · ${state.completed} of ${state.total} steps recorded</p>
        ${hint ? `<p class="geo-journal-hint">${hint}</p>` : ''}${notes(state.manifest)}${previous}${state.restoredIds.length < 2 ? `<button class="btn geo-notes-visit" data-geo="resume">${icon('pin',15)}Visit ${next.label}</button>` : ''}`;
    }
    function controls() {
      open('Valley controls','Geometria',`<span class="nw-book-mark">${icon('compass',24)}</span>`);
      body.innerHTML = `<dl class="nw-key-guide">
        <div><dt>Walk the paths</dt><dd>Tap or click the ground to walk. With the valley view focused, use WASD or the arrow keys.</dd></div>
        <div><dt>Visit the crew</dt><dd>Select a name in the valley or a crew card to walk there and talk. Use Space or Enter when standing nearby.</dd></div>
        <div><dt>Look around</dt><dd>Drag to rotate or use Q and E. Pinch to zoom or use the + and − buttons.</dd></div>
        <div><dt>Check your work</dt><dd>Your restoration journal keeps Iris’s sketches, Bram’s model, and Sela’s temple records.</dd></div></dl>`;
    }
    function toggleExpanded() {
      expanded = !expanded;
      stage.classList.toggle('nw-expanded',expanded);
      document.body.classList.toggle('nw-no-scroll',expanded);
      const button = find('[data-geo="expand"]');
      button.setAttribute('aria-pressed',String(expanded));
      button.title = expanded ? 'Close expanded valley view' : 'Expand valley view';
      button.setAttribute('aria-label',button.title);
      button.innerHTML = icon(expanded?'cross':'expand',16);
      scene?.resize();
      canvas.focus({preventScroll:true});
    }

    expedition = restore(read(runKey));
    refresh();
    try {
      art = window.createGeometriaArt(state);
      const saved = read(positionKey);
      const initial = saved && Number.isFinite(saved.x) && Number.isFinite(saved.z) && art.isWalkable(saved.x,saved.z) ? saved : spawn;
      showPlace(initial);
      scene = window.mountMathlandsScene(canvas,{art,theme:'geometria',initial,spawn,entities:crew,
        reducedMotion:options.reducedMotion,onMove:moved,onNear:near,onInteract:meet,onBlocked:blocked});
      scene.setActive(relayStation?.id || nextStop);
    } catch (error) {
      console.error('The 3D temple valley could not start.',error);
      scene?.destroy();
      scene = null;
      stage.hidden = true;
      options.notify('Select a temple crew card to visit a workshop on this device.');
    }
    const actions = {
      left:()=>scene?.rotate(-1), right:()=>scene?.rotate(1), in:()=>scene?.zoomBy(1), out:()=>scene?.zoomBy(-1),
      expand:toggleExpanded, talk:()=>meet(nearId), help:controls, notebook, close:()=>dialog.close(),
      goal:()=>nextStop?visit(nextStop):notebook(), resume:()=>requestVisit(nextStop || 'mosaic')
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
      else if (Object.hasOwn(actions,button.dataset.geo)) actions[button.dataset.geo]();
    });
    listen(dialog,'close',()=>{
      clearWorkshopEvents();
      if (origin?.isConnected) origin.focus({preventScroll:true});
      origin = null;
      revealTemple();
      const destination = nextVisit;
      nextVisit = null;
      if (destination) visit(destination);
    });
    listen(window,'keydown',event=>{
      if (expanded && event.key === 'Escape' && !document.querySelector('dialog[open]')) toggleExpanded();
    });
    listen(window,'storage',event=>{
      if (event.key !== runKey || !event.newValue) return;
      const saved = read(runKey);
      if (!saved) return;
      if (dialog.open) {nextVisit = null; dialog.close();}
      expedition = restore(saved);
      refresh();
    });
    return {
      visitRelay(returnFocus) { if (relayStation) visit(relayStation.id,returnFocus); },
      destroy(){
        disposed = true;
        events.abort();
        clearWorkshopEvents();
        clearTimeout(messageTimer);
        if (dialog.open) dialog.close();
        scene?.destroy();
        document.body.classList.remove('nw-no-scroll');
      }
    };
  };
})();
