// Infinity Reach's three encounters share a forecast wheel and one book of trial results.
(() => {
  'use strict';
  const stops = ['forecast','lab','dome'];
  const people = {forecast:'Aster', lab:'Pip', dome:'Vega'};
  const skyName = {clear:'Clear', cloudy:'Cloudy'};
  const skyIcons = {
    clear:'<path d="M12 1.7c1.4 5.9 2.4 7 8.5 8.4-6.1 1.4-7.1 2.5-8.5 8.5-1.4-6-2.5-7.1-8.5-8.5 6-1.4 7.1-2.5 8.5-8.4Zm7.1 13.7c.5 2.1 1 2.6 3.1 3.1-2.1.5-2.6 1-3.1 3.1-.6-2.1-1-2.6-3.1-3.1 2.1-.5 2.5-1 3.1-3.1Z" fill="currentColor"/>',
    cloudy:'<path d="M5.5 18.7a4.5 4.5 0 0 1-.2-9A6.7 6.7 0 0 1 18.1 8a5.4 5.4 0 0 1 .1 10.7Z" fill="currentColor"/>'
  };
  const actionsForPlan = {
    telescope:'Set out the telescope and chart stars on the open deck.',
    flexible:'Keep the telescope ready and prepare an indoor star map for cloudy spells.',
    planetarium:'Show constellations on the indoor dome, where clouds cannot cover them.'
  };
  const escape = text => String(text ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function glyph(kind) {
    return '<svg viewBox="0 0 24 24" class="irw-glyph irw-'+kind+'" aria-hidden="true">'+skyIcons[kind]+'</svg>';
  }
  function button(action,label,{selected,primary=false,disabled=false}={}) {
    return '<button type="button" class="irw-btn'+(primary?' irw-primary':'')+'" data-irw="'+action+'"'+
      (selected===undefined?'':' aria-pressed="'+selected+'"')+(disabled?' disabled':'')+'>'+label+'</button>';
  }
  function wheel(forecast,lastSector,fromSector,animate=false) {
    // Four equal 90° sectors use the same order and sky types as the simulation.
    const sectors = forecast.tiles.map((kind,i)=>{
      const angle=i*90, rad=(angle-45)*Math.PI/180, x=80+37*Math.cos(rad), y=80+37*Math.sin(rad);
      return '<path class="irw-sector-'+kind+'" transform="rotate('+angle+' 80 80)" d="M80 80V12A68 68 0 0 1 148 80Z"/>'+
        '<g class="irw-symbol-'+kind+'" transform="translate('+(x-10)+' '+(y-10)+') scale(.84)">'+skyIcons[kind]+'</g>';
    }).join('');
    let needle='', pointerDescription='';
    if(Number.isInteger(lastSector)&&lastSector>=0&&lastSector<forecast.total) {
      const target=45+lastSector*90, start=Number.isInteger(fromSector)?45+fromSector*90:0;
      const end=animate ? start+360+(target-start+360)%360 : target;
      needle='<g class="irw-needle'+(animate?' irw-needle-move':'')+'" style="--irw-from:'+start+'deg;--irw-to:'+end+'deg">'+
        '<path d="M76 79 80 22 84 79Z" fill="#fff7d9" stroke="#292c45" stroke-width="2"/></g>';
      pointerDescription=' The pointer landed on sector '+(lastSector+1)+', '+skyName[forecast.tiles[lastSector]]+'.';
    }
    return '<svg class="irw-wheel" viewBox="0 0 160 160" role="img" aria-label="'+escape(forecast.label)+' wheel. Four equal sectors. Clockwise from the top, '+
      forecast.tiles.map(k=>skyName[k]).join(', ')+'.'+pointerDescription+'"><circle cx="80" cy="80" r="74" fill="#252f50" stroke="#d7b976" stroke-width="2"/>'+sectors+needle+
      '<circle cx="80" cy="80" r="7" fill="#dac18a" stroke="#30364e" stroke-width="3"/></svg>';
  }
  function forecastStation(view) {
    const {forecast,draft} = view;
    return '<h3>Read the sky wheel</h3><p>Choose a wind for tonight’s model. Each slice has the same chance of coming up on a spin.</p>'+
      '<div class="irw-winds" role="group" aria-label="Choose a wind">'+
      button('wind-west','West Wind',{selected:view.scenarioId==='west'})+button('wind-east','East Wind',{selected:view.scenarioId==='east'})+'</div>'+
      '<figure class="irw-sector-card">'+wheel(forecast)+'<figcaption><strong>'+escape(forecast.label)+'</strong>'+
      '<span>'+glyph('clear')+' Clear sky</span><span>'+glyph('cloudy')+' Cloudy sky</span></figcaption></figure>'+
      '<fieldset><legend>What is the chance of a clear sky on one spin?</legend><div class="irw-fractions">'+
      Array.from({length:forecast.total+1},(_,n)=>button('prediction-'+n,n+' / '+forecast.total,{selected:draft.prediction===n})).join('')+'</div></fieldset>'+
      button('record-prediction','Save my prediction',{primary:true})+
      '<details><summary>How do I read the fraction?</summary><p>Count the clear slices for the top number. Count every slice for the bottom number. Turning the wheel leaves their sizes unchanged.</p></details>';
  }
  function nightLog(view,newDraws) {
    const limit=window.InfinityWeather.trialCount, start=view.trials.length-newDraws;
    const tiles=Array.from({length:limit},(_,i)=>{
      const filled=i<view.trials.length, kind=filled?(view.trials[i]===1?'clear':'cloudy'):null;
      const recent=filled&&i>=start?' irw-new':'';
      return '<li class="'+(filled?'irw-drawn irw-sky-'+kind+recent:'irw-empty')+
        '" aria-label="Trial '+(i+1)+', '+(filled?skyName[kind]:'waiting')+'"><span class="irw-trial-n" aria-hidden="true">'+(i+1)+'</span>'+
        (filled?glyph(kind)+'<span aria-hidden="true">'+skyName[kind]+'</span>':'<span class="irw-dash" aria-hidden="true">–</span>')+'</li>';
    }).join('');
    return '<figure class="irw-log"><figcaption>Test nights <span>'+view.trials.length+' / '+limit+'</span></figcaption>'+
      '<ol aria-label="Simulated nights in order">'+tiles+'</ol></figure>';
  }
  function labStation(view,newDraws,fromSector) {
    const {prediction,forecast,draft,trials}=view, limit=window.InfinityWeather.trialCount, left=limit-trials.length;
    const latest=trials.length ? (trials.at(-1)===1?'clear':'cloudy') : null;
    const choices=Array.from({length:limit+1},(_,i)=>'<option value="'+i+'"'+(draft.observed===i?' selected':'')+'>'+i+'</option>').join('');
    return '<h3>Try the forecast</h3><p>Use Aster’s '+escape(forecast.label)+' wheel to test '+limit+' possible nights. Spin the same four slices each time, so one result leaves the next spin’s chances unchanged.</p>'+
      '<div class="irw-test-wheel">'+wheel(forecast,view.lastSector,fromSector,newDraws>0)+'<div><span>Your forecast</span><strong>'+prediction.clear+' out of '+prediction.total+' clear</strong>'+
      (latest?'<small>'+glyph(latest)+' Last spin · '+skyName[latest]+'</small>':'')+'</div></div>'+
      nightLog(view,newDraws)+
      (left?'<div class="irw-row">'+button('spin-one','Spin once',{primary:true})+(left>1?button('spin-four','Spin '+Math.min(4,left)+' times'):'')+'</div>':
        '<div class="irw-count-input"><label for="irw-count">How many test nights were clear?</label><select id="irw-count" data-irw-count><option value="" disabled'+(draft.observed==null?' selected':'')+'>Choose a count</option>'+choices+'</select></div>'+
        button('record-results','Save my results',{primary:true}))+
      '<details><summary>What does one spin tell me?</summary><p>Each spin stands for one possible night. Read across the rows in order. A star means clear and a cloud means cloudy.</p></details>';
  }
  function comparison(view) {
    const {prediction,observed}=view, expected=observed.total*prediction.clear/prediction.total;
    const strip=(label,clear)=>'<div class="irw-scale"><span>'+label+'</span><i aria-hidden="true">'+
      Array.from({length:observed.total},(_,i)=>'<b class="'+(i<clear?'irw-mark':'')+'"></b>').join('')+'</i><strong>'+clear+' / '+observed.total+'</strong></div>';
    return '<div class="irw-comparison" role="group" aria-label="Compare clear skies out of '+observed.total+'">'+
      strip('Forecast',expected)+strip('Test results',observed.clear)+
      '<p>Aster’s '+prediction.clear+' in '+prediction.total+' gives an average of '+expected+' clear in '+observed.total+' spins. Your trial had '+observed.clear+'. Another set can turn out differently.</p></div>';
  }
  function domeStation(view) {
    const {clear,total}=view.observed, cloudy=total-clear;
    const estimates=view.estimates.map(p=>'<tr><th scope="row">'+escape(p.label)+'</th><td>'+p.clearMinutes+'</td><td>'+p.cloudyMinutes+
      '</td><td>'+Number(p.average.toFixed(1))+'</td></tr>').join('');
    const deck=view.estimates.find(p=>p.mode==='telescope');
    return '<h3>Plan the stargazing night</h3><p>Use Pip’s test results to help Vega prepare the observatory.</p>'+comparison(view)+
      '<fieldset><legend>Which plan fits the club’s rule for this trial?</legend><div class="irw-plans">'+
      window.InfinityWeather.plans.map(p=>button('plan-'+p.mode,'<strong>'+escape(p.label)+'</strong><span>'+p.min+'–'+p.max+' clear nights</span>',{selected:view.draft.planMode===p.mode})).join('')+
      '</div></fieldset>'+(view.draft.planMode?'<p class="irw-plan-note">'+actionsForPlan[view.draft.planMode]+'</p>':'')+
      button('record-plan','Set the night’s plan',{primary:true})+
      '<details><summary>Why does the club use these ranges?</summary><p>Vega wants the most usable minutes in a 50-minute visit. Each plan gives different viewing time under clear and cloudy skies. The last column averages each plan over your test nights.</p>'+
      '<table class="irw-estimates"><caption>Viewing minutes per night</caption><thead><tr><th scope="col">Plan</th><th scope="col">Clear</th><th scope="col">Cloudy</th><th scope="col">Average</th></tr></thead><tbody>'+estimates+'</tbody></table>'+
      '<p>For the deck, ('+clear+' × '+deck.clearMinutes+' + '+cloudy+' × '+deck.cloudyMinutes+') ÷ '+total+' gives about '+Number(deck.average.toFixed(1))+' minutes per night. The next night’s sky can still surprise us.</p></details>';
  }
  function review(id,view) {
    const index=stops.indexOf(id), next=view.activeId;
    if(index>view.completed) {
      return '<h3>'+escape(view.title)+'</h3><p>'+escape(view.objective)+'</p>'+button('travel-'+next,'Visit '+people[next],{primary:true});
    }
    const record=view.manifest.find(entry=>entry.station===id);
    let extra='';
    if(id==='lab')extra=comparison(view);
    if(id==='dome'&&view.plan)extra='<p>'+actionsForPlan[view.plan.mode]+'</p>';
    return '<section class="irw-record"><h3>'+escape(record?.display||view.title)+'</h3><p>'+escape(record?.description||view.objective)+'</p>'+extra+'</section>'+
      (next?button('travel-'+next,'Meet '+people[next],{primary:true}):button('close','See the observatory',{primary:true}));
  }
  window.mountInfinityEncounter=function mountInfinityEncounter(id,element,expedition,{close,travel,update}={}) {
    let feedback='', error=false, newDraws=0, fromSector=null;
    function draw(focus) {
      const view=expedition.view(), previousDetails=element.querySelector('details')?.open;
      let content;
      if(id!==view.activeId)content=review(id,view);
      else if(id==='forecast')content=forecastStation(view);
      else if(id==='lab')content=labStation(view,newDraws,fromSector);
      else content=domeStation(view);
      element.innerHTML='<div class="irw">'+content+'<p role="status" class="irw-feedback'+(error?' irw-error':'')+'"></p></div>';
      const details=element.querySelector('details');
      if(details&&previousDetails)details.open=true;
      const status=element.querySelector('.irw-feedback');
      if(status)status.textContent=feedback;
      const target=focus==='count'?element.querySelector('[data-irw-count]'):
        focus?element.querySelector('[data-irw="'+focus+'"]'):null;
      target?.focus({preventScroll:true});
    }
    function respond(result,focus) {
      feedback=result?.message||'';error=!result?.ok;
      update?.();draw(focus);
    }
    element.onchange=event=>{
      if(!event.target.matches?.('[data-irw-count]')||event.target.value==='')return;
      newDraws=0;
      respond(expedition.selectObserved(Number(event.target.value)),'count');
    };
    element.onclick=event=>{
      const node=event.target.closest?.('button[data-irw]');
      if(!node||node.disabled||!element.contains(node))return;
      const action=node.dataset.irw, before=expedition.view();
      if(action==='close'){close?.();return;}
      if(action.startsWith('travel-')){travel?.(action.slice(7));return;}
      if(before.activeId!==id)return;
      newDraws=0;
      let result, focus=action;
      if(action.startsWith('wind-'))result=expedition.chooseScenario(action.slice(5));
      else if(action.startsWith('prediction-'))result=expedition.selectPrediction(Number(action.slice(11)));
      else if(action.startsWith('plan-'))result=expedition.selectPlan(action.slice(5));
      else if(action==='spin-one'||action==='spin-four'){
        fromSector=before.lastSector;
        result=expedition.runTrials(action==='spin-one'?1:4);
        const count=expedition.view().trials.length;
        newDraws=count-before.trials.length;
        if(count===window.InfinityWeather.trialCount)focus='count';
        else if(count===window.InfinityWeather.trialCount-1)focus='spin-one';
      }
      else if(action==='record-prediction')result=expedition.recordPrediction();
      else if(action==='record-results')result=expedition.recordResults();
      else if(action==='record-plan')result=expedition.recordPlan();
      else return;
      if(before.completed!==expedition.view().completed){
        const next=expedition.view().activeId;
        focus=next?'travel-'+next:'close';
      }
      respond(result,focus);
    };
    draw();
  };
})();
