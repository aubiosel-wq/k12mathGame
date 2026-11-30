// Each workshop reads the previous workshop's saved measurements from the same lantern log.
(() => {
  'use strict';
  const realms = ['','Numberwood','Measure Mesa','Fraction Isles','Algebra Highlands','Geometria','Infinity Reach'];
  const titles = ['','Pack the glowstones','Measure the lantern rail','Cut four equal panel bases','Set the frame height','Trace the frame cord','Light the constellation lantern'];
  const submits = ['','Pack the stones','Cut the rail','Pack the four bases','Set the height','Pack the cord measure','Light the lantern'];
  const esc = v => String(v ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const url = realm => '#realm/'+realm+'/relay';
  function button(action,label,selected) {
    return '<button type="button" class="rqe-button" data-rqe="'+action+'"'+
      (selected===undefined?'':' aria-pressed="'+selected+'"')+'>'+label+'</button>';
  }
  function number(key,label,unit,view) {
    return '<label class="rqe-number"><span>'+label+'</span><span class="rqe-input-wrap"><input data-rqe-number="'+key+
      '" type="number" min="0" max="999" step="1" inputmode="numeric" value="'+esc(view.draft[key])+'">'+
      (unit?'<span>'+unit+'</span>':'')+'</span></label>';
  }
  function hint(text,extra) {
    return '<details class="rqe-hint"><summary>Try a hint</summary><p>'+text+'</p><p>'+extra+'</p></details>';
  }
  function passage(text) {
    return '<p class="rqe-incoming"><span aria-hidden="true">✦</span> '+text+'</p>';
  }
  function routeLink(realm,label) {
    return '<a class="rqe-route" href="'+url(realm)+'">'+esc(label)+'</a>';
  }
  function receipt(realm,v) {
    if(!v.started)return '<h3>The Starlight Relay</h3><p>Nell is packing glowstones for a lantern at the observatory. Start at her windmill in Numberwood.</p>'+
      (realm===1?button('start','Begin the relay'):routeLink(1,'Go to Nell’s windmill'));
    const entry=v.entries.find(e=>e.realm===realm);
    if(!entry)return '<h3>Pick up the previous discovery</h3><p>This workshop needs the materials from the earlier stops. Your next stop is '+esc(realms[v.activeRealm])+'.</p>'+
      routeLink(v.activeRealm,'Continue in '+realms[v.activeRealm]);
    const next=realm===6 ? button('close','See the illuminated observatory') :
      routeLink(realm+1,'Carry it to '+realms[realm+1]);
    return '<section class="rqe-receipt"><span class="rqe-seal" aria-hidden="true">✦</span><div><h3>'+esc(entry.label)+'</h3><strong>'+
      esc(entry.display)+'</strong><p>'+esc(entry.description)+'</p></div></section>'+
      '<div class="rqe-actions">'+next+'<a class="rqe-log" href="#relay">Open relay log</a></div>';
  }
  function stone(x,y) {
    return '<g transform="translate('+x+' '+y+')"><path d="m0 -6 6 3 1 6-7 5-7-5 1-6Z" fill="#f9d885" stroke="#6f562e" stroke-width="1.3"/><path d="m-5 -2 5 1 4-2M0-1l-1 6" fill="none" stroke="#b28746" stroke-width="1"/></g>';
  }
  function pouch(count,i,marked) {
    const stones=count===3 ? [[31,38],[48,38],[40,53]] : [[31,36],[49,36],[31,52],[49,52]];
    return '<button type="button" class="rqe-pouch" data-rqe="pouch-'+i+'" aria-label="Pouch '+(i+1)+', '+count+' glowstones" aria-pressed="'+marked+'">'+
      '<svg viewBox="0 0 80 74" aria-hidden="true"><path d="M28 8q12-4 24 0l-5 12q17 13 17 32 0 14-24 15-24-1-24-15 0-19 17-32Z" fill="#966f4f" stroke="#533e31" stroke-width="2"/>'+
      '<path d="M28 17q12 6 24 0l1 5q-14 5-26-1Z" fill="#edc990"/>'+
      stones.map(([x,y])=>stone(x,y)).join('')+'</svg><span>'+(marked?'✓ ':'')+'Pouch '+(i+1)+'</span></button>';
  }
  function pack(v,ui) {
    const count=v.design==='dragonfly'?4:3;
    return '<p>Nell has one pouch for each of the lantern’s four panels. Choose a design, then count the glowstones she will send to the timber yard.</p>'+
      '<div class="rqe-choices" role="group" aria-label="Lantern design">'+button('design-firefly','Firefly',count===3)+
      button('design-dragonfly','Dragonfly',count===4)+'</div><div class="rqe-board"><div class="rqe-pouches">'+
      [0,1,2,3].map(i=>pouch(count,i,ui.pouches.has(i))).join('')+'</div><small>Tap each pouch as you count.</small></div>'+
      number('stones','How many glowstones altogether?','stones',v)+hint('Touch each stone once. Mark a pouch when you finish counting its stones.',
      'All four pouches hold the same number. You can also multiply the number in one pouch by four.');
  }
  function svg(inner,label,box='0 0 360 96') {
    return '<svg viewBox="'+box+'" class="rqe-diagram" role="img" aria-label="'+esc(label)+'">'+inner+'</svg>';
  }
  function ruleDiagram(value) {
    const end=330, x=k=>16+k*5.5;
    const ticks=Array.from({length:61},(_,i)=>{
      const p=x(i),major=i%6===0;
      return '<path d="M'+p+' 48v'+(major?12:i%3===0?8:4)+'"/>'+(major?'<text x="'+p+'" y="75">'+i+'</text>':'');
    }).join('');
    const cut=Number.isInteger(value)&&value>=0&&value<=60;
    return svg('<rect x="16" y="23" width="'+end+'" height="25" rx="3" fill="#ba895b"/>'+
      '<rect x="16" y="23" width="'+(cut?x(value)-16:0)+'" height="25" fill="#f0ce87"/>'+
      '<path d="M16 36h330" stroke="#815f41" stroke-dasharray="5 5"/><g class="rqe-ticks">'+ticks+'</g>'+
      (cut?'<path d="M'+x(value)+' 15v36" stroke="#814633" stroke-width="2.5"/><path d="m'+(x(value)-5)+' 8h10l-5 7Z" fill="#814633"/>':''),
      'Ruler from 0 to 60 centimetres'+(cut?', rail marked at '+value+' centimetres':'.'));
  }
  function controlMark(key,label,unit,max,step,v,diagram) {
    const n=v.draft[key];
    return '<div class="rqe-board rqe-measuring"><div data-rqe-preview>'+diagram(n)+'</div><label class="rqe-slider"><span>'+label+'</span>'+
      '<input aria-label="'+label+'" data-rqe-range="'+key+'" type="range" min="0" max="'+max+'" step="'+step+'" value="'+(n??0)+'"></label></div>'+
      number(key,'Your mark',unit,v);
  }
  function cutRail(v) {
    const n=v.evidence.stones;
    return passage('From Numberwood · '+n+' glowstones')+'<p>At the timber yard, lay out one long rail. Each glowstone needs a 3 cm slot. Start at zero and mark enough rail for every stone.</p>'+
      controlMark('rail','Slide the cutting mark','cm',60,1,v,ruleDiagram)+hint('Lay one 3 cm slot after another. The sixth slot ends at 18 cm.',
      'Rail length equals the number of glowstones multiplied by 3 cm.');
  }
  const unitFractionSkill='3-fractions';
  const fractionLessons=[
    [unitFractionSkill,'Build and place a unit fraction'],
    ['3-equivalence','Match fractions on a number line'],
    ['4-equivalent','Generate equivalent fractions']
  ];
  function railPreview(total,width) {
    const fits=Number.isInteger(width)&&width>=0&&width<=total;
    const difference=4*width-total;
    const note=width==null?'Move the mark to try a width. Each base must reach the first quarter mark.':
      !fits?'That mark is beyond the end of the original '+total+' cm rail.':
      difference===0?'Four equal pieces fill the whole rail.':
      difference<0?(-difference)+' cm would be left over after four cuts.':
      'Four pieces at this width would need '+difference+' cm more rail.';
    return window.FractionRail.renderModel({
      whole:total,parts:4,amount:0,mark:fits?width/total:null,
      fractionLabel:fits?(difference===0?'1/4':width+'/'+total):null
    })+'<small>'+note+'</small>'+
      (fits && difference!==0?'<small>Your fraction counts centimetres. The cut guides divide the same rail into quarters.</small>':'');
  }
  function fractionHelp() {
    return '<details class="rqe-hint"><summary>Try a hint or open a fraction lesson</summary>'+
      '<p>One base is one of four equal parts of the original rail. Multiply your width by four to check the whole.</p>'+
      '<ul class="rqe-fraction-lessons">'+fractionLessons.map(([id,label])=>
        '<li><a data-skill-id="'+id+'" href="#lesson/'+id+'/relay">'+label+'</a></li>').join('')+'</ul>'+
      '<p>Your width and fractions will be here when you return.</p></details>';
  }
  function divide(v,fractions) {
    const length=v.evidence.rail;
    return passage('From Measure Mesa · '+length+' cm of rail')+'<p>Neri will sail four matching bases across the strait. Use the full '+length+' cm rail to mark the width of one of the four equal bases.</p>'+
      controlMark('width','Set the width of each base','cm',length,1,v,w=>railPreview(length,w))+
      fractions.map(({id,prompt})=>'<fieldset><legend>'+esc(prompt)+'</legend><div class="rqe-fraction-fields">'+
        number(id+'Numerator','Numerator','',v)+number(id+'Denominator','Denominator','',v)+'</div></fieldset>').join('');
  }
  const rules=[['2w+3','2 × w + 3'],['w+3','w + 3'],['3w+2','3 × w + 2']];
  function frame(v) {
    const w=v.evidence.width;
    const cases=[[2,7],[4,11],[6,15]];
    const drawings=cases.map(([width,height],i)=>{
      const x=60+i*96, scale=3.3;
      return '<rect x="'+(x-width*scale/2)+'" y="'+(59-height*scale)+'" width="'+width*scale+'" height="'+height*scale+
        '" fill="#dce8d4" stroke="#698775" stroke-width="2"/><path d="M'+(x-width*scale/2-3)+' 59h'+(width*scale+6)+
        '" stroke="#a88455" stroke-width="3"/><text x="'+x+'" y="77">'+width+' × '+height+' cm</text>';
    }).join('');
    return passage('From Fraction Isles · four bases, each '+w+' cm wide')+'<p>Orin shows you three frames from the gearworks. Find the rule linking base width <i>w</i> to frame height, then set the height for your own base.</p>'+
      '<div class="rqe-board">'+svg(drawings,'Three sample frames drawn to the same scale.','0 0 312 81')+'<table class="rqe-samples"><caption>Orin’s sample frames</caption><thead><tr><th scope="row">Width (cm)</th>'+
      cases.map(([a])=>'<th scope="col">'+a+'</th>').join('')+'</tr></thead><tbody><tr><th scope="row">Height (cm)</th>'+
      cases.map(([,b])=>'<td>'+b+'</td>').join('')+'</tr></tbody></table></div>'+
      '<fieldset><legend>Which rule gives the height?</legend><div class="rqe-choices">'+rules.map(([key,label])=>
        button('rule-'+key,label,v.draft.rule===key)).join('')+'</div></fieldset>'+number('height','Height for your '+w+' cm base','cm',v)+
      hint('When the sample width increases by 2 cm, the height increases by 4 cm. Try each rule on a sample pair.',
        'Once a rule matches every sample, replace w with the width from Neri.');
  }
  const sideNames=['Top','Right','Bottom','Left'];
  function frameDiagram(w,h,legs) {
    const tall=100,wide=tall*w/h,x=(182-wide)/2,y=14;
    const pts=[[x,y],[x+wide,y],[x+wide,y+tall],[x,y+tall]];
    const lines=pts.map(([a,b],i)=>{
      const [c,d]=pts[(i+1)%4];
      return '<path d="M'+a+' '+b+'L'+c+' '+d+'" stroke="'+(legs.has(i)?'#b56d2e':'#648b7b')+'" stroke-width="'+(legs.has(i)?5:3)+'"/>';
    }).join('');
    return svg('<rect x="'+x+'" y="'+y+'" width="'+wide+'" height="'+tall+'" fill="#dae6d8"/>'+lines+
      '<text x="91" y="133">'+w+' cm</text><text x="'+(x+wide+24)+'" y="67">'+h+' cm</text>',
      'Rectangular lantern panel, '+w+' cm wide by '+h+' cm tall.','0 0 182 143');
  }
  function cord(v,ui) {
    const {width:w,height:h}=v.evidence;
    const traced=Array.from(ui.legs,i=>i%2===0?w:h);
    return passage('From the Highlands · '+h+' cm tall on Neri’s '+w+' cm base')+
      '<p>Bram lays a rectangular panel on the bench. Run a cord around all four edges, starting and ending at the same corner.</p>'+
      '<div class="rqe-board rqe-frame">'+frameDiagram(w,h,ui.legs)+'<div><strong>Trace the edges</strong><div class="rqe-legs">'+
      sideNames.map((name,i)=>button('edge-'+i,name,ui.legs.has(i))).join('')+'</div>'+
      (traced.length?'<small>'+traced.join(' + ')+' cm</small>':'')+'</div></div>'+
      number('cord','Cord around one whole panel','cm',v)+hint('Trace a short edge, a long edge, the other short edge and the other long edge.',
        'The perimeter is the sum of the four edge lengths. Think about how many times each measurement appears.');
  }
  function nightWheel(trials) {
    const last=trials.at(-1);
    return svg('<circle cx="40" cy="40" r="32" fill="#c8cede" stroke="#6e7790"/><path d="M40 8a32 32 0 0 1 0 64Z" fill="#f3d38f"/>'+
      '<text x="55" y="45" font-size="17">✦</text><text x="25" y="44" font-size="16">☁</text>'+
      (last===1||last===0?'<path d="M40 40l'+(last===1?22:-22)+' -10" stroke="#302a42" stroke-width="3" stroke-linecap="round"/>':'')+
      '<circle cx="40" cy="40" r="3" fill="#302a42"/>','A model wheel with one equal half for clear skies and one for clouds.','0 0 80 80');
  }
  function final(v) {
    const e=v.evidence, done=v.trials.length===4;
    return passage('From Geometria · '+e.cord+' cm of cord around one frame')+
      '<p>Vega needs your four-panel lantern for the star watch. Use the measurements in your crate to set up the rig, then choose where to light it.</p>'+
      '<div class="rqe-cargo"><strong>Your crate</strong><span>'+e.stones+' glowstones</span><span>'+e.rail+' cm rail</span><span>Four '+e.width+' × '+e.height+' cm frames</span><span>'+e.cord+' cm cord per frame</span></div>'+
      number('perPanel','Glowstones on each of four panels','stones',v)+number('height','Mounting height','cm',v)+number('totalCord','Cord for all four panels','cm',v)+
      '<div class="rqe-sky"><div class="rqe-skywheel">'+nightWheel(v.trials)+'<span>Each spin models one observing hour. Clear and cloudy are equally likely.</span></div>'+
      '<ol aria-label="Four simulated observing hours">'+[0,1,2,3].map(i=>{
        const draw=v.trials[i],word=draw===1?'Clear':draw===0?'Cloudy':'Waiting';
        return '<li class="'+(draw===1?'rqe-clear':'')+'"><small>Hour '+(i+1)+'</small><b>'+word+'</b></li>';
      }).join('')+'</ol>'+(done?'<p>'+v.trials.reduce((a,b)=>a+b,0)+' of 4 simulated hours were clear.</p>':button('test','Test one hour'))+'</div>'+
      '<fieldset><legend>Where should Vega light the lantern?</legend><p>Use the terrace with three or four clear hours. With fewer, light it in the covered gallery where everyone can see it through cloudy weather.</p><div class="rqe-choices">'+
      button('venue-terrace','Terrace',v.draft.venue==='terrace')+button('venue-gallery','Covered gallery',v.draft.venue==='gallery')+'</div></fieldset>'+
      hint('Share Nell’s stones equally between four panels. Set Orin’s height and use Bram’s cord measure once for every panel.',
        'A set of four spins helps you make a plan. Another set can turn out differently.');
  }

  window.mountRelayEncounter=function mountRelayEncounter(element,realm,relay,{update,close,recordPractice}={}) {
    realm=Number(realm);
    const ui={pouches:new Set(),legs:new Set()};
    const tasks=[null,pack,cutRail,v=>divide(v,relay.baseFractions),frame,cord,final];
    let feedback='',isError=false;
    function draw(focus) {
      const v=relay.view(),active=v.started&&v.activeRealm===realm;
      const hintOpen=element.querySelector('.rqe-hint')?.open;
      const scrollTop=element.querySelector('.rqe-orin-body')?.scrollTop;
      const content=active?'<h3>'+titles[realm]+'</h3>'+tasks[realm](v,ui):receipt(realm,v);
      const submit=active?'<div class="rqe-actions"><button type="button" class="rqe-submit" data-rqe="submit">'+submits[realm]+'</button></div>':'';
      const support=active && realm===3 ? fractionHelp() : '';
      const status='<p class="rqe-feedback'+(isError?' rqe-error':'')+'" role="status" tabindex="-1">'+esc(feedback)+'</p>';
      element.innerHTML=active && realm===4 ?
        '<section class="rqe rqe-orin"><div class="rqe-orin-body">'+content+'</div><footer class="rqe-orin-footer">'+status+submit+'</footer></section>' :
        '<section class="rqe">'+content+submit+status+support+'</section>';
      const hintNode=element.querySelector('.rqe-hint');
      if(hintNode&&hintOpen)hintNode.open=true;
      const scrollBody=element.querySelector('.rqe-orin-body');
      if(scrollBody && scrollTop!==undefined)scrollBody.scrollTop=scrollTop;
      if(focus)element.querySelector(focus)?.focus({preventScroll:realm!==3 && realm!==4});
    }
    function remember(n,key,node) {
      const result=relay.setDraft(realm,key,n);
      if(result?.ok===false && n!==null)return;
      const v=relay.view(),partner=element.querySelector(node.dataset.rqeRange?'[data-rqe-number="'+key+'"]':'[data-rqe-range="'+key+'"]');
      if(partner)partner.value=n??(partner.type==='range'?0:'');
      const preview=element.querySelector('[data-rqe-preview]');
      if(preview&&partner)preview.innerHTML=realm===2?ruleDiagram(n):railPreview(v.evidence.rail,n);
      const status=element.querySelector('.rqe-feedback');
      if(status){feedback='';status.textContent='';status.classList.remove('rqe-error');}
    }
    element.oninput=event=>{
      const node=event.target,key=node.dataset.rqeNumber||node.dataset.rqeRange;
      if(!key || relay.view().activeRealm!==realm)return;
      const n=node.value===''?null:Number(node.value);
      remember(Number.isInteger(n)&&n>=0?n:null,key,node);
    };
    if(realm===3)element.onkeydown=event=>{
      if(event.key!=='Enter'||!event.target.dataset.rqeNumber)return;
      event.preventDefault();
      element.querySelector('[data-rqe="submit"]')?.click();
    };
    element.onclick=event=>{
      const node=event.target.closest?.('button[data-rqe]');
      if(!node||!element.contains(node))return;
      const action=node.dataset.rqe, prior=relay.view();
      if(action==='close'){close?.();return;}
      let result=null,focus='[data-rqe="'+action+'"]';
      if(action==='start'&&!prior.started&&realm===1)result=relay.start('firefly');
      else if(!prior.started||prior.activeRealm!==realm)return;
      else if(action.startsWith('design-')){result=relay.chooseDesign(action.slice(7));ui.pouches.clear();}
      else if(action.startsWith('pouch-')||action.startsWith('edge-')){
        const [kind,index]=action.split('-'),set=kind==='pouch'?ui.pouches:ui.legs,i=Number(index);
        if(set.has(i))set.delete(i);else set.add(i);
      }
      else if(action.startsWith('rule-'))result=relay.setDraft(realm,'rule',action.slice(5));
      else if(action.startsWith('venue-'))result=relay.setDraft(realm,'venue',action.slice(6));
      else if(action==='test')result=relay.testSky();
      else if(action==='submit'){
        const invalid=element.querySelector('input:invalid');
        if(invalid){invalid.reportValidity();return;}
        result=relay.submit(realm);
        if(realm===3 && result?.ok)recordPractice?.(unitFractionSkill);
      }
      feedback=result?.message||'';isError=result?.ok===false;
      if(result?.ok && action==='submit')focus=realm===6?'[data-rqe="close"]':'.rqe-route';
      if(isError && (realm===3 || realm===4) && action==='submit')focus='.rqe-feedback';
      if(result?.ok && action==='test' && relay.view().trials.length===4)focus='[data-rqe="venue-terrace"]';
      update?.();draw(focus);
    };
    draw();
    return {
      refresh(){
        const focused=document.activeElement;
        const attr=['data-rqe-number','data-rqe-range','data-rqe'].find(name=>element.contains(focused)&&focused.hasAttribute(name));
        feedback='';isError=false;
        draw(attr?'['+attr+'="'+focused.getAttribute(attr)+'"]':null);
      },
      destroy(){element.onclick=element.oninput=element.onkeydown=null;}
    };
  };
})();
