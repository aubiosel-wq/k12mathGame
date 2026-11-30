// Shared orthographic renderer, camera, and walking controls for the explorable realms.
(() => {
  'use strict';

  const PITCH = Math.PI * 0.185;
  const SIN_PITCH = Math.sin(PITCH);
  const COS_PITCH = Math.cos(PITCH);
  const START_YAW = Math.PI / 7;
  const GRID = 0.75;
  const LIMIT = { x: 23, z: 17 };
  const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  const finite = (value, fallback) => Number.isFinite(value) ? value : fallback;

  function makeNavigator(walkable) {
    const width = Math.floor(2 * LIMIT.x / GRID) + 1;
    const height = Math.floor(2 * LIMIT.z / GRID) + 1;
    const count = width * height;
    const open = new Uint8Array(count);
    const pos = i => ({x: (i % width) * GRID - LIMIT.x, z: Math.floor(i / width) * GRID - LIMIT.z});
    for (let i = 0; i < count; i++) {
      const p = pos(i);
      open[i] = walkable(p.x, p.z) ? 1 : 0;
    }

    function clear(a, b) {
      const samples = Math.max(1, Math.ceil(distance(a, b) / 0.26));
      for (let i = 1; i <= samples; i++) {
        const t = i / samples;
        if (!walkable(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t)) return false;
      }
      return true;
    }

    function closest(p, requireVisible) {
      const col = Math.round((p.x + LIMIT.x) / GRID);
      const row = Math.round((p.z + LIMIT.z) / GRID);
      let best = -1;
      let minDistance = Infinity;
      for (let j = Math.max(0, row - 4); j <= Math.min(height - 1, row + 4); j++) {
        for (let i = Math.max(0, col - 4); i <= Math.min(width - 1, col + 4); i++) {
          const id = j * width + i;
          if (!open[id]) continue;
          const candidate = pos(id);
          const d = distance(p, candidate);
          if (d < minDistance && (!requireVisible || clear(p, candidate))) {
            minDistance = d;
            best = id;
          }
        }
      }
      return best;
    }

    function route(a, b) {
      if (walkable(b.x, b.z) && clear(a, b)) return [b];
      const start = closest(a, true);
      const goal = closest(b, false);
      if (start < 0 || goal < 0) return null;
      const queue = [start], previous = new Int32Array(count).fill(-1);
      const costs = new Float64Array(count).fill(Infinity);
      const priority = new Float64Array(count).fill(Infinity);
      const visited = new Uint8Array(count);
      const endPoint = pos(goal);
      costs[start] = 0;
      priority[start] = distance(pos(start), endPoint);
      const offsets = [[0,-1],[1,0],[0,1],[-1,0],[1,-1],[1,1],[-1,1],[-1,-1]];
      while (queue.length) {
        let best = 0;
        for (let k = 1; k < queue.length; k++) if (priority[queue[k]] < priority[queue[best]]) best = k;
        const current = queue[best];
        queue[best] = queue[queue.length - 1];
        queue.pop();
        if (current === goal) {
          const path = [];
          for (let i = goal; i !== -1; i = previous[i]) path.push(pos(i));
          path.reverse();
          if (walkable(b.x, b.z) && clear(endPoint, b)) path.push(b);
          const smooth = [];
          let startPoint = a, i = 0;
          while (i < path.length) {
            let last = i;
            while (last + 1 < path.length && clear(startPoint, path[last + 1])) last++;
            if (distance(startPoint, path[last]) > 0.03) smooth.push(path[last]);
            startPoint = path[last];
            i = last + 1;
          }
          return smooth;
        }
        if (visited[current]) continue;
        visited[current] = 1;
        const x = current % width, z = Math.floor(current / width);
        for (const [dx, dz] of offsets) {
          const nx = x + dx, nz = z + dz;
          if (nx < 0 || nx >= width || nz < 0 || nz >= height) continue;
          const next = nz * width + nx;
          if (visited[next] || !open[next]) continue;
          if (dx && dz && (!open[z * width + nx] || !open[nz * width + x])) continue;
          const cost = costs[current] + (dx && dz ? Math.SQRT2 : 1) * GRID;
          if (cost >= costs[next] || !clear(pos(current), pos(next))) continue;
          costs[next] = cost;
          previous[next] = current;
          priority[next] = cost + distance(pos(next), endPoint);
          queue.push(next);
        }
      }
      return null;
    }
    return {route, clear};
  }

  function faceColor(face) {
    const c = face.c || '#88a16b';
    if (face.lit === false || !/^#[a-f\d]{6}$/i.test(c)) return c;
    const [a,b,d] = face.v;
    const ux = b[0]-a[0], uy = b[1]-a[1], uz = b[2]-a[2];
    const vx = d[0]-a[0], vy = d[1]-a[1], vz = d[2]-a[2];
    let x = uy*vz-uz*vy, y = uz*vx-ux*vz, z = ux*vy-uy*vx;
    const length = Math.hypot(x,y,z) || 1;
    if (y < -0.001) { x = -x; y = -y; z = -z; }
    const light = 0.9 + 0.19 * (x * -0.5 + y * 0.83 + z * 0.2) / length;
    const rgb = parseInt(c.slice(1), 16);
    return 'rgb(' + [rgb>>16, rgb>>8&255, rgb&255].map(v => Math.round(Math.min(255,v*light))).join(',') + ')';
  }

  function prepareFace(f) {
    const n = f.v.length;
    let x=0, y=0, z=0;
    for (const p of f.v) {x+=p[0]; y+=p[1]; z+=p[2];}
    return {v:f.v, x:x/n, y:y/n, z:z/n, color:faceColor(f), layer:f.layer || 0, anchor:f.anchor, order:f.order || 0};
  }
  const orderFaces = (a,b) => a.layer - b.layer || a.depth - b.depth;

  function projectFace(face, sin, cos, anchor) {
    const vertices = new Float32Array(face.v.length * 2);
    let x0=Infinity, y0=Infinity, x1=-Infinity, y1=-Infinity;
    let j=0;
    for (const [x,y,z] of face.v) {
      const u=cos*x - sin*z, v=(sin*x + cos*z)*SIN_PITCH - y*COS_PITCH;
      vertices[j++]=u; vertices[j++]=v;
      x0=Math.min(x0,u); x1=Math.max(x1,u); y0=Math.min(y0,v); y1=Math.max(y1,v);
    }
    const realDepth=(sin*face.x+cos*face.z)*COS_PITCH+face.y*SIN_PITCH;
    const base = face.anchor || anchor;
    const depth = base ? (sin*base[0]+cos*base[1])*COS_PITCH + realDepth*0.001 + face.order*0.000001 : realDepth;
    return {vertices,color:face.color,layer:face.layer,depth,x0,y0,x1,y1};
  }

  function paintFace(ctx, face) {
    const v=face.vertices;
    ctx.fillStyle=face.color;
    ctx.beginPath();
    ctx.moveTo(v[0],v[1]);
    for(let i=2;i<v.length;i+=2) ctx.lineTo(v[i],v[i+1]);
    ctx.closePath();
    ctx.fill();
  }

  // Immutable geometry is cached in depth bands. Moving characters still sort between
  // individual faces of any band they intersect.
  function assembleBands(faces) {
    const result=[];
    for(const f of faces.sort(orderFaces)) {
      const bandId = f.layer < 0 ? f.layer : Math.floor(f.depth / 1.8);
      let band = result[result.length-1];
      if (!band || band.id!==bandId || band.layer!==f.layer) {
        band={id:bandId,layer:f.layer,min:f.depth,max:f.depth,faces:[],image:null,
          x0:Infinity,y0:Infinity,x1:-Infinity,y1:-Infinity};
        result.push(band);
      }
      band.faces.push(f);
      band.max=f.depth;
      band.x0=Math.min(band.x0,f.x0);band.y0=Math.min(band.y0,f.y0);
      band.x1=Math.max(band.x1,f.x1);band.y1=Math.max(band.y1,f.y1);
    }
    return result;
  }

  function cacheBand(band, density) {
    const pad = 2/density;
    const w = Math.max(1, Math.ceil((band.x1-band.x0+pad*2)*density));
    const h = Math.max(1, Math.ceil((band.y1-band.y0+pad*2)*density));
    if (w*h>5000000 || w>4096 || h>4096) return;
    const image=document.createElement('canvas');
    image.width=w; image.height=h;
    const c=image.getContext('2d');
    if(!c) return;
    const x=band.x0-pad, y=band.y0-pad;
    c.setTransform(density,0,0,density,-x*density,-y*density);
    band.faces.forEach(f=>paintFace(c,f));
    band.image={image,x,y,w:w/density,h:h/density};
  }

  function sky(ctx,w,h,yaw) {
    const grad=ctx.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#a7cbd4');grad.addColorStop(0.44,'#ebead0');
    grad.addColorStop(0.67,'#c2cfac');grad.addColorStop(1,'#a0b794');
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    const glow=ctx.createRadialGradient(w*0.22,h*.12,0,w*.22,h*.12,w*.35);
    glow.addColorStop(0,'rgba(255,245,208,.45)');glow.addColorStop(1,'rgba(255,243,218,0)');
    ctx.fillStyle=glow;ctx.fillRect(0,0,w,h*.58);
    for (const [shift,base,amplitude,color] of [[0.2,.30,.069,'#b3c8b7'],[1.9,.36,.058,'#9bb7a5'],[4.8,.42,.035,'#8eac93']]) {
      ctx.fillStyle=color;
      ctx.beginPath();ctx.moveTo(0,h);
      for(let x=0;x<=w+7;x+=7) {
        const t=x/w*7+yaw*.45+shift;
        const line=Math.sin(t*1.12)*.5+Math.sin(t*2.61+1.7)*.25+Math.sin(t*4.4+2)*.15+Math.sin(t*8.4)*.10;
        ctx.lineTo(x, h*(base-line*amplitude));
      }
      ctx.lineTo(w,h);ctx.closePath();ctx.fill();
    }
  }

  function mountMathlandsScene(canvas, options={}) {
    const art=options.art || window.NumberwoodArt;
    const mesa=options.theme==='mesa', isles=options.theme==='isles', highlands=options.theme==='highlands';
    const geometria=options.theme==='geometria';
    const infinity=options.theme==='infinity';
    const centeredCamera=mesa||isles||highlands||geometria||infinity;
    const ctx=canvas.getContext('2d',{alpha:false});
    if (!art || !ctx) throw new Error('The explorable realm needs a 2D canvas and its artwork.');
    const walkable=(x,z)=>x>=-LIMIT.x && x<=LIMIT.x && z>=-LIMIT.z && z<=LIMIT.z && art.isWalkable(x,z);
    let graph=makeNavigator(walkable);
    const spawn=options.spawn || {x:0,z:5};
    const initial=options.initial || {};
    const saved={x:finite(initial.x,spawn.x),z:finite(initial.z,spawn.z)};
    // A camera save can outlive a bridge save. Start on the accessible bank in that case.
    function canStandAt(point) {
      return walkable(point.x,point.z) && (!mesa || graph.clear(spawn,point) || !!graph.route(spawn,point));
    }
    const player=canStandAt(saved)?saved:{...spawn};
    let playerYaw=0, yaw=finite(initial.yaw,infinity ? .18 : geometria ? .24 : highlands ? .10 : isles ? .28 : START_YAW), targetYaw=yaw;
    let zoom=clamp(finite(initial.zoom,1),.75,2), targetZoom=zoom;
    let entities=options.entities || [], activeIds=new Set(entities.filter(e=>e.active).map(e=>e.id));
    const buildTerrain=()=>art.terrain().filter(f=>f.v?.length>=3).map(prepareFace);
    let world=buildTerrain(), mesaFrame=null;
    let width=0,height=0,dpr=1,scale=16,tx=0,ty=0;
    let camX=0,camZ=centeredCamera?0:-0.85, sin=Math.sin(yaw),cos=Math.cos(yaw);
    let projectedYaw=Infinity,bands=[],cacheReadyAt=0,nextCache=0;
    let frame=0,dead=false,dirty=true,near=null,hover=null;
    let nextVisit=null,path=[],direction=null,moving=false;
    let lastSaved=0,needsSave=false, lastTick=0,lastPaint=0,walkTime=0;
    let hoverZones=[],groundMark=null,press=null;
    const keys=new Set(),pointers=new Map();
    const reduced = !!options.reducedMotion || !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const previousTouch=canvas.style.touchAction;
    canvas.style.touchAction='none';
    let addedTabIndex=false;
    if(!canvas.hasAttribute('tabindex')) {canvas.tabIndex=0;addedTabIndex=true;}
    const listeners=[];
    function listen(el,type,fn,opts) {el.addEventListener(type,fn,opts);listeners.push(()=>el.removeEventListener(type,fn,opts));}

    function resize() {
      const rect=canvas.getBoundingClientRect();
      width=Math.max(1,rect.width);height=Math.max(1,rect.height);
      dpr=Math.min(1.6,window.devicePixelRatio || 1);
      canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
      projectedYaw=Infinity;dirty=true;
    }
    const observer=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;
    observer?.observe(canvas);
    listen(window,'resize',resize); resize();

    function persist(force=false) {
      const t=performance.now();
      if (!needsSave || (!force && t-lastSaved<650)) return;
      needsSave=false;lastSaved=t;
      options.onMove?.({x:player.x,z:player.z,yaw,zoom});
    }
    function lookup(id) {return entities.find(e=>e.id===id);}
    function updateNear() {
      let found=null, smallest=2.15;
      for(const e of entities) {
        const d=distance(player,e);
        if(d<smallest && graph.clear(player,e)) {smallest=d;found=e.id;}
      }
      if(found!==near){near=found;dirty=true;options.onNear?.(near);}
    }
    function stopPath() {path=[];nextVisit=null;groundMark=null;}
    function refreshWorld() {
      stopPath();
      graph=makeNavigator(walkable);
      world=buildTerrain();
      bands=[];
      projectedYaw=Infinity;
      nextCache=0;
      mesaFrame=null;
      dirty=true;
      if (!canStandAt(player)) {
        player.x=spawn.x;
        player.z=spawn.z;
        needsSave=true;
        persist(true);
      }
      updateNear();
    }
    function touchEntity(id,returnFocus=canvas) {
      const entity=lookup(id);
      if(!entity || distance(player,entity)>2.15 || !graph.clear(player,entity)) return;
      stopPath();moving=false;direction=null;keys.clear();
      persist(true);options.onInteract?.(id,returnFocus);
    }
    function goTo(id,returnFocus) {
      const target=lookup(id);
      if(!target) return false;
      if(distance(player,target)<=1.85 && graph.clear(player,target)) {touchEntity(id,returnFocus);return true;}
      const next=graph.route(player,{x:target.x,z:target.z});
      if(!next?.length) return false;
      direction=null;keys.clear();path=next;nextVisit={id,returnFocus};groundMark={x:target.x,z:target.z};dirty=true;
      return true;
    }
    function interact(){updateNear();if(near)touchEntity(near);}
    function rotate(sign){targetYaw+=Math.sign(sign)*Math.PI/4;dirty=true;needsSave=true;}
    function zoomBy(sign){targetZoom=clamp(targetZoom+Math.sign(sign)*0.18,.75,2);dirty=true;needsSave=true;}
    function setEntities(next){entities=Array.isArray(next)?next:[];if(nextVisit&&!lookup(nextVisit.id))stopPath();updateNear();dirty=true;}
    function setActive(ids){activeIds=new Set(Array.isArray(ids)?ids:ids?[ids]:[]);dirty=true;}
    function move(next){direction=next || null;if(next)stopPath();dirty=true;}
    function toScreen(x,y,z) {return {x:tx+scale*(cos*x-sin*z),y:ty+scale*((sin*x+cos*z)*SIN_PITCH-y*COS_PITCH)};}
    function fromScreen(x,y) {
      const u=(x-tx)/scale,v=(y-ty)/(scale*SIN_PITCH);
      return {x:u*cos+v*sin,z:-u*sin+v*cos};
    }
    function screenXY(e) {const b=canvas.getBoundingClientRect();return {x:e.clientX-b.left,y:e.clientY-b.top};}
    function targetAt(point) {
      let best=null,bestScore=Infinity;
      for(const z of hoverZones) {
        const dx=(point.x-z.x)/z.rx,dy=(point.y-z.y)/z.ry;
        const d=dx*dx+dy*dy;
        if(d<=1 && d<bestScore) {best=z.id;bestScore=d;}
      }
      return best;
    }
    function pinGround(p) {
      const next=graph.route(player,p);
      if(!next?.length) return;
      stopPath();path=next;groundMark=path[path.length-1];dirty=true;
    }
    function onPointerDown(e) {
      if(e.button!==0 && e.pointerType==='mouse')return;
      canvas.focus({preventScroll:true});
      const p=screenXY(e);pointers.set(e.pointerId,p);
      canvas.setPointerCapture?.(e.pointerId);
      if(pointers.size===1)press={id:e.pointerId,start:p,last:p,drag:false,mode:'tap'};
      else if(pointers.size===2){const [a,b]=[...pointers.values()];press={mode:'pinch',start:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y)),zoom:targetZoom};}
    }
    function onPointerMove(e) {
      const p=screenXY(e);
      if(!pointers.has(e.pointerId)) {
        const next=targetAt(p);
        if(next!==hover){hover=next;dirty=true;}
        return;
      }
      pointers.set(e.pointerId,p);
      if(!press)return;
      if(press.mode==='pinch'&&pointers.size===2){
        const [a,b]=[...pointers.values()];
        targetZoom=clamp(press.zoom*Math.hypot(a.x-b.x,a.y-b.y)/press.start,.75,2);dirty=true;needsSave=true;return;
      }
      if(press.mode==='tap'&&press.id===e.pointerId){
        if(Math.hypot(p.x-press.start.x,p.y-press.start.y)>8)press.drag=true;
        if(press.drag){targetYaw+=(p.x-press.last.x)*.006;dirty=true;needsSave=true;}
        press.last=p;
      }
    }
    function releasePointer(e,cancelled=false) {
      const p=screenXY(e);
      if(press && press.mode==='tap' && !press.drag && !cancelled){
        const id=targetAt(p);
        if(id) {
          if(!goTo(id)) options.onBlocked?.(id);
        } else pinGround(fromScreen(p.x,p.y));
      }
      pointers.delete(e.pointerId);press=null;
    }
    listen(canvas,'pointerdown',onPointerDown);
    listen(canvas,'pointermove',onPointerMove);
    listen(canvas,'pointerup',e=>releasePointer(e));
    listen(canvas,'pointercancel',e=>releasePointer(e,true));
    listen(canvas,'pointerleave',()=>{hover=null;dirty=true;});
    const directions={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right'};
    function mayWalk(e) {
      const el=e.target;
      if(e.altKey||e.metaKey||e.ctrlKey||document.querySelector('dialog[open]'))return false;
      if(el===canvas)return true;
      return (el===document.body || el===document.documentElement || el===document.querySelector('main')) && canvas.isConnected;
    }
    listen(window,'keydown',e=>{
      if(!mayWalk(e))return;
      if(directions[e.code]) {
        e.preventDefault();stopPath();keys.add(e.code);dirty=true;
      }else if(['KeyQ','KeyE','Equal','NumpadAdd','Minus','NumpadSubtract','Space','Enter'].includes(e.code)){
        e.preventDefault();if(e.repeat)return;
        if(e.code==='KeyQ'||e.code==='KeyE')rotate(e.code==='KeyQ'?-1:1);
        else if(e.code==='Space'||e.code==='Enter')interact();
        else zoomBy(e.code==='Equal'||e.code==='NumpadAdd'?1:-1);
      }
    });
    listen(window,'keyup',e=>keys.delete(e.code));
    listen(window,'blur',()=>{keys.clear();direction=null;press=null;pointers.clear();persist(true);});
    listen(document,'visibilitychange',()=>{if(document.hidden){keys.clear();direction=null;persist(true);}lastTick=0;dirty=true;});
    function update(dt) {
      let dx=0,dz=0;
      const input=new Set([...keys].map(k=>directions[k]));
      if(direction)input.add(direction);
      if(input.size) {
        const side=Number(input.has('right'))-Number(input.has('left'));
        const forward=Number(input.has('down'))-Number(input.has('up'));
        dx=side*cos+forward*sin;dz=-side*sin+forward*cos;
      } else if(path.length) {
        while(path.length && distance(player,path[0])<=.075)path.shift();
        if(path.length){dx=path[0].x-player.x;dz=path[0].z-player.z;}
      }
      const magnitude=Math.hypot(dx,dz);
      const step=Math.min(5.8*dt,input.size?Infinity:magnitude);
      const prev={...player};
      if(magnitude>0&&step>0) {
        dx=dx/magnitude*step;dz=dz/magnitude*step;
        if(walkable(player.x+dx,player.z+dz)){player.x+=dx;player.z+=dz;}
        else if(walkable(player.x+dx,player.z)){player.x+=dx;}
        else if(walkable(player.x,player.z+dz)){player.z+=dz;}
        else if(!input.size)stopPath();
      }
      const moved=distance(prev,player)>.0001;
      if(moved){playerYaw=Math.atan2(player.x-prev.x,player.z-prev.z);walkTime+=dt;needsSave=true;dirty=true;}
      if(moving!==moved)dirty=true;
      moving=moved;
      if(moved||nextVisit)updateNear();
      const target=nextVisit && lookup(nextVisit.id);
      if(target && distance(player,target)<1.5 && graph.clear(player,target)) {
        playerYaw=Math.atan2(target.x-player.x,target.z-player.z);
        touchEntity(target.id,nextVisit.returnFocus);
      } else if(!path.length && (groundMark||nextVisit)){stopPath();dirty=true;}
      const ease=reduced?1:1-Math.exp(-dt*12);
      const wasYaw=yaw,wasZoom=zoom;
      yaw+= (targetYaw-yaw)*ease;zoom+=(targetZoom-zoom)*ease;
      if(Math.abs(targetYaw-yaw)<.001)yaw=targetYaw;
      if(Math.abs(targetZoom-zoom)<.001)zoom=targetZoom;
      sin=Math.sin(yaw);cos=Math.cos(yaw);
      const aspect=width/height;
      // At phone widths the player carries the camera further across the village.
      const follow=clamp((1.35-aspect)*.83+.22,.18,.84) + Math.max(0,zoom-1)*.15;
      const targetX=player.x*follow;
      const targetZ=centeredCamera ? player.z*follow : -.9+(player.z-5)*follow;
      const camEase=reduced?1:1-Math.exp(-dt*4);
      const newX=camX+(targetX-camX)*camEase,newZ=camZ+(targetZ-camZ)*camEase;
      if(Math.abs(newX-camX)+Math.abs(newZ-camZ)>.0003 || wasYaw!==yaw || wasZoom!==zoom)dirty=true;
      camX=newX;camZ=newZ;
      if(wasYaw!==yaw || wasZoom!==zoom)needsSave=true;
      persist();
    }
    function setTransform() {ctx.setTransform(dpr*scale,0,0,dpr*scale,dpr*tx,dpr*ty);}
    function emitDynamic(list, faces, anchor) {
      if(!faces)return;
      for(const f of faces) {
        if(f.v?.length>=3)list.push(projectFace(prepareFace(f),sin,cos,anchor));
      }
    }
    function ring(x,z,r,ink,y=.115,thick=.075) {
      const result=[],sides=24;
      for(let i=0;i<sides;i++) {
        const a=Math.PI*2*i/sides,b=Math.PI*2*(i+1)/sides;
        const vertex=(t,k)=>[x+Math.cos(t)*k,y,z+Math.sin(t)*k];
        result.push({v:[vertex(a,r),vertex(b,r),vertex(b,r-thick),vertex(a,r-thick)],c:ink,lit:false,layer:-.5});
      }
      return result;
    }
    function shadow(x,z,rx,rz) {
      return {v:Array.from({length:16},(_,i)=>{
        const a=Math.PI*2*i/16;return [x+.15+Math.cos(a)*rx,.103,z+.04+Math.sin(a)*rz];
      }),c:'rgba(52,64,46,.22)',lit:false,layer:-.7};
    }
    function labelBox(text,x,y,important,marked) {
      const fontSize=width<480?11:12;
      ctx.font='650 '+fontSize+'px "Avenir Next","Segoe UI",sans-serif';
      const pad=important?9:7,boxH=fontSize+9,r=boxH/2;
      const boxW=Math.ceil(ctx.measureText(text).width)+pad*2+(marked?12:0);
      const left=x-boxW/2, top=y-boxH;
      ctx.fillStyle=infinity ? (important?'#59477a':'rgba(43,47,76,.96)') : geometria ? (important?'#22695c':'rgba(53,83,68,.94)') : highlands ? (important?'#364b67':'rgba(57,72,91,.94)') : isles ? (important?'#164c58':'rgba(30,66,78,.93)') :
        mesa ? (important?'#573b30':'rgba(69,47,43,.92)') : (important?'#2b4836':'rgba(44,62,47,.89)');
      ctx.strokeStyle=important?'#f1cf76':'rgba(255,246,208,.72)';
      ctx.lineWidth=important?1.6:.85;
      ctx.beginPath();
      ctx.moveTo(left+r,top);ctx.lineTo(left+boxW-r,top);ctx.arcTo(left+boxW,top,left+boxW,top+r,r);
      ctx.arcTo(left+boxW,top+boxH,left+boxW-r,top+boxH,r);
      ctx.lineTo(left+r,top+boxH);ctx.arcTo(left,top+boxH,left,top+boxH-r,r);ctx.arcTo(left,top,left+r,top,r);ctx.closePath();
      ctx.fill();ctx.stroke();
      if(marked){
        const mx=left+pad+3,my=top+boxH*.5;
        ctx.fillStyle='#efc96e';ctx.beginPath();ctx.moveTo(mx,my-4);ctx.lineTo(mx+3.5,my);ctx.lineTo(mx,my+4);ctx.lineTo(mx-3.5,my);ctx.closePath();ctx.fill();
      }
      ctx.fillStyle=important?'#fff0c4':'#fff8e4';
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillText(text,x+(marked?5:0),top+boxH/2+.5);
      return {x,y:top+boxH/2,rx:boxW/2+3,ry:boxH/2+4};
    }
    function drawLabels() {
      hoverZones=[];
      const labels=[];
      for(const e of entities) {
        const npc=e.type==='npc', station=e.type==='station';
        const labelHeight=finite(e.labelHeight,station?2.05:npc?2.6:.92);
        const feet=toScreen(e.x,.12,e.z),head=toScreen(e.x,labelHeight,e.z);
        if(feet.x< -70 || feet.x>width+70 || head.y>height+30 || feet.y<0)continue;
        const radius=Math.max(width<520?15:12,scale*(station?.94:npc?.62:.60));
        hoverZones.push({id:e.id,x:feet.x,y:(feet.y+head.y)/2,rx:radius,ry:Math.max(14,(feet.y-head.y)/2+6)});
        const active=activeIds.has(e.id);
        if(npc||station||hover===e.id)labels.push({e,active,head,npc});
      }
      // Draw the selected character's name last if two labels cross.
      labels.sort((a,b)=>Number(a.active)-Number(b.active) || a.head.y-b.head.y);
      const placed=[];
      for(const {e,active,head,npc} of labels) {
        let y=head.y-6;
        for(const p of placed)if(Math.abs(p.x-head.x)<43&&Math.abs(p.y-y)<19)y=p.y-20;
        const name=npc ? (e.label||e.kind||e.id).split(/[ ,·]/)[0] : e.label || e.type;
        const box=labelBox(name,head.x,y,active||e.id===hover,active);
        placed.push({x:head.x,y});
        hoverZones.push({...box,id:e.id});
      }
      canvas.style.cursor=press?.drag?'grabbing':hover?'pointer':'crosshair';
    }
    function drawWorld(dynamic,time) {
      const viewport={
        x0:-tx/scale-.2,y0:-ty/scale-.2,x1:(width-tx)/scale+.2,y1:(height-ty)/scale+.2
      };
      const visible=f=>f.x1>=viewport.x0&&f.x0<=viewport.x1&&f.y1>=viewport.y0&&f.y0<=viewport.y1;
      function paint(f){if(visible(f))paintFace(ctx,f);}
      if(time>cacheReadyAt && nextCache<bands.length) {
        const until=performance.now()+5;
        do {
          const b=bands[nextCache++];
          if(b.faces.length>6)cacheBand(b,Math.min(scale*dpr,45));
        }while(nextCache<bands.length&&performance.now()<until);
      }
      let i=0;
      dynamic.sort(orderFaces);
      for(const band of bands) {
        while(i<dynamic.length && (dynamic[i].layer<band.layer || dynamic[i].layer===band.layer && dynamic[i].depth<band.min))paint(dynamic[i++]);
        if(!visible(band))continue;
        const intersects=i<dynamic.length && dynamic[i].layer===band.layer && dynamic[i].depth<=band.max;
        if(band.image && !intersects){
          const b=band.image;ctx.drawImage(b.image,b.x,b.y,b.w,b.h);
        }else{
          for(const face of band.faces){
            while(i<dynamic.length && orderFaces(dynamic[i],face)<0)paint(dynamic[i++]);
            paint(face);
          }
        }
      }
      while(i<dynamic.length)paint(dynamic[i++]);
    }
    function draw(t) {
      // Use a closer camera on narrow screens; automatic tracking keeps all stations visitable.
      if(Math.abs(yaw-projectedYaw)>.001 || !Number.isFinite(projectedYaw)) {
        bands=assembleBands(world.map(f=>projectFace(f,sin,cos)));
        projectedYaw=yaw;nextCache=0;cacheReadyAt=t+150;
        if(mesa && bands.length) {
          // Include cliff walls and river in the overview. Phones follow the traveler more closely.
          const left=Math.min(...bands.map(b=>b.x0)), right=Math.max(...bands.map(b=>b.x1));
          const top=Math.min(...bands.map(b=>b.y0)), bottom=Math.max(...bands.map(b=>b.y1));
          mesaFrame={x:(left+right)/2,y:(top+bottom)/2,w:right-left,h:bottom-top};
        }
      }
      if(mesaFrame) {
        const horizontalSpan=width/height>1.4 ? mesaFrame.w+3 : Math.min(mesaFrame.w+3,30);
        scale=Math.min(width/horizontalSpan,height/(mesaFrame.h+2.2))*zoom;
        tx=width*.5-(mesaFrame.x+cos*camX-sin*camZ)*scale;
        ty=height*.53-(mesaFrame.y+(sin*camX+cos*camZ)*SIN_PITCH)*scale;
      } else if(isles||highlands||geometria||infinity) {
        const horizontalSpan=width/height>1.45?38:Math.min(38,24+Math.max(0,width/height-.8)*12);
        scale=Math.min(width/horizontalSpan,height/(highlands?21.2:19.3))*zoom;
        tx=width*.5-(cos*camX-sin*camZ)*scale;
        ty=height*(infinity?.63:highlands?.65:geometria?.60:.57)-(sin*camX+cos*camZ)*SIN_PITCH*scale;
      } else {
        scale=Math.min(height/22.8,Math.max(width/44.9,Math.min(width/23.0,height/27,15.0)))*zoom;
        tx=width*.5-(cos*camX-sin*camZ)*scale;
        ty=height*(width/height>1.7?.525:.60)-(sin*camX+cos*camZ)*SIN_PITCH*scale;
      }
      ctx.setTransform(dpr,0,0,dpr,0,0);
      (art.background || sky)(ctx,width,height,yaw);
      setTransform();
      const clock=reduced?0:t/1000;
      const dynamic=[];
      emitDynamic(dynamic,art.scenery(clock));
      if(groundMark && !nextVisit) emitDynamic(dynamic,ring(groundMark.x,groundMark.z,.47,'#fff1b2'));
      for(const e of entities) {
        const npc=e.type==='npc', station=e.type==='station', active=activeIds.has(e.id);
        if(!station)emitDynamic(dynamic,[shadow(e.x,e.z,npc?.62:.53,npc?.38:.32)]);
        if(active || e.id===hover)emitDynamic(dynamic,ring(e.x,e.z,npc?.88:.66,active?'#fff1a2':'#eeeed3',.14,.10));
        // Stations (ruler, bench, scale, depot) are modeled in the permanent landscape.
        if(station)continue;
        const faces=npc ? art.actor(e.kind,e.x,e.z,.28,clock,false) : art.item(e.type,e.x,e.z,clock);
        emitDynamic(dynamic,faces,[e.x,e.z]);
      }
      emitDynamic(dynamic,[shadow(player.x,player.z,.62,.36)]);
      emitDynamic(dynamic,ring(player.x,player.z,.65,'#f8f1ce',.105,.08));
      emitDynamic(dynamic,art.actor('hero',player.x,player.z,playerYaw,reduced?0:walkTime,moving&&!reduced),[player.x,player.z]);
      drawWorld(dynamic,t);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      drawLabels();
      dirty=false;
    }

    function loop(t) {
      if(dead)return;
      frame=requestAnimationFrame(loop);
      if(document.hidden)return;
      const dt=lastTick?Math.min(.075,(t-lastTick)/1000):.016;
      lastTick=t;
      update(dt);
      if(t-lastPaint >= (dirty?29:75) && (dirty||!reduced||nextCache<bands.length)) {
        draw(t);lastPaint=t;
      }
    }
    function destroy() {
      if(dead)return;
      dead=true;persist(true);cancelAnimationFrame(frame);
      observer?.disconnect();listeners.forEach(fn=>fn());
      canvas.style.touchAction=previousTouch;canvas.style.cursor='';
      if(addedTabIndex)canvas.removeAttribute('tabindex');
      bands=[];world=[];entities=[];keys.clear();pointers.clear();path=[];
    }
    updateNear();
    draw(performance.now());
    frame=requestAnimationFrame(loop);
    return {goTo,interact,rotate,zoomBy,move,setEntities,setActive,resize,refreshWorld,destroy};
  }
  window.mountMathlandsScene=mountMathlandsScene;
  window.mountNumberwoodScene=mountMathlandsScene;
})();
