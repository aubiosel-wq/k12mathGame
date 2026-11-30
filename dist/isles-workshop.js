// The manifest is rebuilt from the verified, ordered answers on every restore.
(() => {
  'use strict';

  const residents = {
    ferry: {name:'Neri', place:'Sailcloth Quay', icon:'wave'},
    garden: {name:'Pip', place:'Tide Garden', icon:'leaf'},
    paint: {name:'Sol', place:'Paint Loft', icon:'sun'},
    chart: {name:'Aya', place:'Chart House', icon:'compass'}
  };
  const escape = value => String(value ?? '').replace(/[&<>"']/g, c =>
    ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const bounded = (number, low, high) => Math.max(low, Math.min(high, number));
  const whole = (number, low, high) => bounded(Math.round(Number(number) || 0),low,high);
  const fractionLimit = 999;
  const answerControl = '[data-iw-fraction="numerator"],[data-iw-range],[data-iw-choice]';
  const button = (action, label, primary=false) =>
    '<button type="button" class="iw-button'+(primary?' iw-primary':'')+'" data-iw-action="'+action+'">'+escape(label)+'</button>';
  const lessonLink = (id, label) =>
    '<a class="iw-lesson" href="#lesson/'+encodeURIComponent(id)+'">'+window.icon('book',15)+escape(label)+'</a>';
  function bar(numerator, denominator, label) {
    const fraction = bounded(numerator/denominator,0,1);
    return '<div class="iw-bar" role="img" aria-label="'+escape(label)+'" style="--iw-parts:'+denominator+'">'+
      '<span style="width:'+fraction*100+'%"></span></div>';
  }
  function grid(rows, columns, marked, counted, selectStep=0) {
    const cells = Array.from({length:rows*columns},(_,i) => {
      const set = selectStep ? ' data-iw-set="'+(Math.ceil((i+1)/selectStep)*selectStep)+'"' : '';
      return '<i'+set+' class="'+(i<marked?'iw-filled ':'')+(counted!==null&&i<columns*counted?'iw-counted':'')+'"></i>';
    }).join('');
    return '<div class="iw-grid" aria-hidden="true" style="--iw-cols:'+columns+'">'+cells+'</div>';
  }
  function groupPicture(groups, pieces, counted) {
    const dots = '<i></i>'.repeat(Math.min(12,pieces));
    const inside = pieces>12 ? '<strong>'+pieces+'</strong>' : dots;
    return '<div class="iw-groups" aria-hidden="true">'+Array.from({length:groups},(_,index) =>
      '<span class="iw-group '+(index<counted?'iw-picked':'')+'">'+inside+'</span>').join('')+'</div>';
  }
  function modelPicture(m, turn) {
    if (!m) return '';
    let image='', control='', narration='';
    if (m.kind==='grid') {
      const rows=whole(m.rows,1,20), cols=whole(m.columns,1,20);
      const marked=whole(m.marked,0,cols*rows);
      const visible=Math.min(marked,cols*turn);
      image=grid(rows,cols,marked,turn || null);
      control=turn===rows?'Start counting rows again':'Count a row';
      narration=turn ? visible+' shaded squares in the first '+turn+' '+(turn===1?'row':'rows')+'.' :
        rows+' rows of '+cols+' squares.';
    } else if (m.kind==='groups') {
      const groups=whole(m.groups,1,80), perGroup=whole(m.perGroup,1,100);
      image=groupPicture(groups,perGroup,turn);
      control=turn===groups?'Start counting groups again':'Count a group';
      narration=turn ? turn+' × '+perGroup+' = '+(turn*perGroup)+'.' : groups+' equal '+(groups===1?'group':'groups')+' of '+perGroup+'.';
    } else {
      const d=whole(m.denominator,1,100), n=whole(m.numerator,0,d);
      const parts=turn ? d*2 : d, shaded=turn ? n*2 : n;
      narration=shaded+' of '+parts+' equal parts shaded.';
      image=bar(shaded,parts,narration);
      control=turn?'Join the pairs':'Split each piece in two';
    }
    return '<section class="iw-model" aria-label="'+escape(m.title||'Math model')+'">'+
      '<strong>'+escape(m.title||'Math model')+'</strong>'+image+
      '<p class="iw-caption">'+escape(m.caption)+'</p>'+
      '<div class="iw-model-tools"><button type="button" class="iw-tool" data-iw-action="model">'+escape(control)+'</button>'+
      '<output>'+escape(narration)+'</output></div></section>';
  }
  function nextModelTurn(m,turn) {
    if(m.kind==='grid') return turn>=whole(m.rows,1,20)?0:turn+1;
    if(m.kind==='groups') return turn>=whole(m.groups,1,80)?0:turn+1;
    return turn?0:1;
  }
  function builderValue(b,raw) {
    const number=Number(raw);
    if(!Number.isFinite(number)) return b.initial ?? b.min;
    return Number(bounded(b.min+Math.round((number-b.min)/b.step)*b.step,b.min,b.max).toFixed(4));
  }
  function builderPicture(b,value) {
    const visual=b.visual||b.unit;
    if(visual==='squares') return grid(10,10,value,null,b.step);
    const ticks = Math.round((b.max-b.min)/b.step), chosen=Math.round((value-b.min)/b.step);
    if(['strips','eighths','tins','pots','km'].includes(visual)) {
      const segments=Array.from({length:ticks},(_,i)=>'<i data-iw-set="'+(b.min+(i+1)*b.step)+'"'+
        (i<chosen?' class="iw-full"':'')+'></i>').join('');
      const scale=visual==='km'?'<span>'+b.min+' km</span><span>'+b.max+' km</span>':'';
      return '<div class="iw-implements iw-implements-'+visual+'" aria-hidden="true">'+segments+'</div>'+
        (scale?'<div class="iw-route-labels" aria-hidden="true">'+scale+'</div>':'');
    }
    if(b.denominator) {
      const den=whole(b.denominator,1,100);
      const ticks=Math.round((value-b.min)/b.step);
      const possible=Math.round((b.max-b.min)/b.step);
      const bars=Array.from({length:Math.ceil(possible/den)},(_,i)=>
        bar(bounded(ticks-i*den,0,den),den,Math.min(den,Math.max(0,ticks-i*den))+' of '+den+' pieces')).join('');
      return '<div class="iw-build-bars">'+bars+'</div>';
    }
    const units=ticks;
    if(units<=40) {
      return '<div class="iw-tokens" aria-hidden="true">'+Array.from({length:units},(_,i)=>
        '<i'+(i<chosen?' class="iw-full"':'')+'></i>').join('')+'</div>';
    }
    return bar(chosen,units,value+' '+b.unit);
  }
  function builder(b,value) {
    return '<div class="iw-builder"><div class="iw-builder-top"><label for="iw-quantity">'+escape(b.label)+'</label>'+
      '<output for="iw-quantity" data-iw-amount>'+escape(value+' '+b.unit)+'</output></div>'+
      '<div data-iw-built>'+builderPicture(b,value)+'</div>'+
      '<div class="iw-range"><button type="button" data-iw-action="less" aria-label="Decrease '+escape(b.label)+'">−</button>'+
      '<input type="range" id="iw-quantity" data-iw-range min="'+b.min+'" max="'+b.max+'" step="'+b.step+'" value="'+value+'" aria-valuetext="'+escape(value+' '+b.unit)+'">'+
      '<button type="button" data-iw-action="more" aria-label="Increase '+escape(b.label)+'">+</button></div></div>';
  }
  function fractionForm(draft) {
    return '<form class="iw-fraction" id="iw-fraction" aria-labelledby="iw-prompt">'+
      [['numerator','Numerator'],['denominator','Denominator']].map(([key,label])=>
        '<label>'+label+'<input type="number" data-iw-fraction="'+key+'" inputmode="numeric" min="0" max="'+
        fractionLimit+'" step="1" value="'+escape(draft[key])+'"></label>').join('')+'</form>';
  }

  window.createIslesVoyage = function createIslesVoyage({saved,onSave,onComplete}={}) {
    const voyage=window.ISLES_VOYAGE;
    const {orders,steps}=voyage;
    const {fieldValue,gradeFraction,fractionInputFeedback}=window.FractionRail;
    const prior=saved?.version===1?saved:{};
    const finished=new Map();
    function verify(route,entries) {
      const receipts=[], answers=[];
      if(!route || !Array.isArray(entries)) return {receipts,answers};
      for(const answer of entries.slice(0,steps.length)) {
        const index=receipts.length, step=steps[index], challenge=voyage.challenge(index,route.id,receipts);
        if(String(challenge.answer)!==answer) break;
        answers.push(answer);
        receipts.push({...challenge.reward,lessonId:step.lessonId,station:step.station});
      }
      return {receipts,answers};
    }
    for(const route of orders) {
      const run=verify(route,prior.finished?.[route.id]);
      if(run.receipts.length===steps.length) finished.set(route.id,run);
    }
    let order=orders.find(item=>item.id===prior.orderId)||null;
    let {receipts,answers}=verify(order,prior.answers);
    if(order && finished.has(order.id)) ({receipts,answers}=finished.get(order.id));
    if(order && receipts.length===steps.length) finished.set(order.id,{receipts,answers});
    const task = () => voyage.challenge(receipts.length,order.id,receipts);
    let draft={};
    if(order && prior.draft?.at===receipts.length && receipts.length<steps.length) {
      const c=task(), {choice,numerator,denominator,quantity}=prior.draft;
      if(c.builder && Number.isFinite(quantity)) draft.quantity=builderValue(c.builder,quantity);
      const knownChoice=c.choices?.some(option=>option.value===choice);
      if(c.fraction) {
        if(numerator!==undefined || denominator!==undefined) {
          draft.numerator=fieldValue(numerator,fractionLimit);
          draft.denominator=fieldValue(denominator,fractionLimit);
        } else if(draft.quantity!==undefined) {
          draft.numerator=String(draft.quantity);
          draft.denominator=String(c.fraction.denominator);
        } else if(!c.builder && knownChoice) {
          [draft.numerator,draft.denominator]=choice.split('/');
        }
      } else if(knownChoice) draft.choice=choice;
    }
    function save() {
      const completed=Object.fromEntries([...finished].map(([id,run])=>[id,run.answers.slice()]));
      onSave?.({version:1,orderId:order?.id||null,answers:answers.slice(),draft:{...draft,at:receipts.length},finished:completed});
    }
    function view() {
      const index=receipts.length, current=steps[index];
      const activeId=order?(current?.station||null):'ferry';
      const title=!order?'Choose a sailing order':current?current.title:'Voyage complete';
      const objective=!order?'Meet Neri at Sailcloth Quay to choose your voyage.':current?
        'Work with '+residents[activeId].name+' at '+residents[activeId].place+'.':
        'Your crew’s work is recorded in the voyage ledger.';
      const voyages=orders.filter(route=>finished.has(route.id)).map(route=>({orderId:route.id,orderLabel:route.label,
        manifest:finished.get(route.id).receipts.map(r=>({...r}))}));
      return {completed:index,total:steps.length,activeId,title,objective,orderId:order?.id||null,
        orderLabel:order?.label||'',manifest:receipts.map(r=>({...r})),voyages};
    }

    function station(id,container,{close,update,travel}={}) {
      if(!residents[id]) return;
      let receipt=null, feedback='', turn=0, drawnStep=-1;
      const q = selector => container.querySelector(selector);
      const focus = selector => q(selector)?.focus({preventScroll:true});
      const modelMarkup = c => c.model?modelPicture(c.model,turn):'';
      function help(c,step) {
        return '<details class="iw-hint"><summary>'+window.icon('bulb',16)+
          'Get a hint</summary><p>'+escape(c.hint)+'</p>'+lessonLink(step.lessonId,'Explore the lesson')+'</details>';
      }
      function choices(c) {
        return '<div class="iw-choices" role="group" aria-label="Possible answers">'+c.choices.map((choice,index)=>{
          const checked=String(choice.value)===draft.choice;
          return '<button type="button" class="iw-choice" data-iw-choice="'+index+'" aria-pressed="'+checked+'">'+
            '<span class="iw-check" aria-hidden="true">'+(checked?'✓':'')+'</span>'+escape(choice.label)+'</button>';
        }).join('')+'</div>';
      }
      function question(c,step) {
        const b=c.builder, value=b?builderValue(b,draft.quantity??b.initial??b.min):null;
        const evidence=c.from?'<div class="iw-handoff">'+window.icon('book',16)+'<span>'+escape(c.from)+'</span></div>':'';
        let model=modelMarkup(c);
        if(b && model) model='<details class="iw-model-details"><summary>Look at the model</summary><div data-iw-model>'+model+'</div></details>';
        else if(model) model='<div data-iw-model>'+model+'</div>';
        const unit=c.fraction?.requiresDenominator?' Use '+c.fraction.denominator+' as the denominator.':'';
        const controls=b?builder(b,value)+model:model;
        const answer=c.fraction?fractionForm(draft):b?'':choices(c);
        const check=c.fraction?'<button type="submit" form="iw-fraction" class="iw-button iw-primary">Check my work</button>':
          button('check','Check my work',true);
        return '<h3>'+escape(step.title)+'</h3><p class="iw-speech">'+escape(c.intro)+'</p>'+evidence+
          '<p class="iw-prompt" id="iw-prompt">'+escape(c.prompt+unit)+'</p>'+controls+answer+
          '<p class="iw-feedback" role="status" tabindex="-1">'+escape(feedback)+'</p>'+
          '<div class="iw-actions">'+help(c,step)+check+'</div>';
      }
      function chooseOrder() {
        return '<h3>Choose a sailing order</h3><p class="iw-speech">I’m Neri. Choose which order we’ll carry. I’ll write your figures in our voyage ledger so the next islander can use them.</p>'+
          '<div class="iw-orders">'+orders.map((item,i)=>'<button type="button" class="iw-order" data-iw-order="'+i+'">'+
          '<span class="iw-order-icon">'+window.icon(i?'sun':'wave',21)+'</span><span><strong>'+escape(item.label)+'</strong>'+
          '<small>'+escape(item.description)+'</small></span></button>').join('')+'</div>';
      }
      function receiptCard(c) {
        const here=residents[receipt.station], next=view().activeId;
        const follow=next ? next===id?'Continue with '+here.name:'Meet '+residents[next].name+' at '+residents[next].place : 'Return to the harbor';
        return '<div class="iw-receipt"><span class="iw-stamp">'+window.icon('check',22)+'</span><div>'+
          '<small>Added to your voyage ledger</small><h3>'+escape(receipt.label)+'</h3><strong>'+escape(receipt.display??receipt.value)+'</strong></div></div>'+
          '<p class="iw-speech">'+escape(c.explanation)+'</p>'+
          '<p class="iw-delivery">'+escape(receipt.description)+'</p>'+
          '<div class="iw-actions">'+lessonLink(receipt.lessonId,'Revisit the lesson')+
          button(next?'next':'close',follow,true)+'</div>';
      }
      function pastRecords() {
        const local=receipts.filter(r=>r.station===id);
        if(!local.length) return '';
        return '<details class="iw-history"><summary>Work with '+residents[id].name+' ('+local.length+')</summary>'+
          '<ul>'+local.map(r=>'<li><strong>'+escape(r.label)+' · '+escape(r.display??r.value)+'</strong><p>'+escape(r.description)+'</p>'+
            lessonLink(r.lessonId,'Revisit the lesson')+'</li>').join('')+'</ul></details>';
      }
      function waiting() {
        const next=view().activeId, nextResident=residents[next];
        if(!next) {
          const other=orders.find(route=>!finished.has(route.id));
          const newOrder=other ? id==='ferry'?button('another','Sail the '+other.label+' order',true):button('quay','Meet Neri for another voyage',true):'';
          return '<h3>Voyage complete</h3><p>All '+steps.length+' entries are in the voyage ledger for '+escape(order.label)+'.</p>'+
            pastRecords()+'<div class="iw-actions">'+button('close','Back to the isles',!other)+newOrder+'</div>';
        }
        const previous=receipts.at(-1);
        const words=previous?'Take the '+previous.label.toLowerCase()+' to '+nextResident.name+' at '+nextResident.place+'.':
          'Meet '+nextResident.name+' at '+nextResident.place+' to get started.';
        return '<h3>Find '+nextResident.name+'</h3><p class="iw-speech">'+escape(words)+'</p>'+pastRecords()+
          '<div class="iw-actions">'+button('next','Meet '+nextResident.name,true)+'</div>';
      }
      function draw(focusSelector) {
        let body, index=receipts.length;
        if(receipt) {
          const position=index-1;
          body=receiptCard(voyage.challenge(position,order.id,receipts.slice(0,position)));
        } else if(view().activeId!==id) body=waiting();
        else if(!order) body=chooseOrder();
        else body=question(task(),steps[index]);
        drawnStep=index;
        container.innerHTML='<div class="iw">'+body+'</div>';
        if(focusSelector) focus(focusSelector);
      }
      function showAmount(b,number) {
        const range=q('[data-iw-range]');
        draft.quantity=number;
        range.value=number;
        const reading=number+' '+b.unit;
        range.setAttribute('aria-valuetext',reading);
        q('[data-iw-amount]').textContent=reading;
        q('[data-iw-built]').innerHTML=builderPicture(b,number);
      }
      function changeAmount(c,value) {
        const b=c.builder, number=builderValue(b,value);
        showAmount(b,number);
        if(c.fraction) {
          draft.numerator=String(number);
          draft.denominator=String(c.fraction.denominator);
          q('[data-iw-fraction="numerator"]').value=draft.numerator;
          q('[data-iw-fraction="denominator"]').value=draft.denominator;
        }
        feedback='';q('.iw-feedback').textContent='';save();
      }
      function changeFraction(c,key,value) {
        draft[key]=fieldValue(value,fractionLimit);
        const parts=Number(draft.numerator);
        if(c.builder && draft.numerator && Number(draft.denominator)===c.fraction.denominator &&
            builderValue(c.builder,parts)===parts) showAmount(c.builder,parts);
        feedback='';q('.iw-feedback').textContent='';save();
      }
      function chooseAnswer(c,idx) {
        const choice=c.choices[idx];
        if(!choice)return;
        draft.choice=String(choice.value);feedback='';save();
        q('.iw-feedback').textContent='';
        for(const button of container.querySelectorAll('[data-iw-choice]')) {
          const checked=Number(button.dataset.iwChoice)===idx;
          button.setAttribute('aria-pressed',String(checked));
          button.querySelector('.iw-check').textContent=checked?'✓':'';
        }
      }
      function check(c,step) {
        if(c.fraction) {
          const issue=gradeFraction(c.fraction,{numerator:draft.numerator??'',denominator:draft.denominator??''});
          feedback=issue ? fractionInputFeedback(issue,c.fraction.denominator) || c.hint : '';
        } else {
          const b=c.builder;
          const value=b?builderValue(b,draft.quantity??b.initial??b.min):draft.choice;
          feedback=!b && value==null ? 'Choose an answer to check with '+residents[id].name+'.' :
            value!==(b?b.target:String(c.answer)) ? c.hint : '';
        }
        if(feedback) {
          const status=q('.iw-feedback');
          status.textContent=feedback;
          status.focus();
          return;
        }
        const firstVoyage=!finished.size;
        receipt={...c.reward,lessonId:step.lessonId,station:step.station};
        answers.push(String(c.answer));receipts.push(receipt);draft={};
        if(receipts.length===steps.length)finished.set(order.id,{receipts,answers});
        save();if(firstVoyage)onComplete?.(step.lessonId);
        update?.();draw('[data-iw-action="next"],[data-iw-action="close"]');
      }
      const answering = () => order && !receipt && drawnStep===receipts.length && view().activeId===id;
      container.oninput=event=>{
        if(!answering())return;
        const c=task(), input=event.target, key=input.dataset.iwFraction;
        if(input.matches('[data-iw-range]') && c.builder) changeAmount(c,input.value);
        else if(c.fraction && (key==='numerator'||key==='denominator')) changeFraction(c,key,input.value);
      };
      container.onsubmit=event=>{
        if(!event.target.matches('#iw-fraction'))return;
        event.preventDefault();
        if(answering())check(task(),steps[receipts.length]);
      };
      container.onclick=event=>{
        const mark=event.target.closest('[data-iw-set]');
        if(mark && container.contains(mark) && !receipt && drawnStep===receipts.length && view().activeId===id && order) {
          const c=task();
          if(c.builder) changeAmount(c,Number(mark.dataset.iwSet));
          return;
        }
        const b=event.target.closest('button');
        if(!b || !container.contains(b) || b.disabled) return;
        const action=b.dataset.iwAction;
        if(action==='close'){close?.();return;}
        if(action==='quay' && !view().activeId){travel?.('ferry');return;}
        if(action==='another' && !view().activeId && id==='ferry') {
          const other=orders.find(route=>!finished.has(route.id));
          if(!other)return;
          order=other;answers=[];receipts=[];draft={};receipt=null;turn=0;feedback='';
          save();update?.();draw(answerControl+',[data-iw-action="next"]');return;
        }
        if(action==='next') {
          const next=view().activeId;
          if(!next){close?.();return;}
          if(next!==id){travel?.(next);return;}
          receipt=null;turn=0;feedback='';
          draw(answerControl);return;
        }
        if(drawnStep!==receipts.length || receipt || view().activeId!==id)return;
        if(b.hasAttribute('data-iw-order')&&!order) {
          order=orders[Number(b.dataset.iwOrder)]||null;
          if(order){save();update?.();draw(answerControl+',[data-iw-action="next"]');}
          return;
        }
        if(!order) return;
        const c=task(), step=steps[receipts.length];
        if(b.hasAttribute('data-iw-choice')) {chooseAnswer(c,Number(b.dataset.iwChoice));return;}
        if(action==='check'){check(c,step);return;}
        if((action==='less'||action==='more')&&c.builder) {
          const current=builderValue(c.builder,draft.quantity??c.builder.initial??c.builder.min);
          changeAmount(c,current+(action==='more'?1:-1)*c.builder.step);return;
        }
        if(action==='model'&&c.model) {
          turn=nextModelTurn(c.model,turn);
          q('[data-iw-model]').innerHTML=modelMarkup(c);
          focus('[data-iw-action="model"]');
        }
      };
      draw();
    }
    return {view,station};
  };
})();
