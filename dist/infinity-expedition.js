// Aster, Pip and Vega share one forecast, one sample, and one observing log.
(() => {
  'use strict';
  const trialCount = 12;
  const makeForecast = (id,label,tiles) => Object.freeze({
    id,label,tiles:Object.freeze(tiles),total:tiles.length,clear:tiles.filter(tile=>tile==='clear').length
  });
  const forecasts = Object.freeze({
    west:makeForecast('west','West Wind',['clear','clear','cloudy','clear']),
    east:makeForecast('east','East Wind',['clear','cloudy','clear','cloudy'])
  });
  // The club has 50 minutes. Moving indoors partway reduces the time it can use.
  const plans = [
    {mode:'telescope',label:'Telescope deck',clearMinutes:50,cloudyMinutes:0,min:8,max:12},
    {mode:'flexible',label:'Split the evening',clearMinutes:40,cloudyMinutes:15,min:5,max:7},
    {mode:'planetarium',label:'Indoor star show',clearMinutes:25,cloudyMinutes:25,min:0,max:4}
  ];
  plans.forEach(Object.freeze);
  Object.freeze(plans);
  const lessons = ['g7-chance','g11-inference','g11-expectation'];
  const stops = ['forecast','lab','dome'];
  const inRange = (value,limit) => Number.isInteger(value) && value>=0 && value<=limit;
  const hasScenario = id => typeof id==='string' && Object.hasOwn(forecasts,id);
  const validPlan = mode => plans.some(p=>p.mode===mode);
  const count = trials => ({clear:trials.reduce((a,b)=>a+b,0), total:trials.length});
  function estimatesFor({clear,total}) {
    return plans.map(p=>({...p, average:total ? (p.clearMinutes*clear + p.cloudyMinutes*(total-clear))/total : null}));
  }
  function bestPlan(sample) {
    return estimatesFor(sample).reduce((best,p)=>p.average>best.average?p:best);
  }
  const pct = (clear,total) => Math.round(100*clear/total) + '%';
  function restore(saved) {
    const s = saved?.version===1 && hasScenario(saved.scenarioId) ? saved : {};
    const scenarioId = s.scenarioId || 'west', f = forecasts[scenarioId];
    const prediction = s.prediction?.total===f.total && s.prediction.clear===f.clear ? {clear:f.clear,total:f.total} : null;
    const trials = [];
    if (prediction && Array.isArray(s.trials)) {
      for (const value of s.trials.slice(0,trialCount)) {
        if (value!==0 && value!==1) break;
        trials.push(value);
      }
    }
    const sample = count(trials);
    const lastSky = sample.total ? (trials.at(-1) ? 'clear' : 'cloudy') : null;
    const lastSector = lastSky && inRange(s.lastSector,f.total-1) && f.tiles[s.lastSector]===lastSky
      ? s.lastSector : null;
    const observed = sample.total===trialCount && s.observed?.total===sample.total && s.observed.clear===sample.clear ? sample : null;
    const plan = observed && s.plan?.mode===bestPlan(observed).mode && s.plan.clear===observed.clear && s.plan.total===observed.total ?
      {mode:s.plan.mode,...observed} : null;
    const draft = {
      prediction:!prediction && inRange(s.draft?.prediction,f.total) ? s.draft.prediction : null,
      observed:prediction && !observed && sample.total===trialCount && inRange(s.draft?.observed,trialCount) ? s.draft.observed : null,
      planMode:observed && !plan && validPlan(s.draft?.planMode) ? s.draft.planMode : null
    };
    return {version:1,scenarioId,prediction,trials,lastSector,observed,plan,draft};
  }
  const answer = (ok,message) => ({ok,message});
  window.InfinityWeather = Object.freeze({trialCount,forecasts,plans});
  window.createInfinityExpedition = function createInfinityExpedition({saved,onSave,onComplete,random=Math.random}={}) {
    const data = restore(saved);
    const forecast = ()=>forecasts[data.scenarioId];
    const stage = ()=>data.plan ? 3 : data.observed ? 2 : data.prediction ? 1 : 0;
    function save() {
      onSave?.({...data,draft:{...data.draft},trials:[...data.trials],
        prediction:data.prediction && {...data.prediction}, observed:data.observed && {...data.observed}, plan:data.plan && {...data.plan}});
    }
    function award(step) { save(); onComplete?.(lessons[step]); }
    function view() {
      const f=forecast(), observed=count(data.trials), completed=stage(), manifest=[];
      const record=(label,display,description)=>{
        const index=manifest.length;
        manifest.push({label,display,description,station:stops[index],lessonId:lessons[index]});
      };
      if(data.prediction)record('Aster’s forecast',f.clear+' in '+f.total+' clear · '+pct(f.clear,f.total),
        'On the '+f.label+' wheel, '+f.clear+' of '+f.total+' equal sectors show clear skies.');
      if(data.observed)record('Pip’s weather trials',observed.clear+' of '+observed.total+' clear',
        'The wheel gave '+observed.clear+' clear and '+(observed.total-observed.clear)+' cloudy nights. The prediction was '+pct(f.clear,f.total)+' clear.');
      if(data.plan) {
        const p=bestPlan(observed);
        record('Vega’s observing plan',p.label,'Using the '+observed.total+' test nights, this plan averaged '+Number(p.average.toFixed(1))+' usable minutes. The real sky may differ.');
      }
      const objectives=['Meet Aster and read the clear-sky chance on a weather wheel.',
        'Test Aster’s prediction with Pip and tally the simulated nights.',
        'Take Pip’s results to Vega and choose how to spend the evening.',
        'Visit the observatory or open your log to revisit the evidence for your plan.'];
      return {completed,total:3,activeId:stops[completed]||null,scenarioId:data.scenarioId,forecast:f,
        lastSector:data.lastSector,title:['Predict clear skies','Test your prediction','Plan a stargazing night','Your stargazing night is planned'][completed],
        objective:objectives[completed],prediction:data.prediction && {...data.prediction},trials:[...data.trials],observed,
        estimates:estimatesFor(observed),plan:data.plan && {...data.plan},draft:{...data.draft},manifest};
    }
    function chooseScenario(id) {
      if(stage()!==0 || !hasScenario(id))return answer(false,'Keep using the weather wheel in your log.');
      if(id!==data.scenarioId) {data.scenarioId=id;data.draft.prediction=null;save();}
      return answer(true,forecast().label+' wheel selected.');
    }
    function selectPrediction(n) {
      if(stage()!==0 || !inRange(n,forecast().total))return answer(false,'Choose a number of clear sectors on the wheel.');
      data.draft.prediction=n;save();return answer(true,'Prediction selected.');
    }
    function recordPrediction() {
      if(stage()!==0)return answer(false,'Your prediction is already in the log.');
      const f=forecast();
      if(data.draft.prediction===null)return answer(false,'Choose how many of the four equal sectors show clear skies.');
      if(data.draft.prediction!==f.clear)return answer(false,'Count each clear sector once. All four sectors have the same chance.');
      data.prediction={clear:f.clear,total:f.total};data.draft.prediction=null;award(0);
      return answer(true,'Forecast recorded. Pip will test this same wheel.');
    }
    function runTrials(n) {
      if(stage()!==1 || ![1,4].includes(n) || data.trials.length>=trialCount)return answer(false,'Use the trial record to count the clear nights.');
      const f=forecast(), amount=Math.min(n,trialCount-data.trials.length);
      for(let i=0;i<amount;i++) {
        data.lastSector=Math.floor(random()*f.total);
        data.trials.push(Number(f.tiles[data.lastSector]==='clear'));
      }
      save();
      return answer(true,amount===1 ? 'The simulated night was '+(data.trials.at(-1)?'clear.':'cloudy.') :
        amount+' simulated nights added to the record.');
    }
    function selectObserved(n) {
      if(stage()!==1 || data.trials.length!==trialCount || !inRange(n,trialCount))return answer(false,'Finish all twelve trials before recording a count.');
      data.draft.observed=n;save();return answer(true,'Clear-night count selected.');
    }
    function recordResults() {
      if(stage()!==1 || data.trials.length!==trialCount)return answer(false,'Run twelve trials so Vega has a full record.');
      const sample=count(data.trials);
      if(data.draft.observed!==sample.clear)return answer(false,'Count the clear marks in Pip’s trial record, including repeats.');
      data.observed=sample;data.draft.observed=null;award(1);
      return answer(true,'Results recorded. Take this sample to Vega.');
    }
    function selectPlan(mode) {
      if(stage()!==2 || !validPlan(mode))return answer(false,'Bring your completed trial record to the observatory.');
      data.draft.planMode=mode;save();return answer(true,'Observing plan selected.');
    }
    function recordPlan() {
      if(stage()!==2)return answer(false,data.plan?'Your observing night is already in the log.':'Bring Pip’s results to Vega first.');
      if(!data.draft.planMode)return answer(false,'Choose a plan for the night.');
      const recommended=bestPlan(data.observed);
      if(data.draft.planMode!==recommended.mode)return answer(false,'Your test had '+data.observed.clear+' clear nights. Match that count to the club’s planning guide.');
      data.plan={mode:recommended.mode,...data.observed};data.draft.planMode=null;award(2);
      return answer(true,'The observatory is set for your stargazing night.');
    }
    return {view,chooseScenario,selectPrediction,recordPrediction,runTrials,selectObserved,recordResults,selectPlan,recordPlan};
  };
})();
