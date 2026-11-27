// Alpine rail engineering at miniature scale. Cable heights and winding motion
// share the numerical rule the player derives with Tavi and Orin.
(() => {
  'use strict';
  const TAU=2*Math.PI;
  const wood='#795941', pine='#376656', slate='#516980', iron='#3e5262';
  const copper='#bf7950', silver='#b9d2df', cream='#f4e8cb', gold='#efb657';
  const lines={
    copper:{start:[9.75,3*.30,1.25], end:[1.70,17*.30,-9.00], color:copper, turns:7},
    silver:{start:[11.05,2*.30,1.25], end:[11.1,20*.30,-8.70], color:silver, turns:6}
  };
  const hanger=2.12;
  const lerp=(a,b,t)=>a+(b-a)*t;
  const blend=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
  const ring=(x,y,z,rx,rz=rx,n=8,yaw=.16)=>Array.from({length:n},(_,i)=>{
    const a=yaw+TAU*i/n; return [x+rx*Math.cos(a),y,z+rz*Math.sin(a)];
  });

  // Geometry within an object is sorted against other characters at its base.
  // Ground and cliff faces use explicit layers so all four camera angles work.
  function mesh(out,x=0,z=0,base=0,layer=0) {
    const anchor=[x,z];
    function poly(v,c,lit=true) {
      out.push({v:v.map(([a,h,b])=>[x+a,base+h,z+b]),c,layer,lit,anchor:layer===0?anchor:undefined});
    }
    function sides(lo,hi,c) {
      for(let i=0;i<lo.length;i++){const j=(i+1)%lo.length;poly([lo[i],hi[i],hi[j],lo[j]],Array.isArray(c)?c[i%c.length]:c);}
    }
    function box(a,y,b,w,h,d,c) {
      const lo=[[a-w/2,y,b-d/2],[a+w/2,y,b-d/2],[a+w/2,y,b+d/2],[a-w/2,y,b+d/2]];
      const hi=lo.map(([u,v,k])=>[u,v+h,k]); sides(lo,hi,c); poly(hi,c);
    }
    function turn(a,b,profile,colors,n=8,yaw=.12) {
      let last;
      for(let i=0;i<profile.length;i++){
        const [y,r,d=r]=profile[i],next=ring(a,y,b,r,d,n,yaw);
        if(last)sides(last,next,Array.isArray(colors)?colors[(i-1)%colors.length]:colors);
        last=next;
      }
      poly(last,Array.isArray(colors)?colors.at(-1):colors);
    }
    function beam(p,q,r,c,n=5) {
      const [dx,dy,dz]=q.map((v,i)=>v-p[i]),len=Math.hypot(dx,dy,dz),xz=Math.hypot(dx,dz);
      if(len<.001)return;
      const right=xz?[dz/xz,0,-dx/xz]:[1,0,0];
      const other=[dy/len*right[2],(dz*right[0]-dx*right[2])/len,-dy/len*right[0]];
      const rings=[p,q].map(v=>Array.from({length:n},(_,i)=>{
        const a=i*TAU/n;return v.map((k,j)=>k+r*(Math.cos(a)*right[j]+Math.sin(a)*other[j]));
      }));
      sides(rings[0],rings[1],c);poly(rings[1],c);
    }
    return {poly,sides,box,turn,beam};
  }

  const plateau=[[-16,-2],[-15,-6],[-11,-9.2],[-6,-11],[-1,-11.8],[4,-11.5],[9,-11.8],[13,-9.8],[15.5,-6],[16.1,-1.3],[15,4.9],[12.2,8.1],[8,9.4],[4.1,10.55],[-2.7,10.6],[-8.4,9.6],[-13,7.3],[-15.7,3.4]];
  function inPlateau(x,z) {
    let inside=false;
    for(let i=0,j=plateau.length-1;i<plateau.length;j=i++){
      const [a,b]=plateau[i],[c,d]=plateau[j];
      if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
    }
    return inside;
  }
  function earth(out) {
    const m=mesh(out,0,0,0,-9);
    const top=plateau.map(([x,z])=>[x,0,z]);
    const shelves=[[-2.4,.89],[-1.62,1.03],[-.72,1.01],[-.23,1.015],[0,1]];
    const shades=[['#59637b','#62758c','#6a7789'],['#73808a','#657a86','#839199','#75818d'],
      ['#93a0a1','#9ca6a4','#839da1'],['#759675','#82a77c','#93ab80']];
    for(let k=1;k<shelves.length;k++){
      const vertices=([y,s])=>plateau.map(([x,z],i)=>[x*s,y+(k<3?.13*Math.sin(i*2):0),z*s]);
      m.sides(vertices(shelves[k-1]),vertices(shelves[k]),shades[k-1]);
    }
    m.poly(top,'#a9bc87',false);
    const grass=mesh(out,0,0,0,-8);
    for(let i=0;i<plateau.length;i++){
      const p=top[i],q=top[(i+1)%top.length];
      const a=[p[0]*.77,.012,p[2]*.81],b=[q[0]*.77,.012,q[2]*.81];
      grass.poly([p,q,b],['#9db581','#a6b889','#97b285','#a4b88b'][i%4],false);
      grass.poly([p,b,a],['#abbf8c','#a5bb8c','#a7bd91'][i%3],false);
    }
  }

  const brook=[[-3.3,-10.6],[-3.9,-7],[-3.05,-3.1],[-3.7,-.4],[-4.6,2.8],[-4.05,5.7],[-2.15,10.6]];
  function creekAt(z) {
    for(let i=1;i<brook.length;i++){
      const [a,b]=brook[i-1],[c,d]=brook[i]; if(z>=b && z<=d)return lerp(a,c,(z-b)/(d-b));
    }
    return -3;
  }
  function strip(m,p,q,width,y,col) {
    const [x,z]=p,[a,b]=q,dx=a-x,dz=b-z,r=Math.hypot(dx,dz);
    const u=dz/r*width*.5,v=-dx/r*width*.5;
    m.poly([[x+u,y,z+v],[a+u,y,b+v],[a-u,y,b-v],[x-u,y,z-v]],col,false);
  }
  function trail(out,points,width=1.42) {
    const m=mesh(out,0,0,0,-5);
    for(let i=1;i<points.length;i++)strip(m,points[i-1],points[i],width,.035,'#d7c8a0');
    for(const [x,z] of points)m.poly(ring(x,.036,z,width/2,width/2,10),'#d7c8a0',false);
  }
  function stream(out) {
    const m=mesh(out,0,0,0,-6);
    for(let i=1;i<brook.length;i++) {
      const [x,z]=brook[i-1],[a,b]=brook[i];
      for(const [r,y,c] of [[.99,.018,'#b2c9ac'],[.82,.022,'#7caeb0'],[.64,.025,'#5c9fa8']]){
        m.poly([[x-r,y,z],[x+r,y,z],[a+r,y,b],[a-r,y,b]],c,false);
      }
      for(let k=0;k<2;k++){
        const t=.27+k*.39, v=lerp(z,b,t),u=lerp(x,a,t)+(k-.5)*.55;
        strip(m,[u-.09,v-.27],[u+.07,v+.19],.043,.029,'#baeeee');
      }
    }
    const lip=brook.at(-1);
    for(let i=0;i<6;i++){
      const x=lip[0]-.74+i*.24,z=lip[1]-.035;
      const fall=mesh(out,x,z,.0,-6.5);
      fall.poly([[0,.028,0],[.25,.028,0],[.34,-2.15,.37],[-.13,-2.15,.36]],['#93d3d4','#72bec9','#c0e7dd'][i%3],false);
    }
  }
  const crossingZ=[-3.6,3.45];
  function bridge(out,z) {
    const center=creekAt(z),len=2.85,w=1.62;
    const deck=mesh(out,center,z,0,-4);
    for(let i=0;i<10;i++)deck.box(-len/2+len*(i+.5)/10,.045,0,len*.098,.10,w,['#c7a178','#b99372','#cfad7b'][i%3]);
    for(const side of [-1,1]){
      const m=mesh(out,center,z+side*w/2);
      for(const x of [-len/2,len/2]) {
        m.box(x,0,0,.14,.83,.14,wood);m.turn(x,0,[[.78,.13],[.89,.075]],gold,5);
      }
      m.beam([-len/2,.63,0],[len/2,.63,0],.062,wood);
    }
  }
  const treeSites=[[-14,-2.2,3.15],[-13.2,-4.1,3.90],[-11.5,-5.5,3.1],[-7.7,-6.3,2.65],[-15,1.2,2.6],
    [-6.8,-9,3.8],[-4.8,-8.6,3.25],[4.35,-6.7,2.95],[5.7,-7.3,2.55],[14.3,-2.7,3.45],
    [14.7,.3,2.74],[13.35,6.3,2.3],[6.22,7.9,1.9],[-11.65,6.95,2.0],[-8.72,8,1.7],[2.8,8.3,1.30]];
  function fir(out,x,z,h) {
    const m=mesh(out,x,z),r=.245*h;
    m.turn(0,0,[[0,.055*h],[.39*h,.043*h]],'#896d51',5);
    for(const [base,radius,tip,col] of [[.19,1,.64,'#466d60'],[.38,.83,.82,'#4b7969'],[.57,.63,1.02,'#568578']]){
      const lo=ring(0,base*h,0,r*radius,r*radius,7,.12);
      const ridge=lo.map(([a,b,c],i)=>[a*.82,b+.075*h+(i%2)*.022*h,c*.82]);
      m.sides(lo,ridge,col);
      for(let i=0;i<7;i++)m.poly([ridge[i],[0,tip*h,0],ridge[(i+1)%7]],col);
    }
  }
  function peak(out,x,z,rx,rz,height,topSize,snow) {
    const m=mesh(out,x,z,0,-2.3);
    const cols=['#708294','#8a94a1','#78899a','#647d8c','#8b94a2','#768d94','#6b7c90'];
    const n=9;
    const outline=ring(0,0,0,rx,rz,n,.15).map(([a,h,b],i)=>[a*(1+.07*Math.sin(i*3.2)),h,b]);
    const level=(f,h,irreg)=>outline.map(([a,,b],i)=>[a*f+(.16*h),h+irreg*Math.sin(i*2.8+x),b*f]);
    const feet=level(1,0,0),mid=level(.71,height*.44,height*.10),line=level(Math.max(.50,topSize),height*.67,height*.09),cap=level(topSize,height,0);
    m.sides(feet,mid,cols);m.sides(mid,line,cols.slice(1));m.sides(line,cap,snow?['#e8eee3','#d3e2e2','#eff0e1','#c5d7d9']:cols);
    m.poly(cap,snow?'#eef1e5':'#acb89c');
    for(let i=0;i<n;i+=2) {
      const ridge=blend(mid[i],line[i],.55);
      const corner=blend(line[i],line[(i+1)%n],.63);
      m.poly([ridge,corner,line[i]],snow?'#d6e3df':'#9ba5a8');
    }
  }
  function lodge(out,x,z,w,d,base,roofTone) {
    const m=mesh(out,x,z,base);
    m.box(0,0,0,w+.13,.30,d+.13,'#849197');m.box(0,.3,0,w,1.28,d,'#e9d7b3');
    for(const end of [-1,1]) {
      for(const side of [-1,1])m.box(end*(w*.5-.06),.28,side*d*.5,.13,1.34,.15,wood);
      for(const y of [.38,1.47])m.box(0,y,end*d*.5,w,.105,.13,wood);
    }
    const roofY=1.61,top=2.55,span=w*.5+.25,side=d*.5+.22;
    for(const s of [-1,1]){
      m.poly([[-span,roofY,s*side],[span,roofY,s*side],[span,top,0],[-span,top,0]],roofTone);
      m.poly([[-span,top,0],[span,top,0],[span,top-.09,s*.13],[-span,top-.09,s*.13]],'#dde5d7');
      m.beam([-span,roofY,s*side],[span,roofY,s*side],.06,wood,4);
    }
    for(const x1 of [-w/2,w/2])m.poly([[x1,roofY,-side],[x1,top,0],[x1,roofY,side]],wood);
    m.box(0,.29,d*.5+.02,.64,.97,.09,'#506f70');
    for(const s of [-1,1]){
      m.box(s*w*.31,.77,d*.5+.04,.44,.48,.09,'#6e9da8');
      m.box(s*w*.31,.76,d*.5+.10,.56,.08,.09,wood);
      m.box(s*w*.31,.77,d*.5+.095,.04,.48,.04,cream);
    }
    m.box(-w*.29,2.01,-.25,.35,1.09,.36,'#8d999c');
    m.box(-w*.29,3.00,-.25,.45,.13,.46,'#697888');
  }
  function lamp(out,x,z,lit,y=0) {
    const m=mesh(out,x,z,y);
    m.turn(0,0,[[0,.18],[.14,.21],[.24,.105],[1.50,.073]],['#8b9298','#aa956c',wood],6);
    m.turn(0,0,[[1.49,.13],[1.61,.22],[1.92,.18],[2.07,.055]],['#6a635b',lit?'#ffdf81':'#c4bba1','#76675c'],6);
  }
  function cog(m,x,y,z,r,spin) {
    const n=32,verts=Array.from({length:n},(_,i)=>{
      const a=spin+TAU*i/n,k=(i%4===0||i%4===3)?.82:1;
      return [x+Math.cos(a)*r*k,y+Math.sin(a)*r*k,z];
    });
    const front=verts.map(([u,v,d])=>[u,v,d+.12]);
    m.sides(verts,front,'#a56744');m.poly(front,'#dbab69');
    for(let i=0;i<4;i++){
      const a=i*TAU/4+spin;
      m.beam([x+Math.cos(a)*r*.24,y+Math.sin(a)*r*.24,z+.14],[x+Math.cos(a)*r*.65,y+Math.sin(a)*r*.65,z+.14],r*.074,'#94684d',4);
    }
    m.beam([x,y,z+.12],[x,y,z+.24],r*.17,iron,8);
  }
  function gearworks(out,complete) {
    lodge(out,-.8,-7.38,3.64,2.14,0,'#526b83');
    const cart=mesh(out,1.65,-6.5);
    cart.box(0,0,0,1.24,.24,.83,'#7a8991');cart.box(0,.25,0,1.04,1.14,.6,wood);
    cog(cart,-.20,1.61,.10,.67,.16);cog(cart,.53,1.05,.18,.36,.32);
    cart.box(-.01,.39,.33,.40,.31,.08,complete>=2?'#f3bf62':'#7a8890');
    const table=mesh(out,-2.35,-5.77);
    for(const x of [-.54,.54])table.box(x,.04,0,.15,.59,.51,wood);
    table.box(0,.64,0,1.46,.12,.78,'#b79262');table.box(0,.77,0,.8,.014,.52,cream);
  }
  function practice(out,routeId,completed) {
    // Four marked masts show turns 0–3. The post heights use the same base and
    // rise as the selected winding drum on the mathematical workbench.
    const rate=routeId==='silver'?3:2,start=routeId==='silver'?2:3;
    for(let i=0;i<4;i++){
      const x=-11.55+i*1.03,z=1.70,y=(start+i*rate)*.20+.19,m=mesh(out,x,z);
      m.turn(0,0,[[.01,.25],[.16,.24],[.20,.12],[y+.045,.08]],['#abb1a3',wood,wood],6);
      m.turn(0,0,[[y-.04,.16],[y+.02,.22],[y+.25,.18],[y+.39,.045]],
        ['#8e6e50',completed>=1?'#ffe28a':'#e8be78','#796c60'],6);
    }
    const cairn=mesh(out,-11.91,4.16);
    cairn.turn(0,0,[[0,.45],[.27,.40],[.32,.25],[.52,.29],[.66,.19],[.80,.11]],['#8d9693','#aaa79a','#83918f','#a4aaa0','#8c9293'],6);
  }
  function terminal(out,routeId,upper,lit) {
    const line=lines[routeId],p=upper?line.end:line.start;
    const [x,y,z]=p,m=mesh(out,x,z-.75);
    const accent=routeId==='copper'?copper:'#788da5';
    for(const side of [-1,1]){
      m.box(side*.90,upper?y-.94:0,-.30,.14,upper?.95:y,.18,slate);
      m.box(side*.90,y-.08,-.35,.14,1.91,.15,wood);
    }
    m.box(0,y-.17,-.38,2.10,.17,1.4,'#b09c7c');
    m.box(0,y+1.75,-.36,2.03,.17,.22,slate);
    // The front edge of the platform nearly touches the car when it docks.
    for(const s of [-1,1]){
      m.poly([[-1.18,y+1.94,s*.79-.41],[1.18,y+1.94,s*.79-.41],[1.18,y+2.40,-.41],[-1.18,y+2.40,-.41]],accent);
    }
    m.beam([.88,y+1.78,-.35],[0,y+hanger,.78],.08,iron);
    m.beam([-.88,y+1.78,-.35],[0,y+hanger,.78],.08,iron);
    m.box(0,y+1.18,-.92,.72,.39,.09,lit?'#ffd572':'#92a8b1');
    if(upper){
      m.beam([.88,y+1.8,-.35],[.88,y+3,-.35],.04,wood);
      m.poly([[.88,y+2.92,-.35],[1.68,y+2.68,-.31],[.88,y+2.48,-.35]],lit?gold:accent);
    }
  }
  function tracks(out,routeId,completed) {
    for(const [id,line] of Object.entries(lines)) {
      terminal(out,id,true,completed===3&&id===routeId);
      const a=line.start.map((v,i)=>i===1?v+hanger:v),b=line.end.map((v,i)=>i===1?v+hanger:v);
      for(const offset of [-.20,.20]){
        // Short anchored segments allow the far cable to dip behind an intervening peak.
        for(let j=0;j<8;j++){
          const p=blend(a,b,j/8),q=blend(a,b,(j+1)/8);
          const m=mesh(out,(p[0]+q[0])/2+offset,(p[2]+q[2])/2);
          const u=(p[0]-q[0])/2,w=(p[2]-q[2])/2;
          m.beam([u,p[1],w],[-u,q[1],-w],.038,id===routeId?iron:'#828d91',4);
        }
      }
    }
    // Both drums share a single valley station with a bay for each track.
    const base=mesh(out,10.48,.25);
    base.box(0,0,0,3.12,.42,1.38,'#93a09e');
    base.box(0,.42,0,3.13,.17,1.50,'#bda379');
    for(const x of [-1.40,0,1.40])base.box(x,.58,-.37,.16,2.56,.23,wood);
    base.box(0,2.96,-.37,3.09,.22,.25,slate);
    base.poly([[-1.72,2.88,.35],[1.72,2.88,.35],[1.72,3.38,-.28],[-1.72,3.38,-.28]],'#648094');
    base.poly([[-1.72,3.38,-.28],[1.72,3.38,-.28],[1.72,2.86,-.99],[-1.72,2.86,-.99]],'#718c9c');
    for(const [id,line] of Object.entries(lines)){
      const x=line.start[0]-10.48;
      base.box(x,.60,.46,.43,.77,.20,line.color);
      base.beam([x,2.75,-.40],[x,line.start[1]+hanger,1.0],.075,iron);
    }
    const dial=mesh(out,8.22,2.27);
    dial.box(0,0,0,.69,.26,.69,'#939c9e');dial.box(0,.24,0,.43,.68,.41,wood);
    cog(dial,0,1.02,.17,.42,.15);
  }
  function alpineFlowers(out,x,z,turn) {
    const m=mesh(out,x,z);
    for(let i=0;i<5;i++){
      const a=i*2.41+turn,dx=.45*Math.cos(a),dz=.34*Math.sin(a),h=.21+.042*i;
      m.poly([[dx-.04,0,dz],[dx+.80*h,h*.7,dz+.03],[dx+.02,h*.5,dz]],'#769566');
      m.beam([dx,0,dz],[dx,h,dz],.018,'#6f8c60',3);
      m.turn(dx,dz,[[h-.065,.02],[h+.022,.095],[h+.05,.057]],i%3?'#b88cae':'#ebcd77',5);
    }
  }
  function supply(out,x,y,z,routeId,s){
    const m=mesh(out,x,z,y);
    if(routeId==='silver'){
      for(let i=0;i<2;i++){
        const h=i*.17*s;
        m.box(0,h,0,s,.18*s,.64*s,i?'#9d76a0':'#708c9c');
        for(const side of [-1,1])m.box(side*.33*s,h,0,.066*s,.19*s,.65*s,cream);
      }
    } else {
      m.turn(0,0,[[0,.26*s],[.06*s,.30*s],[.47*s,.28*s],[.53*s,.18*s],[.61*s,.14*s]],
        ['#805d43','#bc8854','#dbad6a','#745d48'],8);
      m.turn(0,0,[[.10*s,.30*s],[.14*s,.30*s],[.15*s,.28*s]],iron,8);
    }
  }
  function character(kind) {
    const out=[],m=mesh(out);
    const clothes={
      survey:{coat:'#638057',hat:'#c89a4d',skin:'#b97d59',legs:'#6a6e62',hair:'#715241'},
      forge:{coat:'#84979c',hat:'#b17842',skin:'#97684f',legs:'#5a6772',hair:'#555658'},
      lift:{coat:'#61768c',hat:'#b74f47',skin:'#c48f6b',legs:'#526171',hair:'#503e39'}
    }[kind];
    for(const s of [-1,1]){
      m.box(s*.13,.025,.06,.22,.16,.34,'#695345');
      m.box(s*.13,.16,0,.195,.42,.22,clothes.legs);
      m.beam([s*.24,1.21,0],[s*.39,.86,.045],.113,clothes.coat,6);
      m.beam([s*.39,.89,.045],[s*.43,.77,.12],.074,clothes.skin,6);
    }
    m.turn(0,0,[[.52,.27,.17],[.80,.32,.21],[1.17,.35,.22],[1.31,.23,.16]],clothes.coat,8);
    m.turn(0,.01,[[1.28,.12],[1.39,.13],[1.46,.234,.21],[1.68,.25,.228],[1.81,.216,.204],[1.88,.12]],clothes.skin,8);
    m.turn(0,-.02,[[1.68,.245,.222],[1.78,.252,.216],[1.88,.18,.18]],clothes.hair,8);
    for(const s of [-1,1])m.box(s*.093,1.62,.219,.044,.047,.035,'#453f3b');
    if(kind==='survey'){
      m.turn(0,-.03,[[1.72,.281,.248],[1.81,.30,.25],[1.98,.23,.20],[2.07,.07,.07]],clothes.hat,8);
      m.turn(0,0,[[1.20,.3,.20],[1.31,.28,.19]],clothes.hat,8);
      m.beam([-.27,1.22,.17],[.26,.69,.225],.035,'#c9a776',4);
      m.box(.23,.57,.18,.26,.23,.15,'#a27d55');
      m.beam([.43,.02,.14],[.43,1.49,.14],.039,wood);
    }else if(kind==='forge'){
      m.box(0,.60,.193,.43,.57,.09,'#445c77');
      for(const s of [-1,1]){
        m.beam([s*.23,1.27,.16],[s*.14,1.05,.24],.04,'#486583',4);
        m.beam([s*.13,1.78,.16],[s*.13,1.78,.27],.10,copper,8);
        m.beam([s*.13,1.78,.26],[s*.13,1.78,.28],.068,'#789fa4',8);
      }
      m.beam([-.13,1.78,.25],[.13,1.78,.25],.028,copper);
      m.box(.41,.83,.16,.08,.38,.09,wood);m.box(.41,1.17,.16,.27,.15,.14,iron);
    }else{
      m.turn(0,0,[[1.73,.28,.243],[1.81,.29,.25],[1.94,.24,.22],[1.98,.16,.14]],clothes.hat,8);
      m.box(0,1.75,.235,.40,.045,.17,clothes.hat);
      m.turn(0,0,[[1.20,.30,.21],[1.30,.25,.18]],'#e6bc6f',8);
      m.box(.38,.77,.20,.13,.30,.11,'#475262');
      m.box(.38,1.06,.20,.10,.08,.09,'#babea5');
    }
    return out;
  }
  const characters=new Map(['survey','forge','lift'].map(id=>[id,character(id)]));
  function actor(kind,x,z,yaw,time,moving){
    if(kind==='hero')return window.NumberwoodArt.actor(kind,x,z,yaw,time,moving);
    const model=characters.get(kind);
    if(!model)return [];
    const a=yaw+.046*Math.sin(time*1.33+x),c=Math.cos(a),s=Math.sin(a),rise=.016*Math.sin(time*1.85+z);
    return model.map(f=>({...f,anchor:[x,z],v:f.v.map(([u,y,v])=>[x+u*c+v*s,y+rise,z+v*c-u*s])}));
  }
  function cabin(out,p,routeId,load) {
    const color=lines[routeId].color;
    const [x,y,z]=p,m=mesh(out,x,z,y);
    m.box(0,0,0,1.08,.15,1.04,iron);
    m.box(0,.13,0,1.04,.47,.99,color);
    m.box(0,.58,0,1.02,.46,.96,'#8cc0c7');
    for(const s of [-1,1]){
      m.box(s*.49,.54,0,.067,.54,.99,color);
      m.box(s*.23,.58,.48,.055,.46,.065,iron);
      m.box(s*.24,.31,.499,.34,.065,.020,cream);
    }
    m.box(0,1.04,0,1.14,.14,1.12,slate);
    m.beam([-.40,1.16,0],[0,1.68,0],.055,iron);
    m.beam([.40,1.16,0],[0,1.68,0],.055,iron);
    m.beam([0,1.64,0],[0,hanger,0],.059,iron);
    m.box(0,hanger-.08,0,.53,.15,.17,iron);
    if(load){
      m.box(0,.78,.485,.22,.17,.025,'#f7cc74');
      m.box(0,.13,.59,.77,.095,.34,wood);
      supply(out,x,y+.225,z+.61,routeId,.57);
    }
  }
  function counterweight(out,line,progress) {
    const p=blend(line.end,line.start,progress);
    const m=mesh(out,p[0]+.54,p[2],p[1]);
    m.beam([0,hanger,0],[0,.81,0],.043,iron);
    m.beam([-.54,hanger,0],[0,hanger,0],.04,iron);
    for(let i=0;i<3;i++)m.box(0,.33+i*.16,0,.48,.14,.37,'#687786');
  }
  function background(ctx,w,h,yaw) {
    const sky=ctx.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#a5c6d8'); sky.addColorStop(.33,'#d7ddd8');
    sky.addColorStop(.64,'#bdcbd3'); sky.addColorStop(1,'#c3cdd1');
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    const sun=w*.76;ctx.fillStyle='#f9e7bc';ctx.beginPath();ctx.arc(sun,h*.16,Math.min(w,h)*.062,0,TAU);ctx.fill();
    // Layered paper-cut ridges drift relative to the foreground as the camera turns.
    const ridges=[
      [.34,.23,.23,.22,'#b5c5d3','#a6b8c9','#dce5e3'],
      [.53,.36,.29,.85,'#99adbd','#849bb2','#e4e8df'],
      [.72,.30,.27,1.68,'#8ca2af','#7c939f','#cad7d5']
    ];
    for(const [base,amplitude,spacing,offset,col,shade,snow] of ridges){
      const step=w*spacing,drift=step*(.40*Math.sin(yaw+offset)+offset);
      for(let i=-4;i<10;i++) {
        const ax=i*step+drift,px=ax+step*.57,bx=ax+step*1.44;
        const top=h*(base-amplitude*(.67+.3*(.5+.5*Math.cos(i*6.82+offset*6))));
        const floor=h*base,ridge=px+step*.16;
        ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(ax,floor);ctx.lineTo(px,top);ctx.lineTo(bx,floor);ctx.closePath();ctx.fill();
        ctx.fillStyle=shade;ctx.beginPath();ctx.moveTo(px,top);ctx.lineTo(ridge,floor);ctx.lineTo(bx,floor);ctx.closePath();ctx.fill();
        ctx.fillStyle=snow;ctx.beginPath();ctx.moveTo(px,top);
        for(const [u,v] of [[.27,.27],[.19,.19],[.16,.30],[.045,.17],[-.05,.26],[-.05,.16],[-.145,.253]])ctx.lineTo(px+u*step,top+(floor-top)*v);
        ctx.closePath();ctx.fill();
      }
      const mist=ctx.createLinearGradient(0,h*(base-.03),0,h*(base+.20));
      mist.addColorStop(0,col);mist.addColorStop(1,'#b4c4c7');
      ctx.fillStyle=mist;ctx.fillRect(0,h*base-1,w,h*(1-base)+2);
    }
  }
  function isWalkable(x,z) {
    if(!Number.isFinite(x)||!Number.isFinite(z)||!inPlateau(x,z))return false;
    if(Math.abs(x-creekAt(z))<.87&&!crossingZ.some(v=>Math.abs(z-v)<.72))return false;
    if(Math.abs(x+.8)<1.96&&Math.abs(z+7.38)<1.25)return false;
    if(Math.abs(x-10.48)<1.69&&Math.abs(z-.25)<.82)return false;
    if(Math.abs(x-1.65)<.74&&Math.abs(z+6.50)<.51)return false;
    if(Math.abs(x-8.22)<.46&&Math.abs(z-2.27)<.46)return false;
    if(Math.abs(z-1.70)<.31&&x>-11.90&&x<-8.08)return false;
    if(z< -6.7 && (x>5.85||x>-.30&&x<3.65||x<-7.9))return false;
    return !treeSites.some(([a,b])=>Math.hypot(a-x,b-z)<.35);
  }

  window.createHighlandsArt=function(initial={}){
    let completed=0,routeId='copper',motion='lower',departedAt=null;
    function setProgress(view={}) {
      const count=Math.max(0,Math.min(3,Number(view.completed)||0));
      const selected=view.routeId==='silver'?'silver':'copper';
      if(count<3){motion='lower';departedAt=null;}
      else if(completed<3 || selected!==routeId){motion='ready';departedAt=null;}
      completed=count;routeId=selected;
    }
    setProgress(initial);
    if(completed===3)motion='arrived';
    function depart(){
      if(completed===3&&motion==='ready'){motion='ascending';departedAt=null;}
    }
    function terrain() {
      const out=[];
      earth(out);stream(out);
      trail(out,[[-12.2,4.6],[-9,4],[-6,3.45],[creekAt(3.45)+1.4,3.45],[.7,4.4],[5.4,4.1],[9,4],[11.1,2.0]]);
      trail(out,[[.7,4.4],[1.30,1.0],[.2,-2.15],[0,-5],[-1.15,-5.63]]);
      trail(out,[[-9,4],[-8.2,.85],[-6.38,-3.65],[-3.2,-3.6],[0,-5]],1.15);
      for(const z of crossingZ)bridge(out,z);
      peak(out,-10.8,-6.9,4.1,3.47,6.2,.075,true);
      peak(out,-7.8,-9.8,3.05,2.5,4.55,.075,true);
      peak(out,.97,-10.32,3.24,2.65,4.97,.45,true);
      peak(out,10.17,-10.0,4.07,2.70,5.87,.45,true);
      peak(out,14.05,-6.35,2.42,2.5,4.42,.10,true);
      treeSites.forEach(p=>fir(out,...p));
      for(const [x,z,s] of [[-10,6,1],[-8,5.2,2],[-10.4,3.15,4],[-2,.9,2],[2.8,4.9,3],[6.8,5.2,1],[10.5,5.8,3],[-6,6.9,2],[2.7,-4.8,1],[4.8,-1.5,4]])alpineFlowers(out,x,z,s);
      gearworks(out,completed);practice(out,routeId,completed);
      supply(out,11.97,.032,2.23,routeId,1.12);
      supply(out,12.68,.032,2.01,routeId,.95);
      for(const [x,z,stage] of [[-7.6,2.25,1],[1.33,-4.25,2],[7.52,3.55,3]])lamp(out,x,z,completed>=stage);
      tracks(out,routeId,completed);
      return out;
    }
    function scenery(time) {
      let fraction=0;
      if(completed===3) {
        if(time===0||motion==='arrived')fraction=1;
        else if(motion==='ascending'){
          if(departedAt===null)departedAt=time;
          fraction=Math.min(1,Math.max(0,(time-departedAt)/4.2));
          if(fraction===1)motion='arrived';
        }
      }
      const out=[],line=lines[routeId],position=blend(line.start,line.end,fraction);
      cabin(out,position,routeId,completed>=2);counterweight(out,line,fraction);
      return out;
    }
    return {terrain,scenery,actor,isWalkable,item:()=>[],background,setProgress,depart};
  };
})();
