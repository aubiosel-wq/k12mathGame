// Numberwood's exploration view owns the scene and its lifetime on the atlas route.
(() => {
  'use strict';

  const questKey = 'mathlands-numberwood-quests-v1';
  const positionKey = 'mathlands-numberwood-camera-v1';
  const escape = value => String(value ?? '').replace(/[&<>"']/g, character =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[character]));
  const residents = {
    keeper: {name: 'Pip', role: 'Orchard keeper', place: 'Apple orchard'},
    miller: {name: 'Nell', role: 'Miller', place: 'Windmill field'},
    trader: {name: 'Tavi', role: 'Market trader', place: 'Market square'}
  };
  const pictures = {
    apple: '<path d="M12 6c-.5-2 .8-4 2.4-5" fill="none" stroke="#765439" stroke-width="1.8"/><path d="M13 5q2-5 7-4-1 5-7 4Z" fill="#6c904e"/><path d="M12 7C4 2 1 11 5 18c2 4 4 4 7 3 4 1 6 1 8-4 3-7 0-14-8-10Z" fill="#c95642" stroke="#914a35"/><path d="M6.5 12q0-2 2-3" fill="none" stroke="#f5b89b" stroke-width="2" stroke-linecap="round"/>',
    wheat: '<path d="m5 22 13-19" fill="none" stroke="#906a2e" stroke-width="1.8"/><g fill="#d6a843" stroke="#a87a2e" stroke-width=".7"><path d="M8 17q-6-2-5-7 5 1 5 7Zm3-5q-4-2-3-7 4 2 3 7Zm3-4q-3-3-1-7 4 3 1 7Zm-6 9q3-6 9-5-2 6-9 5Zm3-5q4-5 9-4-2 5-9 4Zm4-5q2-5 7-5-1 5-7 5Z"/></g>',
    coin: '<ellipse cx="12" cy="13" rx="9" ry="9.5" fill="#a87627" stroke="#8c692d"/><ellipse cx="11.4" cy="11.6" rx="8.5" ry="9" fill="#edc66b" stroke="#ab8535"/><ellipse cx="11.4" cy="11.6" rx="6.3" ry="6.7" fill="none" stroke="#c6a04c"/><path d="m11.5 6 1.6 3.9 3.9 1.6-3.9 1.6-1.6 3.9-1.6-3.9L6 11.5l3.9-1.6Z" fill="#ae843d"/>'
  };
  const itemArt = key => '<svg class="nw-item-art" aria-hidden="true" viewBox="0 0 24 24">'+pictures[key]+'</svg>';
  const portrait = id => '<span aria-hidden="true" class="nw-portrait nw-face-'+id+'"></span>';
  const control = (action, label, symbol) =>
    '<button type="button" class="nw-tool" data-nw="'+action+'" aria-label="'+label+'" title="'+label+'">'+symbol+'</button>';

  function screen() {
    const characters = Object.entries(residents).map(([id, npc]) =>
      '<button class="nw-resident" data-trip="'+id+'" aria-label="Walk to '+npc.name+', '+npc.role+'">'+
      portrait(id)+'<span><strong>'+npc.name+'</strong><small>'+npc.role+'</small></span>'+icon('pin',15)+'</button>'
    ).join('');
    return `
      <header class="nw-header">
        <div><div class="eyebrow">Realm 01 · Number sense</div><h1>Numberwood</h1>
        <p class="sub">Gather, group, and trade with the people of the village.</p></div>
        <a class="btn-outline nw-lessons" href="#realm/1/lessons">${icon('book',16)} Realm lessons</a>
      </header>
      <section class="nw-stage" aria-label="Explore the 3D village">
        <div class="nw-viewport">
          <canvas class="nw-canvas" tabindex="0" aria-label="Numberwood 3D village. Use the arrow keys or W A S D to move. Press Space to interact. The quest and villager buttons also provide navigation.">Use the quest and villager controls below to visit locations.</canvas>
          <div class="nw-place">${icon('pin',15)}<span data-nw-place>Village green</span></div>
          <div class="nw-scene-tools">
            ${control('turn-left','Rotate view left',icon('rotate',16))}
            ${control('turn-right','Rotate view right','<span class="nw-flip">'+icon('rotate',16)+'</span>')}
            <span></span>${control('zoom-out','Zoom out',icon('minus',16))}${control('zoom-in','Zoom in',icon('plus',16))}
            ${control('expand','Expand village view',icon('expand',15))}
          </div>
          <div class="nw-spot-message" data-nw-message role="status"></div>
          <button data-nw="near" class="nw-near" hidden></button>
        </div>
        <div class="nw-controls">
          <div class="nw-controls-line"><span class="nw-desktop-hint"><kbd>WASD</kbd> Move</span><span class="nw-desktop-hint"><kbd>Space</kbd> Interact</span>
          <span class="nw-point-hint">${icon('pin',14)} Select a place to walk there</span></div>
          <button class="nw-help" data-nw="controls">${icon('compass',15)} Controls</button>
        </div>
      </section>
      <div class="nw-dashboard">
        <section class="nw-mission" aria-label="Current village quest">
          <span class="nw-quest-crest">${icon('flag',26)}</span>
          <div class="nw-mission-info"><div class="tinycap" data-nw-counter></div>
            <h2 data-nw-title></h2><p data-nw-objective></p></div>
          <button class="btn nw-goal" data-nw="goal"></button>
        </section>
        <section class="nw-bag"><div class="tinycap">${icon('layers',14)} Satchel</div><div data-nw-items></div></section>
      </div>
      <div class="section-heading nw-villager-heading"><h2>Village folk</h2>
        <button class="text-button" data-nw="log">${icon('book',15)} Village quest log</button></div>
      <div class="nw-residents">${characters}</div>
      <dialog class="nw-dialog" aria-labelledby="nw-dialog-title">
        <button type="button" class="nw-close" data-nw="close" aria-label="Close dialog">${icon('cross',18)}</button>
        <div class="nw-dialog-top"></div><div class="nw-dialog-body"></div>
      </dialog>`;
  }

  const load = key => {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); }
    catch { return null; }
  };

  window.mountNumberwood = function mountNumberwood(root, options) {
    const relayStation = options.relayStation;
    root.innerHTML = screen();
    const el = selector => root.querySelector(selector);
    const canvas = el('.nw-canvas'), stage = el('.nw-stage'), modal = el('.nw-dialog');
    const body = el('.nw-dialog-body'), modalHeader = el('.nw-dialog-top');
    const abort = new AbortController();
    const listen = (target, name, callback) => target.addEventListener(name, callback, {signal: abort.signal});
    let scene, quests, view, nearest = null, expanded = false;
    let feedbackTimer, cameraTimer, lastPosition = null, origin = null, stopped = false;
    let storageWarning = false;
    const save = (key, data) => {
      try { localStorage.setItem(key, JSON.stringify(data)); }
      catch {
        if (!storageWarning) options.notify('Village progress is available for this session. Browser storage is unavailable.');
        storageWarning = true;
      }
    };
    function makeQuests(saved) {
      return window.createNumberwoodQuests({
        grade: options.grade, saved,
        onSave: data => save(questKey, data),
        onComplete: options.onComplete
      });
    }
    quests = makeQuests(load(questKey));

    function showMessage(message) {
      clearTimeout(feedbackTimer);
      el('[data-nw-message]').textContent = message || '';
      if (message) feedbackTimer = setTimeout(() => { el('[data-nw-message]').textContent = ''; }, 3050);
    }
    function near(id) {
      nearest = id;
      const button = el('[data-nw="near"]');
      const target = view?.entities.find(entity => entity.id === id);
      button.hidden = !target;
      if (target) button.innerHTML = (target.type === 'npc' ? icon('person',15) : itemArt(target.type)) +
        (target.type === 'npc' ? 'Talk to '+residents[target.kind].name : 'Gather '+target.type);
    }
    function place(position) {
      if (!position) return;
      lastPosition = position;
      const name = position.x < -5 ? 'Apple orchard' : position.z < -3 ? 'Windmill field' :
        position.x > 6 ? 'Market square' : 'Village green';
      el('[data-nw-place]').textContent = name;
      clearTimeout(cameraTimer);
      cameraTimer = setTimeout(() => save(positionKey, position), 350);
    }
    function refresh() {
      view = quests.view();
      el('[data-nw-counter]').textContent = view.completeCount === view.total ? 'Village story complete' :
        'Village quest '+(view.completeCount+1)+' of '+view.total;
      el('[data-nw-title]').textContent = view.title;
      el('[data-nw-objective]').textContent = view.objective;
      const target = view.entities.find(entity => entity.id === (view.nextTarget || view.activeId));
      const goal = el('[data-nw="goal"]');
      if (target) {
        const name = target.type === 'npc' ? 'Visit '+residents[target.kind].name :
          target.type === 'apple' ? 'Find an apple' : 'Find wheat';
        goal.innerHTML = icon('pin',15)+escape(name);
      } else goal.innerHTML = icon('book',15)+'Quest log';
      el('[data-nw-items]').innerHTML = [['apple','Apples'],['wheat','Wheat'],['coin','Coins']].map(([key, name]) => {
        const quantity = view.inventory[key];
        const content = itemArt(key)+'<span><b>'+escape(quantity)+'</b><small>'+name+'</small></span>';
        if (key === 'coin') return '<div class="nw-item">'+content+'</div>';
        const action = key === 'apple' ? 'Gather apples' : 'Gather wheat';
        return '<button class="nw-item nw-gather" data-gather="'+key+'" aria-label="'+action+
          '. '+quantity+' in your satchel" title="'+action+'">'+content+'</button>';
      }).join('');
      scene?.setEntities(view.entities);
      scene?.setActive(relayStation?.id || view.nextTarget || view.activeId || null);
      near(nearest);
    }
    function closeModal() {
      if (modal.open) modal.close();
    }
    function openModal(title, kicker, face) {
      if (!modal.open) origin = document.activeElement;
      modalHeader.innerHTML = (face ? portrait(face) : '<span class="nw-book-mark">'+icon(kicker === 'Explorer controls'?'compass':'book',29)+'</span>')+
        '<div><div class="tinycap">'+escape(kicker)+'</div><h2 id="nw-dialog-title">'+escape(title)+'</h2></div>';
      body.replaceChildren();
      if (!modal.open) modal.showModal();
      modal.scrollTop = 0;
    }
    function interact(id,returnFocus) {
      if (stopped || modal.open || document.querySelector('dialog[open]')) return;
      const target = view.entities.find(entity => entity.id === id);
      if (!target) return;
      if (relayStation?.id === id) return relayStation.onArrive(returnFocus);
      const result = quests.interact(id);
      refresh();
      if (result?.dialog && target.type === 'npc') {
        const npc = residents[target.kind];
        openModal(npc.name, npc.role+' · '+npc.place, target.kind);
        quests.dialog(body, closeModal, refresh);
      } else if (result?.message) showMessage(result.message);
    }
    function travel(id,returnFocus=document.activeElement) {
      if (!id) return;
      if (scene) {
        canvas.focus({preventScroll:true});
        if (!scene.goTo(id,returnFocus)) showMessage('Try walking back to the village path.');
      } else interact(id,returnFocus);
    }
    function log() {
      openModal('Village quest log', 'Numberwood');
      const list = view.quests.map((quest, index) =>
        '<li class="'+(quest.done?'nw-log-done':quest.active?'nw-log-current':'')+'"><span class="nw-log-dot">'+
        (quest.done?icon('check',14):index+1)+'</span><span>'+escape(quest.title)+'</span><small>'+
        (quest.done?'Complete':quest.active?'Current':'Upcoming')+'</small></li>').join('');
      body.innerHTML = '<p class="nw-log-summary">'+view.completeCount+' of '+view.total+' quests complete · '+escape(view.difficulty)+'</p>'+
        '<ol class="nw-quest-list">'+list+'</ol><div class="nw-log-foot"><a class="text-button" href="#realm/1/lessons">'+icon('book',15)+'Browse Numberwood lessons</a></div>';
    }
    function controls() {
      openModal('Getting around', 'Explorer controls');
      body.innerHTML = '<dl class="nw-key-guide">'+
        '<div><dt>Walk</dt><dd>Click or tap the ground, or focus the village and use the arrow keys or WASD.</dd></div>'+
        '<div><dt>Gather or talk</dt><dd>Select an object or villager to walk over and interact. When you are nearby, you can also press Space or Enter.</dd></div>'+
        '<div><dt>Look around</dt><dd>Use Q and E to rotate the view. Use the + and − controls to zoom.</dd></div>'+
        '<div><dt>Follow a quest</dt><dd>The button beside your current quest walks you to your next stop. The village folk below the scene can guide you too.</dd></div></dl>';
    }
    function toggleExpand() {
      expanded = !expanded;
      stage.classList.toggle('nw-expanded', expanded);
      document.body.classList.toggle('nw-no-scroll', expanded);
      const button = el('[data-nw="expand"]');
      button.setAttribute('aria-label', expanded ? 'Close expanded village view' : 'Expand village view');
      button.title = button.getAttribute('aria-label');
      button.innerHTML = icon(expanded ? 'cross':'expand',16);
      scene?.resize();
      canvas.focus({preventScroll:true});
    }

    refresh();
    try {
      scene = window.mountNumberwoodScene(canvas, {
        entities: view.entities, initial: load(positionKey) || {x:0,z:5}, reducedMotion: options.reducedMotion,
        onNear: near, onMove: place, onInteract: interact
      });
      scene.setActive(relayStation?.id || view.nextTarget || view.activeId || null);
    } catch (error) {
      // The destination controls also support browsers that cannot create a canvas.
      console.error('Numberwood scene could not start.', error);
      stage.hidden = true;
      options.notify('Use the quest and villager buttons to explore Numberwood on this device.');
    }

    listen(root, 'click', event => {
      if (event.target === modal) {
        const box = modal.getBoundingClientRect();
        if (event.clientX < box.left || event.clientX > box.right ||
            event.clientY < box.top || event.clientY > box.bottom) closeModal();
        return;
      }
      const target = event.target.closest('button');
      if (!target || target.disabled) return;
      if (target.dataset.gather) {
        const crops = view.collectibles.filter(crop => crop.type === target.dataset.gather);
        const here = lastPosition || {x:0,z:5};
        crops.sort((a,b) => Math.hypot(a.x-here.x,a.z-here.z)-Math.hypot(b.x-here.x,b.z-here.z));
        if (crops.length) travel(crops[0].id);
        return;
      }
      if (target.dataset.trip) { travel(target.dataset.trip); return; }
      switch (target.dataset.nw) {
        case 'close': closeModal(); break;
        case 'near': if (nearest) interact(nearest); break;
        case 'goal': if (view.nextTarget || view.activeId) travel(view.nextTarget || view.activeId); else log(); break;
        case 'log': log(); break;
        case 'controls': controls(); break;
        case 'turn-left': scene?.rotate(-1); break;
        case 'turn-right': scene?.rotate(1); break;
        case 'zoom-out': scene?.zoomBy(-1); break;
        case 'zoom-in': scene?.zoomBy(1); break;
        case 'expand': toggleExpand(); break;
      }
    });
    listen(modal, 'close', () => {
      body.onclick = null;
      const focus = origin?.isConnected && typeof origin.focus === 'function' ? origin : canvas;
      focus.focus({preventScroll:true});
      origin = null;
    });
    listen(window, 'keydown', event => {
      if (event.key === 'Escape' && expanded && !document.querySelector('dialog[open]')) toggleExpand();
    });
    listen(window, 'storage', event => {
      if (event.key === questKey && event.newValue) {
        let current;
        try { current = JSON.parse(event.newValue); } catch { return; }
        closeModal();
        quests = makeQuests(current);
        refresh();
      }
    });
    listen(window, 'pagehide', () => { if (lastPosition) save(positionKey, lastPosition); });
    return {
      visitRelay(returnFocus) { if (relayStation) travel(relayStation.id,returnFocus); },
      destroy() {
        stopped = true;
        abort.abort();
        if (modal.open) modal.close();
        document.body.classList.remove('nw-no-scroll');
        clearTimeout(feedbackTimer);
        clearTimeout(cameraTimer);
        scene?.destroy();
        if (lastPosition) save(positionKey, lastPosition);
      }
    };
  };
})();
