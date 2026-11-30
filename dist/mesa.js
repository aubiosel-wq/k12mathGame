// Connect the canyon's workshop activities to physical stations and atlas progress.
(() => {
  'use strict';
  const expeditionKey = 'mathlands-measure-mesa-expedition-v1';
  const positionKey = 'mathlands-measure-mesa-position-v1';
  const stations = [
    {id:'survey', label:'Survey ledge', action:'Visit the ledge', purpose:'Measure the gap', icon:'compass', x:-4, z:1.5},
    {id:'bench', label:'Timber yard', action:'Visit the timber yard', purpose:'Cut the planks', icon:'layers', x:-11, z:-4},
    {id:'scale', label:'Weigh station', action:'Visit the scales', purpose:'Weigh your load', icon:'cube', x:-9, z:6},
    {id:'depot', label:'Far camp', action:'Carry supplies across', purpose:'Deliver the supplies', icon:'flag', x:8, z:1.5}
  ].map(station => ({...station, type:'station', kind:station.id}));
  const stationById = new Map(stations.map(s => [s.id,s]));
  const spawn = {x:-8,z:1.5};
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function load(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); }
    catch { return null; }
  }
  function screen() {
    function tool(action,label,markup) {
      return '<button class="nw-tool" data-mesa="'+action+'" aria-label="'+label+'" title="'+label+'">'+markup+'</button>';
    }
    const destinations = stations.map(s =>
      '<button class="ms-card" data-station="'+s.id+'" aria-label="Walk to '+s.label+'">'+
      '<span class="ms-card-art ms-art-'+s.id+'" aria-hidden="true"></span><span class="ms-card-copy"><strong>'+s.label+
      '</strong><span>'+s.purpose+'</span></span></button>').join('');
    return `
      <header class="nw-header ms-header">
        <div><div class="eyebrow">Realm 02 · Measurement</div><h1>Measure Mesa</h1>
          <p class="sub">Build a bridge and bring supplies to the far side of the canyon.</p></div>
        <a class="btn-outline nw-lessons" href="#realm/2/lessons">${icon('book',16)} Realm lessons</a>
      </header>
      <section class="nw-stage ms-stage" aria-label="Explore the 3D canyon">
        <div class="nw-viewport">
          <canvas class="nw-canvas" tabindex="0" aria-label="Measure Mesa 3D canyon. Walk with WASD or the arrow keys. Press Space to use a nearby station. You can also use the station buttons below.">The station buttons below provide an accessible route through the canyon.</canvas>
          <div class="nw-place">${icon('pin',15)}<span data-place>West bank</span></div>
          <div class="nw-scene-tools">
            ${tool('left','Rotate view left',icon('rotate',16))}
            ${tool('right','Rotate view right','<span class="nw-flip">'+icon('rotate',16)+'</span>')}
            <span></span>${tool('minus','Zoom out',icon('minus',16))}${tool('plus','Zoom in',icon('plus',16))}
            ${tool('expand','Expand canyon view',icon('expand',15))}
          </div>
          <div class="nw-spot-message" role="status" data-scene-message></div>
          <button class="nw-near" data-mesa="near" hidden></button>
        </div>
        <div class="nw-controls"><div class="nw-controls-line">
          <span class="nw-desktop-hint"><kbd>WASD</kbd> Move</span><span class="nw-desktop-hint"><kbd>Space</kbd> Use station</span>
          <span class="nw-point-hint">${icon('pin',14)} Select a place to walk there</span></div>
          <button class="nw-help" data-mesa="help">${icon('compass',15)} Controls</button></div>
      </section>
      <div class="ms-dashboard">
        <section class="nw-mission ms-mission" aria-label="Current bridge task"><span class="nw-quest-crest">${icon('flag',25)}</span>
          <div class="nw-mission-info"><div class="tinycap" data-counter></div><h2 data-title></h2><p data-objective></p></div>
          <button class="btn nw-goal" data-mesa="goal"></button></section>
        <section class="ms-ledger" aria-label="Project measurements"><div><small>Span</small><b data-span></b></div><div><small>Planks</small><b data-planks></b></div><div><small>Load</small><b data-mass></b></div></section>
      </div>
      <div class="section-heading ms-station-heading"><h2>Canyon stations</h2>
        <button class="text-button" data-mesa="log">${icon('book',15)} Builder’s log</button></div>
      <div class="ms-stations">${destinations}</div>
      <dialog class="nw-dialog ms-dialog" aria-labelledby="ms-dialog-title">
        <button class="nw-close" data-mesa="close" aria-label="Close dialog">${icon('cross',18)}</button>
        <div class="ms-dialog-head"></div><div class="nw-dialog-body"></div>
      </dialog>`;
  }

  window.mountMeasureMesa = function mountMeasureMesa(root, options) {
    const relayStation = options.relayStation;
    root.innerHTML = screen();
    const el = selector => root.querySelector(selector);
    const canvas = el('canvas'), stage = el('.ms-stage'), modal = el('dialog');
    const dialogBody = el('.nw-dialog-body');
    const events = new AbortController();
    const listen = (target,name,fn) => target.addEventListener(name,fn,{signal:events.signal});
    let scene, art, snapshot, expedition, geometry = '', nearest = null, expanded = false;
    let lastPosition = null, saveTimer, messageTimer, focusOrigin = null, nextStation = null, storageWarning = false, disposed = false;

    function save(key,data) {
      try { localStorage.setItem(key,JSON.stringify(data)); }
      catch {
        if (!storageWarning) options.notify('Browser storage is unavailable. Your expedition will last for this session.');
        storageWarning = true;
      }
    }
    function restore(data) {
      return window.createMesaExpedition({grade:options.grade,saved:data,onSave:s=>save(expeditionKey,s),onComplete:options.onComplete});
    }
    function message(text) {
      clearTimeout(messageTimer);
      el('[data-scene-message]').textContent = text;
      messageTimer = setTimeout(() => {el('[data-scene-message]').textContent = '';},3800);
    }
    function moved(position) {
      if (disposed) return;
      lastPosition = position;
      const half = snapshot.gap/2;
      const place = position.x > half ? 'East bank' : position.x < -half ? 'West bank' : 'Canyon bridge';
      el('[data-place]').textContent = place;
      clearTimeout(saveTimer);
      saveTimer = setTimeout(() => save(positionKey,position),300);
    }
    function near(id) {
      nearest = id;
      const station = stationById.get(id), button = el('[data-mesa="near"]');
      button.hidden = !station;
      if (station) button.innerHTML = icon(station.icon,15)+station.label;
    }
    function refresh() {
      snapshot = expedition.view();
      const target = stationById.get(snapshot.activeId);
      const complete = snapshot.completed === snapshot.total;
      el('[data-counter]').textContent = complete ? 'Expedition complete' : 'Bridge project · '+snapshot.completed+' of '+snapshot.total+' milestones';
      el('[data-title]').textContent = snapshot.title;
      el('[data-objective]').textContent = snapshot.objective;
      el('[data-mesa="goal"]').innerHTML = target ? icon('pin',15)+target.action : icon('book',15)+'Builder’s log';
      el('[data-span]').textContent = snapshot.measured ? snapshot.gap+' m' : '—';
      el('[data-planks]').textContent = snapshot.planks+' / 3';
      el('[data-mass]').textContent = snapshot.loadMass+' kg';
      for (const card of root.querySelectorAll('[data-station]')) {
        if (card.dataset.station === snapshot.activeId) card.setAttribute('aria-current','step');
        else card.removeAttribute('aria-current');
      }
      // Refresh the scenery when the tape, bridge, or supply locations change.
      art?.setProgress(snapshot);
      const cargoLayout = snapshot.supplies.map(item => item.status).join(',');
      const key = [snapshot.gap,snapshot.measured,snapshot.planks,cargoLayout].join('/');
      if (scene && geometry !== key) scene.refreshWorld();
      geometry = key;
      scene?.setActive(relayStation?.id || snapshot.activeId);
    }
    function hideDialog() { if (modal.open) modal.close(); }
    function showDialog(station,title) {
      if (!modal.open) focusOrigin = document.activeElement;
      const head = el('.ms-dialog-head');
      if (station) {
        head.innerHTML = '<div class="ms-modal-art ms-art-'+station.id+'" aria-hidden="true"></div>'+
          '<div class="ms-modal-title"><span class="tinycap">Measure Mesa · '+(station.id==='depot'?'East bank':'West bank')+'</span>'+
          '<h2 id="ms-dialog-title">'+station.label+'</h2></div>';
      } else {
        head.innerHTML = '<div class="ms-modal-title ms-plain-title"><span class="tinycap">Measure Mesa</span><h2 id="ms-dialog-title">'+escape(title)+'</h2></div>';
      }
      dialogBody.replaceChildren();
      if (!modal.open) modal.showModal();
      modal.scrollTop = 0;
    }
    function stationReached(id,returnFocus) {
      const station = stationById.get(id);
      if (disposed || !station || document.querySelector('dialog[open]')) return;
      if (relayStation?.id === id) return relayStation.onArrive(returnFocus);
      if (id === 'depot' && snapshot.planks < 3) {blocked(id);return;}
      showDialog(station);
      expedition.station(id,dialogBody,{close:hideDialog,update:refresh,carryToCamp(){
        nextStation = 'depot';
        hideDialog();
      }});
    }
    function blocked(id) {
      const text = id === 'depot' && snapshot.planks < 3
        ? 'Far camp is across the gap. Fit all three planks to open the crossing.'
        : 'Choose a spot on the canyon path.';
      message(text);
      if (stage.hidden) options.notify(text);
    }
    function travel(id,returnFocus=document.activeElement) {
      if (!stationById.has(id)) return;
      if (id === 'depot' && snapshot.planks < 3) {blocked(id);return;}
      if (scene) {
        canvas.focus({preventScroll:true});
        if (!scene.goTo(id,returnFocus)) blocked(id);
      } else {
        const station = stationById.get(id);
        moved({...station,yaw:lastPosition?.yaw,zoom:lastPosition?.zoom});
        stationReached(id,returnFocus);
      }
    }
    function showLog() {
      showDialog(null,'Builder’s log');
      const done = [snapshot.measured,snapshot.planks===3,snapshot.completed>=3,snapshot.delivered===snapshot.totalSupplies];
      const values = [snapshot.measured?snapshot.gap+' m recorded':'Awaiting survey',
        snapshot.planks+' of 3 fitted',snapshot.carrying?snapshot.loadMass+' kg packed':(done[2]?'Verified':'Awaiting weigh-in'),
        snapshot.delivered+' of '+snapshot.totalSupplies+' delivered'];
      dialogBody.innerHTML = '<p class="nw-log-summary">'+snapshot.completed+' of 4 milestones complete · '+escape(snapshot.difficulty)+'</p>'+
        '<ol class="nw-quest-list">'+stations.map((s,i)=>'<li class="'+(done[i]?'nw-log-done':s.id===snapshot.activeId?'nw-log-current':'')+
          '"><span class="nw-log-dot">'+(done[i]?icon('check',13):i+1)+'</span><span>'+s.purpose+'</span><small>'+escape(values[i])+'</small></li>').join('')+'</ol>'+
        '<div class="nw-log-foot"><a class="text-button" href="#realm/2/lessons">'+icon('book',15)+'Browse measurement lessons</a></div>';
    }
    function showHelp() {
      showDialog(null,'Canyon controls');
      dialogBody.innerHTML = '<dl class="nw-key-guide"><div><dt>Explore</dt><dd>Click or tap the ground to walk. With the canyon focused, use WASD or the arrow keys to move.</dd></div>'+
        '<div><dt>Use a station</dt><dd>Select a marker or station card to walk there and open its tools. Press Space or Enter when standing nearby.</dd></div>'+
        '<div><dt>Look around</dt><dd>Use Q and E or drag to rotate. Use + and − to zoom. On a touch screen, pinch to zoom.</dd></div>'+
        '<div><dt>Carry supplies</dt><dd>Pack a weighed load at the scales, cross the finished bridge, and unload at far camp. Return for the remaining supplies.</dd></div></dl>';
    }
    function expand() {
      expanded = !expanded;
      stage.classList.toggle('nw-expanded',expanded);
      document.body.classList.toggle('nw-no-scroll',expanded);
      const button = el('[data-mesa="expand"]');
      const text = expanded ? 'Close expanded canyon view' : 'Expand canyon view';
      button.setAttribute('aria-label',text);button.title = text;
      button.innerHTML = icon(expanded?'cross':'expand',15);
      scene?.resize();canvas.focus({preventScroll:true});
    }

    expedition = restore(load(expeditionKey));
    refresh();
    art = window.createMesaArt(snapshot);
    const savedPosition = load(positionKey);
    const initial = savedPosition && (snapshot.planks===3 || savedPosition.x < -snapshot.gap/2) ? savedPosition : spawn;
    moved(initial);
    try {
      scene = window.mountMathlandsScene(canvas,{
        art,theme:'mesa',spawn,initial,entities:stations,reducedMotion:options.reducedMotion,
        onNear:near,onMove:moved,onInteract:stationReached,onBlocked:blocked
      });
      scene.setActive(relayStation?.id || snapshot.activeId);
    } catch (error) {
      console.error('Measure Mesa scene could not start.',error);
      stage.hidden = true;
      options.notify('Use the station cards to follow the expedition on this device.');
    }
    listen(root,'click',event=>{
      if (event.target === modal) {
        const r=modal.getBoundingClientRect();
        if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) hideDialog();
        return;
      }
      const button=event.target.closest('button');
      if (!button || button.disabled) return;
      if (button.dataset.station) {travel(button.dataset.station);return;}
      switch (button.dataset.mesa) {
        case 'goal': if (snapshot.activeId) travel(snapshot.activeId); else showLog(); break;
        case 'near': if (nearest) stationReached(nearest); break;
        case 'left': scene?.rotate(-1); break;
        case 'right': scene?.rotate(1); break;
        case 'plus': scene?.zoomBy(1); break;
        case 'minus': scene?.zoomBy(-1); break;
        case 'expand': expand(); break;
        case 'close': hideDialog(); break;
        case 'help': showHelp(); break;
        case 'log': showLog(); break;
      }
    });
    listen(modal,'close',()=>{
      dialogBody.onclick=null; dialogBody.oninput=null; dialogBody.onchange=null;
      (focusOrigin?.isConnected ? focusOrigin : canvas)?.focus({preventScroll:true});
      focusOrigin=null;
      if (nextStation) {
        const destination = nextStation;
        nextStation = null;
        travel(destination);
      }
    });
    listen(window,'keydown',e=>{if(e.key==='Escape' && expanded && !document.querySelector('dialog[open]')) expand();});
    listen(window,'pagehide',()=>{if(lastPosition)save(positionKey,lastPosition);});
    listen(window,'storage',event=>{
      if(event.key!==expeditionKey || !event.newValue) return;
      let data;
      try {data=JSON.parse(event.newValue);} catch {return;}
      hideDialog(); expedition=restore(data); refresh();
    });
    return {
      visitRelay(returnFocus) { if (relayStation) travel(relayStation.id,returnFocus); },
      destroy() {
        events.abort();if(modal.open)modal.close();
        scene?.destroy();disposed=true;
        clearTimeout(messageTimer);clearTimeout(saveTimer);
        if(lastPosition)save(positionKey,lastPosition);
        document.body.classList.remove('nw-no-scroll');
      }
    };
  };
})();
