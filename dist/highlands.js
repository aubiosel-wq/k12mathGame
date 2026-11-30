(function () {
  'use strict';

  const crew = [
    {id:'survey', label:'Tavi', role:'Trail keeper', place:'Lantern Meadow', x:-9, z:4, topic:'Pattern'},
    {id:'forge', label:'Orin', role:'Lift engineer', place:'Gearworks', x:0, z:-5, topic:'Equation'},
    {id:'lift', label:'Luma', role:'Lift operator', place:'Summit Lift', x:9, z:4, topic:'Dispatch'}
  ].map(person => ({...person, kind:person.id, type:'npc'}));
  const people = new Map(crew.map(person => [person.id,person]));
  const spawn = {x:-6,z:4};
  const runKey = 'mathlands-highlands-expedition-v1';
  const positionKey = 'mathlands-highlands-position-v1';
  const session = new Map();
  const sessionOnly = new Set();
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const portrait = person => `<span class="nw-portrait ah-face-${person.id}" aria-hidden="true"></span>`;

  function read(key) {
    if (sessionOnly.has(key)) return session.get(key);
    try {return JSON.parse(localStorage.getItem(key)) ?? session.get(key);}
    catch {return session.get(key);}
  }

  function sceneControls() {
    const buttons = [
      ['left','Rotate view left',icon('rotate',16)], ['right','Rotate view right',`<span class="nw-flip">${icon('rotate',16)}</span>`],
      ['out','Zoom out',icon('minus',15)], ['in','Zoom in',icon('plus',15)], ['expand','Expand mountain view',icon('expand',16)]
    ];
    return buttons.map(([action,label,graphic]) =>
      `<button class="nw-tool" data-ah="${action}" aria-label="${label}" title="${label}">${graphic}</button>`).join('');
  }

  function screen() {
    const cards = crew.map(person => `<button class="nw-resident" data-visit="${person.id}" aria-label="Visit ${person.label} at ${person.place}">
      ${portrait(person)}<span><strong>${person.label}</strong><small>${person.place}</small></span>${icon('pin',16)}</button>`).join('');
    return `<header class="nw-header ah-header">
      <div><div class="eyebrow">Realm 04 · Patterns and equations</div><h1>Algebra Highlands</h1>
      <p class="sub">Help the mountain crew send a supply car to the summit.</p></div>
      <a class="btn-outline nw-lessons" href="#realm/4/lessons">${icon('book',16)} Realm lessons</a></header>
      <section class="nw-stage ah-stage" aria-label="Explore the 3D highlands"><div class="nw-viewport">
      <canvas class="nw-canvas" tabindex="0" aria-label="Explore Algebra Highlands. Use WASD or the arrow keys to walk. Press Space to talk to a nearby crew member.">Use the crew buttons below to visit each character.</canvas>
      <div class="nw-place">${icon('pin',15)}<span data-place>Lantern Meadow</span></div>
      <div class="nw-scene-tools">${sceneControls()}</div>
      <div class="nw-spot-message" role="status"></div><button class="nw-near" data-ah="talk" hidden></button></div>
      <div class="nw-controls"><div class="nw-controls-line"><span class="nw-desktop-hint"><kbd>WASD</kbd> Move</span>
      <span class="nw-desktop-hint"><kbd>Space</kbd> Talk</span><span>${icon('pin',14)} Select a character to visit</span></div>
      <button class="nw-help" data-ah="help">${icon('compass',15)} Controls</button></div></section>
      <div class="nw-dashboard"><section class="nw-mission ah-mission" aria-label="Current lift task">
      <span class="nw-quest-crest">${icon('mountain',25)}</span><div class="nw-mission-info"><div class="tinycap" data-progress></div>
      <h2 data-title></h2><p data-objective></p></div><button class="btn nw-goal" data-ah="goal"></button></section>
      <button class="fi-ledger-tile ah-notebook" data-ah="notebook"><span class="fi-ledger-icon">${icon('guide',24)}</span>
      <span><strong>Lift notebook</strong><small data-latest></small></span>${icon('right',15)}</button></div>
      <div class="section-heading"><h2>Mountain crew</h2></div><div class="nw-residents ah-crew">${cards}</div>
      <dialog class="nw-dialog ah-dialog" aria-labelledby="ah-dialog-title"><button class="nw-close" aria-label="Close dialog" data-ah="close">${icon('cross',17)}</button>
      <header class="nw-dialog-top"></header><div class="nw-dialog-body"></div></dialog>`;
  }

  function notes(manifest) {
    return `<ol class="ah-notes">${crew.map(person => {
      const entry = manifest.find(record => record.station === person.id);
      return `<li class="${entry?'ah-recorded':''}"><span class="ah-note-mark">${icon(entry?'check':'pin',14)}</span><div>
        <small>${person.topic} · ${person.label}</small><h3>${escape(entry?.label || person.place)}</h3>
        ${entry ? `<strong>${escape(entry.display)}</strong><p>${escape(entry.description)}</p>
          <a href="#lesson/${encodeURIComponent(entry.lessonId)}">Explore the lesson</a>` : `<p>Visit ${person.place} to record this step.</p>`}
        </div></li>`;
    }).join('')}</ol>`;
  }

  window.mountAlgebraHighlands = function mountAlgebraHighlands(root, options) {
    const relayStation = options.relayStation;
    root.innerHTML = screen();
    const find = selector => root.querySelector(selector);
    const canvas = find('canvas'), stage = find('.ah-stage'), dialog = find('dialog');
    const body = find('.nw-dialog-body'), heading = find('.nw-dialog-top');
    const events = new AbortController();
    const listen = (target,name,callback) => target.addEventListener(name,callback,{signal:events.signal});
    let scene, art, expedition, state, nearId, nextVisit, origin, messageTimer;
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
      // Earned records on either line stay in the notebook when drafts change.
      const prior = read(runKey);
      if (prior?.version === data.version && prior.runs) {
        for (const id of Object.keys(data.runs)) data.runs[id] = {...prior.runs[id], ...data.runs[id]};
      }
      save(runKey,data);
    }
    function restore(data) {
      return window.createHighlandsExpedition({saved:data,onSave:saveProgress,onComplete:options.onComplete});
    }
    function refresh() {
      state = expedition.view();
      const person = people.get(state.activeId), last = state.manifest.at(-1);
      find('[data-progress]').textContent = `${state.routeLabel || 'Summit supply run'} · ${state.completed} of ${state.total} steps`;
      find('[data-title]').textContent = state.title;
      find('[data-objective]').textContent = state.objective;
      find('[data-latest]').textContent = last ? last.display : 'Pattern, equation, dispatch';
      find('[data-ah="goal"]').innerHTML = person ? icon('pin',15)+'Visit '+person.label : icon('guide',15)+'Review the run';
      for (const card of root.querySelectorAll('[data-visit]')) {
        if (card.dataset.visit === state.activeId) card.setAttribute('aria-current','step');
        else card.removeAttribute('aria-current');
      }
      const key = `${state.routeId}/${state.completed}`;
      if (art && geometry !== key) {
        art.setProgress(state);
        scene?.refreshWorld();
      }
      geometry = key;
      scene?.setActive(relayStation?.id || state.activeId);
    }
    function showPlace(position) {
      const nearby = crew.find(person=>Math.hypot(person.x-position.x,person.z-position.z)<4.5);
      find('[data-place]').textContent = nearby?.place || 'Highland trail';
    }
    function moved(position) {
      showPlace(position);
      save(positionKey,position);
    }
    function near(id) {
      nearId = id;
      const person = people.get(id), button = find('[data-ah="talk"]');
      button.hidden = !person;
      if (person) button.innerHTML = icon('person',15)+'Talk to '+person.label;
    }
    function blocked() {
      const message = find('.nw-spot-message');
      clearTimeout(messageTimer);
      message.textContent = 'Choose a spot on the trail, or select a crew member.';
      messageTimer = setTimeout(()=>{message.textContent='';},3200);
    }
    function open(title,kicker,graphic) {
      origin = document.activeElement;
      heading.innerHTML = `${graphic}<div><div class="tinycap">${kicker}</div><h2 id="ah-dialog-title">${title}</h2></div>`;
      body.replaceChildren();
      dialog.showModal();
      dialog.scrollTop = 0;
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
      open('Lift notebook','Algebra Highlands',`<span class="nw-book-mark">${icon('guide',24)}</span>`);
      const archived = (state.expeditions || []).filter(run=>run.routeId!==state.routeId);
      const previous = archived.map(run=>`<details class="ah-archive"><summary>${escape(run.routeLabel)} · completed run</summary>${notes(run.manifest)}</details>`).join('');
      const next = people.get(state.activeId) || crew[0];
      body.innerHTML = `<p class="nw-log-summary">${escape(state.routeLabel || 'Summit supply run')} · ${state.completed} of ${state.total} steps recorded</p>
        ${notes(state.manifest)}${previous}<button class="btn ah-notes-visit" data-ah="resume">${icon('pin',15)}Visit ${next.label}</button>`;
    }
    function controls() {
      open('Mountain controls','Algebra Highlands',`<span class="nw-book-mark">${icon('compass',24)}</span>`);
      body.innerHTML = `<dl class="nw-key-guide">
        <div><dt>Walk the trail</dt><dd>Tap or click the ground to walk. With the mountain view focused, use WASD or the arrow keys.</dd></div>
        <div><dt>Visit the crew</dt><dd>Select a name on the mountain or a crew card to walk there and talk. Use Space or Enter when standing nearby.</dd></div>
        <div><dt>Look around</dt><dd>Drag to rotate or use Q and E. Pinch to zoom or use the + and − buttons.</dd></div>
        <div><dt>Check your work</dt><dd>The lift notebook keeps your observations, lift equation, and dispatch record together.</dd></div></dl>`;
    }
    function toggleExpanded() {
      expanded = !expanded;
      stage.classList.toggle('nw-expanded',expanded);
      document.body.classList.toggle('nw-no-scroll',expanded);
      const button = find('[data-ah="expand"]');
      button.title = expanded ? 'Close expanded mountain view' : 'Expand mountain view';
      button.setAttribute('aria-label',button.title);
      button.innerHTML = icon(expanded?'cross':'expand',16);
      scene?.resize();
      canvas.focus({preventScroll:true});
    }

    expedition = restore(read(runKey));
    refresh();
    try {
      art = window.createHighlandsArt(state);
      const saved = read(positionKey);
      const initial = saved && Number.isFinite(saved.x) && Number.isFinite(saved.z) && art.isWalkable(saved.x,saved.z) ? saved : spawn;
      showPlace(initial);
      scene = window.mountMathlandsScene(canvas,{art,theme:'highlands',initial,spawn,entities:crew,
        reducedMotion:options.reducedMotion,onMove:moved,onNear:near,onInteract:meet,onBlocked:blocked});
      scene.setActive(relayStation?.id || state.activeId);
    } catch (error) {
      console.error('The 3D highlands could not start.',error);
      stage.hidden = true;
      options.notify('Use the mountain crew cards to explore on this device.');
    }
    const actions = {
      left:()=>scene?.rotate(-1), right:()=>scene?.rotate(1), in:()=>scene?.zoomBy(1), out:()=>scene?.zoomBy(-1),
      expand:toggleExpanded, talk:()=>meet(nearId), help:controls, notebook, close:()=>dialog.close(),
      goal:()=>state.activeId?visit(state.activeId):notebook(), resume:()=>requestVisit(state.activeId || 'survey')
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
      else if (Object.hasOwn(actions,button.dataset.ah)) actions[button.dataset.ah]();
    });
    listen(dialog,'close',()=>{
      body.onclick = body.oninput = body.onchange = null;
      if (origin?.isConnected) origin.focus({preventScroll:true});
      origin = null;
      if (state.completed === state.total) art?.depart();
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
      if (dialog.open) {nextVisit=null; dialog.close();}
      expedition = restore(saved);
      refresh();
      if (!dialog.open && state.completed === state.total) art?.depart();
    });
    return {
      visitRelay(returnFocus) { if (relayStation) visit(relayStation.id,returnFocus); },
      destroy(){
        events.abort();
        clearTimeout(messageTimer);
        if (dialog.open) dialog.close();
        scene?.destroy();
        disposed = true;
        document.body.classList.remove('nw-no-scroll');
      }
    };
  };
})();
