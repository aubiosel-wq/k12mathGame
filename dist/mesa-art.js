// Geometry for Measure Mesa. World X and Z are metres; Y is elevation above the rim.
(() => {
  'use strict';

  const TAU = 2 * Math.PI;
  const bridgeZ = 1.5;
  const deckWidth = 2.46;
  const colors = {
    cedar: '#955339', cedarLight: '#cf8e57', timber: '#6d4335', plank: '#d49a65',
    cream: '#f7d797', turquoise: '#34878b', canvas: '#d96e41', iron: '#48575f',
    brass: '#d49741', prickly: '#4a876a', agave: '#5e927d', stone: '#bc6945'
  };

  function face(out, v, c, layer = 0, lit = true) { out.push({v, c, layer, lit}); }
  function group(out, x, z, build) {
    const from = out.length;
    build();
    for (let i = from; i < out.length; i++) if (out[i].layer === 0) out[i].anchor = [x,z];
  }
  function corners(x,y,z,w,d) {
    return [[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]];
  }
  function box(out,x,y,z,w,h,d,color,layer=0) {
    const base=corners(x,y,z,w,d), top=corners(x,y+h,z,w,d);
    for(let i=0;i<4;i++) {
      const j=(i+1)%4;
      face(out,[base[i],base[j],top[j],top[i]],color,layer);
    }
    face(out,top,color,layer);
  }
  function ring(x,y,z,rx,rz,sides=8,phase=.26) {
    return Array.from({length:sides},(_,i)=>{
      const t=phase+i/sides*TAU;
      return [x+Math.cos(t)*rx,y,z+Math.sin(t)*rz];
    });
  }
  function polygonPot(out,x,z,profile,palette,sides=8,phase=.26) {
    const loops=profile.map(([y,rx,rz=rx,dx=0,dz=0])=>ring(x+dx,y,z+dz,rx,rz,sides,phase));
    for(let k=1;k<loops.length;k++) for(let i=0;i<sides;i++) {
      const j=(i+1)%sides;
      face(out,[loops[k-1][i],loops[k][i],loops[k][j],loops[k-1][j]],palette[(k-1)%palette.length]);
    }
    face(out,loops.at(-1),palette.at(-1));
  }
  function rod(out,a,b,r,color,sides=5) {
    const dx=b[0]-a[0], dy=b[1]-a[1], dz=b[2]-a[2], len=Math.hypot(dx,dy,dz);
    if(!len) return;
    const X=dx/len,Y=dy/len,Z=dz/len, hor=Math.hypot(X,Z);
    const u=hor ? [Z/hor,0,-X/hor] : [1,0,0];
    const v=[Y*u[2]-Z*u[1],Z*u[0]-X*u[2],X*u[1]-Y*u[0]];
    const start=[],end=[];
    for(let i=0;i<sides;i++) {
      const t=TAU*i/sides;
      const offset=u.map((p,k)=>r*(p*Math.cos(t)+v[k]*Math.sin(t)));
      start.push(a.map((p,k)=>p+offset[k]));
      end.push(b.map((p,k)=>p+offset[k]));
    }
    for(let i=0;i<sides;i++){const j=(i+1)%sides;face(out,[start[i],end[i],end[j],start[j]],color);}
    face(out,end,color);
  }
  function flat(out,x,z,rx,rz,color,y=.025,layer=-2) {
    face(out,ring(x,y,z,rx,rz,9),color,layer,false);
  }
  function ribbon(out,points,width,color,y,layer) {
    const pairs=points.map((p,i)=>{
      const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
      const distance=Math.hypot(b[0]-a[0],b[1]-a[1]) || 1;
      const x=(a[1]-b[1])/distance*width/2,z=(b[0]-a[0])/distance*width/2;
      return [[p[0]-x,y,p[1]-z],[p[0]+x,y,p[1]+z]];
    });
    for(let i=1;i<pairs.length;i++) face(out,[pairs[i-1][0],pairs[i][0],pairs[i][1],pairs[i-1][1]],color,layer,false);
  }

  // Each row describes the traversable shelf from its outer edge to its canyon lip.
  // The three rows around the bridge have straight, parallel lips.
  const rows=[
    [-13,-10.6,-1.55,1.45,10.8],[-12,-15.4,-1.4,1.35,14.8],[-9.5,-18.9,-1.9,1.6,18.2],
    [-6.3,-20.5,-1.2,1.8,20],[-3.4,-20.8,-.7,1.1,20.7],[-1,-20.6,0,.3,20.4],
    [.12,-20.7,0,0,20.6],[1.5,-20.4,0,0,20.9],[2.9,-20.0,0,0,20.3],
    [5.3,-19.6,-1.05,.5,19.8],[7.8,-18.6,-.8,1.15,18.7],[10.1,-17.4,-2.05,1.55,17.6],
    [12.3,-14.1,-1.8,2.2,15.0],[13.4,-10.7,-2.15,1.95,11.5]
  ];
  const edges=(row,gap)=>[row[1],-gap/2+row[2],gap/2+row[3],row[4]];
  function edgesAt(z,gap) {
    if(z<rows[0][0] || z>rows.at(-1)[0]) return null;
    const i=Math.max(1,rows.findIndex((r,index)=>index>0&&r[0]>=z));
    const lo=rows[i-1], hi=rows[i];
    const t=(z-lo[0])/(hi[0]-lo[0]);
    const a=edges(lo,gap),b=edges(hi,gap);
    return a.map((x,k)=>x+(b[k]-x)*t);
  }

  function canyon(out,gap) {
    const strata=['#684451','#96504c','#ab5750','#ca7656','#d9875c','#a65a49','#e4a270','#f8c887'];
    const elevations=[-5.7,-4.85,-4.03,-3.66,-2.45,-1.84,-1.57,-.39,0];
    const erosion=[.97,.98,.98,1,.99,1.006,.993,1,.998];
    for(const bank of [0,1]) {
      const side=bank===0?-1:1, center=side*11;
      const left=[],right=[];
      for(const row of rows) {
        const s=edges(row,gap);
        left.push([s[bank*2],row[0]]);right.push([s[bank*2+1],row[0]]);
      }
      const footprint=left.concat([...right].reverse());
      const rings=elevations.map((height,l)=>footprint.map(([x,z],i)=>{
        const oscillation=l===0 || l===elevations.length-1 ? 0 : .14*Math.sin(z*.67+l*.22+x*.30);
        return [center+(x-center)*erosion[l],height+oscillation,z*erosion[l]];
      }));
      for(let l=1;l<rings.length;l++) {
        for(let i=0;i<footprint.length;i++) {
          const j=(i+1)%footprint.length;
          face(out,[rings[l-1][i],rings[l-1][j],rings[l][j],rings[l][i]],strata[l-1],-6);
        }
      }
      const top=['#e9bb80','#eabe86','#edc38b','#e7b77d','#eac08a','#eec792'];
      for(let i=1;i<rows.length;i++) {
        const divisions=[0,.23,.56,.8,1];
        const edgePoint=(index,t)=>[left[index][0]*(1-t)+right[index][0]*t,0,rows[index][0]];
        for(let j=1;j<divisions.length;j++) {
          const a=edgePoint(i-1,divisions[j-1]),b=edgePoint(i-1,divisions[j]);
          const c=edgePoint(i,divisions[j]),d=edgePoint(i,divisions[j-1]);
          face(out,[a,b,c,d],top[(i*5+j*3+bank)%top.length],-5,false);
        }
      }
    }
    // The river floor is visible between the two independent cliff walls.
    const river=rows.map((r,i)=>[Math.sin(i*.65)*.72,r[0]]);
    river.unshift([river[0][0],-13.9]);river.push([river.at(-1)[0],14.1]);
    for(let i=1;i<river.length;i++) {
      const a=river[i-1],b=river[i],w=gap*.5+2.04;
      const point=(p,k,y)=>[p[0]+k*w,y,p[1]];
      for(const [k,l,c] of [[-1,-.71,'#469999'],[-.71,-.35,'#338b91'],[-.35,.3,'#247d88'],[.3,.73,'#338b90'],[.73,1,'#67a79d']]) {
        face(out,[point(a,k,-4.85),point(b,k,-4.85),point(b,l,-4.85),point(a,l,-4.85)],c,-8,false);
      }
      const shift=.38*Math.sin(i*3.7);
      ribbon(out,[[a[0]+shift,a[1]],[b[0]+shift-.13,(a[1]+b[1])/2],[b[0]+shift+.13,b[1]]],.042,'#92d3c3',-4.82,-7.6);
    }
  }

  function trail(out,points,width=1.65) {
    ribbon(out,points,width+.21,'#cc9869',.012,-3.9);
    ribbon(out,points,width,'#f6d79e',.026,-3.8);
  }
  function butte(out,x,z,r,h,seed) {
    group(out,x,z,()=>{
      flat(out,x+.38*r,z+.15*r,1.1*r,.75*r,'#c78c65');
      const land=['#a85544','#c27049','#df8b57','#d0764d','#e79b61','#efb075','#cf7953','#ebb17b'];
      const levels=[[0,1],[.16,.88],[.28,.7],[.30,.73],[.42,.53],[.60,.50],[.67,.43],[.70,.48],[.98,.42],[1,.34]];
      const rings=levels.map(([rise,wide],l)=>Array.from({length:8},(_,i)=>{
        const a=TAU*i/8+.18*seed, noise=1+.12*Math.sin(17*i+seed);
        const k=r*wide*noise;
        return [x+Math.cos(a)*k+.12*r*rise*Math.sin(seed),h*rise,z+Math.sin(a)*k*.82+.13*r*rise];
      }));
      for(let l=1;l<rings.length;l++) for(let i=0;i<8;i++) {
        const j=(i+1)%8;
        face(out,[rings[l-1][i],rings[l][i],rings[l][j],rings[l-1][j]],land[(l-1)%land.length]);
      }
      face(out,rings.at(-1),'#f2bd86');
    });
  }

  // A weathered rock arch has a genuine opening, visible from both banks.
  function arch(out,x,z) {
    group(out,x,z,()=>{
      const front=z+.73,back=z-.73;
      const outer=[[-2.92,0],[-2.83,2.05],[-2.23,3.65],[-1.38,4.41],[-.2,4.82],[1.32,4.48],[2.27,3.48],[2.73,1.61],[2.96,0]];
      const inner=[[-1.72,0],[-1.60,.95],[-1.30,2.08],[-.87,2.55],[-.03,2.80],[.83,2.54],[1.32,1.78],[1.54,.77],[1.59,0]];
      for(let i=0;i<outer.length-1;i++){
        const j=i+1;
        const pt=(p,k,d)=>[x+p[k][0],p[k][1],d];
        const side=['#c97951','#cf8258','#df9965','#e8a96c','#df9b65','#d18a5a','#bf704d','#b46a49'][i];
        face(out,[pt(outer,i,front),pt(outer,j,front),pt(inner,j,front),pt(inner,i,front)],side);
        face(out,[pt(outer,j,back),pt(outer,i,back),pt(inner,i,back),pt(inner,j,back)],'#ae644a');
        face(out,[pt(outer,i,back),pt(outer,j,back),pt(outer,j,front),pt(outer,i,front)],'#e9ad76');
        face(out,[pt(inner,i,front),pt(inner,j,front),pt(inner,j,back),pt(inner,i,back)],'#a3604b');
      }
    });
  }
  function stone(out,x,z,size,seed=0) {
    group(out,x,z,()=>{
      polygonPot(out,x,z,[[0,size,.73*size],[.35*size,.86*size,.63*size],[.59*size,.48*size,.4*size,.06*size]],['#bc805d','#d69764','#e0a873'],5,.1+seed);
    });
  }
  function cactus(out,x,z,s) {
    group(out,x,z,()=>{
      flat(out,x+.17*s,z+.12*s,s*.55,s*.35,'#ce9d70');
      const limb=(xx,zz,base,height,r)=>polygonPot(out,xx,zz,[[base,r],[base+height*.86,r],[base+height*r*.4+height*.86,r*.76],[base+height,r*.24]],['#508769','#5a9972','#79aa7a'],7,.2);
      limb(x,z,0,2.42*s,.235*s);
      rod(out,[x,1.04*s,z],[x-.55*s,1.04*s,z],.145*s,'#528c6c',6);
      limb(x-.55*s,z,.94*s,.92*s,.145*s);
      rod(out,[x,.72*s,z],[x+.46*s,.72*s,z+.04*s],.13*s,'#4a8266',6);
      limb(x+.46*s,z+.04*s,.66*s,.66*s,.13*s);
      for(const offset of [-.10,.09]) {
        rod(out,[x+offset*s,.11*s,z+.20*s],[x+offset*s,2.24*s,z+.2*s],.014*s,'#8eae77',4);
      }
      polygonPot(out,x-.53*s,z+.01*s,[[1.85*s,.115*s],[1.94*s,.13*s],[1.98*s,.075*s]],['#bc6e72','#dc8c82'],6,.4);
    });
  }
  function agave(out,x,z,s,seed) {
    group(out,x,z,()=>{
      for(let i=0;i<9;i++) {
        const a=i*TAU/9+seed,r=s*(.52+.23*Math.sin(i*2+seed)),h=s*(.38+.54*Math.abs(Math.cos(i*5+seed)));
        const x1=x+Math.cos(a)*r,z1=z+Math.sin(a)*r;
        const dx=-Math.sin(a)*.16*s,dz=Math.cos(a)*.16*s;
        const v=[x+Math.cos(a)*r*.42,.25*h,z+Math.sin(a)*r*.42];
        const base=[x,.06,z],tip=[x1,h,z1];
        face(out,[base,[v[0]+dx,v[1],v[2]+dz],tip,v],'#47816f');
        face(out,[base,v,tip,[v[0]-dx,v[1],v[2]-dz]],'#7ca786');
      }
    });
  }
  function flowers(out,x,z,s) {
    group(out,x,z,()=>{
      for(let i=0;i<5;i++) {
        const a=i*2.4,xx=x+Math.cos(a)*s*.4,zz=z+Math.sin(a)*s*.4;
        const h=s*(.3+.18*Math.sin(i+1));
        rod(out,[xx,.02,zz],[xx+.04,h,zz],.025,'#788755',4);
        const bloom=ring(xx+.04,h,zz,.11*s,.1*s,5,i);
        face(out,bloom,i%2?'#a16e94':'#a87aae',0,false);
      }
    });
  }

  function crate(out,x,y,z,s=.8) {
    box(out,x,y,z,s,s*.78,s*.82,'#ae7145');
    for(const side of [-1,1]) {
      const zz=z+side*s*.42;
      for(const end of [-1,1]) box(out,x+end*s*.43,y+.02,zz,.11*s,s*.75,.055*s,'#d59b63');
      box(out,x,y+s*.09,zz,s,.09*s,.064*s,'#edb87d');
      box(out,x,y+s*.65,zz,s,.09*s,.064*s,'#edb87d');
      rod(out,[x-s*.37,y+s*.17,zz],[x+s*.37,y+s*.62,zz],.053*s,'#c68c57',4);
    }
  }

  function barrel(out,x,z,s=1) {
    polygonPot(out,x,z,[[0,.34*s],[.16*s,.43*s],[.74*s,.43*s],[.94*s,.34*s]],['#a9714d','#b8905e','#b18355','#d4aa73'],9);
    for(const y of [.17,.71]) polygonPot(out,x,z,[[y*s,.441*s],[(y+.062)*s,.441*s]],['#596169'],9);
  }

  function canopy(out,x,z,w,d,h,a,b) {
    for(const dx of [-w/2,w/2]) for(const dz of [-d/2,d/2]) {
      box(out,x+dx,.01,z+dz,.14,h,.14,colors.timber);
      box(out,x+dx,.02,z+dz,.21,.24,.21,colors.cedar);
    }
    rod(out,[x-w*.54,h+.05,z],[x+w*.54,h+.05,z],.085,colors.cedarLight);
    for(let i=0;i<7;i++) {
      const x0=x-w*.55+(i/7)*w*1.1, x1=x0+w*1.1/7;
      const c=i%2?a:b;
      for(const dir of [-1,1]) {
        const outer=z+dir*d*.59;
        face(out,[[x0,h+.4,z],[x1,h+.4,z],[x1,h-.18,outer],[x0,h-.18,outer]],c);
        face(out,[[x0,h-.17,outer],[x1,h-.17,outer],[x1,h-.31,outer],[(x0+x1)/2,h-.43,outer],[x0,h-.31,outer]],c);
      }
    }
  }

  function workbench(out) {
    const x=-12.2,z=-5.8;
    group(out,x,z,()=>{
      flat(out,x+.3,z+.35,2.62,1.58,'#c4956b');
      canopy(out,x,z,3.9,2.25,2.45,'#417e79','#ecd79d');
      for(const dx of [-1.3,1.3])for(const dz of [-.37,.37])box(out,x+dx,0,z+dz,.18,.94,.18,colors.timber);
      box(out,x,.94,z,3.32,.18,1.22,'#c78b53');
      box(out,x-.13,1.125,z+.1,2.54,.105,.32,'#ecbf7f');
      box(out,x+.95,1.125,z-.23,.14,.48,.17,'#707473');
      box(out,x+.92,1.56,z-.23,.41,.12,.19,colors.cedar);
    });
    group(out,-14.8,-3.7,()=>{
      for(let j=0;j<3;j++)for(let k=0;k<3-j;k++)
        box(out,-14.8,.04+j*.24,-3.7+(k-(2-j)*.5)*.37,3.08,.215,.34,j%2?'#d59053':'#bc7b48');
      for(const dx of [-1.01,1.01]) box(out,-14.8+dx,.09,-3.7,.085,.52,.93,colors.iron);
    });
  }

  function bowl(out,x,z,y) {
    polygonPot(out,x,z,[[y,.12,.11],[y+.19,.42,.36],[y+.23,.44,.38]],['#bb853c','#e1b35d','#d8a04d'],10);
    for(const dx of [-.37,.37])rod(out,[x+dx,y+.22,z],[x,y+.96,z],.024,colors.iron,4);
  }
  function scales(out) {
    const x=-10.55,z=6.63;
    group(out,x,z,()=>{
      flat(out,x+.28,z+.02,1.62,.95,'#c89168');
      box(out,x,.02,z,2.67,.32,1.34,'#a66d51');
      box(out,x,.34,z,2.74,.12,1.41,'#dea870');
      polygonPot(out,x,z,[[.46,.34],[.58,.29],[.69,.15]],['#927450','#be9753'],7);
      rod(out,[x,.58,z],[x,2.24,z],.10,'#826a45',7);
      rod(out,[x-1.04,2.06,z],[x+1.04,2.06,z],.067,'#495e5e',6);
      polygonPot(out,x,z,[[2.07,.12],[2.25,.115],[2.37,.024]],['#d8ac58','#e9bb64'],6);
      for(const dx of [-.95,.95]) bowl(out,x+dx,z,1.09);
    });
    group(out,-12.75,6.3,()=>{crate(out,-12.75,0,6.3,1.05);crate(out,-13.25,0,7.22,.75);barrel(out,-12.55,7.45,.85);});
  }

  // Small independent cargo models let a selected supply leave the scale and reappear at camp.
  function provision(out,id,x,y,z,size=1) {
    const local=[];
    if(id==='water') {
      polygonPot(local,0,0,[[0,.22],[.13,.34],[.51,.33],[.67,.17],[.79,.14],[.82,.16]],['#357782','#549899','#74acab','#6e9c91','#b78a57'],8);
      for(const [a,b] of [[[.12,.63,0],[.43,.65,0]],[[.43,.65,0],[.45,.35,0]],[[.45,.35,0],[.28,.24,0]]])rod(local,a,b,.058,'#417d7f',5);
    } else if(id==='rope') {
      const n=14,turns=3;
      function coil(i){const t=i/n*TAU;return [Math.cos(t)*.37,.07+i/(n*turns)*.22,Math.sin(t)*.29];}
      for(let i=0;i<n*turns;i++)rod(local,coil(i),coil(i+1),.068,'#b77a3e',4);
      rod(local,coil(n*turns),[.7,.04,.11],.055,'#c18b4d',4);
    } else if(id==='seed') {
      polygonPot(local,0,0,[[0,.27,.23],[.12,.36,.29],[.46,.32,.26],[.62,.12,.12],[.7,.18,.13],[.76,.15,.1]],['#b79a63','#d3ba82','#d2b27a','#9c7454','#ddc28c'],7);
      box(local,0,.31,.274,.19,.16,.017,'#8a8756');
    } else {
      rod(local,[-.38,.24,0],[.38,.24,0],.23,'#798b79',8);
      for(const a of [-.24,.20])rod(local,[a,.24,0],[a+.095,.24,0],.24,'#a17d52',8);
      rod(local,[.38,.24,0],[.39,.24,0],.14,'#a4a980',8);
    }
    for(const f of local){
      f.v=f.v.map(([a,b,c])=>[x+a*size,y+b*size,z+c*size]);out.push(f);
    }
  }

  function camp(out) {
    const x=10.7,z=-.66;
    group(out,x,z,()=>{
      flat(out,x+.25,z+.24,2.79,1.64,'#c58e6a');
      canopy(out,x,z,4.3,2.8,2.74,'#b65b48','#f1cf90');
      box(out,x,0,z-.83,3.85,1.65,.12,'#c57f58');
      for(const dx of [-1.25,0,1.25])box(out,x+dx,.04,z-.725,.08,1.48,.09,'#e7a975');
      crate(out,x-.75,0,z+.09,1.16);
      crate(out,x-.94,.90,z+.09,.73);
      barrel(out,x+1.08,z+.13,.96);
    });
    group(out,13.3,1.5,()=>{barrel(out,13.3,1.46,1.12);barrel(out,14.02,.81,.86);});
  }

  function survey(out,gap) {
    for(const side of [-1,1]){
      const x=side*(gap/2+.14), z=bridgeZ-1.55;
      group(out,x,z,()=>{
        for(let k=0;k<7;k++) box(out,x,k*.21,z,.142,.21,.142,k%2?'#fae8b3':'#a34d3c');
        face(out,[[x,1.48,z],[x,1.10,z],[x+side*.58,1.29,z-.024]],side<0?'#cc7043':'#e0a348');
      });
    }
    group(out,-4.4,-.22,()=>{
      for(const [dx,dz] of [[-.34,.28],[.34,.28],[0,-.4]])rod(out,[-4.4+dx,.01,-.22+dz],[-4.4,1.17,-.22],.055,'#a97044',5);
      box(out,-4.4,1.14,-.22,.38,.15,.26,colors.brass);
      rod(out,[-4.63,1.42,-.22],[-4.07,1.42,-.22],.104,colors.iron,7);
      rod(out,[-4.4,1.27,-.22],[-4.4,1.43,-.22],.075,colors.brass);
    });
  }

  function bridge(out,gap,planks) {
    for(const side of [-1,1]){
      box(out,side*(gap/2+.18),.005,bridgeZ,.36,.1,deckWidth+.23,'#af714b',-2.8);
    }
    const slat=deckWidth/3;
    for(let i=0;i<planks;i++){
      const z=bridgeZ-deckWidth/2+slat*(i+.5);
      box(out,0,.075,z,gap+.24,.19,slat-.035,['#ce935c','#e4b578','#d79e64'][i],-1.7);
      ribbon(out,[[-gap*.40,z-.20],[-gap*.13,z-.16],[gap*.16,z-.20],[gap*.39,z-.18]],.027,'#ac7548',.27,-1.6);
      for(const side of [-1,1]) flat(out,side*(gap/2-.13),z,.043,.046,'#646a63',.27,-1.5);
    }
    if(planks===3) for(const side of [-1,1]) {
      const z=bridgeZ+side*(deckWidth/2+.12);
      for(const dir of [-1,1]){
        const x=dir*(gap/2+.22);
        group(out,x,z,()=>box(out,x,.05,z,.12,1.04,.12,'#8b5b40'));
      }
      // Split the ropes so the explorer passes between the near and far rails.
      for(let i=0;i<6;i++) {
        const at=t=>[(t-.5)*(gap+.44),1.05-.21*Math.sin(t*Math.PI),z];
        const a=at(i/6),b=at((i+1)/6);
        group(out,(a[0]+b[0])/2,z,()=>rod(out,a,b,.041,'#9e8156',4));
      }
    }
  }

  const towers=[
    [-15.9,-8.4,2.72,5.5,1],[-18.2,-5.6,1.56,2.8,3],[-14.9,-11.1,1.68,4.2,5],
    [-8.5,-10,1.54,4.35,6],[-6.5,-11,1.19,2.3,7],[6.0,-10.1,1.25,3.3,1.5],
    [15.4,-8.0,2.05,4.1,8],[17.6,-6.8,1.10,2.5,1.8],[17.7,4.5,1.12,2.0,5],
    [-15.9,7.6,1.13,1.45,2],[12.8,9.6,1.25,1.52,2.4]
  ];
  const cacti=[[-17,-1,.94],[-15.9,1.65,.67],[-6.75,-6.3,1.04],[-4.1,-9.9,.75],
    [-6.2,8.55,.76],[-10.2,9.3,.47],[5.4,-6.5,.87],[14.2,-4.15,.95],
    [14.8,5.8,.69],[6.4,7.3,.78],[8.9,8.75,.45]];
  const shrubs=[[-13.8,-8.3],[-7,-8.6],[-5.15,-3.7],[-15.3,.65],[-14.8,4],[-5.85,6.7],[-10.8,10.5],[-4.9,10.8],
    [6.2,-8.15],[12.8,-9.75],[16.1,-4.9],[14.3,2.0],[5.6,5.75],[9.75,7.5],[13.3,9.3]];

  function pennant(out,x,z,yaw,time,height,shade) {
    const point=(dx,dy,dz)=>[x+Math.cos(yaw)*dx+Math.sin(yaw)*dz,height+dy,z-Math.sin(yaw)*dx+Math.cos(yaw)*dz];
    const wave=Math.sin(time*2.3+x)*.10;
    face(out,[point(0,0,0),point(.41,-.04,wave),point(.43,-.47,wave),point(0,-.49,0)],shade);
    face(out,[point(.41,-.04,wave),point(.92,-.16,wave*.35),point(.44,-.47,wave)],shade);
  }
  function scenery(time) {
    const out=[];
    group(out,13.08,-2.78,()=>pennant(out,13.08,-2.78,.2,time,3.75,'#388884'));
    group(out,-13.95,-7.09,()=>pennant(out,-13.95,-7.09,-.12,time+.8,3.63,'#dc8c3d'));
    return out;
  }

  const loadCount = value => Array.isArray(value) ? value.length :
    typeof value === 'object' && value !== null ? Object.values(value).reduce((n,x)=>n+(Number(x)||0),0) :
    Math.max(0, Math.floor(Number(value)||0));

  function background(ctx,w,h,yaw) {
    const sky=ctx.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#9dc0ca');sky.addColorStop(.34,'#e3cec3');
    sky.addColorStop(.58,'#f5d4ab');sky.addColorStop(1,'#ce947a');
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    const shift=Math.sin(yaw-.35)*w*.035;
    const sx=w*.77+shift,sy=h*.15,r=Math.min(w,h)*.069;
    const glow=ctx.createRadialGradient(sx,sy,r*.6,sx,sy,r*2.9);
    glow.addColorStop(0,'rgba(255,238,187,.48)');glow.addColorStop(1,'rgba(255,224,166,0)');
    ctx.fillStyle=glow;ctx.fillRect(sx-r*3,sy-r*3,r*6,r*6);
    ctx.fillStyle='#ffedc3';ctx.beginPath();ctx.arc(sx,sy,r,0,TAU);ctx.fill();
    const bands=[
      ['#c2acac',[[0,.37],[.08,.34],[.14,.25],[.18,.24],[.19,.20],[.22,.20],[.23,.25],[.26,.24],[.3,.32],[.39,.35],[.47,.27],[.52,.27],[.55,.31],[.62,.30],[.67,.23],[.69,.24],[.71,.29],[.8,.32],[.85,.28],[.87,.23],[.92,.23],[.96,.32],[1,.33]]],
      ['#c99887',[[0,.39],[.09,.41],[.15,.36],[.2,.37],[.24,.42],[.33,.4],[.39,.34],[.42,.34],[.43,.3],[.47,.3],[.5,.4],[.6,.43],[.71,.37],[.76,.38],[.81,.34],[.85,.39],[.94,.36],[1,.39]]],
      ['#c59076',[[0,.51],[.07,.45],[.14,.46],[.23,.52],[.34,.47],[.41,.47],[.48,.51],[.57,.48],[.66,.52],[.71,.5],[.81,.45],[.88,.47],[.93,.44],[1,.46]]]
    ];
    bands.forEach(([c,points],i)=>{
      ctx.beginPath();ctx.moveTo(0,h);ctx.lineTo(0,h*points[0][1]);
      for(const [x,y] of points)ctx.lineTo(x*w+shift*(.25+i*.25),y*h);
      ctx.lineTo(w,h*points.at(-1)[1]);ctx.lineTo(w,h);ctx.closePath();ctx.fillStyle=c;ctx.fill();
    });
  }

  window.createMesaArt = function createMesaArt(initial={}) {
    let gap=5,planks=0,carrying=0,delivered=0,measured=false;
    const goods=['rope','water','seed','canvas'];
    let supplies=goods.map(id=>({id,status:'at scales'}));
    function setProgress(next={}) {
      if(Number.isFinite(Number(next.gap)) && Number(next.gap)>0) gap=Number(next.gap);
      if(next.planks!==undefined) planks=Math.max(0,Math.min(3,loadCount(next.planks)));
      if(next.carrying!==undefined) carrying=loadCount(next.carrying);
      if(next.delivered!==undefined) delivered=loadCount(next.delivered);
      if(next.measured!==undefined) measured=!!next.measured;
      if(Array.isArray(next.supplies)) supplies=next.supplies.filter(item=>goods.includes(item.id));
      else if(next.delivered!==undefined) supplies=goods.map((id,i)=>({id,status:i<delivered?'delivered':'at scales'}));
    }
    setProgress(initial);
    function terrain() {
      const out=[];
      canyon(out,gap);
      trail(out,[[-15.5,2.4],[-11.9,.9],[-8,1.5],[-5,1.45],[-gap/2-.05,bridgeZ]],1.65);
      trail(out,[[-11.8,-4.8],[-10.8,-2.45],[-8,1.5],[-8.8,3.75],[-9,6.3]],1.5);
      trail(out,[[gap/2+.05,bridgeZ],[5.1,1.38],[7.5,1.5],[9,1.35],[10.65,.9]],1.76);
      trail(out,[[8.85,1.4],[10.75,4.21],[11.8,5.35],[14.2,6.15]],.94);
      bridge(out,gap,planks);
      survey(out,gap);
      if(measured && planks<3) ribbon(out,[[-gap/2,bridgeZ-1.54],[gap/2,bridgeZ-1.54]],.094,'#edc45b',.98,-.6);
      workbench(out);scales(out);camp(out);
      for(const v of towers) butte(out,...v);
      arch(out,10.35,-8.0);
      for(const v of cacti)cactus(out,...v);
      shrubs.forEach(([x,z],i)=>{
        agave(out,x,z,.65+(i%3)*.14,i*.6);
        if(i%3===0)flowers(out,x+.58,z+.13,1.18);
      });
      for(const [x,z,s] of [[-17,4,.58],[-16.1,4.3,.31],[-4.15,4.75,.39],[-8,11.65,.56],[-10.9,-10,.55],[4.25,-3.15,.34],[15.6,7.05,.48],[16.35,6.83,.33],[7.25,11.1,.48],[7.8,10.85,.29]]) stone(out,x,z,s,x*.14);
      group(out,13.08,-2.78,()=>rod(out,[13.08,0,-2.78],[13.08,3.78,-2.78],.074,colors.timber));
      group(out,-13.95,-7.09,()=>rod(out,[-13.95,0,-7.09],[-13.95,3.66,-7.09],.067,colors.timber));
      supplies.forEach((s,i)=>{
        if(s.status==='carried')return;
        const arrived=s.status==='delivered';
        const x=(arrived?8.68:-11.55)+(i%2)*1.03, z=(arrived?2.65:7.64)+Math.floor(i/2)*.93;
        group(out,x,z,()=>{flat(out,x+.06,z+.07,.52,.35,'#be916a');provision(out,s.id,x,.04,z,1.18);});
      });
      return out;
    }
    function isWalkable(x,z) {
      if(!Number.isFinite(x)||!Number.isFinite(z))return false;
      const edge=edgesAt(z,gap);
      if(!edge||z<=rows[0][0]+.22||z>=rows.at(-1)[0]-.22)return false;
      if(planks===3 && Math.abs(z-bridgeZ)<deckWidth/2-.13 && Math.abs(x)<gap/2+.53)return true;
      if(!((x>edge[0]+.21&&x<edge[1]-.11)||(x>edge[2]+.11&&x<edge[3]-.21)))return false;
      if(Math.abs(x+12.2)<1.61&&Math.abs(z+5.8)<.67)return false;
      if(Math.abs(x+10.55)<1.38&&Math.abs(z-6.63)<.75)return false;
      if(Math.abs(x-10.7)<1.93&&Math.abs(z+.72)<1.28)return false;
      if(towers.some(([a,b,r])=>Math.hypot(x-a,(z-b)/.83)<r*.82))return false;
      if(Math.abs(z+8)<.82 && (Math.abs(x-8.13)<.55||Math.abs(x-12.63)<.61))return false;
      return !cacti.some(([a,b,s])=>Math.hypot(x-a,z-b)<s*.31);
    }
    function actor(kind,x,z,yaw,time,moving) {
      const faces=window.NumberwoodArt.actor(kind,x,z,yaw,time,moving);
      // Existing explorer clothing is shared between realms; the timber supply crate travels on the pack.
      if(kind==='hero'&&carrying){
        const pack=[];
        crate(pack,0,.77,-.36,.69);
        const top=supplies.find(s=>s.status==='carried');
        if(top)provision(pack,top.id,0,1.32,-.36,.58);
        for(const px of [-.21,.21])box(pack,px,.76,-.65,.057,.56,.045,'#4f8079');
        const co=Math.cos(yaw),si=Math.sin(yaw);
        for(const f of pack) {
          f.v=f.v.map(([a,b,c])=>[x+co*a+si*c,b,z-si*a+co*c]);f.anchor=[x,z];
          faces.push(f);
        }
      }
      return faces;
    }
    // Workstations are static geometry. Entity markers and tap regions come from the engine.
    return {terrain,scenery,actor,item:()=>[],isWalkable,setProgress,background};
  };
})();
