// The observatory, forecast dial and trial board share the expedition's saved evidence.
(() => {
  'use strict';
  const TAU=Math.PI*2;
  const brass='#d6a660', brassLight='#f3cc83', copper='#b5795f';
  const iron='#415369', midnight='#303c59', stone='#c1b7a9', windowGold='#ffdc8b';
  const across=-.64, ca=Math.cos(across), sa=Math.sin(across);
  const domeSite=[9.15,-2.65], domeRadius=2.90, roofHeight=2.86;
  const localDome=([x,y,z])=>[ca*x+sa*z,y,-sa*x+ca*z];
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
  const plateau=[[-15.9,.8],[-15.5,-3.4],[-12.9,-6.9],[-9.3,-8.4],[-7.1,-10.4],[-2.5,-10.9],[1.8,-11.3],[6.6,-10.3],[10.35,-10.55],[14,-8],[15.8,-5.2],[16.3,-1.8],[15.1,3.2],[15,4.9],[12.4,7.7],[7.1,8.9],[4.6,10.1],[-.8,10.6],[-6.4,9.9],[-10.6,8.25],[-13.5,5.6]];
  function onPlateau(x,z) {
    let inside=false;
    for(let i=0,j=plateau.length-1;i<plateau.length;j=i++){
      const [a,b]=plateau[i],[c,d]=plateau[j];
      if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside;
    }
    return inside;
  }
  function ridge(out) {
    const m=mesh(out,0,0,0,-10);
    const tiers=[[-3.05,.82],[-2.44,.96],[-1.02,1.035],[-.35,1.01],[0,1]];
    const slate=[['#555473','#665b78','#5e5879'],['#6a6984','#686881','#72768a','#656c82'],['#697b86','#76838d','#7a858e'],['#728d90','#82968f']];
    const rim=([y,s],j)=>plateau.map(([x,z],i)=>[x*s,y+(j<3?.16*Math.sin(i*2.17+j):0),z*s]);
    for(let j=1;j<tiers.length;j++)m.sides(rim(tiers[j-1],j-1),rim(tiers[j],j),slate[j-1]);
    m.poly(rim(tiers.at(-1),4),'#97aa9d',false);
    const verge=mesh(out,0,0,0,-9);
    for(let i=0;i<plateau.length;i++){
      const [x,z]=plateau[i],[a,b]=plateau[(i+1)%plateau.length];
      verge.poly([[x,.012,z],[a,.012,b],[a*.79,.012,b*.82],[x*.79,.012,z*.82]],
        ['#819b95','#91a79b','#88a497','#8eaa9c'][i%4],false);
    }
  }
  function strip(m,p,q,width,y,color) {
    const dx=q[0]-p[0],dz=q[1]-p[1],r=Math.hypot(dx,dz);
    const u=dz/r*width/2,v=-dx/r*width/2;
    m.poly([[p[0]+u,y,p[1]+v],[q[0]+u,y,q[1]+v],[q[0]-u,y,q[1]-v],[p[0]-u,y,p[1]-v]],color,false);
  }
  function trail(out,points,w=1.46) {
    const m=mesh(out,0,0,0,-7);
    for(let i=1;i<points.length;i++)strip(m,points[i-1],points[i],w,.032,'#cfbb9d');
    for(const [x,z] of points)m.poly(ring(x,.034,z,w/2,w/2,12),'#cfbb9d',false);
  }
  function disc(out,x,z,r,c,trim) {
    const m=mesh(out,x,z,0,-5);
    m.poly(ring(0,.046,0,r,r,16),trim,false);m.poly(ring(0,.05,0,r-.15,r-.15,16),c,false);
  }
  function conifer(out,x,z,h) {
    const m=mesh(out,x,z);
    m.turn(0,0,[[0,h*.055],[h*.42,h*.033]],'#706b71',6);
    for(const [bottom,width,top,col] of [[.22,.205,.67,'#45646a'],[.43,.177,.85,'#507775'],[.63,.134,1,'#648d83']]){
      m.turn(0,0,[[h*bottom,h*width*.8],[h*(bottom+.03),h*width],[h*top,.015]],col,7);
    }
  }
  const pines=[[-13.5,-3.66,3.3],[-12.4,-5.72,3.74],[-9.62,-7.02,2.97],[-6.30,-7.42,3.7],[-5.46,-8.43,4.13],[-3.82,-9.24,2.87],[3.85,-8.67,3.62],[5.46,-8.28,3.29],[13.06,-6.28,3.45],[14.02,-4.15,2.95],[13.52,3.39,2.68],[-13.22,3.77,2.81],[-6.55,7.43,2.46]];
  const rocks=[[-13.05,-1.94,.59],[-7.99,-6.15,.70],[-4.50,1.51,.62],[-3.58,1.98,.39],[4.29,-4.88,.46],[12.54,5.91,.65],[11.74,6.34,.39],[-4.23,7.13,.39],[4.56,7.22,.44],[5.85,-7.56,.59]];
  function boulder(out,x,z,s,i) {
    const m=mesh(out,x,z);
    m.turn(0,0,[[0,s,s*.72],[s*.28,s*1.09,s*.73],[s*.77,s*.58,s*.55],[s*.83,s*.35,s*.32]],['#76818c','#899399','#a4aaa6'],5,i*.86);
    if(i%3===0)m.turn(-s*.76,s*.20,[[0,.18],[s*.26,.14],[s*.72,.11],[s*.85,.008]],['#7183a9','#a2abd5','#c0bedd'],5);
  }
  const lamps=[[-11.6,5.5],[-6.66,4.89],[-3.44,2.86],[-2.78,-3.92],[2.44,-4.62],[3.48,2.64],[7.21,5.29],[10.86,4.86],[10.71,1.31]];
  function lamp(out,x,z) {
    const m=mesh(out,x,z);
    m.turn(0,0,[[.02,.23],[.13,.23],[.19,.12],[.81,.08],[.90,.17]],['#8b8c84',iron,iron,brass],6);
    m.turn(0,0,[[.90,.16],[.97,.21],[1.19,.15]],windowGold,6);
    m.turn(0,0,[[1.19,.22],[1.29,.15],[1.38,.03]],iron,6);
    for(const a of [0,2.09,4.19])m.beam([.17*Math.sin(a),.94,.17*Math.cos(a)],[.15*Math.sin(a),1.19,.15*Math.cos(a)],.017,iron,4);
  }
  function star(m,x,y,z,s,c) {
    const pts=Array.from({length:8},(_,i)=>{
      const a=Math.PI/4*i,r=i%2?s*.29:s;
      return [x+r*Math.sin(a),y+r*Math.cos(a),z];
    });
    m.poly(pts,c,false);
  }
  const dialSite=[-10.52,.53],labSite=[-.33,-7.38],boardSite=[2.36,-5.96];
  function forecastStand(out,tiles,lastSector) {
    disc(out,-9,3.78,2.74,'#b5b8aa','#a29383');
    const m=mesh(out,...dialSite);
    m.turn(0,0,[[0,.80],[.19,.80],[.25,.56],[1.39,.44],[1.53,.81],[1.62,.84]],['#8e8292',stone,'#a7a2a1',brass,'#d4c4a8'],8);
    m.box(0,1.56,-.12,.46,.69,.38,'#655b68');
    // The standing analog dial has an enamel sky and a brass rim.
    const wheel=(radius,z)=>Array.from({length:20},(_,i)=>[radius*Math.cos(i*TAU/20),2.66+radius*Math.sin(i*TAU/20),z]);
    m.sides(wheel(1.17,-.16),wheel(1.17,.04),copper);
    const enamelStart=out.length;
    m.poly(wheel(1.17,.045),brass,false);m.poly(wheel(1.04,.061),'#384c68',false);
    // Aster's instrument and the workshop use the same equally sized sectors.
    const sectorPoint=(a,r,z)=>[r*Math.sin(a),2.66+r*Math.cos(a),z];
    tiles.forEach((sky,i)=>{
      const from=i*TAU/tiles.length, span=TAU/tiles.length, a=from+span/2;
      const edge=Array.from({length:7},(_,j)=>sectorPoint(from+j*span/6,.969,.07));
      m.poly([[0,2.66,.070],...edge],sky==='clear'?'#47758b':'#727992',false);
      const [u,v]=sectorPoint(a,.61,.081);
      if(sky==='clear')star(m,u,v,.081,.15,'#ffda83');
      else for(const [x,y,r] of [[-.09,-.025,.075],[0,.025,.11],[.09,-.02,.079]]){
        m.poly(Array.from({length:10},(_,j)=>[u+x+r*Math.cos(j*TAU/10),v+y+r*Math.sin(j*TAU/10),.082]),'#d7dfe4',false);
      }
    });
    if(Number.isInteger(lastSector)&&lastSector>=0&&lastSector<tiles.length){
      const a=TAU*(lastSector+.5)/tiles.length,u=Math.sin(a),v=Math.cos(a);
      m.poly([[u*.91,2.66+v*.91,.094],[-v*.075,2.66+u*.075,.094],[v*.075,2.66-u*.075,.094]],brassLight,false);
    }
    star(m,0,2.66,.10,.083,brassLight);
    // Keep the face artwork together as one thin plate during camera rotations.
    for(let i=enamelStart;i<out.length;i++) {
      out[i].anchor=[dialSite[0],dialSite[1]+.11];
      out[i].order=(i-enamelStart)*2400;
    }
    const flag=mesh(out,-11.82,.68);
    flag.box(0,0,0,.47,.20,.47,stone);flag.turn(0,0,[[.18,.077],[3.74,.066]],brass,6);
    flag.turn(0,0,[[3.74,.048],[3.83,.11],[3.96,.018]],brassLight,6);
    flag.poly([[.04,3.65,0],[1.12,3.45,.07],[.97,3.17,.17],[.04,3.31,0]],'#b86869',false);
    flag.poly([[.97,3.17,.17],[1.12,3.45,.07],[1.67,3.21,.24]],'#e5ad7a',false);
  }
  function lab(out) {
    disc(out,0,-5.45,2.60,'#bdbea9','#929886');
    const m=mesh(out,...labSite);
    m.box(0,0,0,3.89,.23,2.16,'#89909a');
    m.box(0,.23,0,3.48,1.63,1.83,'#b7bab0');
    m.box(0,1.77,.05,3.69,.17,1.98,'#887a72');
    // Gabled instrument hut with copper ribs, a lit instrument window and a vented door.
    const roof=[[-2.04,1.84,-1.18],[-2.04,1.84,1.18],[-2.04,2.64,0]];
    const other=roof.map(([x,y,z])=>[-x,y,z]);
    m.sides(roof,other,['#5c6e7b','#618487','#739096']);m.poly(roof,'#a89483');m.poly(other,'#b7a189');
    for(let i=-2;i<=2;i++){
      const x=.76*i;
      m.beam([x,2.65,0],[x,1.86,1.20],.025,brass,4);
      m.beam([x,2.65,0],[x,1.86,-1.20],.025,copper,4);
    }
    m.box(-.68,.79,.942,1.31,.67,.055,iron);
    for(const s of [-1,1])m.box(-.68+s*.30,.87,.98,.50,.48,.033,'#eed09a');
    m.box(-.68,.78,.996,1.41,.087,.15,brass);
    m.box(.86,.24,.93,.82,1.47,.08,iron);
    for(let i=0;i<4;i++)m.box(.86,.39+i*.15,.985,.61,.049,.04,'#7b9794');
    m.box(.86,1.16,.99,.51,.34,.036,'#b1bfaa');
    m.turn(.80,0,[[2.37,.14],[2.56,.13],[3.49,.06]],['#816f6d',brass],6);
    const drum=mesh(out,-2.38,-5.93);
    drum.box(0,0,0,1.10,.13,1.03,stone);
    for(const x of [-.40,.40])drum.beam([x,.13,.29],[x,.98,0],.082,iron,6);
    drum.beam([-.63,.89,0],[.66,.89,0],.065,brass,6);
    const wheel=(x,r)=>Array.from({length:10},(_,i)=>[x,.91+r*Math.cos(TAU*i/10),r*Math.sin(TAU*i/10)]);
    drum.sides(wheel(-.33,.46),wheel(.33,.46),['#638e95','#c59e70','#86b5b4','#568a91']);
    drum.poly(wheel(.34,.48),brass);drum.poly(wheel(-.34,.48),brass);
    drum.beam([.66,.89,0],[.66,1.11,.20],.036,copper);
    drum.beam([.66,1.11,.20],[.91,1.11,.20],.05,iron);
  }
  function trialBoard(out,trials) {
    const m=mesh(out,...boardSite);
    for(const x of [-.78,.78])m.box(x,0,0,.12,1.86,.14,'#877967');
    m.box(0,.82,0,2.17,1.14,.21,iron);
    m.box(0,.89,.12,1.98,.98,.05,'#445d72');
    m.box(0,1.91,0,2.28,.11,.27,brass);
    const count=window.InfinityWeather?.trialCount||12, columns=Math.ceil(count/2);
    for(let i=0;i<count;i++){
      const x=((i%columns+.5)/columns-.5)*1.93,y=1.61-Math.floor(i/columns)*.35;
      if(i<trials.length && trials[i]===1)star(m,x,y,.16,.085,'#f7c56f');
      else {
        const r=.061;
        const points=Array.from({length:8},(_,j)=>[x+r*Math.cos(j*TAU/8),y+r*.76*Math.sin(j*TAU/8),.16]);
        m.poly(points,i<trials.length?'#c5d6e2':'#677989',false);
      }
    }
  }
  function anemometer(out,t) {
    const m=mesh(out,...labSite),dx=.80,dy=3.52;
    for(let i=0;i<3;i++){
      const a=t*.82+i*TAU/3,u=Math.cos(a),v=Math.sin(a);
      m.beam([dx,dy,0],[dx+u*.56,dy,v*.56],.024,brassLight,4);
      m.turn(dx+u*.56,v*.56,[[dy-.115,.04],[dy+.02,.16],[dy+.09,.16]],['#b07a62','#ead2ac'],6,a);
    }
  }
  function roofPoint(side,a,b) {
    return localDome([side*domeRadius*Math.sin(a),roofHeight+.04+2.43*Math.cos(a)*Math.sin(b),domeRadius*Math.cos(a)*Math.cos(b)]);
  }
  function shell(m,opening) {
    const blues=['#698ea1','#739ca9','#83a8ab','#91b4b4'];
    for(const s of [-1,1]){
      const meridians=12,zones=5;
      for(let j=0;j<zones;j++){
        const a=opening+(Math.PI/2-opening)*j/zones,c=opening+(Math.PI/2-opening)*(j+1)/zones;
        for(let i=0;i<meridians;i++){
          const b=i*Math.PI/meridians,d=(i+1)*Math.PI/meridians;
          const faces=[roofPoint(s,a,b),roofPoint(s,a,d),roofPoint(s,c,d)];
          if(j<zones-1)faces.push(roofPoint(s,c,b));
          m.poly(faces,blues[(j+(i%4===0?1:0))%4]);
          if(j===0)m.poly([roofPoint(s,a,b),roofPoint(s,a,d),roofPoint(s,a+.033,d),roofPoint(s,a+.033,b)],brass);
          if(i===3||i===6||i===9)m.poly([roofPoint(s,a,b),roofPoint(s,c,b),roofPoint(s,c,b+.012),roofPoint(s,a,b+.012)],'#9bb9b9');
        }
      }
    }
  }
  function litWindow(m,a,lit) {
    const radius=2.86,u=Math.cos(a),v=Math.sin(a);
    const pt=(h,y,off)=>[radius*u-v*h+u*off,y,radius*v+u*h+v*off];
    const shape=(w,base,off)=>[pt(-w,base,off),pt(w,base,off),pt(w,base+.57,off),pt(.65*w,base+.81,off),pt(0,base+.90,off),pt(-.65*w,base+.81,off),pt(-w,base+.57,off)];
    m.poly(shape(.36,.86,.012),iron,false);m.poly(shape(.263,.93,.025),lit?windowGold:'#a0afb2',false);
    m.poly([pt(-.025,.94,.04),pt(.025,.94,.04),pt(.025,1.77,.04),pt(-.025,1.77,.04)],brass,false);
    m.poly([pt(-.27,1.41,.04),pt(.27,1.41,.04),pt(.27,1.46,.04),pt(-.27,1.46,.04)],brass,false);
  }
  function observatory(out,mode) {
    const m=mesh(out,...domeSite);
    m.turn(0,0,[[0,3.50],[.19,3.50],[.27,3.17],[.40,3.17],[.45,2.98],[.57,2.98],[.64,2.85],[2.43,2.85],[2.47,3.00],[2.65,3.00],[2.71,3.09],[roofHeight,3.09]],['#8f8892','#aa9f99','#bab0a5','#aba5a1','#cdbda6',brass,stone,'#958e96','#567b87',brass,'#c8b8a1'],18,Math.PI/18);
    // The interior stays visible through the working dome's slot.
    m.poly(ring(0,roofHeight+.012,0,2.91,2.91,18),midnight,false);
    for(let i=0;i<9;i++){
      const a=i*TAU/9;
      if(i!==2)litWindow(m,a,mode==='planetarium'||mode==='flexible');
      const x=2.83*Math.cos(a+.15),z=2.83*Math.sin(a+.15);
      m.turn(x,z,[[.48,.115],[.63,.155],[.72,.110],[2.19,.10],[2.26,.15],[2.42,.15]],['#837d82',brass,'#aea49e','#a28f86',brass],5,a);
    }
    m.box(.27,.405,2.76,1.17,1.71,.24,'#83767c');
    m.box(.27,.417,2.901,.86,1.48,.07,iron);
    m.box(.27,1.15,2.95,.65,.63,.035,mode==='planetarium'||mode==='flexible'?windowGold:'#82999f');
    m.box(.27,1.10,2.97,.045,.71,.025,'#8c785f');
    for(let i=0;i<3;i++)m.box(.28,.10*i,3.44-i*.21,1.57-i*.04,.11,.56,'#c5b5a4');
    shell(m,mode==='telescope'?.49:mode==='flexible'?.33:.025);
    // The colored square viewing deck carries a compass rose and the night projector.
    disc(out,9,3.90,2.72,'#aaa9a6','#897f85');
    const deck=mesh(out,9,3.90,0,-4);
    deck.poly(ring(0,.057,0,1.91,1.91,24),'#777e8e',false);
    deck.poly(ring(0,.058,0,1.84,1.84,24),'#b3aba3',false);
    for(let i=0;i<8;i++){
      const a=i*TAU/8,u=Math.sin(a),v=Math.cos(a),len=i%2?1.18:1.65;
      deck.poly([[-v*.23,.061,u*.23],[u*len,.061,v*len],[0,.061,0]],'#677880',false);
      deck.poly([[v*.23,.061,-u*.23],[0,.061,0],[u*len,.061,v*len]],'#e2c38b',false);
    }
  }
  function telescope(out,mode,time) {
    if(mode!=='telescope'&&mode!=='flexible')return;
    const m=mesh(out,...domeSite),tilt=(mode==='flexible'?.63:.80)+.048*Math.sin(time*.44);
    const offset=mode==='flexible'?.09:.14, yaw=offset*Math.sin(time*.29);
    const axis=[Math.sin(yaw)*Math.cos(tilt),Math.sin(tilt),Math.cos(yaw)*Math.cos(tilt)];
    const pivot=[0,3.76,0];
    const at=t=>localDome(pivot.map((v,i)=>v+axis[i]*t));
    m.turn(0,0,[[roofHeight+.025,.51],[3.08,.45],[3.33,.23],[3.76,.27]],['#53586b',brass,iron],8);
    for(const [a,b,r,c] of [[-.78,-.48,.19,iron],[-.55,.22,.30,brass],[.16,2.51,.33,iron],[1.07,1.16,.37,copper],[2.09,2.18,.37,brass],[2.41,3.51,.40,'#6695a4'],[3.40,3.59,.46,brassLight],[3.591,3.60,.366,'#30485c'],[3.601,3.606,.297,'#b4e3dc']])m.beam(at(a),at(b),r,c,10);
  }
  // The four lantern panels unfold for display. Their world dimensions use
  // a common scale for the rail length, calibrated height and perimeter cord.
  function relayLantern(out,reward) {
    if(!reward)return;
    const gallery=reward.venue==='gallery', site=gallery?[4.95,-1.05]:[4.90,6.03];
    const m=mesh(out,...site), scale=.107, width=3*reward.perPanel*scale, height=reward.height*scale;
    const firefly=reward.design==='firefly', half=2*width, bottom=.43;
    const positions=firefly?[[-.23,.28],[.12,.50],[-.03,.76]]:[[-.24,.29],[.22,.40],[-.18,.62],[.22,.76]];
    m.box(0,0,0,half*2+.18,.14,.49,'#877775');
    for(const i of [-1,1]) {
      const x=i*(half-.10);
      m.box(x,.11,0,.30,.17,.37,'#b6a18b');
      m.box(x,.26,0,.15,.27,.17,brass);
    }
    for(let panel=0;panel<4;panel++){
      const x0=(panel-2)*width, z0=panel%2?.18:0, z1=panel%2?0:.18;
      const pt=(u,v,front=0)=>[x0+u*width,bottom+v*height,z0+(z1-z0)*u+front];
      const corners=[pt(0,0),pt(1,0),pt(1,1),pt(0,1)];
      m.poly(corners,panel%2?'#314459':'#3b5262',false);
      // Paint the enamel first so the marks near its lower edge stay visible.
      out.at(-1).order=-15000;
      corners.forEach((a,i)=>m.beam(a,corners[(i+1)%4],.033,'#e2bc76',5));
      const points=positions.map(([u,v])=>pt(.5+(panel%2?-u:u),v,.044));
      points.slice(1).forEach((b,i)=>m.beam(points[i],b,.019,'#bc945e',4));
      for(const [x,y,z] of points) {
        const r=firefly?.125:.145;
        m.poly([[x,y+r*1.35,z+.034],[x+r,y,z+.034],[x,y-r*1.35,z+.034],[x-r,y,z+.034]],'#ffc55f',false);
        m.poly([[x,y+r*.68,z+.052],[x+r*.45,y,z+.052],[x,y-r*.47,z+.052],[x-r*.45,y,z+.052]],'#fff5ac',false);
      }
    }
    if(gallery){
      // A shallow weather hood shelters the folded screen along the entry arcade.
      for(const x of [-half,half])m.box(x,0,-.19,.11,height+bottom+.27,.14,iron);
      m.poly([[-half-.15,height+bottom+.28,-.34],[half+.15,height+bottom+.28,-.34],
        [half+.15,height+bottom+.17,.40],[-half-.15,height+bottom+.17,.40]],'#728997');
      m.box(0,height+bottom+.09,.40,half*2+.30,.085,.055,brass);
    }
  }
  function projection(out,mode,time) {
    const p=mesh(out,11.50,1.52);
    p.turn(0,0,[[0,.64],[.16,.64],[.23,.49],[.85,.43],[.95,.49],[1.02,.47]],['#8c8890',brass,'#637685',brass,iron],9);
    p.turn(0,0,[[1.03,.38],[1.19,.34],[1.35,.21],[1.41,.05]],mode==='planetarium'||mode==='flexible'?['#7895ab','#a2bbc1','#e0c79d']:['#61768c','#75849a','#a59a91'],8);
    if(mode!=='planetarium'&&mode!=='flexible')return;
    // A pinhole star projector lights the entry arcade on indoor or mixed nights.
    const m=mesh(out,...domeSite),wall=3.028;
    const points=[[-1.05,1.52],[-.74,1.92],[-.47,1.83],[-.21,2.12],[.08,2.18]];
    for(let i=0;i<points.length;i++){
      const [x,y]=points[i],bright=(i===0||i===3);
      if(i>0)m.beam([points[i-1][0],points[i-1][1],wall],[x,y,wall],.021,'#d8b976',4);
      star(m,x,y,wall+.026,bright?.113:.074,'#ffe0a2');
    }
    const d=mesh(out,11.50,1.52);
    for(let i=0;i<5;i++){
      const a=time*.19+TAU*i/5;
      d.turn(.235*Math.sin(a),.235*Math.cos(a),[[1.25,.038],[1.28,.04]],'#ffe4a2',5);
    }
  }
  const outfits={
    forecast:{coat:'#565586',trim:'#ebbc69',hair:'#473b48',skin:'#8f6048'},
    lab:{coat:'#378c90',trim:'#cb895b',hair:'#604936',skin:'#b77e55'},
    dome:{coat:'#855881',trim:'#b9aaa5',hair:'#d7d0ca',skin:'#a57d64'}
  };
  function person(kind) {
    const out=[],m=mesh(out),o=outfits[kind];
    for(const s of [-1,1]){
      m.box(s*.15,.022,.058,.22,.16,.35,'#505060');
      m.box(s*.15,.18,0,.18,.43,.23,'#53616f');
      m.beam([s*.245,1.29,0],[s*.37,1.01,.035],.135,o.coat,6);
      m.beam([s*.37,1.02,.035],[s*.39,.88,.14],.088,o.skin,6);
    }
    m.turn(0,0,[[kind==='dome'?.28:.50,.35,.222],[.71,.32,.21],[.94,.26,.18],[1.22,.34,.221],[1.36,.22,.17]],o.coat,8);
    m.turn(0,0,[[.86,.282,.198],[.925,.276,.195]],kind==='lab'?copper:'#626075',8);
    m.turn(0,0,[[1.33,.12],[1.45,.135],[1.52,.24,.205],[1.73,.246,.225],[1.85,.20],[1.92,.124]],o.skin,8);
    m.turn(0,-.022,[[1.73,.256,.236],[1.86,.256,.235],[1.97,.18,.16],[2.0,.105]],o.hair,8);
    for(const s of [-1,1])m.box(s*.094,1.675,.222,.041,.046,.024,'#514349');
    if(kind==='forecast'){
      for(const s of [-1,1])for(let j=0;j<3;j++)m.turn(s*.237,-.03,[[1.53+j*.098,.065],[1.59+j*.098,.097],[1.65+j*.098,.06]],o.hair,6);
      m.turn(0,0,[[1.215,.323,.224],[1.33,.27,.195],[1.38,.20,.18]],o.trim,8);
      m.poly([[.11,1.32,.213],[.24,1.3,.183],[.19,.91,.205],[.055,.95,.215]],o.trim,false);
      m.turn(0,-.01,[[1.85,.261],[1.91,.277],[2.04,.21],[2.12,.129],[2.15,.061]],'#63729a',8);
      m.turn(0,-.01,[[1.86,.273],[1.91,.275]],o.trim,8);
      m.box(-.34,.90,.18,.36,.25,.053,brass);
    }else if(kind==='lab'){
      m.turn(0,0,[[1.78,.26,.24],[1.85,.27,.24]],'#7a5c4d',8);
      for(const s of [-1,1]){
        m.box(s*.113,1.765,.221,.19,.126,.055,brass);
        m.box(s*.113,1.785,.251,.13,.080,.029,'#90baca');
      }
      m.turn(0,-.08,[[1.91,.21],[2.02,.17],[2.055,.085]],o.hair,7);
      m.box(0,.56,.21,.42,.48,.06,'#698a88');
      m.box(.36,.85,.15,.23,.29,.16,copper);
    }else{
      m.turn(0,-.16,[[1.79,.12],[1.90,.21],[2.05,.15],[2.09,.08]],o.hair,7);
      m.turn(0,0,[[1.19,.341,.23],[1.26,.302,.207]],o.trim,8);
      m.beam([-.20,1.28,.18],[.21,.65,.23],.037,brass);
      star(m,.10,1.11,.230,.068,brassLight);
      m.box(.33,.86,.16,.32,.32,.05,midnight);star(m,.33,1.025,.193,.089,brassLight);
    }
    return out;
  }
  const crew=Object.fromEntries(Object.keys(outfits).map(id=>[id,person(id)]));
  function actor(kind,x,z,yaw,t,moving) {
    if(kind==='hero')return window.NumberwoodArt.actor(kind,x,z,yaw,t,moving);
    if(!crew[kind])return [];
    const a=yaw+.035*Math.sin(t*.81+x),c=Math.cos(a),s=Math.sin(a),rise=.013*Math.sin(t*1.06+z);
    return crew[kind].map(f=>({...f,anchor:[x,z],v:f.v.map(([u,y,v])=>[x+u*c+v*s,y+rise,z+v*c-u*s])}));
  }
  function background(ctx,w,h,yaw) {
    const sky=ctx.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,'#28315a');sky.addColorStop(.22,'#424773');sky.addColorStop(.46,'#8f7894');
    sky.addColorStop(.64,'#c9a592');sky.addColorStop(1,'#8098a0');
    ctx.fillStyle=sky;ctx.fillRect(0,0,w,h);
    const roll=Math.sin(yaw), shift=.014*roll;
    // A softly lit band of distant stars and a crescent over the ridge.
    const glow=ctx.createRadialGradient(w*.19,h*.18,0,w*.19,h*.18,w*.34);
    glow.addColorStop(0,'rgba(138,143,200,.20)');glow.addColorStop(1,'rgba(138,143,200,0)');
    ctx.fillStyle=glow;ctx.fillRect(0,0,w*.58,h*.60);
    for(let i=0;i<117;i++){
      const f=(i*.618033989+.057+shift+1)%1;
      const v=.025+.397*((i*73%127)/127);
      const x=f*w,y=v*h,r=(i%13===0?1.6:i%3===0?.98:.65)*Math.min(1.35,Math.max(.75,h/400));
      ctx.fillStyle=i%4===0?'#f1dba9':i%4===1?'#bfccd8':'#dfdce3';
      ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
      if(i%19===0){
        ctx.beginPath();ctx.moveTo(x,y-r*3.05);ctx.lineTo(x+r*.66,y-r*.65);ctx.lineTo(x+r*2.38,y);ctx.lineTo(x+r*.56,y+r*.50);ctx.lineTo(x,y+r*2.86);ctx.lineTo(x-r*.58,y+r*.52);ctx.lineTo(x-r*2.42,y);ctx.lineTo(x-r*.57,y-r*.65);ctx.closePath();ctx.fill();
      }
    }
    const moonX=w*(.815+shift),moonY=h*.175,r=Math.min(h*.052,w*.045);
    ctx.fillStyle='#f8e4ac';ctx.beginPath();ctx.arc(moonX,moonY,r,-1.20,1.20,true);
    ctx.bezierCurveTo(moonX-r*.67,moonY+r*.62,moonX-r*.74,moonY-r*.52,moonX+r*Math.cos(-1.20),moonY+r*Math.sin(-1.20));ctx.fill();
    const silhouette=(level,amp,phase,color,steps)=>{
      ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(-2,h);
      for(let i=-1;i<=steps+1;i++){
        const u=i/steps,t=i*1.753+phase+roll*.15;
        const peaks=.54*Math.sin(t*.57)+.24*Math.cos(t*1.12)+.20*Math.sin(t*2.28);
        ctx.lineTo((u+.008*roll)*w,(level-amp*peaks)*h);
      }
      ctx.lineTo(w+2,h);ctx.closePath();ctx.fill();
    };
    silhouette(.40,.112,1.02,'#817b98',33);
    silhouette(.52,.141,4.86,'#666d8a',23);
    silhouette(.62,.108,2.54,'#586c82',32);
    const fog=ctx.createLinearGradient(0,h*.49,0,h);
    fog.addColorStop(0,'rgba(154,171,178,0)');fog.addColorStop(1,'#a4b8b7');
    ctx.fillStyle=fog;ctx.fillRect(0,h*.49,w,h*.51);
  }
  function planting(out,x,z,i) {
    const m=mesh(out,x,z);
    for(let j=0;j<4;j++){
      const a=j*2.399+i,u=.17*Math.sin(a),v=.17*Math.cos(a),h=.23+.095*((i+j)%3);
      m.poly([[u-.055,0,v],[u+.055,0,v],[u*1.70,h,v*1.7]],j%2?'#728f85':'#5b827d',false);
      if((i+j)%4===0)star(m,u*1.7,h,v*1.7,.077,'#dfb29e');
    }
  }
  function paths(out) {
    ridge(out);
    trail(out,[[-11.64,3.92],[-9,4],[-6,4],[-2.75,3.52],[-.51,3.18],[2.51,3.75],[5.36,4.12],[9,4],[11.5,3.82]]);
    trail(out,[[-9,4],[-7.9,1.25],[-6.59,-.83],[-4.40,-2.16],[-2.62,-3.71],[0,-5],[.10,-6.22]]);
    trail(out,[[0,-5],[2.03,-3.21],[3.72,-1.3],[5.23,1.42],[7.04,3.07],[9,4]]);
    trail(out,[[9,4],[9.72,2.32],[9.46,.28]]);
    const m=mesh(out,0,0,0,-6);
    for(const [x,z,a] of [[-6,4.02,.02],[-5.36,3.93,.02],[-4.69,3.81,0],[-2.8,3.54,.10],[-2.12,3.51,.12],[1.85,3.61,-.20],[2.46,3.73,-.2],[6.0,4.12,.08],[-5.36,-1.67,.70],[-4.86,-1.98,.7],[4.47,.12,1.12]]){
      m.poly(ring(x,.042,z,.29,.16,5,a),'#dfcfb3',false);
    }
    pines.forEach(p=>conifer(out,...p));rocks.forEach((p,i)=>boulder(out,...p,i));lamps.forEach(p=>lamp(out,...p));
    [[-11.2,6.33],[-6.8,-3.18],[-8.9,-5.7],[-5.2,1.73],[-3.75,6.91],[-1.5,5.23],[1.4,-1.24],[4.51,6.05],[6.10,7.01],[12.3,2.9],[11.8,-6.6],[1.9,-8.84]].forEach(([x,z],i)=>planting(out,x,z,i));
  }
  function isWalkable(x,z) {
    if(!Number.isFinite(x)||!Number.isFinite(z)||!onPlateau(x,z))return false;
    if(Math.hypot(x-domeSite[0],z-domeSite[1])<3.35)return false;
    if(Math.abs(x-labSite[0])<2.01&&Math.abs(z-labSite[1])<1.13)return false;
    if(Math.hypot(x-dialSite[0],z-dialSite[1])<.95||Math.hypot(x+11.82,z-.68)<.31)return false;
    if(Math.abs(x-boardSite[0])<1.16&&Math.abs(z-boardSite[1])<.26)return false;
    if(Math.hypot(x+2.38,z+5.93)<.64||Math.hypot(x-11.5,z-1.52)<.66)return false;
    if(pines.some(([u,v])=>Math.hypot(x-u,z-v)<.36)||rocks.some(([u,v,s])=>Math.hypot(x-u,z-v)<s*.86))return false;
    return !lamps.some(([u,v])=>Math.hypot(x-u,z-v)<.25);
  }
  window.createInfinityArt=function(initial) {
    let tiles=[], lastSector=null, trials=[], mode=null, relayReward=null;
    function setProgress(view={}) {
      tiles=Array.isArray(view.forecast?.tiles)?view.forecast.tiles:[];
      lastSector=view.lastSector;
      trials=Array.isArray(view.trials)?view.trials:[];
      mode=view.completed===3?view.plan?.mode:null;
    }
    setProgress(initial);
    return {
      terrain(){
        const out=[];
        paths(out);forecastStand(out,tiles,lastSector);lab(out);trialBoard(out,trials);observatory(out,mode);
        relayLantern(out,relayReward);
        return out;
      },
      scenery(time){
        const out=[];
        anemometer(out,time);telescope(out,mode,time);projection(out,mode,time);
        return out;
      },
      background,actor,isWalkable,setProgress,item:()=>[],
      setRelayReward(reward){ relayReward=reward; }
    };
  };
})();
