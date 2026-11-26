// Numberwood's harvest-fair errands, inventory, and in-world conversations.
(() => {
  'use strict';

  const villagers = [
    {id: 'keeper', name: 'Pip', role: 'Orchard keeper', x: -9, z: 3},
    {id: 'miller', name: 'Nell', role: 'Village miller', x: 0, z: -6},
    {id: 'trader', name: 'Tavi', role: 'Market trader', x: 10, z: 3}
  ];
  const byId = Object.fromEntries(villagers.map(v => [v.id, v]));
  const points = {
    apple: [[-12, 3], [-10, 6], [-7, 5], [-11, -1]],
    wheat: [[-4, -4], [-2, -7], [3, -4], [3, -7]]
  };
  const levels = ['Rookie', 'Explorer', 'Expert'];
  const articles = {apple: ['apple', 'apples'], wheat: ['wheat stalk', 'wheat stalks'], coin: ['coin', 'coins']};
  const names = {apple: 'Apples', wheat: 'Wheat', coin: 'Coins'};
  const count = (n, item) => n + ' ' + articles[item][n === 1 ? 0 : 1];
  const joinGoods = goods => Object.entries(goods).map(([item, n]) => count(n, item)).join(' and ');
  const total = list => list.reduce((sum, value) => sum + value, 0);
  const copy = value => JSON.parse(JSON.stringify(value));
  const integer = (value, low, high) => Number.isFinite(Number(value))
    ? Math.max(low, Math.min(high, Math.trunc(Number(value)))) : low;
  const freshDraft = () => ({give: 0, take: 0, boxes: []});
  const levelFor = grade => Number(grade) >= 6 ? 2 : Number(grade) >= 3 ? 1 : 0;
  const goods = {
    apple: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 7q0-4 3-6" fill="none" stroke="#745038" stroke-width="2"/><path d="M12 6q-5-7-8-4 2 5 8 4" fill="#709557"/><path d="M12 8C2 2 0 14 6 21q3 3 6 1 4 2 7-2c5-8 3-16-7-12" fill="#b84639" stroke="#793a32" stroke-width="1.2"/><path d="M6 14q0-2 2-3" fill="none" stroke="#f5af83" stroke-width="1.5" stroke-linecap="round"/></svg>',
    wheat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 22 16 4" fill="none" stroke="#8e682e" stroke-width="1.8"/><g fill="#e0ad4b" stroke="#996a2e" stroke-width=".8"><path d="M9 17q-7 0-6-7 5 2 6 7m1-2q7 2 9-5-6-2-9 5m2-4Q6 9 8 3q5 2 4 8m2-3q7 2 8-5-5-1-8 5m1-3q-1-5 4-5 0 4-4 5"/></g></svg>',
    coin: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.5" fill="#e8ba55" stroke="#946e35" stroke-width="1.4"/><circle cx="12" cy="12" r="7" fill="none" stroke="#ffdc86"/><path d="m12 7 2 4 3 1-3 1-2 4-2-4-3-1 3-1Z" fill="#a87937"/></svg>'
  };

  function makeQuests(level) {
    const first = [3, 5, 8][level];
    const basketCount = [2, 3, 4][level];
    const basketSize = [2, 3, 3][level];
    const sheafCount = [2, 2, 3][level];
    const sheafSize = [2, 3, 4][level];
    const wheatRate = [2, 3, 4][level];
    const coinRate = [1, 2, 3][level];
    const grainTrades = [2, 2, 3][level];
    const appleRate = [2, 3, 4][level];
    const wheatPerBox = [1, 2, 3][level];
    return [
      {id:'nw-orchard-count', title:'The orchard count', npc:'keeper', kind:'count',
        need:{apple:first}, intro:'The harvest fair opens today! I need '+count(first,'apple')+' for the welcome table. Will you gather them from the orchard?',
        task:'Hand Pip exactly '+count(first,'apple')+'.', success:first+' apples for the welcome table. Every apple counts!'},
      {id:'nw-picnic-baskets', title:'Picnic baskets', npc:'keeper', kind:'group',
        groups:basketCount, each:{apple:basketSize}, vessel:'Basket', need:{apple:basketCount*basketSize},
        intro:'Our walkers are taking '+basketCount+' baskets to the fair. Give each basket '+count(basketSize,'apple')+' so everyone gets the same share.',
        task:'Pack '+basketCount+' baskets with '+count(basketSize,'apple')+' in each.',
        success:basketCount+' equal baskets × '+count(basketSize,'apple')+' = '+count(basketCount*basketSize,'apple')+' packed.'},
      {id:'nw-millers-bundles', title:'The miller’s bundles', npc:'miller', kind:'group',
        groups:sheafCount, each:{wheat:sheafSize}, vessel:'Bundle', need:{wheat:sheafCount*sheafSize},
        intro:'I tie wheat into bundles before I grind it. Gather wheat from the field and tie '+sheafCount+' bundles of '+count(sheafSize,'wheat')+' each.',
        task:'Make '+sheafCount+' bundles of '+count(sheafSize,'wheat')+' for Nell.',
        success:'You bundled '+sheafCount+' × '+sheafSize+' = '+count(sheafCount*sheafSize,'wheat')+'. The mill can start grinding.'},
      {id:'nw-grain-market', title:'The grain market', npc:'trader', kind:'trade',
        give:'wheat', take:'coin', rateIn:wheatRate, rateOut:coinRate, exchanges:grainTrades, need:{wheat:wheatRate*grainTrades},
        intro:'I buy wheat for the fair. My price is '+count(coinRate,'coin')+' for every '+count(wheatRate,'wheat')+'. Bring enough for '+grainTrades+' trades.',
        task:'Make '+grainTrades+' trades of '+count(wheatRate,'wheat')+' for '+count(coinRate,'coin')+' each.',
        success:count(wheatRate*grainTrades,'wheat')+' paid for '+count(coinRate*grainTrades,'coin')+'. Those coins are yours to spend.'},
      {id:'nw-orchard-shop', title:'An orchard order', npc:'keeper', kind:'trade',
        give:'coin', take:'apple', rateIn:coinRate, rateOut:appleRate, exchanges:2, need:{coin:coinRate*2},
        intro:'The supper cooks ordered '+count(appleRate*2,'apple')+'. Spend your market coins here. A bag of '+count(appleRate,'apple')+' costs '+count(coinRate,'coin')+'.',
        task:'Buy '+count(appleRate*2,'apple')+' from Pip at '+count(coinRate,'coin')+' per bag of '+appleRate+'.',
        success:'Two bags cost '+count(coinRate*2,'coin')+' and bring you '+count(appleRate*2,'apple')+' for supper.'},
      {id:'nw-harvest-supper', title:'The harvest supper', npc:'miller', kind:'group',
        groups:basketCount, each:{apple:2,wheat:wheatPerBox}, vessel:'Box',
        need:{apple:basketCount*2,wheat:basketCount*wheatPerBox},
        intro:'Everyone is here! For supper, each of our '+basketCount+' kitchen boxes needs 2 apples and '+count(wheatPerBox,'wheat')+' for baking. Give every cook the same ingredients.',
        task:'Fill '+basketCount+' boxes with 2 apples and '+count(wheatPerBox,'wheat')+' in each.',
        success:'All '+basketCount+' kitchen boxes have equal shares. You helped the whole village put on the harvest fair!'}
    ];
  }

  function restore(saved, grade) {
    const input = saved && saved.version === 1 ? saved : {};
    const level = input.level === undefined ? levelFor(grade) : integer(input.level,0,2);
    const inventory = {};
    for (const key of Object.keys(names)) inventory[key] = integer(input.inventory?.[key], 0, 9999);
    const used = {};
    for (const item of Object.keys(points)) {
      const list = Array.isArray(input.used?.[item]) ? input.used[item] : [];
      used[item] = [...new Set(list.filter(n => Number.isInteger(n) && n >= 0 && n < points[item].length))].slice(-2);
    }
    const draft = freshDraft();
    if (input.draft) {
      draft.give = integer(input.draft.give,0,9999);
      draft.take = integer(input.draft.take,0,9999);
      draft.boxes = (Array.isArray(input.draft.boxes) ? input.draft.boxes : []).slice(0,4).map(box => ({
        apple:integer(box?.apple,0,9999), wheat:integer(box?.wheat,0,9999)
      }));
    }
    return {version:1, level, index:integer(input.index,0,6), accepted:input.accepted === true, inventory, used, draft};
  }

  function bagMarkup(inventory, items) {
    return '<div class="nwq-pocket">'+items.map(key=>'<span>'+goods[key]+count(inventory[key],key)+'</span>').join('')+'</div>';
  }
  const styleText = `
    .nwq{color:#273e30;font-family:var(--sans,system-ui,sans-serif);font-size:1rem}
    .nwq button{font:inherit;cursor:pointer}.nwq button:focus-visible{outline:3px solid #ad8231;outline-offset:3px}
    .nwq h2{font:650 clamp(1.5rem,4vw,2rem)/1.14 var(--serif,Georgia,serif);margin:0 0 10px}
    .nwq p{margin:8px 0 12px;line-height:1.5;color:#465b47}
    .nwq-pocket{display:flex;flex-wrap:wrap;gap:6px;margin:10px 0}
    .nwq-pocket span{display:flex;align-items:center;gap:5px;border:1px solid #d7d0b5;background:#f5f0df;border-radius:20px;font-size:.84rem;padding:3px 8px;color:#46533d}
    .nwq-pocket svg{width:17px;height:17px}.nwq-board{display:grid;gap:6px;margin:12px 0}
    .nwq-box{padding:8px 10px;border:1px solid #d3d4bd;border-radius:8px;background:#f4f4e7}.nwq-box>strong{font-size:.89rem}
    .nwq-adjust{display:flex;align-items:center;gap:6px;min-height:39px}
    .nwq-adjust-label{display:flex;align-items:center;gap:6px;flex:1;color:#40543f;font-size:.87rem}
    .nwq-packed{display:inline-flex;align-items:center;gap:2px;flex-wrap:wrap}.nwq-packed svg{width:17px;height:17px}.nwq-packed .slot{opacity:.19;filter:grayscale(.8)}.nwq-packed small{font-size:.74rem}.nwq-baskethead{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:4px;color:#446043;font-size:.88rem}.nwq-adjust-label svg{width:20px;height:20px}.nwq-adjust button{width:34px;height:34px;border:1px solid #bac6ad;border-radius:6px;background:#fffdf4;color:#39543d;font-weight:700}
    .nwq-adjust button:disabled{opacity:.42;cursor:default}.nwq-number{min-width:26px;text-align:center;font-variant-numeric:tabular-nums;font-weight:700}
    .nwq-help{font-size:.85rem}.nwq-feedback:empty{display:none}.nwq-feedback{padding:9px 12px;border-left:3px solid #b58c46;background:#f5efd9;color:#644f2f}
    .nwq-actions{display:flex;gap:9px;justify-content:flex-end;flex-wrap:wrap;margin-top:14px}.nwq-actions button{padding:9px 14px;border:1px solid #b9c4a9;border-radius:7px;color:#3a553e;background:#f9f8ed;font-weight:650}
    .nwq-actions .nwq-primary{color:#fffae7;background:#2f563d;border-color:#2f563d}.nwq-rate{display:flex;align-items:center;flex-wrap:wrap;gap:6px;border-radius:7px;padding:8px 10px;background:#ecefdc;font-size:.88rem;color:#42573e}.nwq-rate svg{width:18px;height:18px}
    @media(max-width:460px){.nwq-box{padding:5px 8px}.nwq-adjust{min-height:34px}}
  `;

  function ensureStyles() {
    if (document.getElementById('numberwood-quest-style')) return;
    const style = document.createElement('style');
    style.id = 'numberwood-quest-style';
    style.textContent = styleText;
    document.head.appendChild(style);
  }

  window.createNumberwoodQuests = function createNumberwoodQuests({saved, grade='all', onSave, onComplete}={}) {
    const state = restore(saved,grade);
    const quests = makeQuests(state.level);
    let speaker = null;
    let feedback = '';
    let summary = null;
    let freeDraft = freshDraft();
    const current = () => quests[state.index];
    const persist = () => onSave?.(copy(state));
    const surplus = key => state.inventory[key];
    const missing = quest => Object.fromEntries(Object.entries(quest.need).map(([item,n])=>[item,n-surplus(item)]).filter(([,n])=>n>0));
    function cropEntities() {
      const crops = [];
      for (const [item,positions] of Object.entries(points)) {
        for (let i=0;i<positions.length;i++) {
          if (state.used[item].includes(i)) continue;
          const amount = state.level === 0 ? 1 : i%2+1;
          const [x,z] = positions[i];
          crops.push({id:item+'-'+(i+1),type:item,amount,label:'Gather '+count(amount,item),x,z,active:false});
        }
      }
      return crops;
    }
    function view() {
      const quest = current();
      const deficits = quest ? missing(quest) : {};
      const active = quest?.npc || null;
      const crops = cropEntities();
      const firstMissing = Object.keys(deficits)[0];
      let nextTarget = active;
      let objective = quest ? 'Talk to '+byId[active].name+' to start the quest.' : 'Explore the village or trade extra supplies at the market.';
      if (quest && state.accepted) {
        if (firstMissing === 'coin') {
          objective = 'Trade wheat with Tavi to earn '+count(deficits.coin,'coin')+' more.';
          nextTarget = 'trader';
        } else if (firstMissing) {
          objective = 'Gather '+joinGoods(deficits)+' to take to '+byId[active].name+'.';
          nextTarget = crops.find(c=>c.type===firstMissing)?.id || active;
        } else {
          objective = quest.task;
        }
      }
      const entities = villagers.map(v=>({id:v.id,type:'npc',kind:v.id,name:v.name,label:v.name,x:v.x,z:v.z,active:v.id===nextTarget}));
      for (const c of crops) {c.active=c.id===nextTarget;entities.push(c);}
      return {
        title:quest?.title || 'The fair is ready', objective,
        character:quest?byId[active].name:'', activeId:active, nextTarget,
        accepted:state.accepted, completeCount:state.index, total:quests.length,
        inventory:{...state.inventory}, difficulty:levels[state.level],
        guide:quest?.task || 'All six village quests complete.', feedback,
        quests:quests.map((q,i)=>({id:q.id,title:q.title,npc:q.npc,character:byId[q.npc].name,done:i<state.index,active:i===state.index})),
        entities, villagers:villagers.map(v=>({...v})), collectibles:crops
      };
    }
    function interact(id) {
      if (byId[id]) {
        speaker = byId[id]; summary=null; freeDraft=freshDraft(); feedback='';
        return {dialog:true,message:'Talk with '+speaker.name+'.'};
      }
      const crop = cropEntities().find(c=>c.id===id);
      if (!crop) return {dialog:false,message:'Look for another harvest spot.'};
      const item = crop.type;
      if (state.inventory[item]+crop.amount > 9999) return {dialog:false,message:'Your backpack is full of '+names[item].toLowerCase()+'.'};
      state.inventory[item] += crop.amount;
      const spot = Number(crop.id.slice(item.length+1))-1;
      state.used[item] = [...state.used[item],spot].slice(-2);
      feedback = 'Collected '+count(crop.amount,item)+'. You have '+count(state.inventory[item],item)+'.';
      persist();
      return {dialog:false,message:feedback};
    }
    function freeMarket() {
      if (speaker?.id === 'trader' && state.index >= 4) return quests[3];
      if (speaker?.id === 'keeper' && state.index >= 6) return quests[4];
      return null;
    }
    function finishQuest(q) {
      state.index++;
      state.accepted=false;
      state.draft=freshDraft();
      summary={title:q.title+' complete',text:q.success};
      feedback='';
      persist();
      onComplete?.(q.id);
    }
    function takeDelivery(q) {
      const lack = missing(q);
      if (Object.keys(lack).length) return 'Gather '+joinGoods(lack)+' more before handing these in.';
      if (q.kind==='count') {
        const need=q.need.apple;
        if (state.draft.give!==need) return state.draft.give < need
          ? 'Pip still needs '+count(need-state.draft.give,'apple')+'. Add that many to the table.'
          : 'There are '+count(state.draft.give-need,'apple')+' too many. Take those back.';
      } else if (q.kind==='group') {
        for (let i=0;i<q.groups;i++) {
          for (const [item,target] of Object.entries(q.each)) {
            const value=state.draft.boxes[i]?.[item] || 0;
            if (value!==target) return q.vessel+' '+(i+1)+' needs '+count(target,item)+'. It holds '+value+'. '+(value<target?'Add ':'Remove ')+count(Math.abs(target-value),item)+'.';
          }
        }
      }
      for (const [item,n] of Object.entries(q.need)) state.inventory[item]-=n;
      finishQuest(q);
      return '';
    }
    function trade(q, d, free) {
      if (!d.give || !d.take) return 'Choose what you will give and what you will receive.';
      if (d.give>state.inventory[q.give]) return 'You have '+count(state.inventory[q.give],q.give)+' to trade.';
      if (d.give%q.rateIn || d.take%q.rateOut || d.give*q.rateOut!==d.take*q.rateIn) return 'One trade exchanges '+count(q.rateIn,q.give)+' for '+count(q.rateOut,q.take)+'. Make equal groups on both sides.';
      if (!free && d.give!==q.exchanges*q.rateIn) return 'This order needs '+q.exchanges+' trades. You have set up '+d.give/q.rateIn+'.';
      if (state.inventory[q.take]+d.take>9999) return 'There is not enough room in your backpack for this trade.';
      state.inventory[q.give]-=d.give;
      state.inventory[q.take]+=d.take;
      if (free) {
        summary={title:'Trade complete',text:'You gave '+count(d.give,q.give)+' and received '+count(d.take,q.take)+'.'};
        freeDraft=freshDraft();persist();
      } else finishQuest(q);
      return '';
    }
    function adjustRow(label,item,value,max,field,box=-1) {
      const control=(delta,word,disabled)=>'<button type="button" data-amount="'+delta+'" data-field="'+field+'" data-box="'+box+'" data-item="'+item+'" aria-label="'+word+' '+(box>=0?'in '+current().vessel.toLowerCase()+' '+(box+1)+' ':'')+label.toLowerCase()+'"'+(disabled?' disabled':'')+'>'+(delta<0?'−':'+')+'</button>';
      return '<div class="nwq-adjust"><span class="nwq-adjust-label">'+goods[item]+label+'</span>'+control(-1,'Decrease',value<=0)+'<strong class="nwq-number">'+value+'</strong>'+control(1,'Increase',value>=max)+'</div>';
    }
    function maxFor(q,d,field,item,box) {
      if (field==='take') return Math.min(9999,Math.max(16,(q.exchanges+1)*q.rateOut,state.inventory[q.give]*q.rateOut/q.rateIn+q.rateOut));
      if (field==='give') return state.inventory[item];
      const elsewhere=total(d.boxes.map((b,i)=>i===box?0:b[item]||0));
      return Math.max(0,state.inventory[item]-elsewhere);
    }
    function packedIcons(item, value, target) {
      const slots = Math.min(Math.max(value,target),8);
      const icons = Array.from({length:slots}, (_,i) => '<span class="'+(i<value?'filled':'slot')+'">'+goods[item]+'</span>').join('');
      return '<span class="nwq-packed" aria-hidden="true">'+icons+(value>slots?'<small>+'+(value-slots)+'</small>':'')+'</span>';
    }
    function taskBoard(q,d) {
      if (q.kind==='trade') {
        return '<div class="nwq-rate">'+goods[q.give]+count(q.rateIn,q.give)+' for '+goods[q.take]+count(q.rateOut,q.take)+'</div><div class="nwq-board"><div class="nwq-box">'+adjustRow('Give '+names[q.give].toLowerCase(),q.give,d.give,maxFor(q,d,'give',q.give,-1),'give')+adjustRow('Receive '+names[q.take].toLowerCase(),q.take,d.take,maxFor(q,d,'take',q.take,-1),'take')+'</div></div>';
      }
      if (q.kind==='count') return '<div class="nwq-board"><div class="nwq-box">'+adjustRow('Apples on the table','apple',d.give,state.inventory.apple,'give')+'</div></div>';
      return '<div class="nwq-board">'+Array.from({length:q.groups},(_,i)=>'<div class="nwq-box"><div class="nwq-baskethead"><strong>'+q.vessel+' '+(i+1)+'</strong><span>'+Object.entries(q.each).map(([key,target])=>packedIcons(key,d.boxes[i]?.[key]||0,target)).join(' ')+'</span></div>'+Object.keys(q.each).map(key=>adjustRow(names[key],key,d.boxes[i]?.[key]||0,maxFor(q,d,'box',key,i),'box',i)).join('')+'</div>').join('')+'</div>';
    }
    function dialog(container,onClose,onUpdate) {
      if (!speaker) return;
      ensureStyles();
      const button=(action,text,primary=false)=>'<button type="button" data-nwq="'+action+'" class="'+(primary?'nwq-primary':'')+'">'+text+'</button>';
      function draw(focus) {
        const quest=current();
        let title, content, actions;
        if (summary) {
          title=summary.title;content='<p>'+summary.text+'</p>'+bagMarkup(state.inventory,Object.keys(names));
          actions=button('close','Back to the village',true);
        } else if (quest?.npc===speaker.id && !state.accepted) {
          title=quest.title;content='<p>'+quest.intro+'</p>';
          actions=button('close','Come back later')+button('accept','Take quest',true);
        } else if (quest?.npc===speaker.id || freeMarket()) {
          const free=quest?.npc!==speaker.id;
          const q=free?freeMarket():quest;
          const d=free?freeDraft:state.draft;
          title=free?'Village exchange':q.title;
          const items = q.kind==='trade'?[q.give,q.take]:Object.keys(q.need);
          content='<p>'+(free?'Choose your offer using the posted rate.':q.task)+'</p>'+bagMarkup(state.inventory,items)+taskBoard(q,d);
          actions=button('close','Back to village')+button('submit',q.kind==='trade'?'Make trade':q.kind==='group'?'Deliver groups':'Deliver apples',true);
        } else {
          title=quest?'Village news':'Harvest fair';
          content='<p>'+(quest?'Find '+byId[quest.npc].name+' for “'+quest.title+'.” '+(quest.npc==='keeper'?'The orchard is beside the apple trees.':quest.npc==='miller'?'Look for the windmill beside the wheat field.':'Look for the striped awning at the market.'):'The fair is ready, thanks to your help. Tavi buys wheat at the market, and Pip sells apples in the orchard.')+'</p>';
          actions=button('close','Back to village',true);
        }
        container.innerHTML='<section class="nwq"><h2>'+title+'</h2>'+content+'<p class="nwq-feedback" role="status">'+feedback+'</p><div class="nwq-actions">'+actions+'</div></section>';
        if(focus)container.querySelector(focus)?.focus({preventScroll:true});
      }
      container.onclick=e=>{
        const b=e.target.closest('button[data-nwq],button[data-amount]');
        if(!b || !container.contains(b) || b.disabled)return;
        const q=current();
        const action=b.dataset.nwq;
        if(action==='close'){feedback='';onClose?.();return;}
        if(action==='accept' && q && q.npc===speaker.id && !state.accepted){
          state.accepted=true;feedback='';persist();onUpdate?.();
          if(Object.keys(missing(q)).length){onClose?.();return;}
          draw('[data-nwq="submit"]');return;
        }
        if(summary)return;
        const free=q?.npc!==speaker.id;
        const task=free?freeMarket():q;
        if(!task || (!free&&!state.accepted))return;
        const d=free?freeDraft:state.draft;
        if(b.dataset.amount!==undefined){
          const {field,item}=b.dataset,box=Number(b.dataset.box);
          const max=maxFor(task,d,field,item,box);
          if(field==='box'){
            while(d.boxes.length<=box)d.boxes.push({});
            d.boxes[box][item]=integer((d.boxes[box][item]||0)+Number(b.dataset.amount),0,max);
          } else d[field]=integer(d[field]+Number(b.dataset.amount),0,max);
          feedback='';
          if(!free)persist();
          const selector='[data-field="'+field+'"][data-item="'+item+'"][data-box="'+box+'"][data-amount="'+b.dataset.amount+'"]';
          draw(selector);
        } else if(action==='submit') {
          feedback=task.kind==='trade'?trade(task,d,free):takeDelivery(task);
          onUpdate?.();draw(summary?'[data-nwq="close"]':'[data-nwq="submit"]');
        }
      };
      draw();
    }
    return {view,interact,dialog};
  };
})();
