// Numberwood's village is built from world-space faces. Coordinates use Y up.
(() => {
  'use strict';
  const TAU = Math.PI * 2;
  const oak = '#875435';
  const beam = '#664534';
  const cream = '#f6e5ba';
  const verdure = ['#719d53', '#91b85e', '#a1ba63', '#668e51'];
  const conifer = ['#3c785f', '#468266', '#59916c', '#5b8e62'];
  const slate = ['#566e79', '#617e88', '#698993', '#506775'];
  const rockColor = ['#9da694', '#adb2a0', '#8c9b91'];

  function random(seed) {
    let n = seed >>> 0;
    return () => {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
      return n / 4294967296;
    };
  }
  function face(faces, vertices, color, layer = 0, lit = true) {
    faces.push({v: vertices, c: color, layer, lit});
  }
  function anchored(faces, start, x, z) {
    // The engine uses a shared footpoint to depth-sort whole characters and props.
    const anchor = [x,z];
    for (let i = start; i < faces.length; i++) {
      if (faces[i].layer === 0) faces[i].anchor = anchor;
    }
  }
  function box(out,x,y,z,w,h,d,color,layer=0) {
    const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2,t=y+h;
    face(out,[[a,t,c],[a,t,e],[b,t,e],[b,t,c]],color,layer);
    face(out,[[a,y,e],[b,y,e],[b,t,e],[a,t,e]],color,layer);
    face(out,[[b,y,c],[a,y,c],[a,t,c],[b,t,c]],color,layer);
    face(out,[[a,y,c],[a,y,e],[a,t,e],[a,t,c]],color,layer);
    face(out,[[b,y,e],[b,y,c],[b,t,c],[b,t,e]],color,layer);
  }
  function ring(x,y,z,rx,rz,n,phase=0) {
    return Array.from({length:n},(_,i)=>[x+Math.cos(phase+i*TAU/n)*rx,y,z+Math.sin(phase+i*TAU/n)*rz]);
  }
  function lathe(out,x,z,profile,colors,n=8,phase=0) {
    const rings=profile.map(([y,r,d=r])=>ring(x,y,z,r,d,n,phase));
    for(let j=0;j<rings.length-1;j++) {
      const lower=rings[j],upper=rings[j+1],color=Array.isArray(colors)?colors[j%colors.length]:colors;
      for(let i=0;i<n;i++) {
        const next=(i+1)%n;
        face(out,[lower[i],upper[i],upper[next],lower[next]],color);
      }
    }
    const last=rings.at(-1);
    if(profile.at(-1)[1]>.001)face(out,last.slice().reverse(),Array.isArray(colors)?colors.at(-1):colors);
  }
  function blob(out,x,y,z,rx,ry,rz,color,n=7,phase=0) {
    lathe(out,x,z,[[y-ry,.04*rx,.04*rz],[y-.49*ry,.83*rx,.83*rz],[y+.29*ry,rx,rz],[y+.81*ry,.64*rx,.64*rz],[y+ry,.09*rx,.09*rz]],color,n,phase);
  }
  function rod(out,p,q,r,color,n=5) {
    const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],len=Math.hypot(dx,dy,dz);
    if(!len)return;
    const ax=dx/len,ay=dy/len,az=dz/len,h=Math.hypot(ax,az);
    const u=h>1e-8?[az/h,0,-ax/h]:[1,0,0];
    const v=[ay*u[2]-az*u[1],az*u[0]-ax*u[2],ax*u[1]-ay*u[0]];
    const start=[],end=[];
    for(let i=0;i<n;i++){
      const ca=Math.cos(i*TAU/n)*r,sa=Math.sin(i*TAU/n)*r;
      const offset=u.map((s,j)=>s*ca+v[j]*sa);
      start.push(p.map((s,j)=>s+offset[j]));end.push(q.map((s,j)=>s+offset[j]));
    }
    for(let i=0;i<n;i++){const j=(i+1)%n;face(out,[start[i],start[j],end[j],end[i]],color);}
    face(out,end,color);
  }
  function oval(out,x,z,rx,rz,c,y=.025,layer=-1) {
    face(out,ring(x,y,z,rx,rz,10),c,layer,false);
  }
  function strip(out,points,width,color,y=.04,layer=-1) {
    const sides=points.map((p,i)=>{
      const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
      const len=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(a[1]-b[1])/len*width/2,dz=(b[0]-a[0])/len*width/2;
      return [[p[0]+dx,y,p[1]+dz],[p[0]-dx,y,p[1]-dz]];
    });
    for(let i=1;i<sides.length;i++)face(out,[sides[i-1][0],sides[i][0],sides[i][1],sides[i-1][1]],color,layer,false);
  }
  function stone(out,x,z,s,color,seed) {
    const start=out.length;
    blob(out,x,s*.24,z,s*.84,s*.59,s*.64,color,6,seed);
    anchored(out,start,x,z);
  }
  const islandOutline=[
    [-19,-8],[-16,-12],[-9,-14],[-2,-14.7],[5,-14.1],[12,-12.7],[17,-10.2],[20.5,-6],
    [21,0],[20.1,5.8],[18.5,9.3],[13,12.2],[7,14.1],[0,14.8],[-6.7,14],[-13,12.6],
    [-18,10],[-20.5,6],[-21,1],[-20.5,-3.8]
  ];
  function ground(out) {
    const dirt=['#ac8861','#bb956b','#b18e67','#bd9b6e'];
    for(let i=0;i<islandOutline.length;i++){
      const a=islandOutline[i],b=islandOutline[(i+1)%islandOutline.length];
      const at=(p,scale,y)=>[p[0]*scale,y,p[1]*scale];
      face(out,[at(a,.93,-2.7),at(b,.93,-2.7),at(b,.985,-1.55),at(a,.985,-1.55)],dirt[i%4],-3);
      face(out,[at(a,.985,-1.55),at(b,.985,-1.55),at(b,1,-.48),at(a,1,-.48)],dirt[(i+2)%4],-3);
      face(out,[at(a,1,-.48),at(b,1,-.48),at(b,1,0),at(a,1,0)],['#819a59','#8ba45f','#92a65c'][i%3],-3);
    }
    face(out,islandOutline.map(([x,z])=>[x,0,z]),'#a5bb73',-2,false);
    // Flat, irregular color fields give the grass quiet variation from any angle.
    const palettes=['#a7bc74','#a2b972','#aabe78','#a3b975','#a9bd77'];
    const center=[-1,0.005,0],inner=islandOutline.map(([x,z],i)=>[x*.52+.4*Math.sin(i),.005,z*.52]);
    for(let i=0;i<inner.length;i++){
      const j=(i+1)%inner.length;
      face(out,[center,inner[i],inner[j]],palettes[i%palettes.length],-2,false);
      face(out,[inner[i],inner[j],[islandOutline[j][0],.005,islandOutline[j][1]],[islandOutline[i][0],.005,islandOutline[i][1]]],palettes[(i+2)%palettes.length],-2,false);
    }
    const paths=[
      [[1.3,13.8],[1.4,9],[.1,5.4],[-.3,2.6],[-1,-1],[.1,-5.8],[0,-8]],
      [[-14,-2.5],[-12,.9],[-9,2.8],[-6,3.7],[-3.6,3],[0,2.5],[3.8,1.9],[7.8,2.6],[10.4,2.7],[12.2,.6]],
      [[-9,2.8],[-7.1,-.1],[-5.2,-3],[-2.9,-4.8],[.2,-5.7],[3.5,-4.9],[6.4,-3.7],[8.5,-.9],[10.4,2.7]]
    ];
    for(const p of paths){strip(out,p,2.12,'#b2a67b',.032);strip(out,p,1.94,'#d9c494',.041);}
    const river=[[-20.1,5.1],[-16.7,6.6],[-13.4,8.8],[-9.7,10],[-5.3,9.8],[-1.1,8.4],[2.7,8.1],[6.8,8.6],[11.3,9.3],[14.3,8.5],[17.4,7.2],[19.6,6.3]];
    strip(out,river,2.5,'#7f9d68',.055);strip(out,river,2.24,'#a9d4b4',.064);
    strip(out,river,1.93,'#6bafa8',.07);strip(out,river,1.24,'#75b9b0',.076);
    const rng=random(52);
    for(let i=1;i<river.length-1;i++) {
      const [x,z]=river[i];strip(out,[[x-.52,z+.18],[x+.05,z+.27],[x+.58,z+.18]],.06,'#b8e0c8',.09);
      if(i%2===0)stone(out,x+.36,z-1.04,.25+rng()*.24,'#a5b19b',i);
    }
    // A short open wooden footbridge crosses the stream into the village.
    for(let i=0;i<12;i++){
      const z=6.35+i*.34;
      const y=.12+.2*Math.sin(i/11*Math.PI);
      const start=out.length;
      box(out,1.35,y,z,2.23,.15,.33,i%3===1?'#b38d5d':'#c29b67');
      anchored(out,start,1.35,z);
    }
    for(const x of [.19,2.51]){
      const start=out.length;
      for(const z of [6.24,8.15,10.19])box(out,x,.05,z,.16,1.17,.16,oak);
      rod(out,[x,1.08,6.22],[x,1.26,8.15],.063,'#93714b');rod(out,[x,1.26,8.15],[x,1.08,10.2],.063,'#93714b');
      anchored(out,start,x,8.1);
    }
  }
  function pine(out,x,z,height,color) {
    const start=out.length;
    oval(out,x+.3,z+.23,height*.38,height*.24,'#869f68');
    lathe(out,x,z,[[0,height*.065],[height*.42,height*.046]],oak,5,.28);
    for(let n=0;n<3;n++){
      const y=height*(.14+.19*n),r=height*(.32-.053*n);
      lathe(out,x,z,[[y,r*.82],[y+height*.045,r],[y+height*(.47-.065*n),.015]],n===2?conifer[(color+1)%4]:conifer[color%4],6,n*.19);
    }
    anchored(out,start,x,z);
  }
  function broadleaf(out,x,z,s,apples=false,seed=1) {
    const start=out.length,rng=random(688+seed);
    oval(out,x+.48*s,z+.29*s,1.58*s,.88*s,'#8ca269');
    lathe(out,x,z,[[0,.23*s],[.42*s,.19*s],[1.75*s,.16*s],[2.25*s,.11*s]],oak,6,.2);
    rod(out,[x,1.1*s,z],[x-.67*s,2.38*s,z+.06*s],.13*s,oak);
    rod(out,[x,1.5*s,z],[x+.7*s,2.45*s,z+.18*s],.12*s,oak);
    const colors=apples?['#769547','#96ac4e','#8aa649']:verdure;
    blob(out,x-.59*s,2.63*s,z+.18*s,1.02*s,1.02*s,1.03*s,colors[0],7,.3);
    blob(out,x+.59*s,2.66*s,z+.08*s,1.04*s,1.02*s,1.05*s,colors[1],7,.7);
    blob(out,x,3.43*s,z-.24*s,1.06*s,1.05*s,.99*s,colors[2],7,.1);
    if(apples){
      for(let i=0;i<7;i++) {
        const angle=i*2.4,rx=1.15+(.15*rng()),ry=2.4+.6*rng();
        blob(out,x+Math.cos(angle)*rx*s,ry*s,z+Math.sin(angle)*rx*s,.14*s,.16*s,.15*s,'#cd5843',5,.2);
      }
    }
    anchored(out,start,x,z);
  }
  function fence(out,points,light='#c2a66e'){
    const wood='#a88c5e';
    for(let i=0;i<points.length;i++){
      const [x,z]=points[i],start=out.length;
      box(out,x,0,z,.18,.89,.19,wood);
      lathe(out,x,z,[[.86,.15],[1.05,.016]],light,4,Math.PI/4);
      anchored(out,start,x,z);
      if(i){const [px,pz]=points[i-1],from=out.length;
        for(const y of [.32,.69])rod(out,[px,y,pz],[x,y+.03,z],.075,light,4);
        anchored(out,from,(x+px)/2,(z+pz)/2);
      }
    }
  }
  function crate(out,x,y,z,s=.82){
    box(out,x,y,z,s,s*.58,s*.8,'#ac7b46');
    for(const side of [-1,1]){
      box(out,x,y+s*.51,z+side*s*.4,s+.06,s*.1,.07,'#d2a56b');
      for(const dx of [-.4,.4])box(out,x+s*dx,y+s*.04,z+side*s*.41,.105*s,s*.54,.06,'#d8ab75');
    }
  }
  function barrel(out,x,z,s=1){
    lathe(out,x,z,[[.03,.37*s],[.22*s,.44*s],[.83*s,.44*s],[1.01*s,.35*s]],'#b68b57',8,.22);
    for(const y of [.22,.79])lathe(out,x,z,[[y*s,.452*s],[(y+.07)*s,.452*s]],'#746958',8,.22);
  }
  function roof(out,x,z,w,d,eave,rise,color) {
    const x0=x-w/2,x1=x+w/2,z0=z-d/2,z1=z+d/2,top=eave+rise;
    face(out,[[x0,eave,z0],[x0,eave,z1],[x,top,z1],[x,top,z0]],color);
    face(out,[[x,top,z0],[x,top,z1],[x1,eave,z1],[x1,eave,z0]],color);
    face(out,[[x0,eave,z1],[x1,eave,z1],[x,top,z1]],'#e6cfa1');
    face(out,[[x1,eave,z0],[x0,eave,z0],[x,top,z0]],'#dcc394');
    for(const end of [z0,z1])for(const side of [-1,1])rod(out,[x+side*w/2,eave,end],[x,top,end],.085,'#8a5941',4);
    rod(out,[x,top+.02,z0-.05],[x,top+.02,z1+.05],.11,'#bb6f47',5);
  }
  function windowFront(out,x,y,z,w,h) {
    box(out,x,y,z,w+.18,h+.16,.12,'#795d42');
    box(out,x,y+.084,z+.079,w,h,.045,'#7d9d9a');
    box(out,x,y+.06,z+.109,.075,h+.025,.045,'#e7d5a9');
    box(out,x,y+h*.55,z+.11,w,.065,.05,'#e7d5a9');
    box(out,x,y-.06,z+.085,w+.28,.12,.23,'#aa7950');
  }
  function cottage(out){
    const x=-14,z=-4.25,s=out.length,w=3.75,d=3.0;
    oval(out,x+.72,z+.35,2.8,1.73,'#889d68');
    box(out,x,.02,z,w+.05,.44,d+.05,'#a8a58d');
    box(out,x,.44,z,w,2.35,d,'#ecd3a3');
    const front=z+d/2;
    for(const dx of [-1.75,0,1.75])box(out,x+dx,.43,front+.035,.14,2.37,.14,beam);
    for(const y of [.56,2.48])box(out,x,y,front+.03,w,.12,.13,beam);
    box(out,x+.48,.44,front+.075,.77,1.56,.13,'#617d6b');
    box(out,x+.49,1.65,front+.15,.38,.25,.045,'#a6c0ae');
    windowFront(out,x-.85,1.24,front+.08,.67,.81);
    box(out,x-.85,1.14,front+.16,1.08,.19,.26,'#ad7548');
    for(let k=0;k<4;k++)blob(out,x-1.2+k*.22,1.41,front+.26,.16,.12,.15,k%2?'#d17b58':'#e5af55',5,.1);
    roof(out,x,z,4.45,3.55,2.77,1.48,'#b96e4b');
    for(const side of [-1,1])for(let i=1;i<3;i++){
      const t=i/3;
      rod(out,[x+side*2.225*t,4.25-1.48*t+.032,z-1.765],[x+side*2.225*t,4.25-1.48*t+.032,z+1.765],.042,'#c77c54',4);
    }
    box(out,x+.81,3.1,z-.58,.48,1.47,.51,'#a48368');box(out,x+.81,4.49,z-.58,.57,.15,.60,'#805f4c');
    windowFront(out,x,3.0,z+1.79,.43,.42);
    box(out,x+.55,.1,front+.32,1.27,.22,.4,'#b4a98d');
    anchored(out,s,x,z);
    const t=out.length;barrel(out,-16.15,-3.13,.84);anchored(out,t,-16.15,-3.13);
  }
  const millX=0,millZ=-10.55;
  function windmill(out){
    const x=millX,z=millZ,s=out.length;
    oval(out,x+.85,z+.43,2.84,1.75,'#889b66');
    lathe(out,x,z,[[0,1.76],[.48,1.83],[1.06,1.73]],'#b7aca0',8,Math.PI/8);
    lathe(out,x,z,[[.64,1.75],[4.12,1.3],[5.02,1.19]],['#eedab3','#dfcba8'],8,Math.PI/8);
    lathe(out,x,z,[[3.58,1.42],[3.72,1.42]],'#96734f',8,Math.PI/8);
    for(let i=0;i<8;i++){
      const a=Math.PI/8+i*TAU/8;
      rod(out,[x+Math.cos(a)*1.69,.82,z+Math.sin(a)*1.69],[x+Math.cos(a)*1.26,4.95,z+Math.sin(a)*1.26],.065,'#aa8057',4);
    }
    lathe(out,x,z,[[4.91,1.42],[5.17,1.52],[6,.81],[6.2,.22]],slate,8,Math.PI/8);
    lathe(out,x,z,[[6.11,.24],[6.42,.03]],'#a37946',6);
    box(out,x,.07,z+1.67,1.03,1.66,.13,beam);
    box(out,x,.11,z+1.77,.82,1.51,.10,'#758b73');
    for(const yy of [.45,1.36])box(out,x,yy,z+1.84,.79,.08,.07,'#99aa89');
    windowFront(out,x+.02,2.3,z+1.42,.52,.7);
    box(out,x,.025,z+1.97,1.53,.21,.58,'#b5a68b');
    rod(out,[x,4.77,z+1.09],[x,4.77,z+2.04],.23,'#795536',8);
    anchored(out,s,x,z);
    const t=out.length;
    for(let i=0;i<3;i++)blob(out,1.72+i*.38,.38+(i===2?.17:0),-9.77+(i%2)*.42,.32,.48,.27,'#dfbd79',7,i);
    anchored(out,t,2,-9.53);
  }
  function scenery(time=0){
    const out=[],x=millX,z=millZ+2.11,y=4.77,rot=time*.29+.58;
    for(let i=0;i<4;i++){
      const angle=rot+i*Math.PI/2;
      const point=(r,width,depth=0)=>[x+Math.cos(angle)*r-Math.sin(angle)*width,y+Math.sin(angle)*r+Math.cos(angle)*width,z+depth];
      rod(out,point(.08,0),point(3.04,0),.065,'#885b39',5);
      const a=point(.93,.02),b=point(3.14,.02),c=point(3.16,.69),d=point(1.06,.41);
      face(out,[a,b,c,d],'#f8e4ad');
      rod(out,a,b,.048,'#976f42',4);rod(out,d,c,.037,'#bc965e',4);
      for(let j=0;j<5;j++){const r=1.1+j*.48;rod(out,point(r,.01,.022),point(r,.405+(r-1)*.131,.022),.029,'#bd985f',4);}
    }
    blob(out,x,y,z+.035,.26,.26,.2,'#bc8a49',8,.2);
    anchored(out,0,millX,millZ);
    return out;
  }
  function market(out){
    const x=12,z=-2.55,from=out.length;
    oval(out,x+.38,z+.5,2.85,1.4,'#899e68');
    box(out,x,.13,z-.44,3.28,1.55,.36,'#a6774b');
    for(const dx of [-1.95,1.95])for(const dz of [-1.0,1.04])box(out,x+dx,0,z+dz,.14,2.57,.15,oak);
    box(out,x,1.05,z+.67,3.67,.22,.92,'#b78956');
    box(out,x,.05,z+.7,3.53,1.03,.58,'#c3a16e');
    for(let i=0;i<9;i++)box(out,x-1.62+i*.405,.08,z+1.0,.055,.96,.045,'#af8d60');
    box(out,x,.27,z+1.04,3.62,.12,.09,'#966c48');
    const strips=9,w=.497,near=z+1.44,far=z-1.29;
    for(let i=0;i<strips;i++){
      const a=x-(strips*w)/2+i*w,b=a+w,c=i%2?'#f1ddb4':'#be7358',c2=i%2?'#e5cda5':'#ae634d';
      face(out,[[a,2.71,far],[b,2.71,far],[b,3.1,z-.52],[a,3.1,z-.52]],c);
      face(out,[[a,3.1,z-.52],[b,3.1,z-.52],[b,2.48,near],[a,2.48,near]],c);
      face(out,[[a,2.48,near],[b,2.48,near],[b,2.24,near],[(a+b)/2,2.15,near],[a,2.24,near]],c2);
    }
    for(let i=0;i<3;i++){
      const dx=x-1.1+i*1.08;
      crate(out,dx,1.27,z+.6,.72);
      for(let j=0;j<3;j++)blob(out,dx+(j-1)*.18,1.74+(j===1?.11:0),z+.65,.17,.17,.16,['#c85e42','#dc9a39','#85984c'][i],6,j);
    }
    anchored(out,from,x,z);
    const s=out.length;crate(out,14.45,.03,-1.9,1);crate(out,14.63,.62,-1.98,.72);
    for(let j=0;j<3;j++){
      const xx=14.36+j*.42,zz=-1.04+(j%2)*.24;
      blob(out,xx,.26,zz,.3,.24,.3,'#db8b38',8,j);
      rod(out,[xx,.43,zz],[xx+.03,.54,zz],.04,'#7e7c47');
    }
    anchored(out,s,14.48,-1.64);
  }
  function wheatStalk(out,x,y,z,s,lean=.1){
    const stem='#c89747',gold='#edc35e';
    rod(out,[x,y,z],[x+lean*s,y+1.1*s,z],.025*s,stem,4);
    for(let j=0;j<3;j++){
      const h=(.58+j*.15)*s,side=j%2?-1:1,offset=(.23-j*.03)*s;
      face(out,[[x+lean*h*.9,y+h-.04*s,z],[x+side*offset+lean*h,y+h+.17*s,z+.045*s],[x+lean*h+.055*s,y+h+.13*s,z+.06*s]],gold);
      face(out,[[x+lean*h*.9,y+h-.04*s,z],[x+lean*h+.055*s,y+h+.13*s,z+.06*s],[x-side*offset+lean*h,y+h+.2*s,z-.04*s]],'#e0af50');
    }
  }
  function field(out,x,z,width,depth,seed){
    const rng=random(seed);
    const rowWidth=.39,rows=Math.floor(width/rowWidth),columns=Math.floor(depth/.49);
    face(out,[[x,0.085,z],[x+width,.085,z],[x+width,.085,z+depth],[x,.085,z+depth]],'#bfa562',-1,false);
    for(let i=0;i<rows;i++){
      const px=x+.22+i*rowWidth,topY=.63+rng()*.14;
      for(let j=0;j<columns;j++){
        const pz=z+.20+j*.49+rng()*.06,s=out.length;
        // Two crossing leaf planes per plant retain depth in a turning camera.
        const color=i%3===0?'#e8c566':i%3===1?'#dabb58':'#e4bf5d';
        face(out,[[px-.14,.1,pz],[px+.13,.1,pz],[px+.16,topY-.07,pz],[px+.08,topY+.13,pz],[px+.02,topY-.035,pz],[px-.055,topY+.08,pz],[px-.1,topY-.06,pz]],color);
        face(out,[[px,.1,pz-.15],[px,.1,pz+.12],[px+.035,topY+.04,pz+.09],[px+.07,topY+.16,pz+.01],[px,topY-.05,pz-.03],[px,topY+.018,pz-.15]],'#d4ac4d');
        anchored(out,s,px,pz);
      }
    }
  }
  function flowers(out,x,z,s,seed){
    const rng=random(seed),start=out.length;
    for(let i=0;i<4;i++){
      const px=x+(rng()-.5)*s,pz=z+(rng()-.5)*s,h=(.15+rng()*.15)*s,r=.075*s;
      face(out,[[px-.02,.015,pz],[px+.025,.015,pz],[px+.04,h,pz]],'#708b4f');
      face(out,ring(px,h,pz,r,r,5),i%3?'#f8e3a4':'#e1b553',0,false);
    }
    anchored(out,start,x,z);
  }
  const orchardTrees=[[-16,0,.95],[-12.65,.3,.87],[-15,3.9,1.03],[-12.75,5.9,.85],[-8.7,7.1,.82]];
  const forestTrees=[
    [-18,-5,3.4,1],[-17,-7.6,4.4,0],[-15.8,-9.5,3.5,2],[-12.2,-10,3.3,2],[-10.3,-11.7,4.4,1],
    [-8.8,-10.9,3.1,3],[-6.3,-12.5,3.6,1],[-4.3,-12.6,4.4,2],[3.3,-12.5,3.55,1],
    [6.5,-11.4,4.45,0],[8.8,-11.2,3.8,1],[10.4,-10.7,3.0,2],[12.6,-9.9,3.6,2],[14.5,-8.1,4.25,0],
    [16.7,-7.3,3.5,3],[17.6,-5.4,4.7,1],[16.4,-4.8,3.0,2],[18.3,-2.6,3.9,2],
    [-16.4,8.25,2.5,3],[-13.9,10.8,2.65,2],[12.7,11.03,1.9,3],[14.2,10.2,2.75,1]
  ];
  function terrain(){
    const faces=[];
    ground(faces);
    cottage(faces);windmill(faces);market(faces);
    orchardTrees.forEach(([x,z,s],i)=>broadleaf(faces,x,z,s,true,i+1));
    forestTrees.forEach(([x,z,h,c])=>pine(faces,x,z,h,c));
    broadleaf(faces,-10,-6.9,1.09,false,28);
    broadleaf(faces,14.55,4.6,1.1,false,83);
    broadleaf(faces,-3.3,12.2,.66,false,28);
    field(faces,3.72,-9.7,3.22,2.68,47);
    field(faces,-7.65,-8.95,3.34,2.48,71);
    field(faces,4.09,-6.4,2.88,1.85,27);
    fence(faces,[[-8.21,-6.05],[-8.22,-7.9],[-8.19,-9.5],[-6.42,-9.63],[-4.57,-9.72]]);
    fence(faces,[[3.63,-10.05],[5.51,-10.07],[7.43,-10.02],[7.56,-8.2],[7.52,-6.42]]);
    fence(faces,[[-16.9,4.55],[-16.6,2.7],[-16.7,1.06]]);
    fence(faces,[[-14.6,6.97],[-12.87,7.62],[-11.41,7.82]]);
    fence(faces,[[9.77,-4.86],[11.94,-4.86],[14.35,-4.77]]);
    const stones=[[-12.5,10.6,.59],[-10,11.5,.42],[-8.1,10.95,.65],[4.56,10.65,.35],[6.23,10.06,.36],[17.5,5.55,.48],[-17.9,-3.2,.72],[16,-5.7,.55],[7.4,-11.9,.83],[-8.3,-11.95,.53],[-2.1,12.8,.45]];
    stones.forEach(([x,z,s],i)=>stone(faces,x,z,s,rockColor[i%3],i*.3));
    const patches=[[-5.2,6.05],[-6.5,6.3],[-12.15,2.15],[-8.55,.02],[-17.15,3.3],[-2.6,4.5],[4.4,3.8],[7.25,4.27],[11.85,4.73],[14.72,-.4],[8.22,-.51],[-3.2,-1.5],[4.35,-2.55],[4.72,11.01],[-1.35,11.02]];
    patches.forEach(([x,z],i)=>flowers(faces,x,z,1.12,i+75));
    return faces;
  }
  const costumes={
    hero:   {skin:'#d7a276',hair:'#694d38',shirt:'#548580',trouser:'#675846',scarf:'#d8a34c',sleeve:'#588c86'},
    keeper: {skin:'#c39368',hair:'#59402e',shirt:'#708e54',trouser:'#6c5e49',scarf:'#b9654a',sleeve:'#75935b'},
    miller: {skin:'#996746',hair:'#44342c',shirt:'#f0dcb3',trouser:'#596a67',scarf:'#c3954f',sleeve:'#f2deb5'},
    trader: {skin:'#e1ac87',hair:'#a65337',shirt:'#795671',trouser:'#565968',scarf:'#4a928c',sleeve:'#ead3aa'}
  };
  function actor(kind,x,z,yaw=0,time=0,moving=false){
    const p=costumes[kind]||costumes.hero,out=[];
    const bounce=moving?Math.abs(Math.sin(time*8))*.065:Math.sin(time*1.8)*.018;
    const stride=moving?Math.sin(time*8)*.22:0;
    for(const side of [-1,1]){
      const dx=.149*side,dz=side*stride,boot=Math.max(0,-side*stride*.2);
      box(out,dx,.04+boot,dz+.05,.23,.18,.35,'#644d39');
      box(out,dx,.18+boot,dz,.21,.40,.23,p.trouser);
      if(kind==='hero')box(out,dx,.36+boot,dz+.012,.22,.07,.235,'#ae8952');
    }
    const body=.52+bounce;
    lathe(out,0,0,[[body,.31,.21],[body+.47,.355,.23],[body+.6,.26,.19]],p.shirt,7,Math.PI/7);
    if(kind==='hero'||kind==='keeper')lathe(out,0,0,[[body+.065,.33,.225],[body+.14,.335,.23]],'#775c3f',7,Math.PI/7);
    if(kind==='miller'){
      face(out,[[-.2,body+.53,.206],[.2,body+.53,.206],[.27,body-.04,.237],[-.27,body-.04,.237]],'#c69a52');
      box(out,0,body+.14,.245,.25,.14,.035,'#d8af68');
    }
    if(kind==='trader')face(out,[[-.18,body+.59,.178],[.17,body+.59,.178],[0,body+.24,.249]],'#e8d7b6');
    for(const side of [-1,1]){
      const elbow=[side*.39,body+.30,side*stride*.5],hand=[side*.37,body+.12,.13+side*stride];
      rod(out,[side*.26,body+.55,0],elbow,.133,p.sleeve,6);
      rod(out,elbow,hand,.105,p.sleeve,6);blob(out,...hand,.105,.12,.105,p.skin,5);
    }
    lathe(out,0,.015,[[body+.58,.182],[body+.7,.16]],p.skin,7);
    lathe(out,0,.012,[[body+.57,.236,.197],[body+.655,.225,.195]],p.scarf,7);
    if(kind==='trader'||kind==='hero'){
      face(out,[[.025,body+.64,.2],[.17,body+.6,.214],[.08,body+.32,.26],[-.04,body+.39,.25]],p.scarf);
    }
    const headY=1.46+bounce;
    blob(out,0,headY,0,.322,.349,.30,p.skin,8,Math.PI/8);
    for(const side of [-1,1]){
      blob(out,side*.303,headY-.02,.017,.072,.1,.067,p.skin,5);
      box(out,side*.116,headY+.035,.267,.057,.05,.042,'#463d35');
    }
    blob(out,0,headY-.025,.285,.059,.068,.071,p.skin,6);
    lathe(out,0,-.02,[[headY+.10,.315,.302],[headY+.25,.319,.292],[headY+.33,.19,.171]],p.hair,8,Math.PI/8);
    if(kind==='keeper'){
      for(const side of [-1,1])blob(out,side*.272,headY+.12,.048,.12,.135,.13,p.hair,6);
      lathe(out,0,0,[[headY+.24,.476,.457],[headY+.30,.497,.463],[headY+.335,.342,.312],[headY+.525,.272,.26],[headY+.55,.18,.185]],'#e0bd72',9,.2);
      lathe(out,0,0,[[headY+.328,.344,.319],[headY+.393,.324,.306]],'#ae5943',9,.2);
    }else if(kind==='miller'){
      lathe(out,0,-.03,[[headY+.095,.342,.315],[headY+.25,.341,.32],[headY+.395,.185,.172]],'#728fa3',8,.28);
      blob(out,-.07,headY+.105,-.285,.18,.17,.15,'#55788f',6);
      face(out,[[-.05,headY+.13,-.35],[.16,headY+.12,-.31],[.12,headY-.24,-.29]],'#7797a9');
    }else if(kind==='trader'){
      for(const [px,py,pz] of [[-.21,.19,.12],[-.08,.26,.21],[.09,.29,.12],[.22,.17,.11]])
        blob(out,px,headY+py,pz,.145,.13,.14,p.hair,5,.2);
    }else{
      lathe(out,0,-.015,[[headY+.215,.391,.36],[headY+.255,.418,.38],[headY+.29,.303,.293],[headY+.48,.204,.20]],'#b79965',8,.15);
      lathe(out,0,-.015,[[headY+.281,.312,.299],[headY+.344,.276,.274]],'#6e7050',8,.15);
      box(out,0,body+.12,-.23,.45,.41,.24,'#987345');box(out,0,body+.37,-.255,.48,.18,.27,'#b88e55');
    }
    const co=Math.cos(yaw),si=Math.sin(yaw);
    for(const f of out){
      f.v=f.v.map(([px,py,pz])=>[x+co*px+si*pz,py,z-si*px+co*pz]);
      f.anchor=[x,z];
    }
    oval(out,x+.07,z+.08,.37,.27,'#7d9466',.115);
    return out;
  }
  function item(type,x,z,time=0) {
    const out=[],rise=.075*Math.sin(time*2.6+x+z),y=.57+rise;
    oval(out,x+.045,z+.05,.38,.25,'#8da06b',.12);
    if(type==='apple'){
      lathe(out,x,z,[[y-.38,.09],[y-.31,.26],[y-.09,.413],[y+.12,.454],[y+.23,.33],[y+.193,.14]],
        ['#c34d39','#de5941','#e76a47','#e8794e','#c5573c'],8,.18);
      rod(out,[x,y+.16,z],[x+.082,y+.52,z-.016],.05,'#805937',5);
      face(out,[[x+.05,y+.37,z],[x-.10,y+.57,z-.042],[x-.365,y+.60,z-.04],[x-.24,y+.39,z+.02]],'#527c49');
      face(out,[[x-.365,y+.60,z-.04],[x-.10,y+.57,z-.042],[x+.05,y+.37,z]],'#8eae57');
      face(out,[[x+.08,y+.1,z+.415],[x+.17,y+.17,z+.368],[x+.14,y+.22,z+.35],[x+.075,y+.17,z+.39]],'#ffc78a',0,false);
    }else if(type==='wheat'){
      for(let j=0;j<5;j++){
        const a=j*TAU/5,dx=Math.cos(a)*.15,dz=Math.sin(a)*.13;
        wheatStalk(out,x+dx,.035+rise,z+dz,1.0+(j%3)*.074,.17*Math.cos(a));
      }
      lathe(out,x,z,[[.39+rise,.175,.14],[.48+rise,.163,.14]],'#ae7f4e',7,.24);
    }
    anchored(out,0,x,z);return out;
  }
  function insideBoundary(x,z){
    let inside=false;
    for(let i=0,j=islandOutline.length-1;i<islandOutline.length;j=i++){
      const [a,b]=islandOutline[i],[c,d]=islandOutline[j];
      if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
    }
    return inside;
  }
  const streamCenter=[[-20.1,5.1],[-16.7,6.6],[-13.4,8.8],[-9.7,10],[-5.3,9.8],[-1.1,8.4],[2.7,8.1],[6.8,8.6],[11.3,9.3],[14.3,8.5],[17.4,7.2],[19.6,6.3]];
  function isWalkable(x,z){
    if(!insideBoundary(x/0.955,z/0.94))return false;
    if(Math.abs(x+14)<2.12&&Math.abs(z+4.25)<1.72)return false;
    if(Math.hypot(x-millX,z-millZ)<1.92)return false;
    if(Math.abs(x-12)<2.07&&Math.abs(z+2.55)<1.23)return false;
    if(orchardTrees.some(([tx,tz])=>Math.hypot(x-tx,z-tz)<.47))return false;
    if(forestTrees.some(([tx,tz])=>Math.hypot(x-tx,z-tz)<.48))return false;
    if(x>.42&&x<2.28)return true;
    for(let i=1;i<streamCenter.length;i++){
      const [ax,az]=streamCenter[i-1],[bx,bz]=streamCenter[i];
      if(x>=ax&&x<=bx){
        const cz=az+(bz-az)*(x-ax)/(bx-ax);
        if(Math.abs(z-cz)<1.11)return false;
        break;
      }
    }
    return true;
  }
  window.NumberwoodArt = {terrain,scenery,actor,item,isWalkable};
})();
