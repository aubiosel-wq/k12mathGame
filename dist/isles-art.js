// The four inhabited islands share a tidal lagoon. All distance tests use the
// same shoreline polygons and pier centrelines that are drawn on the map.
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const wood = '#956244', rope = '#ecce98', gold = '#e7b747', cream = '#fff0cb';
  const deep = '#265769', teal = '#278e92', coral = '#e47858';
  const pennants = [coral, '#f4bd55', '#5bb69b', '#438ba8', '#bd82ab'];
  function face(out, v, c, layer = 0, lit = true) { out.push({v,c,layer,lit}); }
  function group(out,x,z,build) {
    const first=out.length;
    build();
    const anchor=[x,z];
    for(let i=first;i<out.length;i++) if(!out[i].layer) out[i].anchor=anchor;
  }
  function loop(x,y,z,rx,rz,n=8,turn=0) {
    return Array.from({length:n},(_,i)=>{
      const a=turn+TAU*i/n;return [x+rx*Math.cos(a),y,z+rz*Math.sin(a)];
    });
  }
  function walls(out,lo,hi,c,layer=0) {
    for(let i=0;i<lo.length;i++) {
      const j=(i+1)%lo.length;face(out,[lo[i],hi[i],hi[j],lo[j]],c,layer);
    }
  }
  function box(out,x,y,z,w,h,d,c,layer=0) {
    const corners=[[-w/2,-d/2],[w/2,-d/2],[w/2,d/2],[-w/2,d/2]];
    const lo=corners.map(([a,b])=>[x+a,y,z+b]),hi=lo.map(([a,b,d])=>[a,b+h,d]);
    walls(out,lo,hi,c,layer);face(out,hi,c,layer);
  }
  function vessel(out,x,z,profile,cols,n=8,turn=.17) {
    let ring;
    profile.forEach(([y,r,d=r],i)=>{
      const next=loop(x,y,z,r,d,n,turn);
      if(i)walls(out,ring,next,Array.isArray(cols)?cols[(i-1)%cols.length]:cols);
      ring=next;
    });
    face(out,ring,Array.isArray(cols)?cols.at(-1):cols);
  }
  function beam(out,p,q,r,c,n=5) {
    const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2];
    const len=Math.hypot(dx,dy,dz);if(!len)return;
    const u=Math.hypot(dx,dz);
    const a=u?[dz/u,0,-dx/u]:[1,0,0];
    const b=[dy/len*a[2],dz/len*a[0]-dx/len*a[2],-dy/len*a[0]];
    const ends=[p,q].map(end=>Array.from({length:n},(_,i)=>{
      const t=TAU*i/n;return end.map((v,k)=>v+r*(a[k]*Math.cos(t)+b[k]*Math.sin(t)));
    }));
    walls(out,ends[0],ends[1],c);face(out,ends[1],c);
  }
  function disc(out,x,y,z,rx,rz,c,layer) {face(out,loop(x,y,z,rx,rz,12),c,layer,false);}
  function stripe(out,x1,z1,x2,z2,w,y,c,layer) {
    const dx=x2-x1,dz=z2-z1,length=Math.hypot(dx,dz);
    const nx=dz/length*w/2,nz=-dx/length*w/2;
    face(out,[[x1+nx,y,z1+nz],[x2+nx,y,z2+nz],[x2-nx,y,z2-nz],[x1-nx,y,z1-nz]],c,layer,false);
  }
  const islands=[
    {x:-9.8,z:5.3,rx:5.25,rz:4.25,seed:.12},
    {x:-10.4,z:-6.7,rx:5.5,rz:4.5,seed:1.9},
    {x:4.5,z:-7.65,rx:5.45,rz:4.25,seed:3.6},
    {x:10.4,z:4.8,rx:5.65,rz:4.6,seed:5.3}
  ];
  function shoreline(isle,s,y) {
    const {x,z,rx,rz,seed}=isle;
    return Array.from({length:22},(_,i)=>{
      const a=TAU*i/22;
      const k=s*(1+.064*Math.sin(3*a+seed)+.026*Math.sin(7*a+seed));
      return [x+Math.cos(a)*k*rx,y,z+Math.sin(a)*k*rz];
    });
  }
  function inside(poly,x,z) {
    let hit=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const [a,,b]=poly[i],[c,,d]=poly[j];
      if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit;
    }
    return hit;
  }
  const ground=islands.map(i=>shoreline(i,.96,0));
  function beach(out,isle) {
    const rings=[
      [1.19,-.58,'#66c6c4'],[1.13,-.49,'#8cdbd0'],[1.064,-.41,'#c2ece0'],
      [1.04,-.36,'#fff0c4'],[.98,-.12,'#edd39e'],[.9,.005,'#f6dea5'],
      [.79,.018,'#b7cc85'],[.67,.022,'#a2bf78']
    ].map(([k,y,c])=>[shoreline(isle,k,y),c]);
    rings.forEach(([r,c],l)=>{
      if(l)for(let i=0;i<r.length;i++){
        const j=(i+1)%r.length,prev=rings[l-1][0];
        face(out,[prev[i],prev[j],r[j],r[i]],c,-8+l*.18,false);
      }
    });
    const [last,c]=rings.at(-1);face(out,last,c,-6.5,false);
    // Separate surf crests leave the channels visible between islands.
    const surf=shoreline(isle,1.115,-.39);
    for(let i=0;i<surf.length;i+=3){
      const [x,,z]=surf[i],[a,,b]=surf[(i+1)%surf.length];
      stripe(out,x,z,a,b,.07,-.38,'#e0f8df',-6.4);
    }
  }
  // Each landing extends onto solid sand so the graph remains continuous
  // between a boardwalk and the independent shape of its island.
  const walks=[
    {p:[-9.5,2.7],q:[-10,-4.4],w:1.55},
    {p:[-7.8,-6.6],q:[1.8,-7.2],w:1.65},
    {p:[6.25,-5.1],q:[8.95,2.2],w:1.65},
    {p:[-6.45,6.35],q:[6.7,6.35],w:1.72}
  ];
  function onWalk(x,z,{p,q,w}){
    const dx=q[0]-p[0],dz=q[1]-p[1],d=dx*dx+dz*dz;
    const t=((x-p[0])*dx+(z-p[1])*dz)/d;
    return t>=0&&t<=1&&Math.hypot(x-p[0]-dx*t,z-p[1]-dz*t)<w/2-.07;
  }
  function boardwalk(out,{p,q,w},number) {
    const dx=q[0]-p[0],dz=q[1]-p[1],len=Math.hypot(dx,dz);
    const at=(t,side,y)=>[p[0]+dx*t+dz/len*side,y,p[1]+dz*t-dx/len*side];
    const boards=Math.ceil(len/.42);
    const deck=['#ce9d69','#e3b982','#dcb07a','#efd094'];
    face(out,[at(0,-w/2,-.04),at(1,-w/2,-.04),at(1,w/2,-.04),at(0,w/2,-.04)],wood,-4.3,false);
    for(let i=0;i<boards;i++) {
      const a=(i+.024)/boards,b=(i+.975)/boards,wide=w/2+.025*Math.cos(i*4);
      face(out,[at(a,-wide,.052),at(b,-wide,.052),at(b,wide,.052),at(a,wide,.052)],deck[(i+number)%4],-4.2,false);
    }
    const total=Math.ceil(len/2.55),ropeSide=number===3?1:-1;
    for(const side of [-1,1]){
      let prev;
      for(let i=0;i<=total;i++){
        const t=i/total,[x,,z]=at(t,side*(w/2+.02),0);
        group(out,x,z,()=>{
          box(out,x,-.55,z,.14,1.20,.14,wood);
          box(out,x,.46,z,.158,.09,.158,rope);
          box(out,x,.68,z,.19,.06,.19,'#e7bd86');
        });
        const tip=[x,.5,z];
        if(prev&&side===ropeSide){
          const m=[(prev[0]+x)/2,.31,(prev[2]+z)/2];
          group(out,m[0],m[2],()=>{beam(out,prev,m,.033,rope,3);beam(out,m,tip,.033,rope,3);});
        }
        prev=tip;
      }
    }
  }
  function path(out,pts,w=1.38){
    for(let i=1;i<pts.length;i++)stripe(out,...pts[i-1],...pts[i],w,.043,'#f1dca8',-5.0);
    for(const [x,z] of pts)disc(out,x,.043,z,w/2,w/2,'#f1dca8',-5.0);
  }
  const palms=[
    [-13.6,5.8,3.3,1],[-12.2,7.8,2.4,4],[-7.75,8.1,2.45,3],
    [-14,-7.5,3.8,1.3],[-13.0,-9.35,2.6,4],[-8.7,-10.1,2.8,5],
    [1.45,-9.05,2.8,2],[7.2,-9.45,3.8,3],[8.6,-7.9,2.45,1.8],
    [13.75,4.0,3.6,4.6],[12.35,8.1,2.85,3],[8.65,8.15,2.15,1.5]
  ];
  function palm(out,x,z,h,angle) {
    group(out,x,z,()=>{
      const dx=Math.cos(angle)*h*.17,dz=Math.sin(angle)*h*.17;
      disc(out,x+.24,.046,z+.15,.68,.35,'#8fac70',-4.8);
      const root=[x,0,z],mid=[x+dx*.18,h*.49,z+dz*.18],top=[x+dx,h,z+dz];
      beam(out,root,mid,.112+h*.013,'#aa8154',6);beam(out,mid,top,.10+h*.009,'#c09966',6);
      for(const j of [.27,.57,.79]){
        const p=[x+dx*j*j,h*j,z+dz*j*j],q=[p[0],p[1]+.055,p[2]];
        beam(out,p,q,.13,'#8e714c',6);
      }
      for(let i=0;i<8;i++){
        const a=i*TAU/8+angle, reach=h*(.41+.09*Math.sin(2+i*8.2)),ex=Math.cos(a),ez=Math.sin(a);
        const mid=[top[0]+ex*reach*.49,h+.32,top[2]+ez*reach*.49];
        const tip=[top[0]+ex*reach,h-.38-.16*(i%2),top[2]+ez*reach];
        const wide=.147*reach;
        const left=[mid[0]-ez*wide,mid[1]-.09,mid[2]+ex*wide],right=[mid[0]+ez*wide,mid[1]-.09,mid[2]-ex*wide];
        face(out,[top,left,tip,mid],i%2?'#3f9875':'#2d846b');
        face(out,[top,mid,tip,right],i%2?'#70b77c':'#59a979');
      }
    });
  }
  function roof(out,x,z,w,d,base,rise,colors) {
    const end=w/2,side=d/2,apex=base+rise;
    for(const dir of [-1,1]){
      const strips=6;
      for(let i=0;i<strips;i++){
        const a=x-end+w*i/strips,b=x-end+w*(i+1)/strips;
        face(out,[[a,base,z+side*dir],[b,base,z+side*dir],[b,apex,z],[a,apex,z]],colors[(i+1)%colors.length]);
      }
    }
    for(const xx of [x-end,x+end])face(out,[[xx,base,z-side],[xx,apex,z],[xx,base,z+side]],colors[0]);
    beam(out,[x-end-.03,apex,z],[x+end+.03,apex,z],.075,cream);
  }
  function hut(out,x,z,w,d,col,roofCol) {
    group(out,x,z,()=>{
      box(out,x,0,z,w+.25,.22,d+.25,'#bd9161');
      box(out,x,.22,z,w,1.49,d,col);
      for(const dir of [-1,1]){
        for(const side of [-1,1])box(out,x+dir*(w/2-.05),.21,z+side*d/2,.105,1.52,.12,cream);
        box(out,x+dir*w*.3,.83,z+d/2+.011,.44,.49,.07,deep);
        box(out,x+dir*w*.3,.81,z+d/2+.058,.55,.09,.09,cream);
      }
      box(out,x,.23,z+d/2+.025,.61,1.06,.08,'#397f7d');
      roof(out,x,z,w+.45,d+.48,1.74,.92,roofCol);
    });
  }
  function crate(out,x,z,s,y=0){
    group(out,x,z,()=>{
      box(out,x,y,z,s,s*.82,s*.82,'#bf8956');
      for(const k of [-1,1])box(out,x+k*s*.35,y,z,.075,s*.86,s*.86,cream);
    });
  }
  function quay(out){
    hut(out,-11.25,3.5,3.10,1.78,'#6fabb0',['#cd6650','#d97857','#d97857']);
    crate(out,-12.93,4.8,.72);crate(out,-12.52,5.38,.60);crate(out,-12.93,4.8,.5,.60);
    const x=-7.22,z=3.65;
    group(out,x,z,()=>{
      vessel(out,x,z,[[0,.29],[.45,.31],[.50,.36],[.57,.35]],['#97704d','#547976','#d1af74']);
      for(let i=0;i<3;i++)vessel(out,x,z,[[.58+i*.055,.36-.062*i],[.625+i*.055,.36-.062*i]],rope,10);
    });
    group(out,-6.43,4.48,()=>{
      vessel(out,-6.43,4.48,[[.02,.24],[.13,.24],[.20,.17]],['#b8a17b','#c7ac81'],6);
      beam(out,[-6.43,.13,4.48],[-6.43,2.47,4.48],.061,wood);
      vessel(out,-6.43,4.48,[[2.45,.101],[2.59,.051]],gold,7);
    });
  }
  function leaf(out,x,y,z,dx,dz,h,w,color){
    const len=Math.hypot(dx,dz)||1;
    const nx=dz/len*w,nz=-dx/len*w;
    face(out,[[x,y,z],[x+dx*.42+nx,y+h*.7,z+dz*.42+nz],[x+dx,y+h,z+dz],[x+dx*.44-nx,y+h*.64,z+dz*.44-nz]],color);
  }
  function garden(out){
    const gx=-11.3,gz=-7.72;
    for(const x of [-1.0,.7])for(const z of [-.68,.59]){
      const bx=gx+x,bz=gz+z;
      group(out,bx,bz,()=>{
        box(out,bx,.028,bz,1.50,.20,1.02,'#aa7d52');
        box(out,bx,.218,bz,1.33,.029,.86,'#815e44');
        for(let j=0;j<3;j++)for(let k=0;k<2;k++){
          const cx=bx+(j-1)*.40,cz=bz+(k-.5)*.38;
          for(let l=0;l<3;l++){
            const a=l*TAU/3+j+k;
            leaf(out,cx,.24,cz,.21*Math.cos(a),.21*Math.sin(a),.37,.082,l%2?'#58a079':'#337d62');
          }
          if(z<0&&j%2===0)vessel(out,cx,cz,[[.46,.06],[.53,.107],[.61,.072]],['#df8e60','#f7ac65'],5);
        }
      });
    }
    const x=-7.8,z=-8.1;
    group(out,x,z,()=>{
      vessel(out,x,z,[[.03,.51],[.18,.62],[.94,.58],[1.03,.62],[1.09,.54]],
        ['#9a7250','#c19c66','#547e77','#add6bb'],10);
      beam(out,[x-.81,.02,z],[x-.81,1.78,z],.068,wood);
      beam(out,[x-.81,1.73,z],[x-.10,1.73,z],.06,wood);
      beam(out,[x-.18,1.72,z],[x-.18,1.13,z],.024,rope,4);
    });
  }
  function paintLoft(out){
    const x=4.58,z=-9.05;
    group(out,x,z,()=>{
      box(out,x,.04,z,3.20,.19,1.84,'#c69665');
      for(const a of [-1.38,1.38])for(const b of [-.73,.73])box(out,x+a,.22,z+b,.13,2.05,.13,wood);
      roof(out,x,z,3.52,2.21,2.18,.78,['#646e9a','#7c87ae','#8094b6']);
      for(let i=0;i<5;i++){
        const xx=x-1.19+i*.51,y=1.78+.12*(i%2);
        const col=pennants[i];
        face(out,[[xx,y,z+.8],[xx+.41,y,z+.8],[xx+.42,y-.65,z+.87],[xx+.19,y-.83,z+.9],[xx,y-.66,z+.85]],col);
      }
    });
    for(const [dx,dz,col] of [[-1.58,.56,'#c98088'],[-1.97,1.04,'#318a97'],[1.70,.72,'#edb653']]){
      const a=x+dx,b=z+dz;
      group(out,a,b,()=>vessel(out,a,b,[[.03,.30],[.25,.38],[.51,.33],[.56,.35],[.59,.27]],['#b98865',col,cream,col],8));
    }
  }
  function lighthouse(out,done){
    const x=10.87,z=2.0;
    hut(out,12.57,2.68,2.22,1.67,'#e4d6ad',['#419296','#3c8288','#519798']);
    group(out,x,z,()=>{
      vessel(out,x,z,[[0,.94],[.21,1.04],[.35,.82],[1.59,.75],[2.28,.70],[3.39,.59],[3.92,.56],[4.02,.84]],
        ['#b99969','#e6c891','#f6e7bc','#d27d61','#f9eccb','#d97b5c','#49767a'],10);
      box(out,x-.03,.38,z+.73,.38,.79,.10,'#426a70');
      vessel(out,x,z,[[4.02,.75],[4.22,.76],[4.28,.58],[5.00,.57]],
        ['#446c70',cream,done?'#ffc451':'#9ecfcc'],8);
      for(let i=0;i<6;i++){
        const a=TAU*i/6;beam(out,[x+.58*Math.cos(a),4.23,z+.58*Math.sin(a)],[x+.58*Math.cos(a),4.99,z+.58*Math.sin(a)],.044,deep);
      }
      vessel(out,x,z,[[4.99,.78],[5.07,.78],[5.56,.095],[5.72,.03]],['#2d6874','#386f7a',gold],8);
    });
    // A tiled compass rose leads to Aya's navigation table.
    const cx=8.86,cz=5.2;
    disc(out,cx,.049,cz,.90,.90,'#d3bd87',-4.8);
    for(let i=0;i<8;i++){
      const a=TAU*i/8;
      face(out,[[cx,.059,cz],[cx+Math.cos(a-.22)*.31,.059,cz+Math.sin(a-.22)*.31],[cx+Math.cos(a)*.77,.059,cz+Math.sin(a)*.77],[cx+Math.cos(a+.22)*.31,.059,cz+Math.sin(a+.22)*.31]],i%2?'#fdf1c7':'#557e82',-4.7,false);
    }
    group(out,11.96,5.06,()=>{
      box(out,11.96,.02,5.06,.17,.68,.17,wood);
      box(out,11.96,.70,5.06,1.19,.11,.7,'#ac805a');
      box(out,11.96,.82,5.06,.81,.018,.5,cream);
      stripe(out,11.67,5.21,12.15,4.92,.055,.845,teal,0);
    });
  }
  function flag(out,x,y,z,size,t,c){
    const wave=.14*size*Math.sin(t*2+x+z);
    const p=[x,y,z],q=[x,y-size*.55,z];
    const a=[x+size*.57,y-size*.05,z+wave],b=[a[0],q[1]-.03,a[2]];
    face(out,[p,a,b,q],c);
    face(out,[a,[x+size,y-size*.16,z-wave*.4],[x+size*.79,y-size*.33,z],[x+size,y-size*.5,z-wave*.4],b],c);
  }
  function transform(faces,x,z,yaw,height=0){
    const cos=Math.cos(yaw),sin=Math.sin(yaw),anchor=[x,z];
    faces.forEach(f=>{
      f.v=f.v.map(([a,b,c])=>[x+cos*a+sin*c,b+height,z-sin*a+cos*c]);f.anchor=anchor;
    });
    return faces;
  }
  function harborFlag(out,x,y,z,width,tealBands,wind,sign=1){
    const seaBands=['#268f91','#329b99','#25898d'],cloth=['#fff0cb','#fff6df'];
    // All four bands span one quarter of the physical flag, including the
    // cream bands. The thin seams distinguish adjacent bands of one color.
    const at=(t,bottom)=>[x+sign*t*width,y-.085*t-.48*width*bottom,z+.083*Math.sin(wind+t*2.15)*t];
    for(let i=0;i<4;i++){
      const a=i/4,b=(i+1)/4,c=i<tealBands?seaBands[i]:cloth[i%2];
      face(out,[at(a,0),at(b,0),at(b,1),at(a,1)],c,0,false);
      if(i)face(out,[at(a,0),at(a+.008,0),at(a+.008,1),at(a,1)],'#d7dfbf',0,false);
    }
  }
  function ferryBoat(colorCount,tealBands) {
    const out=[];
    const hull=[[-2.08,.02],[-1.38,-.56],[.76,-.63],[1.53,-.43],[1.94,0],[1.51,.47],[.75,.65],[-1.38,.54]];
    const shapes=[[-.31,.77],[-.09,.94],[.22,1.0],[.29,1.005]].map(([y,k])=>hull.map(([x,z])=>[x*k,y+.107*Math.pow(Math.abs(x)/2,3),z*k]));
    for(let i=1;i<shapes.length;i++)walls(out,shapes[i-1],shapes[i],['#417d7c','#a75f49',cream][i-1]);
    face(out,shapes.at(-1),'#c9a06c');
    for(const x of [-1.31,-.85,.45,.94])box(out,x,.30,0,.16,.12,.94,'#916c4e');
    beam(out,[-.18,.22,0],[-.18,3.06,0],.073,wood,6);
    beam(out,[-.32,2.78,-.03],[1.32,.81,-.03],.039,wood);
    beam(out,[-.18,2.88,0],[-1.83,.38,0],.019,rope,4);
    beam(out,[-.18,2.88,0],[1.82,.39,0],.019,rope,4);
    // Four diagonal panels on the mainsail keep its parts readable from a distance.
    const A=[-.08,2.78,0],B=[1.48,.70,0],C=[-.05,.65,0];
    const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
    for(let i=0;i<4;i++){
      const t=i/4,u=(i+1)/4,col=i<Math.floor(colorCount/3)?[coral,gold,'#479799','#7798b9'][i]:cream;
      const a=blend(A,C,t),b=blend(A,B,t),c=blend(A,B,u),d=blend(A,C,u);
      if(i===0)face(out,[a,c,d],col);
      else face(out,[a,b,c,d],col);
    }
    face(out,[[-.30,2.49,.02],[-.34,.79,.02],[-1.61,.70,.02]],colorCount>=4?'#5ea7aa':'#ecce8e');
    box(out,-1.13,.33,0,.50,.29,.40,'#b98451');
    if(colorCount>=1)flag(out,-.18,3.10,0,.65,.5,coral);
    if(tealBands&&colorCount){
      beam(out,[-1.48,.32,.06],[-1.48,1.73,.06],.045,wood);
      harborFlag(out,-1.48,1.68,.06,1.42,tealBands,.65,-1);
    }
    return out;
  }
  const people={
    ferry: {skin:'#a96f50',hair:'#493b32',shirt:'#496f88',legs:'#45586e',accent:'#dc7259'},
    garden:{skin:'#cc9874',hair:'#5e4233',shirt:'#7d9a55',legs:'#687b55',accent:'#f4d374'},
    paint: {skin:'#99664e',hair:'#493644',shirt:'#8c72a1',legs:'#545b75',accent:'#e79973'},
    chart: {skin:'#ad7959',hair:'#423a39',shirt:'#438f91',legs:'#435b6b',accent:'#e9b859'}
  };
  function mariner(kind){
    const out=[],p=people[kind];
    for(const side of [-1,1]){
      const x=side*.13;
      box(out,x,.035,.045,.214,.14,.35,'#715745');
      box(out,x,.16,0,.203,.44,.225,p.legs);
    }
    vessel(out,0,0,[[.55,.28,.195],[.75,.32,.22],[1.17,.345,.23],[1.32,.245,.18]],p.shirt,8);
    if(kind==='garden'||kind==='paint'){
      box(out,0,.63,.196,.39,.59,.07,kind==='garden'?'#477b64':'#697b8a');
      for(const k of [-1,1])beam(out,[k*.18,1.26,.18],[k*.12,1.01,.257],.034,p.accent,4);
    } else {
      vessel(out,0,0,[[1.21,.30,.21],[1.30,.28,.21]],p.accent,8);
      face(out,[[0,1.28,.22],[.18,1.20,.22],[.11,.92,.246]],p.accent);
    }
    vessel(out,0,.025,[[1.27,.102],[1.40,.15],[1.48,.238,.214],[1.74,.25,.22],[1.88,.17,.18]],p.skin,8,.16);
    vessel(out,0,0,[[1.74,.248,.223],[1.85,.246,.214],[1.94,.168,.145]],p.hair,8,.16);
    for(const side of [-1,1]){
      box(out,side*.105,1.657,.222,.044,.048,.02,'#473b38');
      beam(out,[side*.26,1.20,0],[side*.38,.95,.017],.108,p.shirt,6);
      const wrist=[side*.41,side===1?.95:.78,side===1?.19:.09];
      beam(out,[side*.38,1.01,.016],wrist,.071,p.skin,5);
      vessel(out,wrist[0],wrist[2],[[wrist[1]-.061,.068],[wrist[1]+.04,.076]],p.skin,6);
    }
    if(kind==='ferry'){
      vessel(out,0,0,[[1.79,.276,.24],[1.83,.282,.245],[1.95,.311,.26],[2.015,.235,.22]],['#45657b','#f4e9c8',cream]);
      box(out,0,1.804,.233,.39,.045,.16,deep);
      beam(out,[.36,.99,.20],[.51,1.09,.46],.068,gold);
    }else if(kind==='garden'){
      vessel(out,0,0,[[1.79,.43,.386],[1.825,.44,.39],[1.868,.266,.24],[2.02,.21,.19],[2.05,.18,.17]],['#c8a15e','#ebc278','#cfa75d','#f1d484'],10);
      vessel(out,0,0,[[1.86,.267,.243],[1.91,.249,.23]],'#6c9375',10);
      beam(out,[.42,.70,.16],[.52,1.39,.20],.029,wood);
      face(out,[[.43,1.39,.20],[.62,1.39,.2],[.57,1.64,.2],[.50,1.67,.2]],'#849396');
    }else if(kind==='paint'){
      vessel(out,0,0,[[1.78,.27,.24],[1.88,.31,.268],[2.03,.265,.24],[2.10,.16,.15]],['#cf806b','#e0a198','#a66f8a'],9);
      beam(out,[.395,.91,.18],[.51,1.43,.25],.032,wood);
      vessel(out,.51,.25,[[1.42,.069],[1.55,.047],[1.58,.014]],'#518fa0',5);
      for (const [x,y,c] of [[.11,.83,coral],[-.08,.91,gold]])box(out,x,y,.240,.08,.076,.018,c);
    }else{
      vessel(out,0,0,[[1.81,.272,.244],[1.87,.263,.241],[1.94,.21,.195]],['#508c91','#58999b']);
      const x=.42,y=1.01,z=.26;
      vessel(out,x,z,[[y-.035,.118],[y,.127],[y+.031,.106]],['#b28a4c',gold],8);
      beam(out,[.15,1.23,.22],[0,1.02,.29],.018,gold,4);
      beam(out,[-.15,1.23,.22],[0,1.02,.29],.018,gold,4);
      box(out,0,.985,.28,.078,.084,.025,gold);
    }
    return out;
  }
  const characters=Object.fromEntries(Object.keys(people).map(kind=>[kind,mariner(kind)]));
  function actor(kind,x,z,yaw,time,moving){
    if(kind==='hero')return window.NumberwoodArt.actor('hero',x,z,yaw,time,moving);
    const model=characters[kind];
    if(!model)return [];
    const phase=x*.76+z*.14;
    return transform(model.map(f=>({...f})),x,z,yaw+.060*Math.sin(time*.83+phase),.019*(1+Math.sin(time*1.83+phase)));
  }
  function flagsAt(out,count){
    const x0=-6.10,x1=6.39,z=7.32,y=1.85;
    for(const x of [x0,x1])group(out,x,z,()=>{
      beam(out,[x,-.58,z],[x,y+.16,z],.079,wood,7);
      vessel(out,x,z,[[y+.14,.13],[y+.23,.10]],gold,6);
    });
    const at=t=>[x0+(x1-x0)*t,y-.34*Math.sin(Math.PI*t),z];
    for(let i=0;i<4;i++){
      const a=at(i/4),b=at((i+1)/4);
      group(out,(a[0]+b[0])/2,z,()=>beam(out,a,b,.026,rope,4));
    }
    for(let i=0;i<count;i++){
      const t=(i+1)/14,a=at(t-.019),b=at(t+.019),c=at(t);
      group(out,c[0],z,()=>face(out,[a,b,[c[0],c[1]-.55,z+.06]],pennants[i%5]));
    }
  }
  const rockSpots=[[-13.82,4.5],[-10.84,8.87],[-14.52,-5.24],[-7.78,-9.81],[2.1,-10.53],[8.48,-6.47],[14.8,6.17],[9.15,8.64]];
  const buildings=[[-11.25,3.5,1.57,.93],[-11.43,-7.76,1.61,1.15],[4.58,-9.05,1.67,.93],[12.57,2.68,1.16,.85],[10.87,2.0,.91,.91]];
  function isWalkable(x,z){
    if(!Number.isFinite(x)||!Number.isFinite(z))return false;
    if(walks.some(w=>onWalk(x,z,w)))return true;
    if(!ground.some(g=>inside(g,x,z)))return false;
    if(buildings.some(([a,b,w,d])=>Math.abs(a-x)<w&&Math.abs(b-z)<d))return false;
    return !palms.some(([a,b])=>Math.hypot(a-x,b-z)<.27);
  }
  function background(ctx,w,h,yaw){
    const horizon=h*.16;
    const sky=ctx.createLinearGradient(0,0,0,horizon);
    sky.addColorStop(0,'#a6d6dd');sky.addColorStop(1,'#f4efd2');
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,horizon+1);
    const sea=ctx.createLinearGradient(0,horizon,0,h);
    sea.addColorStop(0,'#79c1c4');sea.addColorStop(.24,'#59b5bc');
    sea.addColorStop(.68,'#3c9fae');sea.addColorStop(1,'#357f98');
    ctx.fillStyle=sea;ctx.fillRect(0,horizon,w,h-horizon);
    const parallax=Math.sin(yaw)*w*.037;
    // Distant keys are separate silhouettes seen over a level sea horizon.
    for(const [pos,span,rise,col] of [[.18,.19,.037,'#a3c6b2'],[.53,.15,.022,'#b6cfc0'],[.89,.24,.034,'#99bcae']]){
      const x=pos*w+parallax,d=span*w;
      ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(x-d/2,horizon);
      for(let i=0;i<=14;i++){
        const u=i/14,top=Math.sin(u*Math.PI)*(.35+.58*Math.pow(Math.sin(u*Math.PI*2.5+pos),2));
        ctx.lineTo(x+(u-.5)*d,horizon-h*rise*top);
      }
      ctx.lineTo(x+d/2,horizon);ctx.fill();
    }
    ctx.fillStyle='rgba(247,248,216,.52)';ctx.fillRect(0,horizon,w,1);
    for(let i=0;i<54;i++){
      const t=(i+.5)/54,level=.025+.96*t*t;
      const x=((i*.6180339887+.13*Math.sin(yaw*.9))%1+1)%1*w;
      ctx.fillStyle=t>.43?'rgba(197,237,223,.36)':'rgba(228,242,219,.60)';
      const y=horizon+(h-horizon)*level,len=1.5+(1+Math.sin(i*13.1))*(2+9*t);
      ctx.fillRect(x,y,len,.7+t*.55);
    }
  }
  window.createIslesArt = function createIslesArt(initial={}){
    let completed=0,total=13,tealBands=0,launched=null,boat=[];
    function setProgress(progress={}){
      const count=Math.max(0,Math.min(13,Math.trunc(Number(progress.completed)||0)));
      const bands=progress.orderId==='moon'?2:progress.orderId==='sunrise'?3:0;
      total=Math.max(1,Math.trunc(Number(progress.total)||13));
      if(completed!==count||tealBands!==bands||!boat.length){boat=ferryBoat(count,bands);launched=null;}
      completed=count;tealBands=bands;
    }
    setProgress(initial);
    function terrain(){
      const out=[];
      islands.forEach(i=>beach(out,i));
      for(const pts of [
        [[-9.5,2.7],[-10.1,4.7],[-9.1,5.4],[-6.4,6.35]],
        [[-10,-4.4],[-10,-6],[-7.8,-6.6]],
        [[1.8,-7.2],[4,-7],[6.25,-5.1]],
        [[8.95,2.2],[10,4],[9.05,5.25],[6.7,6.35]]
      ])path(out,pts);
      walks.forEach((w,i)=>boardwalk(out,w,i));
      quay(out);garden(out);paintLoft(out);lighthouse(out,completed>=total);
      palms.forEach(p=>palm(out,...p));
      for(let i=0;i<rockSpots.length;i++){
        const [x,z]=rockSpots[i];
        group(out,x,z,()=>{
          for(const [dx,dz,s] of [[0,0,.41],[.40,.17,.25],[-.3,.28,.19]]){
            vessel(out,x+dx,z+dz,[[.02,s,s*.76],[s*.49,s],[s*.81,s*.56]],['#9ba595','#b5b79c'],6,.2*i);
          }
        });
      }
      for(const [x,z] of [[-12.9,6.45],[-8.4,7.75],[-13.4,-6.6],[-8.2,-9.4],[2.4,-9.6],[7.7,-8.3],[13.0,6.6],[10.4,7.9]]){
        group(out,x,z,()=>{
          for(let i=0;i<6;i++){
            const a=i*TAU/6+x*.24;
            leaf(out,x,.054,z,Math.cos(a)*.43,Math.sin(a)*.43,.32+.08*(i%2),.12,i%2?'#528b64':'#78a966');
            if(i%2===0)vessel(out,x+.22*Math.cos(a),z+.22*Math.sin(a),
              [[.29,.063],[.36,.12],[.40,.078]],['#e38773','#f7b566'],5);
          }
        });
      }
      flagsAt(out,completed);
      return out;
    }
    function scenery(time){
      const out=[];
      let x=-4.52,z=8.72,yaw=-.15;
      if(completed>=total){
        if(launched===null&&time)launched=time;
        // The ferry cruises beyond the south pier. Reduced-motion mode uses
        // a fixed position offshore with the same full set of painted sails.
        const angle=time?(time-launched)*.105:.55*Math.PI;
        x+=4.70*(1-Math.cos(angle));z+=1.80*Math.sin(angle)+1.95*(1-Math.cos(angle));
        yaw=time?-Math.atan2(1.80*Math.cos(angle)+1.95*Math.sin(angle),4.70*Math.sin(angle)):-.28;
      }
      const hull=transform(boat.map(f=>({...f})),x,z,yaw,-.18+.049*Math.sin(time*1.59));
      out.push(...hull);
      if(tealBands&&completed)group(out,-6.43,4.48,()=>{
        harborFlag(out,-6.43,2.39,4.48,1.92,tealBands,time*1.31);
      });
      for(const [gx,gz,s] of [[-3.25,-2.8,.64],[-2.2,-3.25,.48]]){
        const flight=Math.sin(time*.29+gx),rise=.08*Math.sin(time*1.7+gx);
        const px=gx+.53*flight,pz=gz+.29*Math.cos(time*.31+gx),py=2.51+rise;
        for(const side of [-1,1]){
          const local=side*s;
          face(out,[[px,py,pz],[px+.48*local,py+.20+rise,pz+.04],[px+local,py+.10+rise,pz+.17],[px+.48*local,py+.12+rise,pz+.13]],'#fff3d1',0,false);
        }
      }
      for(let k=0;k<3;k++){
        const a=1.98+.33*k,s=.078*k+1.0;
        const wake=[];
        for(const side of [-1,1])face(wake,[[-a,-.39,side*.15],[-a-.28,-.39,side*(.35*s)],[-a-.68,-.39,side*(.56*s)],[-a-.30,-.39,side*(.30*s)]], '#b1ded3',-8.2,false);
        out.push(...transform(wake,x,z,yaw));
      }
      return out;
    }
    return {terrain,scenery,actor,item:()=>[],background,isWalkable,setProgress};
  };
})();
