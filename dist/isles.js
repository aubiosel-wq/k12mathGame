(() => {
  'use strict';

  const crew = [
    {id:'ferry', label:'Neri', role:'Skipper', place:'Sailcloth Quay', x:-10, z:5},
    {id:'garden', label:'Pip', role:'Gardener', place:'Tide Garden', x:-10, z:-6},
    {id:'paint', label:'Sol', role:'Color mixer', place:'Paint Loft', x:4, z:-7},
    {id:'chart', label:'Aya', role:'Navigator', place:'Chart House', x:10, z:4}
  ].map(person => ({...person, type:'npc', kind:person.id}));
  const byId = new Map(crew.map(person => [person.id,person]));
  const spawn = {x:-7,z:5};
  const voyageKey = 'mathlands-fraction-isles-voyage-v1';
  const positionKey = 'mathlands-fraction-isles-position-v1';
  const session = new Map();
  const escape = text => String(text ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const portrait = person => '<span class="fi-portrait fi-face-'+person.id+'" aria-hidden="true"></span>';

  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)) ?? session.get(key); }
    catch { return session.get(key); }
  }

  function screen() {
    const tools = [
      ['left','Rotate view left',icon('rotate',16)], ['right','Rotate view right','<span class="nw-flip">'+icon('rotate',16)+'</span>'],
      ['minus','Zoom out',icon('minus',16)], ['plus','Zoom in',icon('plus',16)], ['expand','Expand island view',icon('expand',16)]
    ];
    return '<header class="nw-header fi-header"><div><div class="eyebrow">Realm 03 · Fractions and ratios</div>'+
      '<h1>Fraction Isles</h1><p class="sub">Help four islanders paint signal flags and chart a ferry route.</p></div>'+
      '<a class="btn-outline nw-lessons" href="#realm/3/lessons">'+icon('book',16)+' Realm lessons</a></header>'+
      '<section class="nw-stage fi-stage" aria-label="Explore the 3D islands"><div class="nw-viewport">'+
      '<canvas class="nw-canvas" tabindex="0" aria-label="Explore Fraction Isles. Use arrow keys or WASD to walk and Space to talk. The crew buttons also take you to each islander.">Use the crew buttons to visit each islander.</canvas>'+
      '<div class="nw-place">'+icon('pin',15)+'<span data-fi-place>Sailcloth Quay</span></div>'+
      '<div class="nw-scene-tools">'+tools.map(([key,label,svg])=>'<button class="nw-tool" data-fi="'+key+'" aria-label="'+label+'" title="'+label+'">'+svg+'</button>').join('')+'</div>'+
      '<div class="nw-spot-message" role="status" data-fi-message></div><button class="nw-near" data-fi="near" hidden></button></div>'+
      '<div class="nw-controls"><div class="nw-controls-line"><span class="nw-desktop-hint"><kbd>WASD</kbd> Move</span>'+
      '<span class="nw-desktop-hint"><kbd>Space</kbd> Talk</span><span>'+icon('pin',14)+' Select an islander to visit</span></div>'+
      '<button class="nw-help" data-fi="help">'+icon('compass',15)+' Controls</button></div></section>'+
      '<div class="fi-dashboard"><section class="nw-mission fi-mission" aria-label="Current voyage task">'+
      '<span class="nw-quest-crest">'+icon('flag',23)+'</span><div class="nw-mission-info"><div class="tinycap" data-fi-progress></div>'+
      '<h2 data-fi-title></h2><p data-fi-objective></p></div><button class="btn nw-goal" data-fi="goal"></button></section>'+
      '<button class="fi-ledger-tile" data-fi="ledger"><span class="fi-ledger-icon">'+icon('book',26)+'</span>'+
      '<span><strong>Voyage ledger</strong><small data-fi-latest></small></span>'+icon('right',15)+'</button></div>'+
      '<div class="section-heading fi-crew-heading"><h2>Island crew</h2></div><div class="fi-crew">'+
      crew.map(person=>'<button class="fi-crew-card" data-fi-crew="'+person.id+'" aria-label="Visit '+person.label+' at '+person.place+'">'+
        portrait(person)+'<span><strong>'+person.label+'</strong><small>'+person.place+'</small></span></button>').join('')+'</div>'+
      '<dialog class="nw-dialog fi-dialog" aria-labelledby="fi-dialog-heading"><button aria-label="Close dialog" data-fi="close" class="nw-close">'+icon('cross',17)+'</button>'+
      '<header class="fi-dialog-head"></header><div class="nw-dialog-body"></div></dialog>';
  }

  window.mountFractionIsles = function mountFractionIsles(root,options) {
    const relayStation = options.relayStation;
    root.innerHTML = screen();
    const find = selector => root.querySelector(selector);
    const stage = find('.fi-stage'), canvas = find('canvas'), dialog = find('dialog');
    const body = find('.nw-dialog-body'), title = find('.fi-dialog-head');
    const events = new AbortController();
    const listen = (target,name,callback) => target.addEventListener(name,callback,{signal:events.signal});
    let scene, art, voyage, status, drawn = -1, nearest, nextVisit, origin;
    let expanded = false, warned = false, disposed = false, messageTimer;
    let lastPosition = read(positionKey) || spawn;

    function write(key,value) {
      session.set(key,value);
      try { localStorage.setItem(key,JSON.stringify(value)); }
      catch {
        if (!warned) options.notify('Your browser can keep this voyage for the current session.');
        warned = true;
      }
    }
    function restore(saved) {
      return window.createIslesVoyage({saved, onSave:data=>write(voyageKey,data), onComplete:options.onComplete});
    }
    function refresh() {
      status = voyage.view();
      const target = byId.get(status.activeId), latest = status.manifest.at(-1);
      find('[data-fi-progress]').textContent = (status.orderLabel || 'Harbor voyage')+' · '+status.completed+' of '+status.total+' entries';
      find('[data-fi-title]').textContent = status.title;
      find('[data-fi-objective]').textContent = status.objective;
      find('[data-fi="goal"]').innerHTML = target ? icon('pin',15)+'Visit '+target.label : icon('book',15)+'View entries';
      find('[data-fi-latest]').textContent = latest ? latest.label+' · '+(latest.display??latest.value) : 'Waiting for the first entry';
      for (const card of root.querySelectorAll('[data-fi-crew]')) {
        if (card.dataset.fiCrew === status.activeId) card.setAttribute('aria-current','step');
        else card.removeAttribute('aria-current');
      }
      art?.setProgress(status);
      if (scene && drawn !== status.completed) scene.refreshWorld();
      drawn = status.completed;
      scene?.setActive(relayStation?.id || status.activeId);
    }
    function moved(position) {
      lastPosition = position;
      let closest = crew[0], distance = Infinity;
      for (const person of crew) {
        const d = Math.hypot(position.x-person.x,position.z-person.z);
        if (d < distance) {distance = d; closest = person;}
      }
      find('[data-fi-place]').textContent = distance < 5 ? closest.place : 'Island boardwalk';
      write(positionKey,position);
    }
    function near(id) {
      nearest = id;
      const button = find('[data-fi="near"]'), person = byId.get(id);
      button.hidden = !person;
      if (person) button.innerHTML = icon('person',15)+'Talk to '+person.label;
    }
    function blocked() {
      clearTimeout(messageTimer);
      const message = find('[data-fi-message]');
      message.textContent = 'Follow a boardwalk, or choose an islander to find a route.';
      messageTimer = setTimeout(()=>{message.textContent='';},3000);
    }
    function open(header) {
      if (!dialog.open) origin=document.activeElement;
      title.innerHTML=header;
      body.replaceChildren();
      body.onclick=body.oninput=body.onchange=body.onsubmit=null;
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop=0;
    }
    function plainHeading(heading,name) {
      return '<span class="fi-dialog-icon">'+icon(name,24)+'</span><div><small>Fraction Isles</small><h2 id="fi-dialog-heading">'+heading+'</h2></div>';
    }
    function meet(id,returnFocus) {
      const person=byId.get(id);
      if (disposed || !person || document.querySelector('dialog[open]')) return;
      if (relayStation?.id === id) return relayStation.onArrive(returnFocus);
      open(portrait(person)+'<div><small>'+person.place+'</small><h2 id="fi-dialog-heading">'+person.label+' <span>· '+person.role+'</span></h2></div>');
      voyage.station(id,body,{close:()=>dialog.close(), update:refresh, travel:destination=>{
        if (!byId.has(destination)) return;
        nextVisit=destination; dialog.close();
      }});
    }
    function travel(id,returnFocus=document.activeElement) {
      const person=byId.get(id);
      if (!person) return;
      if (scene) {
        canvas.focus({preventScroll:true});
        if (!scene.goTo(id,returnFocus)) blocked();
      } else {
        moved({x:person.x,z:person.z});
        meet(id,returnFocus);
      }
    }
    function entriesFor(manifest) {
      return '<ol class="fi-entries">'+manifest.map(entry=>{
        const person=byId.get(entry.station);
        return '<li><details><summary><span>'+escape(entry.label)+'</span><b>'+escape(entry.display??entry.value)+'</b></summary>'+
          '<p>'+escape(entry.description)+'</p><div>'+escape(person?.label)+' · '+escape(person?.place)+'</div>'+
          '<a href="#lesson/'+encodeURIComponent(entry.lessonId)+'">Open the related lesson</a></details></li>';
      }).join('')+'</ol>';
    }
    function ledger() {
      open(plainHeading('Voyage ledger','book'));
      const archives = (status.voyages || []).filter(v=>v.orderId!==status.orderId).map(v=>
        '<details class="fi-archive"><summary>'+escape(v.orderLabel)+' · completed voyage</summary>'+
        entriesFor(v.manifest)+'</details>').join('');
      body.innerHTML='<p class="fi-log-count">'+escape(status.orderLabel || 'Harbor voyage')+' · '+status.completed+' of '+status.total+' entries</p>'+
        (status.manifest.length?entriesFor(status.manifest):'<p>Your crew will record each result here so you can use it at the next stop.</p>')+archives+
        '<button class="btn fi-log-go" data-fi="continue">'+icon('pin',15)+'Visit '+byId.get(status.activeId || 'ferry').label+'</button>';
    }
    function help() {
      open(plainHeading('Island controls','compass'));
      body.innerHTML='<dl class="nw-key-guide"><div><dt>Walk the islands</dt><dd>Click or tap a path, or use WASD or the arrow keys. Boardwalks connect the islands.</dd></div>'+
        '<div><dt>Talk to the crew</dt><dd>Select an islander on the map or a crew card. Press Space or Enter when standing nearby.</dd></div>'+
        '<div><dt>Look around</dt><dd>Drag or use Q and E to rotate. Pinch or use + and − to zoom.</dd></div>'+
        '<div><dt>Check a result</dt><dd>Open the voyage ledger to see what the crew has worked out together.</dd></div></dl>';
    }
    function expand() {
      expanded=!expanded;
      stage.classList.toggle('nw-expanded',expanded);
      document.body.classList.toggle('nw-no-scroll',expanded);
      const button=find('[data-fi="expand"]'), label=expanded?'Close expanded island view':'Expand island view';
      button.setAttribute('aria-label',label); button.title=label;
      button.innerHTML=icon(expanded?'cross':'expand',16);
      scene?.resize(); canvas.focus({preventScroll:true});
    }
    voyage=restore(read(voyageKey));
    refresh();
    art=window.createIslesArt(status);
    if (!Number.isFinite(lastPosition.x) || !Number.isFinite(lastPosition.z) || !art.isWalkable(lastPosition.x,lastPosition.z)) lastPosition=spawn;
    try {
      scene=window.mountMathlandsScene(canvas,{
        art, theme:'isles', spawn, initial:lastPosition, entities:crew, reducedMotion:options.reducedMotion,
        onNear:near, onMove:moved, onInteract:meet, onBlocked:blocked
      });
      scene.setActive(relayStation?.id || status.activeId);
      moved(lastPosition);
    } catch (error) {
      console.error('Fraction Isles could not start the 3D view.',error);
      stage.hidden=true;
      options.notify('Use the crew cards to visit each islander on this device.');
    }
    listen(root,'click',event=>{
      if (event.target===dialog) {
        const r=dialog.getBoundingClientRect();
        if (event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) dialog.close();
        return;
      }
      const button=event.target.closest('button');
      if (!button || button.disabled) return;
      if (button.dataset.fiCrew) {travel(button.dataset.fiCrew);return;}
      switch (button.dataset.fi) {
        case 'goal': if (status.activeId) travel(status.activeId); else ledger(); break;
        case 'near': if (nearest) meet(nearest); break;
        case 'ledger': ledger(); break;
        case 'continue': nextVisit=status.activeId || 'ferry'; dialog.close(); break;
        case 'help': help(); break;
        case 'close': dialog.close(); break;
        case 'left': scene?.rotate(-1); break;
        case 'right': scene?.rotate(1); break;
        case 'plus': scene?.zoomBy(1); break;
        case 'minus': scene?.zoomBy(-1); break;
        case 'expand': expand(); break;
      }
    });
    listen(dialog,'close',()=>{
      body.onclick=body.oninput=body.onchange=body.onsubmit=null;
      if (origin?.isConnected) origin.focus({preventScroll:true});
      origin=null;
      const destination=nextVisit;
      nextVisit=null;
      if (destination) travel(destination);
    });
    listen(window,'keydown',event=>{if(event.key==='Escape' && expanded && !document.querySelector('dialog[open]')) expand();});
    listen(window,'storage',event=>{
      if (event.key!==voyageKey || !event.newValue) return;
      let data;
      try {data=JSON.parse(event.newValue);} catch {return;}
      if (dialog.open) {nextVisit=null;dialog.close();}
      voyage=restore(data); refresh();
    });
    return {
      visitRelay(returnFocus) { if (relayStation) travel(relayStation.id,returnFocus); },
      destroy(){
        events.abort(); clearTimeout(messageTimer);
        if (dialog.open) dialog.close();
        scene?.destroy(); disposed=true;
        document.body.classList.remove('nw-no-scroll');
      }
    };
  };
})();
