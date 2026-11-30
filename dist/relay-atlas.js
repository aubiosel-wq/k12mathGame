// The atlas connects the local workshops. The expedition model owns all discoveries.
(() => {
  'use strict';

  const title = 'The Starlight Relay';
  const stops = [
    {name:'Numberwood', at:'Windmill field', host:'Nell', action:'Visit Nell', task:'Count the glowstones', icon:'gem'},
    {name:'Measure Mesa', at:'Timber yard', host:'Timber yard', action:'Visit the timber yard', task:'Cut the lantern rail', icon:'layers'},
    {name:'Fraction Isles', at:'Sailcloth Quay', host:'Neri', action:'Visit Neri', task:'Share the rail equally', icon:'wave'},
    {name:'Algebra Highlands', at:'Gearworks', host:'Orin', action:'Visit Orin', task:'Find the frame rule', icon:'mountain'},
    {name:'Geometria', at:'Mason’s Yard', host:'Bram', action:'Visit Bram', task:'Trace a frame', icon:'cube'},
    {name:'Infinity Reach', at:'Observatory', host:'Vega', action:'Visit Vega', task:'Light the constellation lantern', icon:'stars'}
  ];
  const escape = value => String(value ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const route = realm => '#realm/'+realm+'/relay';
  const pattern = view => view.design==='dragonfly' ? 'Dragonfly' : 'Firefly';
  const symbol = (name,size=19) => window.icon(name,size);
  const finished = view => view.completed===stops.length;
  const next = view => view.activeRealm || (finished(view) ? 6 : 1);
  const record = (view,n) => view.entries.find(entry => entry.realm===n);
  const progress = view => view.completed+' of '+stops.length+' relay stops complete';

  function trail(view) {
    return '<span class="ra-trail" role="img" aria-label="'+progress(view)+'">'+stops.map((s,i)=>
      '<i class="'+(i<view.completed?'ra-on':i===view.completed?'ra-current':'')+'"></i>').join('')+'</span>';
  }

  function card(view) {
    const status=finished(view)?'Lantern lit at Infinity Reach':view.started?'Next stop · '+stops[next(view)-1].name:'Carry a constellation lantern across all six realms.';
    return '<a class="ra-feature" href="#relay"><span class="ra-feature-art" aria-hidden="true"></span><span class="ra-feature-copy">'+
      '<span class="ra-kicker">'+symbol('compass',15)+' World quest</span><strong>'+title+'</strong><span>'+status+'</span></span>'+
      '<span class="ra-feature-end">'+trail(view)+'<b>'+(view.started?'Open relay log':'Explore the relay')+'</b></span></a>';
  }

  function stopList(view) {
    const active=next(view);
    return '<ol class="ra-itinerary">'+stops.map((s,i)=>{
      const n=i+1, entry=record(view,n), current=!entry && n===active, allowed=!!entry || (view.started && current);
      const name=escape(s.name);
      const heading=allowed?'<a href="'+route(n)+'">'+name+'</a>':name;
      const status=entry?'Recorded':current?'First stop':'Ahead';
      return '<li class="ra-stop'+(current?' ra-now':'')+(entry?' ra-earned':'')+'"'+(current?' aria-current="step"':'')+'>'+
        '<div class="ra-postcard"><img alt="" src="assets/realm-'+n+'.webp" loading="lazy"><span class="ra-stop-status">'+
        (entry?symbol('check',13):symbol(current?'pin':'compass',13))+(current && view.started?'Next stop':status)+'</span></div>'+
        '<div class="ra-stop-info"><h3>'+heading+'</h3><p>'+escape(s.task)+'</p>'+
        (entry?'<div class="ra-keepsake">'+symbol(s.icon,17)+'<span>'+escape(entry.display)+'</span></div>':
          '<small>'+escape(s.host===s.at?s.at:s.host+' · '+s.at)+'</small>')+'</div></li>';
    }).join('')+'</ol>';
  }

  function startForm(view) {
    return '<form class="ra-start" data-relay-start><fieldset><legend>Choose your lantern pattern</legend><div class="ra-designs">'+
      ['firefly','dragonfly'].map(id=>'<label><input type="radio" name="relay-design" value="'+id+'"'+((view.design||'firefly')===id?' checked':'')+'>'+
        '<span>'+ (id==='firefly'?'Firefly':'Dragonfly')+'</span></label>').join('')+'</div></fieldset>'+
      '<button type="submit" class="ra-button">'+symbol('compass',17)+'Set out for Numberwood</button>'+
      '<p class="ra-start-message" role="status"></p></form>';
  }

  function page(view) {
    const current=next(view), s=stops[current-1], end=finished(view);
    const destination = view.setup?.venue==='gallery' ? 'observatory gallery' : 'observatory terrace';
    const blurb=end?'Your '+pattern(view)+' lantern is shining in the '+destination+'.':
      'Vega needs a four-panel lantern for the observatory. Carry each maker’s work to the next realm and bring the finished lantern to the night sky.';
    const actionText=end?'Visit the lit observatory':'Continue in '+s.name;
    return '<section class="ra-atlas"><a href="#map" class="back">'+symbol('left',16)+' World Map</a>'+
      '<header class="ra-hero"><div class="ra-hero-copy"><span class="ra-kicker">'+symbol('compass',16)+' World quest</span>'+
      '<h1>'+title+'</h1><p>'+blurb+'</p></div></header>'+
      (!view.started?startForm(view):'<div class="ra-resume"><div>'+trail(view)+'<span>'+progress(view)+'</span></div>'+
        '<a class="ra-button" href="'+route(current)+'">'+symbol(end?'stars':'pin',17)+actionText+'</a></div>')+
      '<section class="ra-log"><header><h2>Relay log</h2><span>'+ (view.started?pattern(view)+' lantern':'Six realms')+'</span></header>'+stopList(view)+'</section></section>';
  }

  function bindPage(root,relay) {
    const form=root.querySelector('[data-relay-start]');
    if(!form)return ()=>{};
    function begin(event) {
      event.preventDefault();
      const choice=form.querySelector('input[name="relay-design"]:checked')?.value||'firefly';
      const result=relay.start(choice);
      if(!result.ok && !relay.view().started) {
        form.querySelector('[role="status"]').textContent=result.message;return;
      }
      window.location.hash=route(next(relay.view()));
    }
    form.addEventListener('submit',begin);
    return ()=>form.removeEventListener('submit',begin);
  }

  function banner(view,n,dedicated) {
    const s=stops[n-1], current=next(view), writing=(!view.started&&n===1)||view.activeRealm===n;
    const entry=record(view,n);
    if(!dedicated) {
      const target=view.started && (entry || writing)?route(n):'#relay';
      const link=!view.started?'See the world quest':entry?(n===6?'View the lantern':'Revisit this stop'):writing?'Continue this stop':'Open relay log';
      return '<div class="ra-locallink">'+symbol('compass',18)+'<strong>'+title+'</strong><a href="'+target+'">'+link+'</a></div>';
    }
    const previous=n>1?record(view,n-1):null;
    const guide=writing ? (previous?'Carried from '+stops[n-2].name+' · '+escape(previous.display):'Begin at '+escape(s.at)+' with Nell’s glowstones.') :
      entry ? (n===6?'Your '+pattern(view)+' lantern is lit at the observatory.':'Recorded · '+escape(entry.display)) :
      'The next discovery is in '+stops[current-1].name+'.';
    const go=writing || entry?'<button type="button" class="ra-button" data-ra-visit>'+symbol('pin',16)+escape(entry && n===6?'Visit Vega':s.action)+'</button>':
      '<a class="ra-button" href="'+route(current)+'">'+symbol('pin',16)+'Go to '+stops[current-1].name+'</a>';
    return '<div class="ra-brief"><span class="ra-sigil" aria-hidden="true">'+symbol(s.icon,25)+'</span><div class="ra-brief-text">'+
      '<a class="ra-kicker" href="#relay">'+title+'</a><h2>'+escape(s.task)+'</h2><p>'+guide+'</p></div><div class="ra-brief-actions">'+go+
      '<a href="#relay">Relay log</a></div></div><a class="ra-free" href="#realm/'+n+'">Explore '+s.name+' freely</a>';
  }

  function mountRealm(root,n,relay,{dedicated=false,visit,refreshReward,reopen=false,recordPractice}={}) {
    const s=stops[n-1];
    if(!s)return {open(){},refresh(){},destroy(){}};
    const bar=document.createElement('section');
    bar.className='ra-realm'+(dedicated?' ra-dedicated':'');bar.setAttribute('aria-label',title);
    const anchor=root.querySelector(dedicated?'.nw-header':'.nw-stage');
    if(anchor)anchor.after(bar);else root.prepend(bar);
    let modal=null,body=null,encounter=null,origin=null,closed=false,signature='';
    const controller=new AbortController();
    function refresh({external=false}={}) {
      const view=relay.view(), html=banner(view,n,dedicated);
      if(signature!==html){bar.innerHTML=html;signature=html;}
      if(external && modal?.open)encounter?.refresh();
    }
    function close() { if(modal?.open)modal.close(); }
    function buildDialog() {
      modal=document.createElement('dialog');modal.className='ra-dialog'+(n===4?' ra-orin-dialog':'');
      modal.setAttribute('aria-labelledby','ra-dialog-heading');
      modal.innerHTML='<div class="ra-dialog-head"><span class="ra-face ra-face-'+n+'" aria-hidden="true"></span>'+
        '<div><span>'+ (s.at===s.host?'Measure Mesa':escape(s.at))+' · '+title+'</span><h2 id="ra-dialog-heading">'+escape(s.host)+'</h2></div>'+
        '<button class="ra-dialog-close" type="button" aria-label="Close relay encounter">'+symbol('cross',19)+'</button></div><div class="ra-dialog-body"></div>';
      root.append(modal);
      body=modal.querySelector('.ra-dialog-body');
      modal.querySelector('.ra-dialog-close').addEventListener('click',close,{signal:controller.signal});
      modal.addEventListener('click',event=>{
        if(event.target!==modal)return;
        const b=modal.getBoundingClientRect();
        if(event.clientX<b.left || event.clientX>b.right || event.clientY<b.top || event.clientY>b.bottom)close();
      },{signal:controller.signal});
      modal.addEventListener('close',()=>{
        if(modal.open || !encounter)return;
        encounter.destroy();encounter=null;body.replaceChildren();
        const returnTarget=origin?.isConnected ? origin : bar.querySelector('[data-ra-visit], .ra-brief-actions > .ra-button');
        returnTarget?.focus({preventScroll:true});
        origin=null;
      },{signal:controller.signal});
    }
    function open(returnFocus) {
      if(closed||!dedicated||document.querySelector('dialog[open]'))return;
      const view=relay.view();
      if(!view.started && n===1)relay.start(view.design||'firefly');
      if(!modal)buildDialog();
      encounter?.destroy();
      origin=returnFocus||document.activeElement;
      encounter=window.mountRelayEncounter(body,n,relay,{close,recordPractice,update:()=>{
        refresh();
        refreshReward?.(relay.view());
      }});
      modal.showModal();modal.scrollTop=0;
    }
    bar.addEventListener('click',event=>{
      const opener=event.target.closest('[data-ra-visit]');
      if(opener) {
        if(typeof visit==='function')visit(opener);else open(opener);
      }
    },{signal:controller.signal});
    refresh();
    if(reopen && n===3) {
      open(bar.querySelector('[data-ra-visit]'));
      body?.querySelector('[data-rqe-number="width"]')?.focus();
    }
    return {open,refresh,destroy(){
      closed=true;controller.abort();
      if(modal?.open)modal.close();
      encounter?.destroy();
      modal?.remove();bar.remove();
    }};
  }
  window.RelayAtlas={card,page,bindPage,mountRealm};
})();
