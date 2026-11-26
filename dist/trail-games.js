// Each expedition has three rounds. A victory is reported once per playthrough.
(() => {
  'use strict';
  const levels = ['Scout', 'Ranger', 'Wayfinder'];
  const realms = ['Numberwood','Measure Mesa','Fraction Isles','Algebra Highlands','Geometria','Infinity Reach'];
  const pick = array => array[Math.floor(Math.random() * array.length)];
  const sum = values => values.reduce((a, b) => a + b, 0);
  function shuffle(values) {
    const result = values.slice();
    for (let i = result.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
  }
  function button(action, content, options = {}) {
    const {value = '', label = '', style = '', pressed, disabled = false} = options;
    return '<button type="button" data-tg="' + action + '" data-tg-value="' + value +
      '" class="' + style + '"' + (label ? ' aria-label="' + label + '"' : '') +
      (pressed === undefined ? '' : ' aria-pressed="' + pressed + '"') +
      (disabled ? ' disabled' : '') + '>' + content + '</button>';
  }
  function controls(field, value, min, max, unit = '') {
    return '<div class="tg-step"><span>' + field + '</span>' +
      button('delta','−',{value:-1,label:'Decrease '+field,disabled:value<=min}) +
      '<strong>' + value + unit + '</strong>' +
      button('delta','+',{value:1,label:'Increase '+field,disabled:value>=max}) + '</div>';
  }
  function svg(view, html, label) {
    return '<svg class="tg-graphic" viewBox="'+view+'" role="img" aria-label="'+label+'">'+html+'</svg>';
  }
  const apple = '<svg viewBox="0 0 38 40" aria-hidden="true"><path d="M20 11c-1-5 1-8 3-10" fill="none" stroke="#645033" stroke-width="3"/><path d="M21 8c4-7 9-7 13-6-2 5-7 7-13 6Z" fill="#687e42"/><path d="M18 12C6 5 1 16 4 27c3 10 8 12 15 9 7 3 13 0 15-11 2-10-4-18-16-13Z" fill="#c85a3e" stroke="#754e37" stroke-width="2"/><path d="M9 23c0-4 1-6 4-7" fill="none" stroke="#f0a978" stroke-linecap="round" stroke-width="3"/></svg>';
  const star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m12 2 2.7 6.2 6.7.7-5 4.5 1.4 6.7-5.8-3.4-5.8 3.4 1.4-6.7-5-4.5 6.7-.7Z" fill="currentColor"/></svg>';

  const harvest = {
    id:'meadow-harvest', name:'Meadow Harvest', about:'Gather the right number of apples for a trail basket.',
    make(level, round) {
      const count = 6 + level * 2 + round;
      const values = Array.from({length:count}, () => level === 0 ? 1 : pick(level === 1 ? [1,2,3] : [2,3,5,8]));
      const target = sum(shuffle(values).slice(0, 2 + round + level));
      return {values, picked:new Set(), target, beginner:level===0};
    },
    prompt(p) { return 'Gather exactly '+p.target+' apples for the trail kitchen.'; },
    view(p) {
      const total = sum([...p.picked].map(i => p.values[i]));
      return '<div class="tg-collect" role="group" aria-label="Orchard fruit">'+p.values.map((v,i) =>
        button('pick',apple+'<b>'+v+'</b>',{value:i,label:(p.picked.has(i)?'Return':'Gather')+' bunch '+(i+1)+' of '+v+' '+(v===1?'apple':'apples'),style:'tg-fruit',pressed:p.picked.has(i)})
      ).join('')+'</div><div class="tg-readout">Basket <strong>'+total+' / '+p.target+' apples</strong></div>';
    },
    act(p,action,i) { if(action==='pick' && i>=0 && i<p.values.length) { if(p.picked.has(i)) p.picked.delete(i); else p.picked.add(i); } },
    check(p) {
      const total = sum([...p.picked].map(i => p.values[i]));
      if(total===p.target) return [true,'The basket holds exactly '+total+' apples. The trail kitchen is ready.'];
      const diff = Math.abs(p.target-total);
      return [false,total<p.target ? 'The basket needs '+diff+' more. Look for a bunch or combination that fits.' : 'That is '+diff+' too many. Select a gathered bunch to return it.'];
    },
    hint(p) {return p.beginner?'Touch a different apple as you count up to the target. Touch it again to put it back.':'Start with a large bunch that fits, then use smaller bunches to fill the remaining space.';}
  };

  const bridge = {
    id:'canyon-span', name:'Canyon Bridgeworks', about:'Measure the gap and fit a bridge plank between two banks.',
    make(level,round) {
      const start = pick([1,2,3]) + round;
      const ticks = 3 + round + pick([0,1,2]);
      return {start, ticks, step:[1,0.5,0.25][level], length:1, max:start+ticks+3};
    },
    prompt(p) {return 'Cut a plank that spans the gap from '+(p.start*p.step)+' m to '+((p.start+p.ticks)*p.step)+' m.';},
    view(p) {
      const coord = i => 36+i*548/p.max;
      const a=coord(p.start),b=coord(p.start+p.ticks),end=coord(p.start+p.length);
      const bank=(a,b)=>'<rect x="'+a+'" y="68" width="'+(b-a)+'" height="40" rx="3" fill="#b48e64"/><path d="M'+a+' 68H'+b+'" stroke="#738857" stroke-width="8"/>';
      const marks=Array.from({length:p.max+1},(_,i)=>'<path d="M'+coord(i)+' 116v9" stroke="#4f6655"/><text x="'+coord(i)+'" y="145" text-anchor="middle">'+(i*p.step)+'</text>').join('');
      const art='<rect x="0" y="55" width="620" height="65" fill="#b1d4c8"/>'+bank(0,a)+bank(b,620)+
        '<path d="M'+a+' 51H'+end+'" stroke="#a47434" stroke-width="13"/><path d="M'+a+' 48H'+end+'" stroke="#dfb768" stroke-width="3"/>'+
        '<circle cx="'+a+'" cy="51" r="4" fill="#664b2b"/><path d="M'+b+' 29v42" stroke="#425a46" stroke-dasharray="4 4"/>'+
        '<path d="M36 116h548" stroke="#4f6655" stroke-width="2"/>'+marks;
      return '<div class="tg-diagram">'+svg('0 0 620 161',art,'Measuring scale. The left bank ends at '+(p.start*p.step)+' meters and the right bank starts at '+((p.start+p.ticks)*p.step)+' meters.')+'</div>'+
        '<div class="tg-step"><span>Plank length</span>'+button('delta','−',{value:-1,label:'Shorten plank',disabled:p.length===0})+'<strong>'+(p.length*p.step)+' m</strong>'+button('delta','+',{value:1,label:'Lengthen plank',disabled:p.length===p.max-p.start})+'</div>';
    },
    act(p,action,i) {if(action==='delta') p.length=Math.min(p.max-p.start,Math.max(0,p.length+i));},
    check(p) {
      if(p.length===p.ticks) return [true,'The ends meet. The difference between the bank marks is '+(p.ticks*p.step)+' meters.'];
      return [false,p.length<p.ticks?'The plank ends over the water. Lengthen it until it reaches the far bank.':'The plank extends beyond the landing. Shorten it to fit the gap.'];
    },
    hint(p) { return 'Each mark is '+p.step+' m from its neighbor. Count the spaces between the two bank edges.'; }
  };

  const shares = {
    id:'island-shares', name:'Island Shares', about:'Pack equal portions of fruit into a ferry delivery.',
    make(level,round) {
      const [n,d,m] = [
        [[1,2,1],[2,3,1],[3,4,1]],
        [[1,2,2],[2,3,2],[3,4,2]],
        [[3,4,3],[2,5,2],[5,6,2]]
      ][level][round];
      return {n,d,count:d*m,tiles:new Set(),target:n*m};
    },
    prompt(p) {return 'Pack '+p.n+'/'+p.d+' of this entire fruit tray for the ferry.';},
    view(p) {
      return '<div class="tg-boardwrap"><div class="tg-shares" style="--tg-cols:'+(p.count<=4?p.count:p.count%3===0?3:p.count%4===0?4:5)+'" role="group" aria-label="Equal portions of one tray">'+Array.from({length:p.count},(_,i)=>
        button('portion',p.tiles.has(i)?'✓':'<span class="tg-berry"></span>',{value:i,label:'Portion '+(i+1),pressed:p.tiles.has(i),style:'tg-portion'})).join('')+'</div></div><div class="tg-readout">Packed <strong>'+p.tiles.size+' of '+p.count+' equal portions</strong></div>';
    },
    act(p,action,i) {if(action==='portion'&&i>=0&&i<p.count){if(p.tiles.has(i)) p.tiles.delete(i);else p.tiles.add(i);}},
    check(p) {return p.tiles.size===p.target?[true,p.target+' of '+p.count+' equal portions makes '+p.n+'/'+p.d+' of the whole tray.']:[false,p.tiles.size<p.target?'The delivery is short of its share. Pack more equal portions.':'Too much of the tray is packed. Return a portion by selecting it again.'];},
    hint(p) {return 'One '+(p.d===2?'half':'share of 1/'+p.d)+' uses '+(p.count/p.d)+' tray portions. Make '+p.n+' of those groups.';}
  };

  const cargo = {
    id:'cargo-balance', name:'Balance the Cargo', about:'Find the missing crate weight to balance a mountain delivery.',
    make(level,round) {
      const boxes=[1,2,3][level]+(level&&round===2?1:0);
      const weight=2+round+pick([1,2,3]),extra=level===0?0:pick([1,2,3,4]);
      return {boxes,weight,extra,goal:boxes*weight+extra,value:1};
    },
    prompt(p) {return 'Set the weight of each identical crate so the two loads balance at '+p.goal+' kg.';},
    view(p) {
      const current=p.boxes*p.value+p.extra;
      const tilt=Math.max(-15,Math.min(15,(p.goal-current)*3)),yl=56-tilt,yr=56+tilt;
      const pan=(x,y)=>'<path d="M'+x+' '+y+'l-39 48h78Z" fill="none" stroke="#876942" stroke-width="2"/><path d="M'+(x-40)+' '+(y+48)+'q40 25 80 0Z" fill="#b79153" stroke="#705431" stroke-width="2"/>';
      const art='<path d="M300 53l-20 82h40Z" fill="#b28a4c" stroke="#715b36" stroke-width="2"/><path d="M155 '+yl+'L445 '+yr+'" stroke="#7f683e" stroke-width="7" stroke-linecap="round"/>'+pan(155,yl)+pan(445,yr)+'<circle cx="300" cy="56" r="8" fill="#f1d799" stroke="#795f36" stroke-width="2"/><text x="155" y="'+(yl+42)+'" text-anchor="middle">'+current+' kg</text><text x="445" y="'+(yr+42)+'" text-anchor="middle">'+p.goal+' kg</text>';
      return '<div class="tg-diagram">'+svg('0 0 600 147',art,'Left load '+current+' kilograms. Right load '+p.goal+' kilograms.')+'</div><div class="tg-equation">'+p.boxes+' × <b>crate</b>'+(p.extra?' + '+p.extra+' kg':'')+' = '+p.goal+' kg</div>'+controls('Each crate',p.value,0,12,' kg');
    },
    act(p,action,i) {if(action==='delta') p.value=Math.max(0,Math.min(12,p.value+i));},
    check(p) {return p.value===p.weight?[true,p.boxes+' × '+p.value+(p.extra?' + '+p.extra:'')+' = '+p.goal+'. The delivery is balanced.']:[false,p.value<p.weight?'The crate load is too light. Add weight to each crate.':'The crate load is too heavy. Reduce the weight of each crate.'];},
    hint(p) {return p.extra?'Set aside the '+p.extra+' kg of loose cargo. Share the remaining weight equally among '+p.boxes+' crates.':'All '+p.goal+' kg belong to '+p.boxes+' '+(p.boxes===1?'crate.':'identical crates.');}
  };

  const mosaic = {
    id:'temple-mosaic', name:'Temple Mosaic', about:'Lay two-square tiles to restore an ancient courtyard.',
    make(level,round) {
      const [w,h]=[[[2,2],[4,2],[4,3]],[[4,3],[4,4],[6,3]],[[4,4],[6,4],[6,5]]][level][round];
      const pairs=[];
      for(let y=0;y<h;y++) for(let x=0;x<w;x+=2) pairs.push([y*w+x,y*w+x+1]);
      const sealed=new Set(shuffle(pairs).slice(0,level===0?0:level+round-1).flat());
      return {w,h,sealed,tiles:[],direction:'across'};
    },
    prompt(p) {return 'Restore all '+(p.w*p.h-p.sealed.size)+' open squares with two-square stone tiles.';},
    view(p) {
      const cells=Array.from({length:p.w*p.h},(_,i)=>{
        const index=p.tiles.findIndex(pair=>pair.includes(i));
        const blocked=p.sealed.has(i),status=blocked?'sealed':index>=0?'tiled':'open';
        const style='tg-cell '+(blocked?'tg-sealed':index>=0?'tg-filled tg-tile-'+(index%3):'tg-open');
        return button('tile',blocked?'◆':index>=0?String(index+1):'·',{value:i,label:'Row '+(Math.floor(i/p.w)+1)+', column '+(i%p.w+1)+', '+status,style,disabled:blocked});
      }).join('');
      return '<div class="tg-boardwrap"><div class="tg-mosaic" style="--tg-cols:'+p.w+'" role="group" aria-label="Courtyard floor">'+cells+'</div></div>'+
        '<div class="tg-orient"><span>Lay tile</span>'+['across','down'].map(direction=>button('orient',direction==='across'?'Across':'Down',{value:direction,pressed:p.direction===direction})).join('')+
        button('undo','Undo tile',{disabled:!p.tiles.length})+'</div><div class="tg-readout">Restored <strong>'+(p.tiles.length*2)+' / '+(p.w*p.h-p.sealed.size)+' squares</strong></div>';
    },
    act(p,action,i,raw) {
      if(action==='orient'){p.direction=raw;return;}
      if(action==='undo'){p.tiles.pop();return;}
      if(action!=='tile'||p.sealed.has(i))return;
      const index=p.tiles.findIndex(pair=>pair.includes(i));
      if(index>=0){p.tiles.splice(index,1);return;}
      const j=i+(p.direction==='across'?1:p.w);
      if(j>=p.w*p.h||(p.direction==='across'&&Math.floor(i/p.w)!==Math.floor(j/p.w))||p.sealed.has(j)||p.tiles.some(pair=>pair.includes(j))) {
        return 'That stone needs two open neighbors. Try a different starting square or change direction.';
      }
      p.tiles.push([i,j]);
    },
    check(p) {
      const open=p.w*p.h-p.sealed.size, covered=p.tiles.length*2;
      return open===covered?[true,p.tiles.length+' tiles × 2 squares = '+open+' square units. The floor is restored.']:[false,(open-covered)+' open squares still need a partner. You can lift a placed tile to rearrange it.'];
    },
    hint() {return 'Choose Across or Down, then tap the left or top square of an open pair. Each matching number marks the two halves of one stone. Tap it to lift it.';}
  };

  const spinner = {
    id:'star-spinner', name:'Starlight Observatory', about:'Tune a spinner to a target chance and run an experiment.',
    make(level,round) {
      const [n,d,parts] = [[[1,2,4],[1,4,4],[3,4,4]],[[1,3,6],[3,4,8],[2,5,10]],[[3,8,8],[7,10,10],[5,6,12]]][level][round];
      return {n,d,parts,level,lit:0,trials:0,bright:0,angle:0,last:'',lastIndex:null};
    },
    prompt(p) {
      if(p.level===2) return 'Tune the dial for an expected '+(p.n*10)+' star results in '+(p.d*10)+' spins, then try it.';
      return 'Give the dial a '+p.n+'/'+p.d+' chance of landing on a gold star, then spin it.';
    },
    view(p) {
      const slices=Array.from({length:p.parts},(_,i)=>{
        const step=Math.PI*2/p.parts;
        const point=(a,r)=>[120+Math.sin(a)*r,120-Math.cos(a)*r];
        const [x,y]=point(i*step,98),[x2,y2]=point((i+1)*step,98),[mx,my]=point((i+0.5)*step,72);
        const marked=i<p.lit;
        return '<path d="M120 120L'+x+' '+y+'A98 98 0 0 1 '+x2+' '+y2+'Z" fill="'+(marked?'#e3b951':'#486568')+'" stroke="#f3ead1" stroke-width="2"/><text x="'+mx+'" y="'+(my+5)+'" text-anchor="middle" style="fill:'+(marked?'#695321':'#e6efdb')+'">'+(marked?'★':'·')+'</text>';
      }).join('');
      const angle=p.lastIndex===null?0:(p.lastIndex+0.5)*360/p.parts;
      const needle='<g transform="rotate('+angle+' 120 120)"><path d="M115 122l5-85 5 85Z" fill="#f6f2db" stroke="#4b4940" stroke-width="2"/></g><circle cx="120" cy="120" r="8" fill="#795e36" stroke="#f5dab0" stroke-width="2"/>';
      const dial=svg('0 0 240 240',slices+needle,p.lit+' starred sectors out of '+p.parts+' equal sectors.');
      return '<div class="tg-observe"><div class="tg-dial">'+dial+'</div><div class="tg-sampler">'+controls('Star sectors',p.lit,0,p.parts)+
        button('spin','Spin the dial',{style:'tg-secondary'})+'<div class="tg-sample-result">'+(p.last||'Ready to spin')+'</div><small>'+p.bright+' star results in '+p.trials+' '+(p.trials===1?'spin':'spins')+'</small></div></div>';
    },
    act(p,action,i) {
      if(action==='delta') {p.lit=Math.min(p.parts,Math.max(0,p.lit+i));p.trials=0;p.bright=0;p.last='';p.lastIndex=null;}
      if(action==='spin') {
        p.lastIndex=Math.floor(Math.random()*p.parts);p.trials++;
        const bright=p.lastIndex<p.lit;if(bright)p.bright++;
        p.last=bright?'A gold star!':'A night-sky sector.';
        return p.last+' '+p.bright+' star results in '+p.trials+' '+(p.trials===1?'spin.':'spins.');
      }
    },
    check(p) {
      if(p.lit*p.d!==p.n*p.parts)return [false,'The dial has '+p.lit+' starred sectors out of '+p.parts+'. Adjust that ratio to match the target.'];
      if(!p.trials)return [false,'The sectors are set. Spin the dial once to test this arrangement.'];
      return [true,p.lit+' gold sectors out of '+p.parts+' give the requested chance. Individual spin results can vary.'];
    },
    hint(p) {return 'The sectors are equally likely. Divide '+p.parts+' sectors into '+p.d+' equal groups, then mark '+p.n+' of those groups with stars.';}
  };

  const games=[harvest,bridge,shares,cargo,mosaic,spinner];
  const sheets = `
.tg{color:var(--ink,#263e31);font-family:var(--sans,sans-serif)}
.tg button,.tg select{font:inherit;cursor:pointer}
.tg button:focus-visible,.tg select:focus-visible{outline:3px solid #a17a2e;outline-offset:3px}
.tg button:disabled{cursor:default;opacity:.52}
.tg-toolbar,.tg-roundline,.tg-foot,.tg-orient,.tg-step{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.tg-toolbar,.tg-roundline,.tg-foot{justify-content:space-between}
.tg-toolbar{margin:2px 0 17px}.tg-toolbar>p,.tg-roundline>span{font-size:.88rem;color:#536755}
.tg-level{display:flex;gap:8px;align-items:center;font-size:.87rem;color:#576750;font-weight:600}
.tg-level select{padding:8px 10px;border:1px solid #c3c6b2;border-radius:6px;color:#2d4838;background:#fffdf6}
.tg-shelf{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
.tg-card,.tg-arena{border:1px solid var(--line,#d6d9c9);background:var(--paper,#fffdf6);border-radius:10px;overflow:hidden}
.tg .tg-card{display:block;padding:0;text-align:left;transition:transform .18s,box-shadow .18s}
.tg .tg-card:hover{transform:translateY(-2px);box-shadow:0 5px 15px #19382a16}
.tg-card img{display:block;width:100%;height:105px;object-fit:cover;object-position:50% 55%}
.tg-cardbody{display:block;padding:15px 16px 18px}.tg-cardbody small,.tg-kicker{font-size:.73rem;letter-spacing:.06em;font-weight:700;color:#6f714c}
.tg-cardbody strong{display:block;font:650 1.45rem/1.2 var(--serif,Georgia,serif);margin:4px 0 7px}
.tg-cardbody>span{display:block;line-height:1.45;color:#536456;font-size:.92rem}
.tg-banner{padding:23px clamp(18px,4vw,36px);color:#fff8e8;background-color:#234a39;background-size:cover;background-position:center 52%}
.tg-banner h2{font:650 clamp(1.65rem,3vw,2.25rem)/1.15 var(--serif,Georgia,serif);margin:4px 0 0;color:#fff8e8}
.tg-banner .tg-kicker{color:#f1e3be}.tg-roundline{margin-bottom:11px}.tg-link{padding:7px 2px;text-decoration:underline;text-underline-offset:3px;font-size:.9rem!important;color:#406149}
.tg-meter{display:inline-flex;align-items:center;gap:4px;margin-left:7px}.tg-meter i{display:block;width:17px;height:5px;background:#d2d6c3;border-radius:8px}.tg-meter .active{background:#9b7a3c}
.tg-pad{padding:clamp(17px,3vw,30px)}.tg-instruction{font:650 clamp(1.15rem,2.5vw,1.65rem)/1.25 var(--serif,Georgia,serif);margin:0 0 16px}
.tg-collect,.tg-boardwrap,.tg-diagram,.tg-observe{padding:16px;border:1px solid #cdd5bd;border-radius:8px;background:radial-gradient(ellipse at 35% 10%,#f8f4d7,transparent 70%),#eaf0df}
.tg-collect{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;padding:22px 12px}
.tg-fruit{min-width:49px;min-height:64px;border-radius:7px;border:1px solid #b4bd9c;background:#fbf8e8;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:6px 11px;color:#526743}
.tg-fruit svg{width:33px;height:34px}.tg-fruit b{font-size:.82rem}.tg-fruit[aria-pressed=true]{border:2px solid #51744e;background:#dbe9ce;box-shadow:inset 0 -3px #92ad78}
.tg-step{justify-content:center;gap:7px}.tg-step>span,.tg-orient>span{margin-right:8px;font-size:.87rem;font-weight:650}
.tg-step>strong{min-width:60px;text-align:center;font-variant-numeric:tabular-nums}
.tg-step button,.tg-orient button,.tg-secondary,.tg-primary,.tg-hint{border:1px solid #b7bea7;border-radius:6px;background:#fcfaf0;color:#294630;padding:8px 15px;font-weight:650!important;font-size:.88rem!important;min-height:40px}
.tg-step button{width:40px;padding:1px;font-size:1.3rem!important}.tg-step,.tg-orient{margin:14px 0}
.tg-primary,.tg-orient button[aria-pressed=true]{background:#244b37;border-color:#244b37;color:#fff9df}
.tg-primary:not(:disabled):hover{background:#315940}.tg-hint{background:transparent}.tg-foot{border-top:1px solid #dedfcd;margin-top:17px;padding-top:15px}.tg-foot>div{display:flex;gap:9px;flex-wrap:wrap}
.tg-readout,.tg-equation{margin:13px 0;text-align:center;line-height:1.5;font-size:.96rem}
.tg-readout strong{margin-left:6px}.tg-equation{font-size:1.15rem;font-variant-numeric:tabular-nums}
.tg-graphic{display:block;width:100%;height:auto;max-height:196px}.tg-graphic text{font:600 14px var(--sans,sans-serif);fill:#304c3e}
.tg-shares,.tg-mosaic{display:grid;gap:4px;grid-template-columns:repeat(var(--tg-cols),minmax(0,1fr));width:min(100%,calc(var(--tg-cols) * 46px));margin:auto}
.tg-boardwrap{display:flex;justify-content:center;align-items:center;min-height:110px}
.tg-portion,.tg-cell{padding:0;aspect-ratio:1;border-radius:4px;border:1px solid #bbaa86;display:grid;place-items:center;min-width:0;font-variant-numeric:tabular-nums}
.tg-portion{background:#f5ce90;color:#f8fae8;font-size:1.3rem!important;font-weight:700!important}
.tg-berry{width:13px;height:16px;background:#bb7946;border-radius:50%;box-shadow:4px -6px 0 -4px #566747}
.tg-portion[aria-pressed=true]{background:#467957;border-color:#3d6746}
.tg-cell{background:#f9f4e4;color:#867e62;font-size:1rem!important;font-weight:650!important}
.tg-cell.tg-sealed{background:repeating-linear-gradient(135deg,#7b8774 0 3px,#87937d 3px 6px);color:#f5f0da;opacity:1}.tg-cell.tg-tile-0{background:#c6d9b8;color:#375c40}.tg-cell.tg-tile-1{background:#dfc7a0;color:#72542f}.tg-cell.tg-tile-2{background:#b9d1ce;color:#365b59}
.tg-orient{justify-content:center;gap:6px}.tg-orient button{padding:7px 10px}.tg-observe{display:flex;align-items:center;justify-content:center;gap:30px;flex-wrap:wrap}.tg-dial{width:min(200px,65%)}.tg-sampler{text-align:center}.tg-sample-result{margin:8px 0 2px;font-weight:650}.tg-sampler small{color:#526852}
.tg-note{margin:13px 0 0;padding:10px 14px;background:#f4efdc;border-left:3px solid #ab8645;border-radius:0 4px 4px 0;line-height:1.5;font-size:.94rem}.tg-note.tg-good{background:#e7eedc;border-color:#689366}.tg-note:empty{display:none}
.tg-win{text-align:center;padding:30px 16px}.tg-win svg{width:52px;height:52px;color:#ae8a42}.tg-win h3{font:650 2rem var(--serif,Georgia,serif);margin:6px 0}.tg-win p{margin:6px auto 21px;max-width:450px;line-height:1.5;color:#526451}.tg-win button+button{margin-left:8px}
.tg-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
@media(max-width:850px){.tg-shelf{grid-template-columns:repeat(2,minmax(0,1fr))}}
@media(max-width:520px){.tg-card img{height:80px}.tg-shelf{gap:8px}.tg-cardbody{padding:10px}.tg-cardbody strong{font-size:1.13rem}.tg-cardbody>span{font-size:.84rem}.tg-step{gap:6px}.tg-observe{gap:3px}.tg-collect{gap:6px}.tg-fruit{min-width:42px;padding:5px}.tg-graphic text{font-size:17px}.tg-foot{align-items:flex-start}.tg-orient{gap:4px}.tg-orient>span{margin:0}}
@media(prefers-reduced-motion:reduce){.tg *{transition:none!important}}
`;

  function ensureStyles() {
    if(document.getElementById('mathlands-trail-styles'))return;
    const style=document.createElement('style');
    style.id='mathlands-trail-styles';style.textContent=sheets;document.head.appendChild(style);
  }
  /** Mount into a dedicated container. Drawing a new host page may discard the container. */
  window.mountTrailGames=function mountTrailGames(container,{grade='all',onWin}={}) {
    ensureStyles();
    const number=Number(grade);
    let level=Number.isFinite(number)&&number>=8?2:Number.isFinite(number)&&number>=3?1:0;
    let game=null,round=0,puzzle=null,solved=false,finished=false,reported=false,feedback='';
    container.innerHTML='<div class="tg"><div data-tg-panel></div><div class="tg-sr" aria-live="polite" aria-atomic="true"></div></div>';
    const panel=container.querySelector('[data-tg-panel]'),live=container.querySelector('.tg-sr');
    const art=(game)=>'assets/realm-'+(games.indexOf(game)+1)+'.webp';
    function options(){return levels.map((name,index)=>'<option value="'+index+'"'+(index===level?' selected':'')+'>'+name+'</option>').join('');}
    function shelf() {
      return '<div class="tg-toolbar"><span></span><label class="tg-level">Difficulty <select data-tg-level>'+options()+'</select></label></div><div class="tg-shelf">'+games.map((g,i)=>
        button('start','<img src="'+art(g)+'" alt=""><span class="tg-cardbody"><small>'+realms[i]+'</small><strong>'+g.name+'</strong><span>'+g.about+'</span></span>',{value:g.id,style:'tg-card',label:'Play '+g.name})).join('')+'</div>';
    }
    function resetRound() {puzzle=game.make(level,round);solved=false;feedback='';}
    function start(selected) {game=selected;round=0;finished=false;reported=false;resetRound();}
    function arena() {
      const banner='<div class="tg-banner" style="background-image:linear-gradient(90deg,rgba(23,48,35,.9),rgba(25,48,37,.45)),url('+art(game)+')"><span class="tg-kicker">'+realms[games.indexOf(game)]+' · '+levels[level]+'</span><h2 tabindex="-1" data-tg-title>'+game.name+'</h2></div>';
      const bar='<div class="tg-roundline">'+button('shelf','All trail games',{style:'tg-link'})+'<span>'+(finished?'Complete':'Round '+(round+1)+' of 3')+'<span class="tg-meter" aria-hidden="true">'+[0,1,2].map(i=>'<i class="'+(i<=round?'active':'')+'"></i>').join('')+'</span></span></div>';
      if(finished) return bar+'<section class="tg-arena">'+banner+'<div class="tg-win">'+star+'<h3>Expedition complete</h3><p>You completed all three rounds of '+game.name+'.</p>'+button('replay','Play again',{style:'tg-primary'})+button('shelf','Choose another game',{style:'tg-secondary'})+'</div></section>';
      return bar+'<section class="tg-arena">'+banner+'<div class="tg-pad"><h3 class="tg-instruction" data-tg-prompt tabindex="-1">'+game.prompt(puzzle)+'</h3><div data-tg-board '+(solved?'inert':'')+'>'+game.view(puzzle)+'</div>'+
        '<p class="tg-note '+(solved?'tg-good':'')+'">'+feedback+'</p><div class="tg-foot"><div>'+(!solved?button('hint','Show hint',{style:'tg-hint'}):'')+'</div>'+
        (solved?button('next',round===2?'Finish expedition':'Next round',{style:'tg-primary'}):button('check','Check my work',{style:'tg-primary'}))+'</div></div></section>';
    }
    function render(focus) {
      panel.innerHTML=game?arena():shelf();
      if(focus)panel.querySelector(focus)?.focus({preventScroll:true});
    }
    container.onchange=e=>{if(e.target.hasAttribute('data-tg-level'))level=Math.max(0,Math.min(2,Number(e.target.value)));};
    container.onclick=e=>{
      const target=e.target.closest('button[data-tg]');
      if(!target||target.disabled||!container.contains(target))return;
      const action=target.dataset.tg,raw=target.dataset.tgValue,i=Number(raw);
      let focus='[data-tg="'+action+'"][data-tg-value="'+raw+'"]';
      if(action==='shelf'){const previous=game;game=null;feedback='';focus='[data-tg="start"][data-tg-value="'+(previous?.id||games[0].id)+'"]';}
      else if(action==='start'||action==='replay'){const selected=action==='replay'?game:games.find(g=>g.id===raw);if(!selected)return;start(selected);focus='[data-tg-prompt]';}
      else if(!game||finished)return;
      else if(action==='next'&&solved){
        if(round===2){finished=true;focus='[data-tg="replay"]';}else{round++;resetRound();focus='[data-tg-prompt]';}
      }
      else if(action==='check'&&!solved){[solved,feedback]=game.check(puzzle);if(solved)focus='[data-tg="next"]';}
      else if(action==='hint'&&!solved){feedback=game.hint(puzzle);}
      else if(!solved){feedback=game.act(puzzle,action,i,raw)||'';}
      if(solved&&round===2&&!reported){reported=true;onWin?.(game.id);}
      render(focus);
      live.textContent=finished?'Expedition complete.':feedback||((action==='start'||action==='next'||action==='replay')&&game?game.prompt(puzzle):'');
    };
    render();
  };
})();
