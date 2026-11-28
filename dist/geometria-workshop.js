// Each repair carries Iris's traced tiles and Bram's exact faces to the temple.
(() => {
  'use strict';

  const stops = [
    {id:'mosaic', character:'Iris', title:'Trace the temple tiles', lesson:'1-shapes'},
    {id:'yard', character:'Bram', title:'Build the missing stone', lesson:'g6-nets'},
    {id:'temple', character:'Sela', title:'Fit the stone into the temple', lesson:'g8-transform'}
  ];
  const repairs = {
    lantern:{name:'Sun Lantern', solid:'square pyramid', templates:['square','triangle'], socket:'sun', support:'square',
      order:'One square floor and four triangular walls that meet at one point.', result:'Golden light shines from the temple lantern.'},
    gate:{name:'Moon Gate', solid:'triangular prism', templates:['triangle','rectangle'], socket:'moon', support:'rectangle',
      order:'Two matching triangular ends joined by three long rectangular panels.', result:'The carved moon arch is whole again.'}
  };
  const tiles = {
    triangle:{name:'Equilateral triangle', size:'2, 2, 2', clue:'Find a tile with three equal sides, each 2 units long.', property:'Three equal sides meet at three corners. None of its corners is a right angle.', points:'0,-20.78460969 18,10.39230485 -18,10.39230485',angle:-19},
    square:{name:'Square', size:'2 × 2', clue:'Find a tile with four right angles and four equal sides, each 2 units long.',property:'Four equal sides meet at four right angles. A square is a special rectangle.', points:'-18,-18 18,-18 18,18 -18,18',angle:32},
    rectangle:{name:'Non-square rectangle',size:'2 × 3',clue:'Find a tile with four right angles, two sides of 2 units and two sides of 3 units.', property:'Four corners are right angles. Opposite sides match, with two long sides and two short sides.', points:'-27,-18 27,-18 27,18 -27,18',angle:-22},
    rhombus:{name:'Slanted rhombus',size:'2 on each side',clue:'',property:'Four equal sides meet at four corners, but none of these corners is a right angle.',points:'-28.8,0 0,-21.6 28.8,0 0,21.6',angle:12}
  };
  const sockets = {
    sun:{name:'Sun socket',size:'2 × 2',width:2,depth:2},
    moon:{name:'Moon groove',size:'2 × 3',width:2,depth:3}
  };
  const solid = id => window.GeometriaSolids.get(id);
  const renderSolid = (id, options) => window.GeometriaSolids.render(id, options);
  const has = (obj, key) => typeof key === 'string' && Object.hasOwn(obj, key);
  const validInt = (n, lo, hi) => Number.isInteger(n) && n >= lo && n <= hi;
  function verifiedFaces(id, raw) {
    const count=solid(id).faces.length;
    if (!Array.isArray(raw) || raw.length>count || !raw.every(i=>validInt(i,0,count-1)) || new Set(raw).size!==raw.length) return [];
    return [...raw];
  }
  function validFit(id, placement) {
    const repair=repairs[id], shape=solid(id);
    return placement?.socket===repair.socket && validInt(placement?.faceIndex,0,shape.faces.length-1) &&
      shape.faces[placement.faceIndex].kind===repair.support && validInt(placement.turn,0,3) &&
      (id==='lantern' || placement.turn%2===0);
  }
  function loadRun(id, raw={}) {
    const run={templates:[]}, repair=repairs[id];
    for (const kind of repair.templates) {
      if (raw?.templates?.[run.templates.length]!==kind || !Array.isArray(raw.templates)) break;
      run.templates.push(kind);
    }
    if (run.templates.length<2 || raw?.model?.id!==id) return run;
    const faces=verifiedFaces(id, raw.model.faceIndices);
    if (faces.length!==solid(id).faces.length) return run;
    run.model={id,faceIndices:faces};
    if (validFit(id,raw.placement)) {
      const {socket,faceIndex,turn}=raw.placement;
      run.placement={socket,faceIndex,turn};
    }
    return run;
  }
  function loadDraft(id, run, raw) {
    const draft={faces:[],yaw:1,pitch:1,turn:1};
    if (!id || raw?.routeId!==id) return draft;
    if (validInt(raw.yaw,0,11)) draft.yaw=raw.yaw;
    if (validInt(raw.pitch,-2,3)) draft.pitch=raw.pitch;
    if (run.templates.length<2) {
      if (has(tiles,raw.tile)) draft.tile=raw.tile;
    } else if (!run.model) {
      draft.faces=verifiedFaces(id,raw.faces);
    } else if (!run.placement) {
      if (has(sockets,raw.socket)) draft.socket=raw.socket;
      if (run.model.faceIndices.includes(raw.faceIndex)) draft.faceIndex=raw.faceIndex;
      if (validInt(raw.turn,0,3)) draft.turn=raw.turn;
    }
    return draft;
  }
  function manifest(id,run) {
    if (!id) return [];
    const repair=repairs[id], records=[];
    function add(label,display,description) {
      const stop=stops[records.length];
      records.push({label,display,description,station:stop.id,lessonId:stop.lesson});
    }
    if (run.templates.length===2)
      add('Iris’s tile tracings',run.templates.map(k=>tiles[k].name).join(' + '),'Iris traced the two tiles you identified by their side lengths and corners.');
    if (run.model)
      add('Bram’s stone model',repair.solid,'You assembled the '+repair.solid+' from copies of Iris’s two tracings. '+repair.order);
    if (run.placement)
      add('Temple restoration',repair.name+' restored','Your '+tiles[repair.support].size+' supporting face fits the '+sockets[repair.socket].name.toLowerCase()+'. '+repair.result);
    return records;
  }
  function button(action, content, options={}) {
    return '<button type="button" class="gw-btn '+(options.css||'')+'" data-gw="'+action+'"'+
      (options.pressed===undefined?'':' aria-pressed="'+options.pressed+'"')+(options.label?' aria-label="'+options.label+'"':'')+
      (options.disabled?' disabled':'')+'>'+content+'</button>';
  }
  function icon(kind,rotated=false) {
    const tile=tiles[kind];
    return '<svg class="gw-tile gw-'+kind+'" viewBox="-36 -36 72 72" aria-hidden="true"><g transform="rotate('+(rotated?tile.angle:0)+')">'+
      '<polygon points="'+tile.points+'"/>'+ (kind==='square'?'<path d="M-18 -11h7v-7"/>':kind==='rectangle'?'<path d="M-27 -11h7v-7"/>':'')+'</g></svg>';
  }
  function figure(id,faces,draft,supportFace) {
    return renderSolid(id,{faceIndices:faces,yaw:draft.yaw*Math.PI/6,pitch:draft.pitch*Math.PI/10,highlight:supportFace,supportFace,quarterTurn:supportFace===undefined?0:draft.turn,
      ghost:faces.length<solid(id).faces.length,label:repairs[id].solid+' with '+faces.length+' attached faces'});
  }
  function orbit() {
    return '<div class="gw-orbit" role="group" aria-label="Rotate the model view"><span>Look around</span>'+
      [['left','↶','Turn view left'],['right','↷','Turn view right'],['up','↑','Tilt view up'],['down','↓','Tilt view down']]
      .map(([key,symbol,label])=>button('orbit-'+key,symbol,{label})).join('')+'</div>';
  }
  function counts(shape,indices) {
    const edges=new Set(), vertices=new Set();
    for (const i of indices) {
      const ids=shape.faces[i].indices;
      ids.forEach((a,j)=>{
        const b=ids[(j+1)%ids.length];
        vertices.add(a);edges.add(Math.min(a,b)+'-'+Math.max(a,b));
      });
    }
    return indices.length+' faces · '+edges.size+' edges · '+vertices.size+' vertices';
  }
  function lesson(stop) {
    return '<a href="#lesson/'+stop.lesson+'">Related math lesson</a>';
  }
  function topView(id,draft) {
    const socket=sockets[draft.socket], kind=solid(id).faces[draft.faceIndex]?.kind;
    const contact=solid(id).faces[draft.faceIndex];
    let overlay='';
    if(contact) {
      const posed=window.GeometriaSolids.posedVertices(id,draft.faceIndex,draft.turn);
      const points=contact.indices.map(i=>[posed[i][0]*25,posed[i][2]*25].map(v=>v.toFixed(2)).join(',')).join(' ');
      overlay='<g class="gw-contact"><polygon points="'+points+'"/>'+
        (kind==='rectangle'?'<path transform="rotate('+(draft.turn*90)+')" d="M0 -35V35"/>':'')+'</g>';
    }
    const outline=socket?'<rect class="gw-opening" x="-25" y="'+(-socket.depth*12.5)+'" width="50" height="'+(socket.depth*25)+'"/>':'';
    return '<figure class="gw-plan"><svg viewBox="-62 -52 124 104" role="img" aria-label="Top view of the selected socket and supporting face">'+
      outline+overlay+'</svg><figcaption><strong>Fit preview · from above</strong><span>The dashed line marks the socket. The colored tile shows the resting face.</span></figcaption></figure>';
  }

  window.createGeometriaExpedition = function createGeometriaExpedition({saved,onSave,onComplete}={}) {
    const prior=saved?.version===1?saved:{};
    const runs=Object.fromEntries(Object.keys(repairs).map(id=>[id,loadRun(id,prior.runs?.[id])]));
    let routeId=has(repairs,prior.routeId)?prior.routeId:null;
    let draft=loadDraft(routeId,runs[routeId],prior.draft);
    const save=()=>onSave?.(JSON.parse(JSON.stringify({version:1,routeId,runs,draft:{...draft,routeId}})));
    function view() {
      const run=runs[routeId],repair=repairs[routeId],items=manifest(routeId,run),completed=items.length;
      const restoredIds=Object.keys(repairs).filter(key=>runs[key].placement);
      return {completed,total:3,activeId:stops[completed]?.id||null,routeId,routeLabel:repair?.name||'',
        title:!routeId?'Choose a temple repair':stops[completed]?.title||repair.name+' restored',
        objective:!routeId?'Meet Iris at Mosaic Court to choose a missing temple stone.':[
          'Find both of Iris’s matching tiles at Mosaic Court.',
          'Take the two tracings to Bram at Mason’s Yard.',
          'Take your assembled stone to Sela at the Temple Steps.',repair.result][completed],
        manifest:items,expeditions:restoredIds.map(key=>({routeId:key,routeLabel:repairs[key].name,manifest:manifest(key,runs[key])})),
        model:run?.model?{id:routeId,faceIndices:[...run.model.faceIndices]}:null,restoredIds,
        placements:Object.fromEntries(restoredIds.map(key=>[key,{...runs[key].placement}]))};
    }
    function station(id,container,{close,update,travel}={}) {
      const stop=stops.find(item=>item.id===id);
      if(!stop)return;
      let receipt=null, feedback='';
      const tileOrder=['rectangle','rhombus','triangle','square'];
      function chooseRepair() {
        return '<h3>Which stone shall we restore?</h3><p>“The old temple has two missing stones,” says Iris. “Choose one and help me trace its tiles.”</p><div class="gw-repairs">'+
          Object.entries(repairs).filter(([key])=>!runs[key].placement).map(([key,r])=>button('route-'+key,
            '<strong>'+r.name+'</strong><small>'+r.order+'</small>')).join('')+'</div>';
      }
      function mosaic(repair,run) {
        const known=run.templates.length,target=repair.templates[known];
        return '<div class="gw-eyebrow">Iris’s tracing table · '+(known+1)+' of 2</div><h3>Find the matching tile</h3><p>'+tiles[target].clue+
          ' Turned tiles keep the same sides and corners.</p><div class="gw-tiles" role="group" aria-label="Tiles to inspect">'+
          tileOrder.map((k,i)=>button('tile-'+k,icon(k,true)+'<b>Tile '+String.fromCharCode(65+i)+'</b>',
            {pressed:draft.tile===k,label:'Inspect tile '+String.fromCharCode(65+i)+', side lengths '+tiles[k].size})).join('')+'</div>'+
          (draft.tile?'<div class="gw-spec"><strong>'+tiles[draft.tile].name+' · '+tiles[draft.tile].size+'</strong><span>'+tiles[draft.tile].property+'</span></div>':
          '<p>Pick a tile to inspect its measurements.</p>')+
          (known?'<p class="gw-saved">In your tracing case · '+tiles[run.templates[0]].name+'</p>':'')+
          button('trace','Trace this tile',{css:'gw-primary'})+
          '<details><summary>How can I check?</summary><p>Follow the outline with a finger. Count a corner each time you change direction. A right angle fits the corner of a page.</p>'+lesson(stop)+'</details>';
      }
      function yard(repair,run) {
        const shape=solid(routeId), faces=draft.faces;
        return '<div class="gw-eyebrow">Bram’s stone bench · '+repair.name+'</div><h3>Build a '+repair.solid+'</h3><p>'+repair.order+
          ' Choose a tracing each time you want to attach another face.</p><div class="gw-bench"><div class="gw-model">'+figure(routeId,faces,draft)+
          '</div>'+orbit()+'<strong class="gw-count">'+counts(shape,faces)+'</strong></div>'+
          '<div class="gw-pieces" role="group" aria-label="Iris’s tracings">'+run.templates.map(kind=>{
            const attached=faces.filter(i=>shape.faces[i].kind===kind).length;
            const total=shape.faces.filter(face=>face.kind===kind).length;
            return button('add-'+kind,icon(kind)+'<span><b>Add '+tiles[kind].name.toLowerCase()+'</b><small>'+tiles[kind].size+' units · '+attached+' of '+total+' attached</small></span>');
          }).join('')+'</div><div class="gw-actions">'+button('undo','Undo last face',{disabled:!faces.length})+
          button('seal','Pack this model',{css:'gw-primary'})+'</div>'+
          '<details><summary>Count the model</summary><p>A face is one flat panel. An edge is a line where panels can meet. A vertex is a corner. Turn the stone to see the far side. When two faces share an edge or a corner, count it once.</p>'+lesson(stop)+'</details>';
      }
      function temple(repair,run) {
        const shape=solid(run.model.id),face=draft.faceIndex;
        return '<div class="gw-eyebrow">Sela’s fitting table · '+repair.name+'</div><h3>Seat the '+repair.solid+'</h3><p>'+
          (routeId==='lantern'?'The lantern stands with its point facing the sky. Its resting face must cover the socket exactly.':
          'This stone forms the roof over the gate. Stand its triangular ends upright and line its long ridge up with the groove.')+
          '</p><div class="gw-fitting"><div class="gw-bench"><div class="gw-model">'+figure(run.model.id,run.model.faceIndices,draft,face)+'</div>'+orbit()+
          '</div>'+topView(run.model.id,draft)+'</div><fieldset><legend>1. Choose a socket</legend><div class="gw-options">'+
          Object.entries(sockets).map(([k,s])=>button('socket-'+k,s.name+' · '+s.size,{pressed:draft.socket===k})).join('')+
          '</div></fieldset><fieldset><legend>2. Choose the face that rests on the stone</legend><div class="gw-options">'+
          shape.faces.map((f,i)=>button('face-'+i,'Face '+(i+1)+' · '+f.kind,{pressed:face===i})).join('')+'</div></fieldset>'+
          '<div class="gw-turn">'+button('turn','Turn stone ¼ turn')+'<span>Placement turn · '+(draft.turn*90)+'°</span></div>'+
          button('place','Set stone into socket',{css:'gw-primary'})+
          '<details><summary>How can I check the fit?</summary><p>Look down at the fit preview. The resting face and socket need matching outlines. A quarter turn swaps the directions of the two side lengths.</p>'+lesson(stop)+'</details>';
      }
      function progressCard(record) {
        const state=view(), next=stops[state.completed], other=Object.keys(repairs).find(k=>!runs[k].placement);
        return '<div class="gw-receipt"><span>Restoration journal</span><h3>'+record.display+'</h3><p>'+record.description+'</p></div><div class="gw-actions">'+
          (next?button('next','Meet '+next.character,{css:'gw-primary'}):button('close','See the restored temple',{css:'gw-primary'}))+
          (!next&&other?button('iris','Visit Iris for the other repair'):'')+'</div>'+lesson(stops.find(s=>s.id===record.station));
      }
      function waiting(state) {
        if(state.completed===3) {
          const other=Object.keys(repairs).find(k=>!runs[k].placement);
          return '<h3>'+state.title+'</h3><p>'+state.objective+'</p><div class="gw-actions">'+
            (other?(id==='mosaic'?button('route-'+other,'Begin the '+repairs[other].name,{css:'gw-primary'}):
            button('iris','Visit Iris for the other repair',{css:'gw-primary'})):'')+button('close','Explore Geometria')+'</div>';
        }
        const next=stops[state.completed];
        return '<h3>Meet '+next.character+'</h3><p>'+state.objective+'</p>'+button('next','Visit '+next.character,{css:'gw-primary'});
      }
      function show(focusAction) {
        const state=view(), repair=repairs[routeId],run=runs[routeId];
        let body;
        if(receipt)body=progressCard(receipt);
        else if(state.activeId!==id)body=waiting(state);
        else if(!routeId)body=chooseRepair();
        else if(id==='mosaic')body=mosaic(repair,run);
        else if(id==='yard')body=yard(repair,run);
        else body=temple(repair,run);
        container.innerHTML='<div class="gw">'+body+'<p class="gw-feedback" role="status"></p></div>';
        if(focusAction)container.querySelector('[data-gw="'+focusAction+'"]')?.focus({preventScroll:true});
        const status=container.querySelector('.gw-feedback');
        if(status)status.textContent=feedback;
      }
      function respond(message,focusAction) {
        feedback=message;
        save();show(focusAction);
      }
      function advance(wasFirst) {
        receipt=view().manifest.at(-1);
        draft=loadDraft(routeId,runs[routeId],null);
        feedback='';
        save();
        if(wasFirst)onComplete?.(receipt.lessonId);
        update?.();show(view().activeId?'next':'close');
      }
      container.onclick=event=>{
        const b=event.target.closest?.('button[data-gw]');
        if(!b||!container.contains(b)||b.disabled)return;
        const action=b.dataset.gw,state=view();
        if(action==='close'){close?.();return;}
        if(action==='next'&&state.activeId){travel?.(state.activeId);return;}
        if(action==='iris'&&state.completed===3){travel?.('mosaic');return;}
        if(action.startsWith('route-')&&id==='mosaic'&&(!routeId||state.completed===3)) {
          const key=action.slice(6);
          if(!has(repairs,key)||runs[key].placement)return;
          routeId=key;draft=loadDraft(key,runs[key],null);feedback='';receipt=null;
          save();update?.();show('tile-rectangle');return;
        }
        if(!routeId||receipt||state.activeId!==id)return;
        const run=runs[routeId], repair=repairs[routeId],shape=solid(routeId);
        if(id==='mosaic') {
          if(action.startsWith('tile-')) {
            const k=action.slice(5);
            if(!has(tiles,k))return;
            draft.tile=k;respond(tiles[k].name+'. '+tiles[k].property,action);return;
          }
          if(action==='trace') {
            const k=draft.tile,target=repair.templates[run.templates.length];
            if(!k){respond('Pick a tile to inspect before you trace it.','tile-rectangle');return;}
            if(k!==target){respond(tiles[k].property+' '+tiles[target].clue,action);return;}
            const first=Object.values(runs).every(r=>r.templates.length<2);
            run.templates.push(k);delete draft.tile;
            if(run.templates.length===2)advance(first);
            else respond('Tracing saved. Now find the second tile.','tile-rectangle');
          }
          return;
        }
        if(action.startsWith('orbit-')) {
          const move=action.slice(6);
          if(move==='left'||move==='right')draft.yaw=(draft.yaw+(move==='left'?11:1))%12;
          else if(move==='up'||move==='down')draft.pitch=Math.max(-2,Math.min(3,draft.pitch+(move==='up'?1:-1)));
          else return;
          respond('Model view at '+(draft.yaw*30)+'° around and '+(draft.pitch*18)+'° elevation.',action);return;
        }
        if(id==='yard') {
          if(action.startsWith('add-')) {
            const kind=action.slice(4);
            if(!run.templates.includes(kind))return;
            const i=shape.faces.findIndex((f,index)=>f.kind===kind&&!draft.faces.includes(index));
            if(i<0){respond('Every '+kind+' face is attached. Inspect the frame and the other tracing.',action);return;}
            draft.faces.push(i);respond('Attached a '+kind+' face. '+counts(shape,draft.faces)+'.',action);return;
          }
          if(action==='undo'&&draft.faces.length) {
            const last=draft.faces.pop();
            respond('Removed the last '+shape.faces[last].kind+' face.',draft.faces.length?'undo':'add-'+shape.faces[last].kind);return;
          }
          if(action==='seal') {
            if(draft.faces.length!==shape.faces.length){
              const missing=shape.faces.filter((_,i)=>!draft.faces.includes(i)).map(face=>face.kind);
              const list=[...new Set(missing)].map(k=>{const n=missing.filter(m=>m===k).length;return n+' '+k+(n===1?'':'s');});
              respond('The frame still needs '+list.join(' and ')+'.','seal');return;
            }
            const first=Object.values(runs).every(r=>!r.model);
            run.model={id:routeId,faceIndices:[...draft.faces]};advance(first);
          }
          return;
        }
        if(action.startsWith('socket-')) {
          const socket=action.slice(7);
          if(!has(sockets,socket))return;
          draft.socket=socket;respond(sockets[socket].name+' selected. The opening measures '+sockets[socket].size+' units.',action);return;
        }
        if(action.startsWith('face-')) {
          const index=Number(action.slice(5));
          if(!run.model.faceIndices.includes(index))return;
          draft.faceIndex=index;
          const kind=shape.faces[index].kind;
          respond('Face '+(index+1)+' is a '+kind+' with side measurements '+tiles[kind].size+' units.',action);return;
        }
        if(action==='turn') {
          draft.turn=(draft.turn+1)%4;respond('Turned the resting face to '+(draft.turn*90)+'°.',action);return;
        }
        if(action==='place') {
          const {socket,faceIndex,turn}=draft;
          if(!socket||faceIndex===undefined){respond('Choose a socket and a resting face. Compare their outlines in the preview.',!socket?'socket-sun':'face-0');return;}
          if(!validFit(run.model.id,draft)) {
            let message;
            if(shape.faces[faceIndex].kind!==repair.support)message=routeId==='lantern'?
              'Resting on a triangular wall tips the lantern. Which face lets its point stand upright?':
              'That is a triangular end of the roof. Which face joins the two triangular ends and lets them both stand upright?';
            else if(socket!==repair.socket)message='Your resting face measures '+tiles[repair.support].size+' units. The opening measures '+sockets[socket].size+' units. Try the other socket.';
            else message='The 3-unit ridge runs across the 2-unit width. Give the stone a quarter turn to line the long edges up with the groove.';
            respond(message,'place');return;
          }
          const first=Object.values(runs).every(r=>!r.placement);
          run.placement={socket,faceIndex,turn};advance(first);
        }
      };
      show();
    }
    return {view,station};
  };
})();
