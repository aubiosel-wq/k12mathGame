// The observations, calibrated equation, and successful winch setting travel together.
(() => {
  'use strict';
  const lines = {
    copper: {name:'Copper Line', cargo:'lantern oil', base:3, rate:2, summit:17},
    silver: {name:'Silver Line', cargo:'winter blankets', base:2, rate:3, summit:20}
  };
  const stops = [
    {id:'survey', name:'Tavi', title:'Discover the lift pattern', lesson:'4-patterns'},
    {id:'forge', name:'Orin', title:'Build a lift equation', lesson:'g6-expressions'},
    {id:'lift', name:'Luma', title:'Land at the summit', lesson:'g7-equations'}
  ];
  const height = (rule, turns) => rule.base + rule.rate * turns;
  const formula = rule => 'h = '+rule.rate+' × t + '+rule.base;
  const maxDraft = {seen:3,sample:3,rise:12,prediction:60,rate:12,base:20,trial:4,turns:10,attempt:10};
  function integer(value,max) {
    return Number.isInteger(value) && value >= 0 && value <= max;
  }
  function verified(line,stored={}) {
    const run={};
    const observation=stored?.observation;
    if (observation?.base!==line.base || observation.rate!==line.rate || observation.next!==height(line,4)) return run;
    run.observation={base:observation.base,rate:observation.rate,next:observation.next};
    const rule=stored?.equation;
    if (rule?.rate!==observation.rate || rule.base!==observation.base) return run;
    run.equation={rate:rule.rate,base:rule.base};
    if (integer(stored.turns,maxDraft.turns) && height(run.equation,stored.turns)===line.summit) run.turns=stored.turns;
    return run;
  }
  function entries(line,run) {
    const records=[];
    function add(label,display,description) {
      const stop=stops[records.length];
      records.push({label,display,description,station:stop.id,lessonId:stop.lesson});
    }
    if(run?.observation) {
      const o=run.observation;
      add('Lift pattern','+'+o.rate+' m per turn','Tavi measured '+o.base+' m at zero turns. You predicted '+o.next+' m at four turns.');
    }
    if(run?.equation) add('Lift equation',formula(run.equation),'Orin checked the equation against each turn in Tavi’s record. Here t counts turns and h measures height in meters.');
    if(run?.turns!==undefined) add('Summit delivery',run.turns+' turns · '+line.summit+' m','Luma used your equation to land the '+line.cargo+' at the summit platform.');
    return records;
  }

  function button(action,label,primary=false,disabled=false) {
    return '<button type="button" data-hw="'+action+'" class="hw-button'+(primary?' hw-primary':'')+'"'+(disabled?' disabled':'')+'>'+label+'</button>';
  }
  function input(key,label,value,unit) {
    return '<label class="hw-field">'+label+'<span><input type="number" inputmode="numeric" autocomplete="off" step="1" min="0" max="'+maxDraft[key]+'" data-field="'+key+'" aria-label="'+label+'" value="'+(value??'')+'"><small>'+unit+'</small></span></label>';
  }
  function lesson(stop) {
    return '<a href="#lesson/'+stop.lesson+'">Open the related math lesson</a>';
  }
  const hint = (text,stop) => '<details class="hw-hint"><summary>Work it out</summary><p>'+text+'</p>'+lesson(stop)+'</details>';
  const note = (label,value) => '<div class="hw-note"><span>'+label+'</span><b>'+value+'</b></div>';

  function liftModel(line,turn,maxTurns,markSummit) {
    const y = h => 109 - 87*h/height(line,maxTurns);
    const x = t => 61+263*t/maxTurns;
    const current=height(line,turn);
    const dock=markSummit ? line.summit : height(line,maxTurns);
    const dockX=x((dock-line.base)/line.rate), dockY=y(dock);
    const beam='<path d="M49 107 L57 '+(y(line.base)-14)+' L67 107 M301 105 L318 7 L332 105" fill="none" stroke="#707a85" stroke-width="3"/>';
    const cable='<path d="M'+x(0)+' '+(y(line.base)-10)+' L'+x(maxTurns)+' '+(y(height(line,maxTurns))-10)+'" stroke="#404f59" stroke-width="2"/>';
    const car='<g transform="translate('+x(turn)+' '+(y(current)-10)+')" fill="none"><path d="M0 0v7" stroke="#394856" stroke-width="2"/><rect x="-10" y="7" width="20" height="12" rx="3" fill="'+(line.name===lines.silver.name?'#7391a6':'#bd6a44')+'" stroke="#304954" stroke-width="1.4"/><path d="M-6 10h4v4h-4zm8 0h4v4H2z" fill="#fff0c7"/></g>';
    return '<svg class="hw-lift" viewBox="0 0 388 129" role="img" aria-label="Lift at '+current+' meters after '+turn+' turns'+(markSummit?', summit platform at '+dock+' meters':'')+'">'+
      '<rect width="388" height="129" rx="8" fill="#e4edef"/><path d="M0 66l35-32 25 20 44-34 62 50 53-43 44 32 58-49 67 50v69H0" fill="#c7d8de"/>'+
      '<path d="M0 101l53-23 51 17 71-35 57 29 54-26 58 17 44-16v65H0" fill="#9fbbb4"/>'+
      '<path d="M0 110l72-8 56 10 97-20 72 9 91-13v41H0" fill="#759787"/>'+
      (markSummit?'<path d="M18 '+dockY+'H'+(dockX+40)+'" stroke="#946731" stroke-width="1.5" stroke-dasharray="3 4"/><text x="14" y="'+(dockY-5)+'">Platform '+dock+' m</text><rect x="'+(dockX-13)+'" y="'+(dockY+9)+'" width="40" height="4" rx="1" fill="#655447"/>':'')+
      beam+cable+car+'<text x="12" y="121">0 m</text></svg>';
  }
  function observations(rule,seen,sample,knownNext) {
    const count=knownNext?4:3;
    function cells(measurement) {
      return Array.from({length:count+1},(_,t)=>'<td'+(t===sample?' class="hw-here"':'')+'>'+
        (measurement?(t<=seen?height(rule,t):'—'):t)+'</td>').join('');
    }
    return '<table class="hw-observations"><caption>Test lift readings</caption><tbody><tr><th scope="row">Turns</th>'+cells(false)+'</tr>'+
      '<tr><th scope="row">Height (m)</th>'+cells(true)+'</tr></tbody></table>';
  }

  window.createHighlandsExpedition = function createHighlandsExpedition({saved,onSave,onComplete}={}) {
    const prior=saved?.version===1?saved:{};
    const runs=Object.fromEntries(Object.entries(lines).map(([id,line])=>[id,verified(line,prior.runs?.[id])]));
    let routeId=typeof prior.routeId==='string'&&Object.hasOwn(lines,prior.routeId)?prior.routeId:null;
    let draft={};
    if(routeId && prior.draft?.routeId===routeId) {
      for(const [key,max] of Object.entries(maxDraft)) {
        if(integer(prior.draft[key],max)) draft[key]=prior.draft[key];
      }
      draft.sample=Math.min(draft.sample??0,draft.seen??0);
    }
    const save=()=>onSave?.(JSON.parse(JSON.stringify({version:1,routeId,runs,draft:{...draft,routeId}})));
    function view() {
      const line=lines[routeId], run=runs[routeId], manifest=entries(line,run);
      const completed=manifest.length, stop=stops[completed];
      const expeditions=Object.entries(lines).filter(([id])=>runs[id].turns!==undefined)
        .map(([id,l])=>({routeId:id,routeLabel:l.name,manifest:entries(l,runs[id])}));
      return {total:3,completed,activeId:stop?.id || null,routeId,routeLabel:line?.name || '',
        title:!line?'Choose a supply run':stop?.title || 'Supplies at the summit',
        objective:!line?'Meet Tavi at Lantern Meadow to choose a cable line.':[
          'Test the winch with Tavi and look for a repeating change.',
          'Take Tavi’s readings to Orin at the Gearworks.',
          'Take the equation to Luma at the Summit Lift.',
          'You delivered the '+line.cargo+' to the '+line.summit+' m platform.'
        ][completed],manifest,expeditions,equation:run?.equation?{...run.equation,display:formula(run.equation)}:null,turns:run?.turns??null};
    }

    function station(id,container,{close,update,travel}={}) {
      const stop=stops.find(item=>item.id===id);
      if(!stop) return;
      const find=selector=>container.querySelector(selector);
      let feedback='', receipt=null;
      function chooseLine() {
        return '<h3>Which line shall we run?</h3><p>Our mountain cabins need supplies. Pick a cable line, then we’ll measure how its winch lifts the car.</p>'+
          '<div class="hw-routes">'+Object.entries(lines).map(([key,l])=>button('route-'+key,'<strong>'+l.name+'</strong><small>Deliver '+l.cargo+' to the '+l.summit+' m platform.</small>')).join('')+'</div>';
      }
      function survey(line) {
        const seen=draft.seen??0, sample=draft.sample??0;
        return '<h3>Discover the lift pattern</h3><p>Try three turns on my test winch. Read the height at each stop, then predict the fourth reading.</p>'+
          liftModel(line,sample,3,false)+'<div class="hw-instrument"><strong>Turn '+sample+' · '+height(line,sample)+' m</strong>'+
          '<div>'+button('back','Wind back',false,sample===0)+button('forward','Turn the test winch',false,sample===3)+'</div></div>'+
          observations(line,seen,sample,false)+
          '<div class="hw-fields">'+input('rise','Rise per turn',draft.rise,'m per turn')+input('prediction','Height after 4 turns',draft.prediction,'m')+'</div>'+
          hint('Subtract the height at zero turns from the height at one turn to find the change. See if the same change works for the next pair. Add that change to the third-turn height.',stop)+
          '<div class="hw-actions">'+button('record','Record the pattern',true)+'</div>';
      }
      function preview() {
        const rule={rate:draft.rate,base:draft.base}, t=draft.trial??2;
        const complete=Number.isInteger(rule.rate)&&Number.isInteger(rule.base);
        const measured=height(runs[routeId].observation,t);
        return '<div class="hw-rule" aria-label="Your equation">h = <b>'+(rule.rate??'□')+'</b> × t + <b>'+(rule.base??'□')+'</b></div>'+
          '<p>At '+t+' '+(t===1?'turn':'turns')+' your equation gives <strong>'+(complete?height(rule,t)+' m':'—')+'</strong>. Tavi’s record shows <strong>'+measured+' m</strong>.</p>';
      }
      function forge(run) {
        const o=run.observation;
        return '<h3>Build a lift equation</h3><p>I need one rule for any number of turns. Let <b>t</b> count the turns and <b>h</b> give the car’s height in meters.</p>'+
          note('Tavi’s survey',o.base+' m at rest · +'+o.rate+' m per turn')+
          observations(o,4,-1,true)+'<p>Multiply the turn count by the rise per turn. Add the height where the car began.</p>'+
          '<div class="hw-fields">'+input('rate','Multiplier on t',draft.rate,'m per turn')+input('base','Height to add',draft.base,'m')+'</div>'+
          '<div class="hw-tester"><label for="hw-trial">Try a turn count</label><input id="hw-trial" data-field="trial" type="range" min="0" max="4" step="1" value="'+(draft.trial??2)+'">'+
          '<div data-hw-preview aria-live="polite">'+preview()+'</div></div>'+
          hint('Imagine a different lift that starts at 1 m and rises 4 m each turn. Its rule is h = 4 × t + 1. At zero turns it is still 1 m high. Read your own starting height and rise from Tavi’s survey.',stop)+
          '<div class="hw-actions">'+button('calibrate','Check the equation',true)+'</div>';
      }
      function dispatch(line,run) {
        const shown=draft.attempt??0;
        return '<h3>Land at the summit</h3><p>The '+line.cargo+' must arrive level with the <b>'+line.summit+' m platform</b>. Use Orin’s equation to set the winch. Each run starts at zero turns.</p>'+
          note('Orin’s equation',formula(run.equation))+
          '<div class="hw-target">'+line.summit+' = '+run.equation.rate+' × <b>?</b> + '+run.equation.base+'</div>'+
          liftModel({...line,...run.equation},shown,maxDraft.turns,true)+
          '<div class="hw-location">Car height <b>'+height(run.equation,shown)+' m</b></div>'+
          input('turns','Winch setting',draft.turns,'turns')+
          hint('Find how far the car must rise by taking its starting height away from the platform height. Divide that distance by the rise for one turn. For example, from 1 m to 7 m at 2 m per turn takes (7 − 1) ÷ 2 = 3 turns.',stop)+
          '<div class="hw-actions">'+button('dispatch','Run the winch',true)+'</div>';
      }
      function handoff(record,run,line) {
        const state=view(),next=stops[state.completed];
        const final=!next;
        const detail=final ? height(run.equation,run.turns)+' = '+run.equation.rate+' × '+run.turns+' + '+run.equation.base :
          record.station==='survey' ? 'Turn 4 · '+run.observation.next+' m' : 'Matches turns 0 through 4';
        return '<div class="hw-receipt"><small>Lift notebook</small><h3>'+record.label+'</h3><strong>'+record.display+'</strong><p>'+detail+'</p></div>'+
          '<p>'+record.description+'</p>'+(final?liftModel(line,run.turns,maxDraft.turns,true):'')+
          '<div class="hw-actions">'+lesson(stops.find(s=>s.id===record.station))+
          (final?button('close','See the summit lift',true):button('next','Meet '+next.name,true))+'</div>';
      }
      function waiting(state) {
        const next=stops[state.completed], record=state.manifest.find(r=>r.station===id);
        if (!next) {
          const other=Object.keys(lines).find(key=>key!==routeId && runs[key].turns===undefined);
          return '<h3>Supplies delivered</h3>'+note(state.routeLabel,state.manifest[2].display)+
            '<p>'+state.objective+'</p>'+
            '<div class="hw-actions">'+button('close','Explore the highlands')+(other?(id==='survey'?button('route-'+other,'Try the '+lines[other].name,true):button('restart','Visit Tavi for another run',true)):'')+'</div>';
        }
        const nextPlace={survey:'Lantern Meadow',forge:'the Gearworks',lift:'the Summit Lift'}[next.id];
        return '<h3>Meet '+next.name+'</h3>'+
          (record?note(record.label,record.display):'')+'<p>'+[
            'Visit Tavi in Lantern Meadow and find how the car’s height changes with each turn.',
            'Bring Tavi’s observations to Orin at the Gearworks to write the lift equation.',
            'Take Orin’s equation to Luma at the Summit Lift to set the winch.'
          ][state.completed]+'</p><div class="hw-actions">'+button('next','Visit '+next.name+' at '+nextPlace,true)+'</div>';
      }
      function show(focusSelector) {
        const state=view(), run=runs[routeId], line=lines[routeId];
        let markup;
        if(receipt) markup=handoff(receipt,run,line);
        else if(id!==state.activeId) markup=waiting(state);
        else if(!line) markup=chooseLine();
        else if(id==='survey') markup=survey(line);
        else if(id==='forge') markup=forge(run);
        else markup=dispatch(line,run);
        container.innerHTML='<div class="hw">'+markup+'<p class="hw-feedback" role="status">'+feedback+'</p></div>';
        if(focusSelector) find(focusSelector)?.focus({preventScroll:true});
      }
      function say(message) {
        feedback=message;
        const el=find('.hw-feedback');
        if(el)el.textContent=message;
      }
      function finish(key,value) {
        const fresh=Object.values(runs).every(run=>run[key]===undefined);
        runs[routeId][key]=value;
        draft={};
        receipt=view().manifest.at(-1);
        feedback='';
        save();
        if(fresh)onComplete?.(receipt.lessonId);
        update?.();
        show('[data-hw="next"],[data-hw="close"]');
      }
      function record(line) {
        if ((draft.seen??0)<3) return say('Turn the test winch until you have readings for turns 0, 1, 2, and 3.');
        if (draft.rise===undefined || draft.prediction===undefined) return say('Enter the rise for one turn and your predicted height for turn 4.');
        if (draft.rise!==line.rate) return say('Compare turn 0 at '+line.base+' m with turn 1 at '+height(line,1)+' m. How many meters did the car rise?');
        if (draft.prediction!==height(line,4)) return say('Your rise per turn fits. Start from the third reading of '+height(line,3)+' m and add one more rise.');
        finish('observation',{base:line.base,rate:draft.rise,next:draft.prediction});
      }
      function calibrate(run) {
        if(draft.rate===undefined || draft.base===undefined) return say('Fill both spaces in your equation, then check it against Tavi’s readings.');
        const rule={rate:draft.rate,base:draft.base},o=run.observation;
        for(let t=0;t<=4;t++) {
          const observed=t===4?o.next:height(o,t);
          if(height(rule,t)!==observed) {
            draft.trial=t;
            const slider=find('[data-field="trial"]'); slider.value=t;
            find('[data-hw-preview]').innerHTML=preview();
            save();
            return say('At '+t+' '+(t===1?'turn':'turns')+', your rule gives '+height(rule,t)+' m. Tavi recorded '+observed+' m. '+(t===0?'Check the starting height.':'Check the rise for each turn.'));
          }
        }
        finish('equation',rule);
      }
      function operate(line,run) {
        if(draft.turns===undefined) return say('Choose a whole number of turns from 0 to '+maxDraft.turns+'.');
        const turns=draft.turns,level=height(run.equation,turns);
        if(level===line.summit) return finish('turns',turns);
        draft.attempt=turns;
        feedback='At '+turns+' turns the car reaches '+level+' m, '+Math.abs(level-line.summit)+' m '+(level<line.summit?'below':'above')+' the platform. Each turn changes the height by '+run.equation.rate+' m. Adjust the setting and try again.';
        save();show('[data-field="turns"]');
      }
      container.oninput=event=>{
        const field=event.target.dataset?.field;
        const allowed={survey:['rise','prediction'],forge:['rate','base','trial'],lift:['turns']};
        if(receipt||view().activeId!==id||!routeId||!allowed[id].includes(field)) return;
        const raw=event.target.value;
        if(raw==='' || !integer(Number(raw),maxDraft[field])) delete draft[field];
        else draft[field]=Number(raw);
        say('');
        if(id==='forge')find('[data-hw-preview]').innerHTML=preview();
        save();
      };
      container.onclick=event=>{
        const b=event.target.closest('button[data-hw]');
        if(!b||!container.contains(b)||b.disabled) return;
        const action=b.dataset.hw,state=view();
        if(action==='close'){close?.();return;}
        if(action==='next'&&state.activeId){travel?.(state.activeId);return;}
        if(action==='restart'&&!state.activeId){travel?.('survey');return;}
        if(action.startsWith('route-')&&id==='survey'&&(!routeId||state.completed===3)) {
          const next=action.slice(6);
          if(!Object.hasOwn(lines,next)||runs[next].turns!==undefined) return;
          routeId=next; draft={}; receipt=null; feedback='';
          save();update?.();show('[data-hw="forward"]');return;
        }
        if(receipt||!routeId||state.activeId!==id) return;
        if(id==='survey'&&(action==='forward'||action==='back')) {
          draft.sample=Math.max(0,Math.min(3,(draft.sample??0)+(action==='forward'?1:-1)));
          draft.seen=Math.max(draft.sample,draft.seen??0);
          feedback='';save();
          show(draft.sample===3?'[data-field="rise"]':draft.sample===0?'[data-hw="forward"]':'[data-hw="'+action+'"]');return;
        }
        if(id==='survey'&&action==='record')record(lines[routeId]);
        if(id==='forge'&&action==='calibrate')calibrate(runs[routeId]);
        if(id==='lift'&&action==='dispatch')operate(lines[routeId],runs[routeId]);
      };
      show();
    }
    return {view,station};
  };
})();
