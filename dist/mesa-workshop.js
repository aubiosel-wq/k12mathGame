// A single bridge expedition shares the survey, cut list, scale and delivery manifest.
(() => {
  'use strict';

  const schedules = [
    {name:'Rookie', gap:4, near:1, step:1, limit:4, masses:[2,3,1,2]},
    {name:'Explorer', gap:4.5, near:1.5, step:0.5, limit:4, masses:[1.5,2.5,1,2]},
    {name:'Expert', gap:4.75, near:1.25, step:0.25, limit:3.5, masses:[2.25,1.75,1.5,1.25]}
  ];
  const goods = [
    {id:'rope', name:'Rope coil'}, {id:'water', name:'Water jug'},
    {id:'seed', name:'Seed sack'}, {id:'canvas', name:'Tent roll'}
  ];
  const milestoneIds = ['ms-survey-gap','ms-fit-deck','ms-weigh-load','ms-deliver-manifest'];
  const titles = ['Measure the canyon','Cut the bridge planks','Weigh the supplies','Deliver the supplies'];
  const limitTo = (n,min,max) => Math.min(max,Math.max(min,n));
  const finite = (n, fallback=0) => Number.isFinite(Number(n)) ? Number(n) : fallback;
  const safeIds = list => goods.filter(g=>Array.isArray(list)&&list.includes(g.id)).map(g=>g.id);
  const asDraft = v => /^\d{0,3}(?:\.\d{0,2})?$/.test(String(v ?? '')) ? String(v ?? '') : '';
  const roundTo = (n,step,max) => limitTo(Math.round(finite(n)/step)*step,0,max);
  const number = n => Number(n).toString();
  const unit = (n,u) => number(n)+' '+u;
  const fromGrade = grade => Number(grade)>=6?2:Number(grade)>=3?1:0;
  const svgFrame = (view,body,label) => '<svg class="mesaw-graphic" role="img" aria-label="'+label+'" viewBox="'+view+'">'+body+'</svg>';
  const supplyShapes = {
    rope:'<g fill="none" stroke="#a1703f" stroke-width="3"><ellipse cx="12" cy="13" rx="9" ry="6"/><ellipse cx="12" cy="12" rx="5.6" ry="3.6"/></g><path d="m19 15 3 5" stroke="#b48750" stroke-width="3.4" stroke-linecap="round"/>',
    water:'<path d="M8 3h7v4l4 4v9q-5 3-13 0v-8l3-5Z" fill="#67aaae" stroke="#3f7477" stroke-width="1.2"/><path d="M16 7q6 0 5 5l-2 3" fill="none" stroke="#3e7378" stroke-width="2"/><path d="M8 3h8v3H8Z" fill="#a67e55"/><path d="m9 11-1 6" stroke="#bbded1" stroke-width="1.6" stroke-linecap="round"/>',
    seed:'<path d="m7 3 5 2 5-2-2 6c5 4 8 10 4 12-3 2-13 2-15-1-2-3 1-8 5-12Z" fill="#d7ad72" stroke="#89673c" stroke-width="1.2"/><path d="m8 8 7 1" stroke="#955d3e" stroke-width="2"/><path d="m12 17 2-5m-2 5-1-3m2 1 3-2" fill="none" stroke="#6b8150" stroke-width="1.5"/>',
    canvas:'<path d="m4 13 12-9q3-1 6 5l-1 3-13 9Z" fill="#a0a27b" stroke="#616c51" stroke-width="1.3"/><ellipse cx="6" cy="17" rx="4" ry="5" transform="rotate(-25 6 17)" fill="#b6b795" stroke="#697259" stroke-width="1.2"/><path d="m9 10 5 7m0-11 5 7" stroke="#946e42" stroke-width="2.5"/><path d="M5 19q-3-4 0-5 3-1 3 3" fill="none" stroke="#7d856a" stroke-width="1.3"/>'
  };
  const icon = id => '<svg class="mesaw-supply-icon" viewBox="0 0 24 24" aria-hidden="true">'+supplyShapes[id]+'</svg>';
  const svgText = (x,y,value,attrs='') => '<text x="'+x+'" y="'+y+'" '+attrs+'>'+value+'</text>';
  const measureTicks = (max,step,scale,y) => Array.from({length:Math.round(max/step)+1},(_,i)=>{
    const value = i*step, x = scale(value), whole = Number.isInteger(value);
    return '<path d="M'+x+' '+y+'v'+(whole?10:6)+'" stroke="#735a37" stroke-width="'+(whole?1.5:1)+'"/>'+
      (whole?svgText(x,y+23,value,'text-anchor="middle" class="mesaw-tick"'):'');
  }).join('');

  function tapeDiagram(config,cursor) {
    const x = m=>26+m*41.5, near=x(config.near), far=x(config.near+config.gap), tip=x(cursor);
    const terrain = '<rect width="344" height="142" rx="9" fill="#e9e7d7"/>'+
      '<path d="M0 35H'+near+'l-3 32-10 8-3 12H0Z" fill="#c77a50"/>'+
      '<path d="M0 54H'+(near-2)+'l-2 9H0Z" fill="#a65b43"/>'+
      '<path d="M0 33H'+near+'v5H0Z" fill="#dfb06c"/>'+
      '<path d="M'+far+' 35h'+(344-far)+'v52H'+(far+11)+'l-8-24Z" fill="#b96d4b"/>'+
      '<path d="M'+far+' 33h'+(344-far)+'v5H'+far+'Z" fill="#dfb06c"/>'+
      '<path d="M'+(far+3)+' 55H344v7H'+(far+4)+'Z" fill="#97563f"/>'+
      '<path d="M'+(near-15)+' 80q34-11 69-2t67-2 78 1l5 11H'+(near-15)+'Z" fill="#77a9a3"/>'+
      svgText(near-3,23,'Near rim','text-anchor="end" class="mesaw-caption"')+
      svgText(far+3,23,'Far rim','class="mesaw-caption"');
    const ruler = '<rect x="17" y="91" width="311" height="33" rx="4" fill="#f7dfaa" stroke="#b7a074"/>'+
      measureTicks(7,config.step,x,92)+
      '<path d="M'+near+' 33v58M'+far+' 33v58" stroke="#75503a" stroke-width="1.5" stroke-dasharray="3 3"/>'+
      '<path d="M'+near+' 50H'+tip+'" stroke="#c59032" stroke-width="4"/>'+
      '<circle cx="'+near+'" cy="50" r="3.6" fill="#5c533c"/>'+
      '<path d="M'+tip+' 48v43" stroke="#305e54" stroke-width="2.4"/>'+
      '<path d="m'+(tip-4)+' 85 4 6 4-6Z" fill="#305e54"/>'+
      svgText(330,119,'m','text-anchor="middle" class="mesaw-tick"');
    return svgFrame('0 0 344 135',terrain+ruler,'Tape in meters. Near rim at '+config.near+' m, far rim at '+(config.near+config.gap)+' m, marker at '+cursor+' m.');
  }

  function boardDiagram(value,step) {
    const x = m=>26+(41.5*m), end=x(6), mark=x(value);
    const wood = '<rect width="344" height="125" rx="9" fill="#e9e5d5"/>'+
      '<rect x="18" y="21" width="308" height="25" rx="3" fill="#f3dca8" stroke="#b4a078"/>'+
      measureTicks(7,step,x,22)+
      '<rect x="26" y="62" width="'+(end-26)+'" height="35" rx="2" fill="#c99758" stroke="#866138"/>'+
      '<path d="M27 68q32 3 62-1t60 3 70-1 52-2M27 88q60-4 103-1t90 0 50-2" fill="none" stroke="#ac7e46" stroke-width="1.1"/>'+
      '<rect x="'+mark+'" y="62" width="'+Math.max(0,end-mark)+'" height="35" fill="#e6ddc5" opacity=".65"/>'+
      '<path d="M'+mark+' 47v55" stroke="#8b5036" stroke-width="2" stroke-dasharray="3 2"/>'+
      '<path d="m'+(mark-5)+' 48 5 7 5-7Z" fill="#a25a39"/>'+
      svgText(26,114,'0','text-anchor="middle" class="mesaw-caption"')+
      svgText(end,114,'6 m stock','text-anchor="end" class="mesaw-caption"');
    return svgFrame('0 0 344 125',wood,'Plank stock starts at zero meters and ends at six meters. Cut mark at '+value+' meters.');
  }

  function dialDiagram(kg,config) {
    const max = 8, cx=170, cy=108, radius=77;
    const polar = (value,r) => {const a=Math.PI+(value/max)*Math.PI;return [cx+r*Math.cos(a),cy+r*Math.sin(a)];};
    const stroke = (a,b,color,width) => '<path d="M'+a[0]+' '+a[1]+'L'+b[0]+' '+b[1]+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linecap="round"/>';
    const tickParts = [];
    for(let i=0;i<=max/config.step;i++) {
      const v=i*config.step, major=Number.isInteger(v);
      tickParts.push(stroke(polar(v,radius-1),polar(v,radius-(major?10:5)),'#6a6b53',major?1.8:1));
      if(major){const [x,y]=polar(v,radius-21);tickParts.push(svgText(x,y+3,v,'text-anchor="middle" class="mesaw-scale-number"'));}
    }
    const limitPoint=polar(config.limit,radius+1), tip=polar(kg,radius-14);
    const art='<rect width="344" height="130" rx="9" fill="#e8e7d9"/>'+
      '<path d="M79 114a91 91 0 0 1 182 0Z" fill="#737e6c" stroke="#4c6255" stroke-width="2"/>'+
      '<path d="M88 108a82 82 0 1 1 164 0Z" fill="#f9f3df" stroke="#a8a489"/>'+
      tickParts.join('')+stroke(limitPoint,polar(config.limit,radius+7),'#af5e40',3)+
      svgText(cx,cy-25,'kg','text-anchor="middle" class="mesaw-caption"')+
      stroke([cx,cy],tip,'#ac523c',3.1)+'<circle cx="'+cx+'" cy="'+cy+'" r="5" fill="#6c5a42"/>'+
      '<rect x="71" y="112" width="198" height="8" rx="3" fill="#626f5e"/>';
    return svgFrame('0 0 344 130',art,'Cargo scale needle at '+unit(kg,'kg')+'. Bridge limit '+unit(config.limit,'kg')+'.');
  }

  const styleText = `
    .mesaw{color:#343e30;font:1rem var(--sans,system-ui,sans-serif)}
    .mesaw h3{margin:0 0 5px;font:650 1.45rem/1.18 var(--serif,Georgia,serif)}
    .mesaw p{margin:7px 0 12px;line-height:1.48;font-size:.92rem;color:#53624e}
    .mesaw .mesaw-graphic{display:block;width:100%;height:auto;max-height:164px;margin:11px 0 8px}
    .mesaw-graphic text{font-family:var(--sans,system-ui,sans-serif);fill:#4e513e;font-weight:600}
    .mesaw-tick,.mesaw-caption{font-size:10px}.mesaw-scale-number{font-size:11px}
    .mesaw .mesaw-step{display:flex;align-items:center;gap:8px;padding:4px 0 7px}
    .mesaw-step label,.mesaw-input{font-size:.84rem;font-weight:650}
    .mesaw-step input{min-width:0;flex:1;width:100%;accent-color:#775a37;cursor:pointer}
    .mesaw-step button{padding:0;width:32px;height:32px;flex:none;border:1px solid #c4bda4;border-radius:5px;background:#faf6e7;color:#776342;font-size:1.1rem}
    .mesaw-step button:disabled{opacity:.45}
    .mesaw-measure-value{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:.86rem}
    .mesaw-measure-value output{font-size:.95rem;font-weight:700;color:#715734}
    .mesaw-input{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0 6px}
    .mesaw-input span{display:flex;align-items:center;gap:5px}
    .mesaw-input input{width:74px;padding:5px 6px;border-radius:5px;border:1px solid #b0b49b;background:#fffdf3;font:600 .94rem var(--sans,system-ui,sans-serif);color:#3a4c36}
    .mesaw-actions{display:flex;align-items:center;justify-content:flex-end;gap:8px;margin-top:13px;flex-wrap:wrap}
    .mesaw-actions button{min-height:36px;padding:7px 12px;border-radius:6px;font-weight:650;font-size:.84rem;border:1px solid #c2c7ae;background:#fbfaf0;color:#405c49}
    .mesaw-actions .primary{background:#36523e;color:#fff8e2;border-color:#36523e}
    .mesaw-feedback:not(:empty){margin:11px 0 0;padding:8px 10px;border-left:3px solid #b58448;background:#f3edda;color:#6e4d29;font-size:.88rem}
    .mesaw-tag{display:inline-block;padding:3px 8px;background:#f1ead7;color:#705b39;border:1px solid #dbd0b3;border-radius:12px;font-size:.75rem}
    .mesaw-items{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:9px 0}
    .mesaw-item{display:flex;align-items:center;gap:6px;padding:6px 7px;text-align:left;min-width:0;min-height:36px;border:1px solid #c7c8b1;background:#fbf9ee;border-radius:6px;color:#495c45;font-size:.8rem;font-weight:650}
    .mesaw-item[aria-pressed=true]{border-color:#63805b;background:#e6ecdc;box-shadow:inset 0 0 0 1px #78916f}
    .mesaw-item .mesaw-check{margin-left:auto;font-size:.77rem;flex:none}
    .mesaw-supply-icon{width:23px;height:23px;flex:none}
    .mesaw-list{padding:0;margin:9px 0 0;list-style:none}
    .mesaw-list li{display:flex;align-items:center;gap:7px;border-bottom:1px solid #e5e2d2;padding:5px 0;font-size:.86rem}
    .mesaw-list small{margin-left:auto;color:#68775d}
    .mesaw button:focus-visible,.mesaw input:focus-visible{outline:3px solid #b88c42;outline-offset:2px}
  `;
  function ensureStyles() {
    if(document.getElementById('mesa-workshop-styles')) return;
    const style=document.createElement('style');
    style.id='mesa-workshop-styles';
    style.textContent=styleText;
    document.head.appendChild(style);
  }

  function createMesaExpedition({grade='all', saved, onSave, onComplete}={}) {
    const prior = saved?.version===1?saved:{};
    const level = Number.isInteger(prior.level)&&schedules[prior.level]?prior.level:fromGrade(grade);
    const config = schedules[level];
    const mass = ids => goods.reduce((sum,g,i)=>sum+(ids.includes(g.id)?config.masses[i]:0),0);
    const measured = prior.measured===true;
    const planks = measured?limitTo(Math.trunc(finite(prior.planks)),0,3):0;
    const deliveredIds = planks===3?safeIds(prior.deliveredIds):[];
    let load = planks===3?safeIds(prior.load).filter(id=>!deliveredIds.includes(id)):[];
    if(mass(load)>config.limit) load=[];
    const selected = planks===3&&!load.length?
      safeIds(prior.selected).filter(id=>!deliveredIds.includes(id)):[];
    const state = {
      version:1, level, measured, planks, deliveredIds, load, selected,
      weighed:planks===3&&(prior.weighed===true||deliveredIds.length>0||load.length>0),
      trips:limitTo(Math.trunc(finite(prior.trips)),deliveredIds.length?1:0,deliveredIds.length),
      cursor:roundTo(prior.cursor??config.near,config.step,7),
      cut:roundTo(prior.cut??0,config.step,6),
      spanDraft:asDraft(prior.spanDraft), weightDraft:asDraft(prior.weightDraft)
    };
    const done = () => [state.measured,state.planks===3,state.weighed,state.deliveredIds.length===goods.length];
    const save = () => onSave?.(JSON.parse(JSON.stringify(state)));
    function view() {
      const flags=done(), carrying=state.load.length>0;
      const completed=flags.filter(Boolean).length, finished=completed===4;
      let activeId, objective;
      if(!state.measured) { activeId='survey'; objective='Read the tape between the two canyon rims.'; }
      else if(state.planks<3) { activeId='bench'; objective='Cut '+(3-state.planks)+' more '+(state.planks===2?'plank':'planks')+' to fit the '+unit(config.gap,'m')+' gap.'; }
      else if(carrying) { activeId='depot'; objective='Carry your '+unit(mass(state.load),'kg')+' load across the bridge to the depot.'; }
      else if(!finished) { activeId='scale'; objective='Weigh and pack supplies within the '+unit(config.limit,'kg')+' carrying limit.'; }
      else { activeId=null; objective='All four supplies have reached the east camp.'; }
      const supplies=goods.map((g,i)=>({...g,mass:config.masses[i],status:state.deliveredIds.includes(g.id)?'delivered':state.load.includes(g.id)?'carried':'at scales'}));
      return {
        gap:config.gap, measured:state.measured, measuredLength:state.measured?config.gap:null,
        planks:state.planks, carrying, delivered:state.deliveredIds.length, totalSupplies:goods.length,
        loadMass:mass(state.load), limit:config.limit, activeId,
        title:finished?'East camp resupplied':titles[completed], objective, completed,total:4,
        difficulty:config.name, supplies, loadedNames:supplies.filter(g=>g.status==='carried').map(g=>g.name),
        trips:state.trips
      };
    }

    function station(id,container,{close,update,carryToCamp}={}) {
      ensureStyles();
      let feedback='';
      const button=(action,label,primary=false)=>'<button type="button" data-mesaw-action="'+action+'" class="'+(primary?'primary':'')+'">'+label+'</button>';
      const actions=(action,label)=>'<div class="mesaw-actions">'+button('close','Back to the mesa')+button(action,label,true)+'</div>';
      const exit=label=>'<div class="mesaw-actions">'+button('close',label,true)+'</div>';
      const list=ids=>'<ul class="mesaw-list">'+goods.filter(g=>ids.includes(g.id)).map(g=>
        '<li>'+icon(g.id)+g.name+'<small>'+unit(config.masses[goods.indexOf(g)],'kg')+'</small></li>').join('')+'</ul>';
      const field=(label,key,value,u)=>'<label class="mesaw-input">'+label+'<span><input data-mesaw-field="'+key+'" type="number" inputmode="decimal" min="0" max="20" step="'+config.step+'" value="'+value+'">'+u+'</span></label>';
      function slider(key,label,max) {
        return '<div class="mesaw-measure-value"><label for="mesaw-range">'+label+'</label><output data-mesaw-output>'+unit(state[key],'m')+'</output></div>'+
          '<div class="mesaw-step"><button type="button" data-mesaw-delta="-1" aria-label="Move mark left">−</button>'+
          '<input id="mesaw-range" data-mesaw-slider="'+key+'" type="range" min="0" max="'+max+'" step="'+config.step+'" value="'+state[key]+'" aria-valuetext="'+unit(state[key],'m')+'">'+
          '<button type="button" data-mesaw-delta="1" aria-label="Move mark right">+</button></div>';
      }
      function outside(message) {return '<p>'+message+'</p>'+exit('Return to the mesa');}
      function survey() {
        if(state.measured)return '<h3>Survey recorded</h3>'+tapeDiagram(config,config.near+config.gap)+'<p>The rim readings were '+config.near+' m and '+(config.near+config.gap)+' m. Your cut list calls for three planks, each '+unit(config.gap,'m')+' long.</p>'+exit('Return to the mesa');
        return '<h3>Survey the span</h3><p>The tape is pinned at the near rim. Slide the green marker to the far rim. How much tape lies between them?</p>'+
          '<figure style="margin:0" data-mesaw-picture>'+tapeDiagram(config,state.cursor)+'</figure>'+
          slider('cursor','Tape marker',7)+field('Length of the gap','spanDraft',state.spanDraft,'m')+
          actions('measure','Record measurement');
      }
      function bench() {
        if(!state.measured)return outside('The sawyer needs a measurement first. Visit the survey stakes at the canyon rim.');
        if(state.planks===3)return '<h3>The bridge is ready</h3><p>All three '+unit(config.gap,'m')+' planks span the canyon side by side. Visit the supply scales to prepare a load.</p>'+exit('Return to the mesa');
        return '<span class="mesaw-tag">'+state.planks+' of 3 planks installed</span><h3 style="margin-top:8px">Mark and cut</h3><p>Your survey calls for a '+unit(config.gap,'m')+' plank. Slide the mark along the timber starting at zero, then cut and check the fit.</p>'+
          '<figure style="margin:0" data-mesaw-picture>'+boardDiagram(state.cut,config.step)+'</figure>'+
          slider('cut','Cut mark',6)+actions('cut','Cut and fit plank');
      }
      function scales() {
        if(state.planks<3)return outside('Finish the bridge at the plank bench before packing a load.');
        if(state.deliveredIds.length===4)return outside('The supply rack is empty. All four supplies are at the east camp.');
        if(state.load.length)return '<h3>Load ready to carry</h3>'+list(state.load)+'<p>Your pack weighs '+unit(mass(state.load),'kg')+'. Carry it over the bridge and hand it in at the east camp.</p><div class="mesaw-actions">'+button('unpack','Unload here')+button('carry','Carry to camp',true)+'</div>';
        const available=goods.filter(g=>!state.deliveredIds.includes(g.id));
        const items=available.map(g=>'<button type="button" class="mesaw-item" data-mesaw-item="'+g.id+'" aria-pressed="'+state.selected.includes(g.id)+'">'+icon(g.id)+g.name+'<span class="mesaw-check" aria-hidden="true">'+(state.selected.includes(g.id)?'✓':'+')+'</span></button>').join('');
        return '<h3>Build a safe load</h3><p>Put supplies on the scale. Read the needle and keep each trip at or below '+unit(config.limit,'kg')+'.</p><div class="mesaw-items">'+items+'</div>'+
          dialDiagram(mass(state.selected),config)+'<span class="mesaw-tag">Each dial mark is '+unit(config.step,'kg')+'</span>'+
          field('Weight on the dial','weightDraft',state.weightDraft,'kg')+actions('pack','Pack this load');
      }
      function depot() {
        if(state.load.length)return '<h3>Hand over the load</h3><p>You carried '+unit(mass(state.load),'kg')+' across the canyon. Unload these supplies for the east camp.</p>'+list(state.load)+actions('deliver','Unload supplies');
        if(state.deliveredIds.length===4)return '<h3>East camp resupplied</h3><p>All four supplies crossed the '+unit(config.gap,'m')+' bridge in '+state.trips+' trips, each within the '+unit(config.limit,'kg')+' limit.</p>'+list(state.deliveredIds)+exit('Explore the mesa');
        return '<h3>East camp depot</h3><p>'+state.deliveredIds.length+' of 4 supplies delivered. Return to the west-bank scales to pack the next load.</p>'+list(state.deliveredIds)+exit('Return to the mesa');
      }
      const screens={survey,bench,scale:scales,depot};
      function draw(focus) {
        container.innerHTML='<div class="mesaw">'+(screens[id]||(()=>outside('Return to the trail to visit a work station.')))()+
          '<p class="mesaw-feedback" role="status">'+feedback+'</p></div>';
        if(focus)container.querySelector(focus)?.focus({preventScroll:true});
      }
      function moveMark(key,value) {
        const max=key==='cursor'?7:6;
        state[key]=roundTo(value,config.step,max);feedback='';
        const range=container.querySelector('[data-mesaw-slider]');
        if(!range)return;
        range.value=state[key];range.setAttribute('aria-valuetext',unit(state[key],'m'));
        container.querySelector('[data-mesaw-output]').textContent=unit(state[key],'m');
        container.querySelector('[data-mesaw-picture]').innerHTML=key==='cursor'?tapeDiagram(config,state[key]):boardDiagram(state[key],config.step);
        container.querySelector('.mesaw-feedback').textContent='';
        save();
      }
      container.oninput=e=>{
        const key=e.target.dataset?.mesawField;
        if(key==='spanDraft'||key==='weightDraft'){state[key]=asDraft(e.target.value);feedback='';save();}
        const sliderKey=e.target.dataset?.mesawSlider;
        if(sliderKey==='cursor'||sliderKey==='cut')moveMark(sliderKey,e.target.value);
      };
      function measure() {
        if(state.measured)return;
        const far=config.near+config.gap;
        if(state.cursor!==far){feedback='Move the green marker to the far cliff edge. Yours is '+(state.cursor<far?'before':'past')+' the edge.';return;}
        if(!state.spanDraft||Number(state.spanDraft)!==config.gap){feedback='The tape starts at '+config.near+' m here. Subtract that reading from the '+far+' m reading at the far rim.';return;}
        state.measured=true;
        feedback='Gap recorded in the cut list. Take it to the plank bench.';
      }
      function cut() {
        if(!state.measured||state.planks>=3)return;
        if(state.cut!==config.gap){
          const delta=Math.abs(config.gap-state.cut);
          feedback=state.cut<config.gap?'The trial plank falls '+unit(delta,'m')+' short. Use fresh stock and move the cut mark farther along.':
            'The trial plank extends '+unit(delta,'m')+' past the rim. Move the cut mark back by that distance.';
          return;
        }
        state.planks++;
        feedback=state.planks===3?'The third plank fits. The bridge is open.':'Plank '+state.planks+' fits. The stop stays at '+unit(state.cut,'m')+' for the next board.';
      }
      function pack() {
        if(state.load.length||state.planks<3||state.deliveredIds.length===4)return;
        const kg=mass(state.selected);
        if(!state.selected.length){feedback='Place a supply on the scale first.';return;}
        if(!state.weightDraft||Number(state.weightDraft)!==kg){feedback='Read the needle again. Count from the nearest whole kilogram in steps of '+unit(config.step,'kg')+'.';return;}
        if(kg>config.limit){feedback='That load is '+unit(kg-config.limit,'kg')+' over the limit. Lift a supply off the scale and weigh the rest.';return;}
        state.load=state.selected.slice();state.selected=[];state.weightDraft='';state.weighed=true;
        feedback='Weight recorded. This load is safe to carry.';
      }
      function deliver() {
        if(!state.load.length||state.planks!==3)return;
        const carried=state.load.length;
        state.deliveredIds=safeIds([...state.deliveredIds,...state.load]);state.load=[];state.trips++;
        feedback='Delivered '+carried+' '+(carried===1?'supply':'supplies')+' to the east camp.';
      }
      container.onclick=e=>{
        const b=e.target.closest('button');
        if(!b||!container.contains(b)||b.disabled)return;
        const {mesawAction:action,mesawDelta:delta,mesawItem:item}=b.dataset;
        if(action==='close'){close?.();return;}
        if(action==='carry'&&id==='scale'&&state.load.length){(carryToCamp||close)?.();return;}
        if(delta){
          const key=id==='survey'?'cursor':id==='bench'?'cut':null;
          if(key)moveMark(key,state[key]+Number(delta)*config.step);
          return;
        }
        if(!action&&!item)return;
        const before=done();
        let focus=action?'[data-mesaw-action="'+action+'"]':null;
        feedback='';
        if(id==='scale'&&item&&goods.some(g=>g.id===item)&&!state.deliveredIds.includes(item)&&state.planks===3&&!state.load.length){
          state.selected=state.selected.includes(item)?state.selected.filter(key=>key!==item):[...state.selected,item];
          state.weightDraft='';focus='[data-mesaw-item="'+item+'"]';
        } else if(id==='survey'&&action==='measure')measure();
        else if(id==='bench'&&action==='cut')cut();
        else if(id==='scale'&&action==='pack')pack();
        else if(id==='scale'&&action==='unpack'){
          state.selected=state.load.slice();state.load=[];state.weightDraft='';feedback='Supplies returned to the scale.';
        } else if(id==='depot'&&action==='deliver')deliver();
        else return;
        save();
        done().forEach((flag,index)=>{if(flag&&!before[index])onComplete?.(milestoneIds[index]);});
        update?.();
        draw(focus);
        if(focus&&!container.querySelector(focus))container.querySelector('[data-mesaw-action="close"]')?.focus({preventScroll:true});
      };
      draw();
    }
    return {view,station};
  }
  window.createMesaExpedition=createMesaExpedition;
})();
