// Geometria's working temple court. The solids on the bench and in their sockets
// come from the same face and vertex records the child handles in the workshop.
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const stone = '#e2c99e', lightStone = '#f6e6c4', shadeStone = '#b79c76';
  const teal = '#287f77', darkTeal = '#235954', gold = '#e6ad52', clay = '#c58764';
  const leaves = ['#497e63','#609671','#72a077','#88ad74'];
  function ring(x,y,z,rx,rz,n=8,yaw=Math.PI/8) {
    return Array.from({length:n},(_,i) => {
      const a=yaw+i*TAU/n;
      return [x+rx*Math.cos(a),y,z+rz*Math.sin(a)];
    });
  }
  function mesh(out,x=0,z=0,base=0,layer=0) {
    const anchor=[x,z];
    function poly(v,c,lit=true) {
      out.push({v:v.map(([a,y,b])=>[a+x,y+base,b+z]),c,lit,layer,anchor:layer===0?anchor:undefined});
    }
    function sides(lo,hi,colors) {
      lo.forEach((p,i)=>{
        const j=(i+1)%lo.length;
        poly([p,hi[i],hi[j],lo[j]],Array.isArray(colors)?colors[i%colors.length]:colors);
      });
    }
    function box(a,y,b,w,h,d,c) {
      const lo=[[a-w/2,y,b-d/2],[a+w/2,y,b-d/2],[a+w/2,y,b+d/2],[a-w/2,y,b+d/2]];
      const hi=lo.map(([u,v,k])=>[u,v+h,k]);
      sides(lo,hi,c); poly(hi,c);
    }
    function turn(a,b,profile,colors,n=8,yaw=.25) {
      let last;
      profile.forEach(([y,r,d=r],i)=>{
        const next=ring(a,y,b,r,d,n,yaw);
        if(last)sides(last,next,Array.isArray(colors)?colors[(i-1)%colors.length]:colors);
        last=next;
      });
      poly(last,Array.isArray(colors)?colors.at(-1):colors);
    }
    function beam(p,q,r,c,n=5) {
      const [dx,dy,dz]=q.map((v,i)=>v-p[i]),len=Math.hypot(dx,dy,dz),xz=Math.hypot(dx,dz);
      if(len<.001)return;
      const u=xz?[dz/xz,0,-dx/xz]:[1,0,0];
      const v=[dy*u[2]/len,(dz*u[0]-dx*u[2])/len,-dy*u[0]/len];
      const [lo,hi]=[p,q].map(pt=>Array.from({length:n},(_,i)=>pt.map((val,j)=>val+r*(u[j]*Math.cos(i*TAU/n)+v[j]*Math.sin(i*TAU/n)))));
      sides(lo,hi,c);poly(hi,c);
    }
    return {poly,sides,box,turn,beam};
  }
  const outline=[[-15.7,.5],[-14.9,-4.8],[-11.7,-8.4],[-7.6,-10.4],[-3.5,-10.85],[2.3,-11.2],[8.7,-10.35],[13.3,-8.4],[15.5,-5.1],[16.0,-1.0],[15.25,4.4],[12.5,7.55],[8.6,9.3],[3.4,10.1],[-2.4,10.3],[-7.6,9.4],[-11.8,7.8],[-14.6,5]];
  function onIsland(x,z) {
    let inside=false;
    for(let i=0,j=outline.length-1;i<outline.length;j=i++){
      const [a,b]=outline[i],[c,d]=outline[j];
      if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
    }
    return inside;
  }
  function island(out) {
    const m=mesh(out,0,0,0,-9);
    const rims=[[-2.0,.94],[-1.34,1.005],[-.72,1.02],[-.22,1.012],[0,1]];
    const strata=[['#879887','#93a08a','#89988c'],['#b3a187','#c0ad8c','#b9a68f'],['#ceba94','#d6bd98','#cdb690'],['#a0b77f','#a9bd84']];
    const path=([y,s])=>outline.map(([x,z])=>[x*s,y,z*s]);
    for(let i=1;i<rims.length;i++)m.sides(path(rims[i-1]),path(rims[i]),strata[i-1]);
    m.poly(path(rims.at(-1)),'#a9ba83',false);
    const turf=mesh(out,0,0,0,-8);
    for(let i=0;i<outline.length;i++) {
      const p=outline[i],q=outline[(i+1)%outline.length];
      turf.poly([[p[0],.01,p[1]],[q[0],.01,q[1]],[q[0]*.72,.01,q[1]*.79],[p[0]*.75,.01,p[1]*.80]],['#99b17d','#a3b77d','#a0b781'][i%3],false);
    }
  }
  function path(out,points,width=1.65) {
    const m=mesh(out,0,0,0,-5);
    const edges=points.map(([x,z],i)=>{
      const p=points[Math.max(0,i-1)],q=points[Math.min(points.length-1,i+1)];
      const dx=q[0]-p[0],dz=q[1]-p[1],len=Math.hypot(dx,dz);
      return [-1,1].map(s=>[x+s*dz/len*width/2,.03,z-s*dx/len*width/2]);
    });
    for(let i=1;i<edges.length;i++)m.poly([edges[i-1][0],edges[i][0],edges[i][1],edges[i-1][1]],'#d9c8a1',false);
  }
  function floor(out,x,z,r,inner,band,n=8) {
    const m=mesh(out,x,z,0,-4),outer=ring(0,.052,0,r,r,n),rim=ring(0,.054,0,r-.18,r-.18,n);
    m.poly(outer,band,false);m.poly(rim,inner,false);
  }
  function groundTile(out,x,z,shape,size,color,angle=0) {
    const m=mesh(out,x,z,0,-2);
    const vertices=shape==='triangle'?[[-.59,.40],[0,-.62],[.59,.40]]:shape==='rectangle'?[[-.72,-.35],[.72,-.35],[.72,.35],[-.72,.35]]:[[-.48,-.48],[.48,-.48],[.48,.48],[-.48,.48]];
    m.poly(vertices.map(([u,v])=>[size*(u*Math.cos(angle)-v*Math.sin(angle)),.065,size*(v*Math.cos(angle)+u*Math.sin(angle))]),color,false);
  }
  function court(out) {
    floor(out,-9,3.5,3.23,'#eee0bc','#b8996d',12);
    const m=mesh(out,-9,3.5,0,-3);
    const a=ring(0,.06,0,2.63,2.63,12),b=ring(0,.06,0,2.40,2.40,12);
    for(let i=0;i<12;i++){const j=(i+1)%12;m.poly([a[i],a[j],b[j],b[i]],i%2?teal:clay,false);}
    for(let i=0;i<8;i++){const t=i*Math.PI/4;
      groundTile(out,-9+1.73*Math.sin(t),3.5+1.73*Math.cos(t),i%2?'triangle':'square',.74,i%2?teal:clay,-t);
    }
    groundTile(out,-9,3.5,'square',1.29,'#a8c5a5',Math.PI/4);
    // Freestanding fragments suggest the earlier colonnade without hiding the scholar.
    for(const [x,z,h] of [[-12,.8,2.5],[-10.2,-.02,1.58],[-8.45,-.19,2.9]])column(out,x,z,h,.34,true);
    const relief=mesh(out,-11.38,-1.45);
    relief.box(0,0,0,2.95,.25,.95,shadeStone);
    relief.box(0,.25,0,2.7,1.35,.56,stone);
    relief.box(0,1.55,0,2.94,.19,.77,lightStone);
    cartouche(relief,-.77,1,.29,'square',.38,teal);
    cartouche(relief,0,1,.29,'triangle',.41,clay);
    cartouche(relief,.78,1,.29,'rectangle',.38,teal);
  }
  function cartouche(m,x,y,z,kind,r,col) {
    const vv=kind==='triangle'?[[0,1],[-1,-.78],[1,-.78]]:kind==='rectangle'?[[-1,-.57],[1,-.57],[1,.57],[-1,.57]]:[[-.77,-.77],[.77,-.77],[.77,.77],[-.77,.77]];
    m.poly(vv.map(([u,v])=>[x+r*u,y+r*v,z]),col,false);
  }
  function column(out,x,z,h,r,broken=false) {
    const m=mesh(out,x,z);
    m.box(0,0,0,2.7*r,.17,2.7*r,shadeStone);
    m.turn(0,0,[[.17,r*1.28],[.32,r*1.13],[.42,r*1.03],[h-.16,r*.86],[h-.12,r*.88]],stone,8);
    if(broken) {
      const rim=ring(0,h-.12,0,r*.88,r*.88,8,.25);
      const jag= rim.map(([u,y,v],i)=>[u,y+(i===1?.30:i===2?.22:i===6?.11:.02),v]);
      m.sides(rim,jag,stone);m.poly(jag,lightStone);
    } else {
      m.turn(0,0,[[h-.22,r*.90],[h-.12,r*1.13],[h,r*1.33]],teal);
      m.box(0,h-.01,0,2.75*r,.17,2.75*r,lightStone);
    }
  }
  const pools=[[-4.63,-.99,2.25,3.42],[2.45,6.57,4.30,2.0]];
  function waterGarden(out,x,z,w,d) {
    const g=mesh(out,x,z,0,-3);
    function basinLoop(width,depth,y) {
      const a=width/2,b=depth/2,k=.34;
      return [[-a+k,-b],[a-k,-b],[a,-b+k],[a,b-k],[a-k,b],[-a+k,b],[-a,b-k],[-a,-b+k]].map(([u,v])=>[u,y,v]);
    }
    g.poly(basinLoop(w+.59,d+.59,.077),shadeStone,false);
    g.poly(basinLoop(w+.40,d+.40,.104),lightStone,false);
    g.poly(basinLoop(w,d,.118),'#73b9ae',false);
    for(let i=0;i<6;i++){
      const a=(i*37%13/13-.49)*w,b=(i*19%11/11-.5)*d;
      g.poly([[a-.17,.131,b],[a+.14,.131,b-.045],[a+.26,.131,b],[a-.06,.131,b+.035]],'#aad7c4',false);
    }
    for(const [a,b] of [[-.30,.22],[.21,-.33]]) {
      g.poly(ring(w*a,.138,d*b,.19,.13,7),'#80aa74',false);
      g.poly(ring(w*a-.085,.142,d*b+.03,.066,.06,5),'#f8e1bd',false);
    }
  }
  function cypress(out,x,z,height) {
    const m=mesh(out,x,z);
    m.turn(0,0,[[0,.13],[height*.31,.09]],'#947b56',6);
    m.turn(0,0,[[height*.14,.16],[height*.29,height*.14],[height*.54,height*.12],[height*.78,height*.075],[height,.025]],['#426f5b','#52845f','#63936b','#80a371'],7);
  }
  function fig(out,x,z,scale) {
    const m=mesh(out,x,z);
    m.turn(0,0,[[0,.21*scale],[.69*scale,.128*scale]],'#91785b',6);
    for(const [u,h,v,r] of [[-.34,1.32,.08,.73],[.39,1.42,.13,.73],[.08,1.70,-.24,.79]]) {
      m.beam([0,.52*scale,0],[u*scale,h*scale,v*scale],.09*scale,'#91785b');
      m.turn(u*scale,v*scale,[[h*scale-r*.48*scale,r*.57*scale],[h*scale,r*scale],[h*scale+r*.49*scale,r*.70*scale],[h*scale+r*.66*scale,r*.26*scale]],leaves,7);
    }
  }
  const treeSites=[[-13.9,-2.8,3.05],[-12.4,-5.6,3.9],[-7.05,-7.75,3.35],[-5.85,-8.25,4.02],[-3.8,-8.8,2.95],[4.52,-8.65,3.75],[6.04,-7.9,4.22],[13.7,-5.35,3.55],[13.95,-3.75,2.95],[13,4.1,3.03],[-12.36,5.7,2.62]];
  const figSites=[[-13.1,2.7,1.03],[-7.8,-4.07,1.25],[3.97,-2.55,.90],[12.6,6.02,.85],[-5.95,7.08,1.04]];
  const trunks=[...treeSites,...figSites];
  function amphora(out,x,z,size) {
    const m=mesh(out,x,z);
    m.turn(0,0,[[0,.19*size],[.10*size,.19*size],[.38*size,.32*size],[.67*size,.26*size],[.73*size,.14*size],[.86*size,.13*size],[.90*size,.18*size]],clay,8);
    m.turn(0,0,[[.43*size,.306*size],[.48*size,.297*size]],'#ecd1a6',8);
    m.poly(ring(0,.905*size,0,.125*size,.125*size,8),'#7e654e',false);
    for(const s of [-1,1]){
      m.beam([s*.12*size,.74*size,0],[s*.34*size,.66*size,0],.038*size,'#b48560',4);
      m.beam([s*.34*size,.66*size,0],[s*.28*size,.46*size,0],.038*size,'#b48560',4);
    }
  }
  function gardenDetails(out) {
    // A runnel carries water from the lower basin over the edge of the rock terrace.
    const channel=mesh(out,2.10,8.75,0,-6);
    channel.box(0,.018,0,.69,.056,2.90,shadeStone);
    channel.box(0,.077,0,.40,.008,2.91,'#7cb5a8');
    const fall=mesh(out,2.10,10.18,0,-7);
    fall.poly([[-.21,.06,0],[.21,.06,0],[.19,-.74,.14],[.25,-1.86,.055],[-.22,-1.86,.08],[-.18,-.76,.11]],'#8fbeb1',false);
    fall.poly([[-.12,.06,.014],[-.06,.06,.014],[-.10,-.74,.15],[-.06,-1.84,.09],[-.13,-1.84,.09]],'#c5decb',false);
    const fountain=mesh(out,-4.63,-1.68);
    fountain.turn(0,0,[[.13,.27],[.26,.18],[.43,.13],[.46,.24],[.65,.46],[.72,.48]],stone);
    fountain.poly(ring(0,.73,0,.36,.36,8),'#77b4a5',false);
    fountain.turn(0,0,[[.74,.085],[1.02,.12],[1.16,.025]],['#a3cfbc','#c5deca'],6);
    for(const [x,z,s] of [[-11.98,2.54,.95],[-11.52,2.24,.69],[-2.36,-5.75,.73],[4.97,-4.12,.89],[11.59,1.68,.87],[11.99,1.84,.55]])amphora(out,x,z,s);
    // Ferns along the beds and slate stepping stones keep paths easy to follow.
    for(const [x,z,angle] of [[-6.3,3.95,.03],[-3.20,3.82,-.04],[-2.49,3.80,-.04],[2.97,3.59,.02],[3.69,3.62,.02],[.25,.25,1.5],[.23,-.43,1.55],[-5.83,-3.56,-.62],[5.95,3.66,.08]]) {
      groundTile(out,x,z,'rectangle',.44,'#ecdfbc',angle);
    }
  }
  function herb(out,x,z,n) {
    const m=mesh(out,x,z);
    for(let i=0;i<5;i++){
      const a=2.399*i+n,h=.18+.13*((n+i)%3)/2;
      const u=.23*Math.cos(a),v=.23*Math.sin(a);
      m.poly([[u-.055,0,v],[u+.055,0,v],[u+.17*Math.cos(a),h,v+.17*Math.sin(a)]],leaves[(i+n)%4],false);
      if((i+n)%3===0)m.poly([[u-.067,h,v],[u,h+.09,v],[u+.067,h,v],[u,h-.06,v]],'#e7b278',false);
    }
  }
  function arch(out,x,z,w,h,thick) {
    const m=mesh(out,x,z),r=w/2-thick;
    const spring=h-w/2;
    for(const sign of [-1,1]){
      m.box(sign*(w/2-thick/2),0,0,thick,spring,.76,stone);
      m.box(sign*(w/2-thick/2),spring-.12,0,thick+.16,.14,.9,lightStone);
    }
    for(let i=0;i<7;i++){
      const a=i*Math.PI/7+.010,b=(i+1)*Math.PI/7-.010;
      const pts=[[r,a],[w/2,a],[w/2,b],[r,b]].map(([rad,t])=>[rad*Math.cos(t),spring+rad*Math.sin(t)]);
      const back=pts.map(([u,v])=>[u,v,-.38]),front=pts.map(([u,v])=>[u,v,.38]);
      const col=i===3?lightStone:i%2?stone:'#d6bc95';
      m.sides(back,front,col);m.poly(front,col);
    }
  }
  const yardBench=[2.28,.71,-5.80];
  function yard(out,studied) {
    floor(out,.04,-5.57,2.66,'#decaab','#ae9f7b',8);
    const m=mesh(out,-.47,-7.9);
    // Open-sided striped shade and its weighted timber frame.
    for(const a of [-1.88,1.88])for(const b of [-.75,.75]){
      m.box(a,0,b,.42,.22,.42,shadeStone);
      m.box(a,.20,b,.14,2.23,.14,'#8b7150');
    }
    m.beam([-2.06,2.43,0],[2.06,2.43,0],.083,'#90734f');
    for(let i=0;i<7;i++){
      const a=-2.10+i*.60,b=a+.60,col=i%2?'#dfb477':'#f5deb2';
      for(const side of [-1,1]){
        m.poly([[a,2.7,0],[b,2.7,0],[b,2.43,side*1.08],[a,2.43,side*1.08]],col);
        m.poly([[a,2.43,side*1.08],[b,2.43,side*1.08],[(a+b)/2,2.28,side*1.08]],col);
      }
    }
    const bench=mesh(out,yardBench[0],yardBench[2]);
    bench.box(0,0,0,1.51,.16,1.62,shadeStone);
    bench.box(0,.16,0,1.24,.37,1.35,stone);
    bench.box(0,.52,0,1.83,.19,1.85,lightStone);
    for(const [a,b,h] of [[-2.42,-6.13,.33],[-1.85,-6.61,.41],[-2.36,-6.87,.65]]) {
      const block=mesh(out,a,b);block.box(0,0,0,.58,h,.55,'#ccb697');
    }
    if(studied){
      const chalk=mesh(out,-.73,-6.69);
      chalk.box(0,0,0,1.2,.56,.56,'#9d8261');
      chalk.box(0,.56,0,1.33,.06,.63,lightStone);
      chalk.poly([[-.44,.625,-.21],[.43,.625,-.21],[.43,.625,.21],[-.44,.625,.21]],'#9ab9a7',false);
      cartouche(chalk,0,.27,.289,'triangle',.19,lightStone);
    }
  }
  const sockets={lantern:[10.66,4.30,-4.66,1.25],gate:[7.77,2.65,-1.85,1.45]};
  function temple(out) {
    const steps=mesh(out,8.71,-3.15,0,-1);
    for(let i=0;i<4;i++)steps.box(0,i*.14,-i*.18,7.76-i*.31,.14,8.1-i*.62,i%2?lightStone:stone);
    // The low rectangular gate and high square tower have different footprints.
    const tower=mesh(out,sockets.lantern[0],sockets.lantern[2]);
    tower.box(0,.53,0,3.79,.28,3.93,'#c8aa84');
    tower.box(0,.81,0,3.46,2.38,3.50,stone);
    for(const i of [-1,1]) {
      tower.box(i*1.52,.82,1.72,.34,2.55,.27,lightStone);
      tower.box(i*1.52,2.94,1.72,.48,.22,.40,teal);
      tower.box(i*1.52,.81,-1.72,.35,2.43,.30,lightStone);
    }
    tower.box(0,3.19,0,3.76,.26,3.78,lightStone);
    tower.box(0,3.45,0,3.16,.40,3.16,stone);
    tower.box(0,3.82,0,3.41,.13,3.42,teal);
    tower.box(0,3.95,0,2.85,.29,2.85,lightStone);
    tower.box(0,4.24,0,2.51,.06,2.51,'#9b8b69');
    // Laurel frieze under the cornice. The diagonal tesserae turn around the tower.
    for(let i=-3;i<=3;i++){
      const a=.396*i;
      tower.poly([[a-.12,3.32,1.899],[a,3.41,1.899],[a+.12,3.32,1.899],[a,3.24,1.899]],i%2?teal:clay,false);
      tower.poly([[1.889,3.32,a-.12],[1.889,3.41,a],[1.889,3.32,a+.12],[1.889,3.24,a]],i%2?teal:clay,false);
    }
    for(let i=-1;i<=1;i++)cartouche(tower,.67*i,2.02,1.757,i===0?'square':'triangle',i===0?.40:.28,i===0?teal:'#ae8b65');
    const gate=mesh(out,sockets.gate[0],sockets.gate[2]);
    // Paired stone piers support the two long sides of the prism roof.
    for(const a of [-1.20,1.20])for(const b of [-1.78,1.78]) {
      gate.box(a,.54,b,.63,.21,.68,shadeStone);
      gate.turn(a,b,[[.75,.34],[.86,.29],[2.30,.23],[2.40,.32],[2.48,.37]],stone,8);
      gate.box(a,2.42,b,.66,.11,.69,teal);
    }
    for(const a of [-1.20,1.20])gate.box(a,2.53,0,.58,.12,4.36,lightStone);
    for(const b of [-2,2])gate.box(0,2.53,b,2.94,.12,.36,stone);
    const back=mesh(out,7.77,-.65);
    back.box(0,.56,0,2.79,1.96,.56,stone);
    back.box(0,.56,.30,1.67,1.81,.10,'#415b53');
    for(let i=0;i<5;i++)cartouche(back,(i-2)*.30,2.31,.294,'triangle',.12,teal);
    // Low crumbling perimeter and garden statuettes.
    for(const [a,b,count] of [[5.66,-4.0,3],[12.56,-1.5,2],[12.56,-6.7,3],[5.3,-6.7,2]]){
      const p=mesh(out,a,b);
      for(let row=0;row<count;row++)p.box(row%2*.055,.55+row*.29,0,.83-row*.04,.26,.79, row%2?stone:shadeStone);
    }
    for(const a of [5.81,11.92]){
      const m=mesh(out,a,.64);
      m.box(0,.13,0,.78,.31,.72,shadeStone);
      m.turn(0,0,[[.44,.30],[.69,.27],[.81,.42],[.96,.48]],stone,8);
      m.turn(0,0,[[.96,.46],[1.04,.48]],teal,8);
    }
  }
  function figure(kind) {
    const out=[],m=mesh(out);
    const dress={
      mosaic:{shirt:'#e1af5b',skirt:'#348b83',hair:'#634936',skin:'#ab704c'},
      yard:{shirt:'#d1ad79',skirt:'#70835b',hair:'#838984',skin:'#cb997a'},
      temple:{shirt:'#926889',skirt:'#705674',hair:'#c8c4b5',skin:'#a7785b'}
    }[kind];
    for(const s of [-1,1]){
      m.box(.15*s,.02,.06,.225,.17,.36,'#695849');
      m.box(.15*s,.18,0,.18,.47,.21,'#735e52');
      m.beam([s*.23,1.28,0],[s*.37,.96,.05],.128,dress.shirt,6);
      m.beam([s*.37,.98,.05],[s*.39,.85,.15],.088,dress.skin,6);
    }
    m.turn(0,0,[[kind==='temple'?.25:.48,.34,.22],[.89,.25,.19],[1.20,.34,.22],[1.36,.22,.16]],dress.skirt,8);
    m.turn(0,0,[[1.13,.334,.222],[1.24,.32,.215],[1.35,.23,.165]],dress.shirt,8);
    m.turn(0,.015,[[1.31,.115],[1.43,.14],[1.51,.243,.211],[1.73,.25,.232],[1.87,.20,.19],[1.93,.12]],dress.skin,8);
    m.turn(0,-.025,[[1.73,.251,.225],[1.86,.25,.22],[1.96,.15,.15]],dress.hair,8);
    for(const s of [-1,1])m.box(s*.094,1.68,.235,.043,.048,.026,'#453f3c');
    if(kind==='mosaic'){
      for(const s of [-1,1])for(let i=0;i<3;i++)
        m.turn(s*(.22+i*.012),.045,[[1.41+i*.097,.055],[1.46+i*.097,.089],[1.51+i*.097,.057]],dress.hair,5);
      m.turn(0,0,[[1.81,.40,.35],[1.86,.43,.37],[1.88,.255],[2.04,.20],[2.07,.13]],'#d8b579',9);
      m.turn(0,0,[[1.88,.256],[1.94,.237]],teal,9);
      m.beam([-.24,1.27,.17],[.21,.65,.23],.038,'#a78251',4);
      m.box(.31,.85,.23,.32,.33,.07,'#beab84');
      cartouche(m,.31,1.013,.27,'square',.115,teal);
    }else if(kind==='yard'){
      m.turn(0,.11,[[1.38,.08,.075],[1.5,.198,.163],[1.63,.201,.157]],dress.hair,8);
      m.turn(0,0,[[1.82,.29,.26],[1.92,.29,.245],[2.0,.173,.19]],'#b19a70');
      m.box(0,1.83,.21,.44,.06,.19,'#b19a70');
      m.box(0,.56,.19,.44,.65,.085,dress.skirt);
      m.beam([-.23,1.32,.15],[-.13,1.13,.23],.035,dress.skirt);
      m.beam([.23,1.32,.15],[.13,1.13,.23],.035,dress.skirt);
      m.beam([.40,.71,.15],[.40,1.19,.19],.044,'#956f4e');
      m.box(.40,1.13,.19,.30,.17,.17,'#798985');
    }else{
      m.turn(-.02,-.13,[[1.85,.15],[1.98,.194],[2.10,.152],[2.15,.065]],dress.hair,7);
      m.beam([-.20,1.88,0],[.20,2.02,-.1],.030,'#64ad9b',5);
      m.turn(0,0,[[1.23,.32,.211],[1.32,.25,.18]],'#e3bf77');
      m.turn(0,.212,[[1.16,.04],[1.21,.069],[1.27,.015]],'#64ad9b',5);
      m.beam([.42,.03,.12],[.42,1.57,.12],.039,'#9d815a');
      m.turn(.42,.12,[[1.55,.04],[1.66,.09],[1.77,.02]],'#72b29d',5);
    }
    return out;
  }
  const people=new Map(['mosaic','yard','temple'].map(id=>[id,figure(id)]));
  function actor(kind,x,z,yaw,time,moving) {
    if(kind==='hero')return window.NumberwoodArt.actor(kind,x,z,yaw,time,moving);
    const model=people.get(kind);
    if(!model)return [];
    const a=yaw+.04*Math.sin(time*1.29+x),s=Math.sin(a),c=Math.cos(a),rise=.012*Math.sin(time*1.60+z);
    return model.map(f=>({...f,anchor:[x,z],v:f.v.map(([u,y,v])=>[x+u*c+v*s,y+rise,z+v*c-u*s])}));
  }
  function solidAt(out,id,p,placement) {
    const library=window.GeometriaSolids,solid=library.get(id);
    const vertices=placement ? library.posedVertices(id,placement.faceIndex,placement.turn) : solid.vertices;
    const m=mesh(out,p[0],p[2],p[1]);
    solid.faces.forEach(({indices},i)=>m.poly(indices.map(j=>vertices[j].map(value=>value*p[3])),solid.faceColors[i]));
  }
  function door(out,open) {
    const m=mesh(out,7.77,-.65),y=.56;
    // Splitting panels reveal the old jade and gold sanctuary mosaic.
    const behind=.363;
    m.poly([[-.70,y+.08,behind],[.70,y+.08,behind],[.70,y+1.74,behind],[-.70,y+1.74,behind]],'#317e75',false);
    for(const s of [-1,1])cartouche(m,s*.31,y+.78,behind+.006,'triangle',.24,'#d0b472');
    cartouche(m,0,y+1.34,behind+.007,'square',.27,'#e4c97d');
    for(const s of [-1,1]){
      const center=s*(.414+.77*open);
      m.box(center,y,.43,.826,1.82,.12,'#a78c68');
      m.box(center,y+.13,.496,.68,1.54,.025,stone);
      cartouche(m,center,y+.87,.515,'triangle',.21,teal);
    }
  }
  function background(ctx,w,h,yaw) {
    const sky=ctx.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#b7d7cf');sky.addColorStop(.44,'#eddfba');sky.addColorStop(.71,'#ced8bb');sky.addColorStop(1,'#b9cfbc');
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    const sunX=w*(.75+.045*Math.sin(yaw)),sunY=h*.17;
    ctx.fillStyle='#faf0d1';ctx.beginPath();ctx.arc(sunX,sunY,Math.min(w,h)*.063,0,TAU);ctx.fill();
    for(const [level,amplitude,phase,color] of [[.325,.078,2.49,'#d3ccad'],[.462,.14,1.17,'#acbda6'],[.60,.15,.43,'#96b3a2']]){
      ctx.beginPath();ctx.moveTo(0,h);
      for(let i=-1;i<=37;i++){
        const u=i/36,theta=u*12+phase+.29*Math.sin(yaw+phase);
        const v=level-amplitude*(Math.sin(theta)+.35*Math.sin(theta*2.2)+.19*Math.cos(theta*3.2));
        ctx.lineTo(u*w,v*h);
      }
      ctx.lineTo(w,h);ctx.closePath();ctx.fillStyle=color;ctx.fill();
    }
    const mist=ctx.createLinearGradient(0,h*.60,0,h);mist.addColorStop(0,'rgba(207,222,201,0)');mist.addColorStop(1,'#c3d4bf');
    ctx.fillStyle=mist;ctx.fillRect(0,h*.6,w,h*.4);
  }
  function isWalkable(x,z) {
    if(!Number.isFinite(x)||!Number.isFinite(z)||!onIsland(x,z))return false;
    if(pools.some(([a,b,w,d])=>Math.abs(x-a)<w/2+.17&&Math.abs(z-b)<d/2+.17))return false;
    if(x>4.63&&x<12.79&&z>-7.50&&z<1.12)return false;
    if(Math.abs(x+.47)<2.06&&Math.abs(z+7.9)<1.12)return false;
    if(Math.abs(x-yardBench[0])<1.02&&Math.abs(z-yardBench[2])<1.03)return false;
    if(Math.abs(x+2.28)<.64&&Math.abs(z+6.55)<.64)return false;
    if(Math.abs(x+11.38)<1.65&&Math.abs(z+1.45)<.47)return false;
    if(x>-12.58&&x<-7.12&&Math.abs(z+6.51)<.53)return false;
    if([[-12,.8],[-10.2,-.02],[-8.45,-.19]].some(([a,b])=>Math.hypot(x-a,z-b)<.49))return false;
    return !trunks.some(([a,b])=>Math.hypot(x-a,z-b)<.40);
  }
  function terrainFor(completed) {
    const out=[];
    island(out);
    path(out,[[-12.45,4.5],[-9,3.95],[-6,4],[-2.2,3.8],[1.4,3.47],[5.7,3.6],[9,4],[10.1,2.04]]);
    path(out,[[-9,3.75],[-6.6,1.27],[-6.63,-2.45],[-5.06,-4.12],[-2.68,-4.13],[0,-5]]);
    path(out,[[-.8,3.66],[.3,1.08],[-.17,-1.43],[0,-5],[.15,-6.18]]);
    path(out,[[0,-5],[2.87,-3.7],[3.57,-.98],[5.37,1.87],[9,4]],1.22);
    for(const site of pools)waterGarden(out,...site);
    court(out);yard(out,completed>=1);temple(out);gardenDetails(out);
    arch(out,-11.2,-6.51,2.66,3.53,.34);arch(out,-8.84,-6.51,2.66,3.53,.34);
    treeSites.forEach(site=>cypress(out,...site));figSites.forEach(site=>fig(out,...site));
    for(const [i,[x,z]] of [[-5.7,2.15],[-6.02,-2.29],[-10.8,6.3],[-2.33,5.4],[.7,5.2],[3.34,7.93],[7.75,6.53],[11.3,3.0],[9.6,-8.0],[-7.32,7.15],[3.66,-4.21],[-3.15,-3.23],[4.70,4.96],[-.2,8.60]].entries())herb(out,x,z,i);
    return out;
  }
  window.createGeometriaArt=function(initial={}) {
    let routeId,completed,restored=new Set(),placements={},motion='settled',startedAt=null;
    function setProgress(view={}) {
      const next=view.routeId==='gate'?'gate':'lantern';
      const count=Math.min(3,Math.max(0,Number(view.completed)||0));
      if(next!==routeId||count<3){motion='settled';startedAt=null;}
      if(count===3&&completed!==undefined&&(completed<3||next!==routeId)){motion='ready';startedAt=null;}
      routeId=next;completed=count;restored=new Set(view.restoredIds||[]);placements=view.placements||{};
      if(completed===3)restored.add(routeId);
    }
    setProgress(initial);
    function restoreTemple() {
      if(motion==='ready'){motion='installing';startedAt=null;}
    }
    function scenery(time) {
      let progress=1;
      if(motion==='ready')progress=0;
      if(motion==='installing'){
        if(startedAt===null)startedAt=time;
        progress=time===0?1:Math.min(1,Math.max(0,(time-startedAt)/2.6));
        if(progress===1)motion='settled';
      }
      const out=[];
      for(const id of restored) {
        if(!sockets[id])continue;
        const current=id===routeId?progress:1;
        if(current===0)continue;
        const eased=current*current*(3-2*current),dest=sockets[id];
        const from=[...yardBench,id==='gate'?.51:.70];
        const p=dest.map((value,i)=>from[i]+eased*(value-from[i]));
        p[1]+=Math.sin(current*Math.PI)*3.5;
        solidAt(out,id,p,placements[id]);
      }
      if(completed===2||(completed===3&&progress===0))
        solidAt(out,routeId,[...yardBench,routeId==='gate'?.51:.70]);
      const open=restored.has('lantern')&&restored.has('gate')?Math.max(0,(progress-.48)/.52):0;
      door(out,open);
      for(const [id,x] of [['lantern',11.92],['gate',5.81]]) {
        if(!restored.has(id)||(id===routeId&&progress<.9))continue;
        const m=mesh(out,x,.64);
        m.turn(0,0,[[1.03,.27],[1.10,.32],[1.30,.19],[1.52,.025]],['#eab15f','#f7ce78','#f7e2a0'],6);
      }
      return out;
    }
    return {terrain:()=>terrainFor(completed),scenery,actor,item:()=>[],background,isWalkable,setProgress,restoreTemple};
  };
})();
