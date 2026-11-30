// A parcel crosses the six realms. Every signed measurement is checked against the parcel it received.
(() => {
  'use strict';
  const key='mathlands-starlight-relay-v1';
  const designs=['firefly','dragonfly'];
  const keys=[[],['stones'],['rail'],['width'],['rule','height'],['cord'],['perPanel','height','totalCord','venue']];
  const baseFractions=[
    {id:'base',prompt:'What fraction of the whole rail does one base use?',numerator:1,denominator:4},
    {id:'eighths',prompt:'Write the same fraction in eighths for the second crew, using 8 as the denominator.',
      numerator:2,denominator:8,requiresDenominator:true}
  ];
  const draftKeys=keys.map((fields,realm)=>realm===3 ?
    [...fields,...baseFractions.flatMap(({id})=>[id+'Numerator',id+'Denominator'])] : fields);
  const fail=message=>({ok:false,message});
  const pass=message=>({ok:true,message});
  const skyCount=trials=>trials.reduce((sum,sky)=>sum+sky,0);
  function accepts(k,v) {
    if(k==='rule')return ['2w+3','w+3','3w+2'].includes(v);
    if(k==='venue')return ['terrace','gallery'].includes(v);
    return Number.isInteger(v) && v>=0 && v<=999;
  }
  function inspect(realm,answer,design,records,trials) {
    switch(realm) {
      case 1:
        if(answer.stones!==4*(design==='dragonfly'?4:3))return 'Count all four pouches. Each holds the same number of glowstones.';
        break;
      case 2:
        if(answer.rail!==3*records[0].stones)return 'Each of Nell’s '+records[0].stones+' stones takes 3 cm. Start the ruler at zero and give every stone a slot.';
        break;
      case 3:
        if(4*answer.width!==records[1].rail)return 'Lay four copies of your piece end to end. Together they must use the full '+records[1].rail+' cm rail.';
        break;
      case 4:
        if(answer.rule!=='2w+3')return 'Try your rule on each sample frame. A 2 cm base needs a 7 cm height, and a 4 cm base needs 11 cm.';
        if(answer.height!==2*records[2].width+3)return 'Use Neri’s '+records[2].width+' cm base in your rule. Double the width, then add the 3 cm fitting.';
        break;
      case 5:
        if(answer.cord!==2*(records[2].width+records[3].height))return 'Trace both widths and both heights. Your cord needs to reach all the way back to the starting corner.';
        break;
      case 6:
        if(answer.perPanel*4!==records[0].stones)return 'Divide Nell’s '+records[0].stones+' glowstones evenly across the four panels.';
        if(answer.height!==records[3].height)return 'Check the height in Orin’s frame plan. The panels must fit the stand you made.';
        if(answer.totalCord!==4*records[4].cord)return 'Bram measured the cord for one panel. Vega needs cord for all four.';
        if(trials.length!==4)return 'Test all four observing hours before choosing where to light the lantern.';
        if(answer.venue!==(skyCount(trials)>=3?'terrace':'gallery'))return 'Use your recorded sky test. The terrace needs at least three clear hours. The covered gallery works with fewer.';
        break;
    }
    return '';
  }
  function inspectBaseFractions(draft) {
    const {gradeFraction,fractionInputFeedback}=window.FractionRail;
    for(const problem of baseFractions) {
      const issue=gradeFraction(problem,{
        numerator:draft[problem.id+'Numerator']??'',
        denominator:draft[problem.id+'Denominator']??''
      });
      if(issue==='incomplete')return problem.requiresDenominator ?
        'Enter the fraction in eighths for the second crew.' : 'Enter a fraction for one base.';
      if(issue==='notation')return problem.requiresDenominator ?
        'The fraction in eighths should cover the same length as one base. Count the eighths between zero and the cut mark.' :
        'Check that your fraction covers one of four equal parts of the whole rail.';
      if(issue)return fractionInputFeedback(issue,problem.denominator);
    }
    return '';
  }
  function decode(raw) {
    const s=raw?.version===1 && designs.includes(raw.design)?raw:{};
    const data={version:1,design:s.design||null,records:[],trials:[],draft:{}};
    if(!data.design)return data;
    const trials=[];
    if(Array.isArray(s.trials)) for(const result of s.trials.slice(0,4)) {
      if(result!==0 && result!==1)break;
      trials.push(result);
    }
    if(Array.isArray(s.records)) for(const record of s.records.slice(0,6)) {
      const n=data.records.length+1;
      if(!record || !keys[n].every(k=>accepts(k,record[k])) || inspect(n,record,data.design,data.records,trials))break;
      data.records.push(Object.fromEntries(keys[n].map(k=>[k,record[k]])));
    }
    if(data.records.length>=5)data.trials=trials;
    const active=data.records.length+1;
    if(active<=6 && s.draftRealm===active && s.draft)for(const k of draftKeys[active])if(accepts(k,s.draft[k]))data.draft[k]=s.draft[k];
    return data;
  }
  function entriesFor(records,trials) {
    const rows=[];
    const add=(label,display,description)=>rows.push({realm:rows.length+1,label,display,description});
    for(const [i,r] of records.entries()) {
      switch(i) {
        case 0:add('Nell’s glowstone crate',r.stones+' glowstones','Four equal pouches hold '+r.stones+' glowstones for the lantern.');break;
        case 1:add('The measured rail',r.rail+' cm of rail','The timber yard allowed 3 cm for each of the '+records[0].stones+' stones.');break;
        case 2:add('Neri’s four panel bases',r.width+' cm per base','One quarter of your '+records[1].rail+' cm rail makes each of four equal bases.');break;
        case 3:add('Orin’s frame plan',r.height+' cm high','Double the '+records[2].width+' cm base and add 3 cm for the fitting.');break;
        case 4:add('Bram’s cord measure',r.cord+' cm around one frame','Two '+records[2].width+' cm widths and two '+records[3].height+' cm heights make one perimeter.');break;
        case 5:add('Vega’s constellation lantern',r.venue==='terrace'?'Lit on the terrace':'Lit in the covered gallery',
          'Each panel carries '+r.perPanel+' stones. The four frames use '+r.totalCord+' cm of cord. Your sky test recorded '+skyCount(trials)+' of 4 hours clear.');break;
      }
    }
    return rows;
  }
  window.createStarlightRelay=function createStarlightRelay({storage,random=Math.random,onComplete,onStorageError}={}) {
    let data=decode(null),sessionOnly=false,lastRead=null;
    if(storage===undefined)try{storage=window.localStorage;}catch{storage=null;}
    function sync() {
      if(!storage || sessionOnly)return false;
      let serialized;
      try{serialized=storage.getItem(key);}catch{return false;}
      if(serialized===lastRead)return false;
      let parsed;
      try{parsed=JSON.parse(serialized);}catch{parsed=null;}
      data=decode(parsed);lastRead=serialized;return true;
    }
    function save() {
      const stored=JSON.stringify({...data,draftRealm:data.records.length+1});
      if(storage && !sessionOnly)try{storage.setItem(key,stored);lastRead=stored;return;}catch{}
      if(!sessionOnly)onStorageError?.();
      sessionOnly=true;
    }
    sync();
    function view() {
      const r=data.records,completed=r.length,evidence={};
      for(const [i,k] of ['stones','rail','width','height','cord'].entries())if(i<completed)evidence[k]=r[i][k];
      return {started:!!data.design,design:data.design||'firefly',completed,activeRealm:completed===6?null:completed+1,
        entries:entriesFor(r,data.trials),evidence,trials:[...data.trials],draft:{...data.draft},setup:r[5]?{...r[5]}:null};
    }
    function start(design='firefly') {
      sync();
      if(!designs.includes(design))return fail('Choose a lantern design.');
      if(data.design)return pass('Your relay is already underway.');
      data.design=design;save();return pass('Nell is ready at the Numberwood windmill.');
    }
    function chooseDesign(design) {
      sync();
      if(!data.design || data.records.length || !designs.includes(design))return fail('Carry the lantern design already packed in your log.');
      if(data.design!==design){data.design=design;data.draft={};save();}
      return pass('The '+(design==='firefly'?'Firefly':'Dragonfly')+' pouches are ready to count.');
    }
    function isActive(realm){return !!data.design && realm>=1 && realm<=6 && data.records.length+1===realm;}
    function setDraft(realm,k,v) {
      sync();
      if(!isActive(realm) || !draftKeys[realm].includes(k))return fail('Check the next stop in your relay log.');
      if(v===null || v==='')delete data.draft[k];
      else if(accepts(k,v))data.draft[k]=v;
      else {delete data.draft[k];save();return fail('Enter a whole number within the workshop scale, or choose one of the marked settings.');}
      save();return pass('');
    }
    function testSky() {
      sync();
      if(!isActive(6) || data.trials.length===4)return fail('Use the four hours already recorded in your sky test.');
      const clear=random()<.5?1:0;data.trials.push(clear);save();
      return pass('Hour '+data.trials.length+' was '+(clear?'clear.':'cloudy.'));
    }
    function submit(realm) {
      sync();
      if(!isActive(realm))return fail('Check the next stop in your relay log.');
      const why=inspect(realm,data.draft,data.design,data.records,data.trials);
      if(why)return fail(why);
      if(realm===3) {
        const fractionIssue=inspectBaseFractions(data.draft);
        if(fractionIssue)return fail(fractionIssue);
      }
      data.records.push(Object.fromEntries(keys[realm].map(k=>[k,data.draft[k]])));data.draft={};save();
      onComplete?.(realm);
      return pass(realm===6?'Your constellation lantern is lit.':'Discovery packed in your relay log.');
    }
    return {key,view,sync,start,chooseDesign,setDraft,testSky,submit,baseFractions};
  };
})();
