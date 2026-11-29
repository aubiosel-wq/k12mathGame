// One fixed rail underlies the physical view, number line, and fraction notation.
(() => {
  'use strict';

  const skills = Object.freeze(['3-fractions', '3-equivalence', '4-equivalent']);
  const tasks = [
    {
      title: 'Carry a mark to the ferry',
      story: 'Neri uses one lantern rail as a signal. The ferry is ready when the mark reaches the third of four equal spaces.',
      direction: 'Split the rail into four equal spaces. Add one space at a time or place the mark on the number line. Write the fraction of the rail you marked.',
      rule: 'The denominator counts equal spaces in one whole. Every space is one unit fraction. The numerator counts how many of those spaces you marked.',
      transfers: [
        ['A crate rolls to the fifth step on a supply ramp with six equal steps. What fraction of the whole ramp has it travelled?', 5, 6],
        ['A maker fills the first two of five equal spaces on a bracelet. What fraction of the bracelet is filled?', 2, 5],
        ['A boat passes the fourth of seven evenly spaced buoys. One buoy marks each step, starting after the dock. What fraction of the course has it travelled?', 4, 7],
        ['A tray has three equal sections. One section holds bread. What fraction of the tray holds bread?', 1, 3],
        ['A painter colours seven of eight equal panels on a door. What fraction of the door is coloured?', 7, 8],
        ['A row of five equal flower boxes has plants in three boxes. What fraction of the row has plants?', 3, 5]
      ],
      hint: 'Count the equal steps or spaces in one whole for the bottom number. Count the steps taken or spaces used for the top number.'
    },
    {
      title: 'Match the mark in eighths',
      story: 'Neri has marked three fourths of the lantern rail. A second crew measures in eighths, so they need another name for the same mark.',
      direction: 'Split every fourth into two equal spaces. Keep an eye on the mark as the cut lines move. Write its fraction in eighths.',
      rule: 'A smaller unit takes more pieces to cover the same length. Two fractions are equivalent when their marks land at the same point on the same number line. When the spaces match in size, more spaces reach farther.',
      transfers: [
        ['A ribbon stripe covers 1/3 of the ribbon. The same ribbon is divided into six equal sections. How many sixths does the stripe cover?', 2, 6],
        ['A flag pattern covers 2/5 of the flag. The same flag is divided into ten equal strips. How many tenths does the pattern cover?', 4, 10],
        ['A walkway is painted halfway along its length. The same walkway has eight equal sections. How many eighths are painted?', 4, 8],
        ['A rope is dyed along 2/3 of its length. The same rope is marked in ninths. How many ninths are dyed?', 6, 9],
        ['A bench cushion covers 3/5 of the bench. Its length is measured in tenths of the same bench. How many tenths does it cover?', 6, 10],
        ['A wall design spans 3/4 of the wall. The same wall is divided into twelve equal columns. How many twelfths does it span?', 9, 12]
      ],
      hint: 'Think about how many new equal pieces fit into one of the original pieces. Each marked piece gets that same split.'
    },
    {
      title: 'Compare the crew’s two marks',
      story: 'Lantern crew A needs 3/4 of a rail. Crew B needs 2/3 of an identical rail. The crews want to compare their cuts using a single unit.',
      direction: 'Split both rails into twelfths. Write crew A’s fraction in twelfths and compare the two marked lengths.',
      rule: 'Multiply the numerator and denominator by the same factor. The new unit is smaller, and you use more of it. With both wholes and denominators matching, compare the numerators.',
      transfers: [
        ['Two water tanks hold the same amount when full. Tank A is 2/3 full and Tank B is 7/12 full. Write A’s level in twelfths and compare the levels.', 8, 12, 'greater'],
        ['Two signal ropes have the same length. Rope A is dyed over 3/5 of its length. Rope B is dyed over 7/10. Write A’s share in tenths and compare the dyed lengths.', 6, 10, 'less'],
        ['Two signs are the same size. Sign A has 1/2 of its surface painted. Sign B has 4/8 painted. Write A’s share in eighths and compare the painted areas.', 4, 8, 'equal'],
        ['Two identical rolls of fabric are marked for cutting. Roll A is marked at 1/3 and Roll B at 5/12. Write A’s mark in twelfths and compare its distance from the start.', 4, 12, 'less'],
        ['Two solarium windows are the same size. A covers 2/5 of its window with a shade. B covers 3/10 of its window. Write A’s share in tenths and compare the covered areas.', 4, 10, 'greater'],
        ['Two containers hold the same amount when full. A is 3/4 full and B is 9/12 full. Write A’s level in twelfths and compare the levels.', 9, 12, 'equal']
      ],
      hint: 'Use the same multiplier on both numbers to rename A. Compare the numerators when both fractions use the same denominator.'
    }
  ];
  const choices = [['less', 'A is less'], ['equal', 'A and B are equal'], ['greater', 'A is greater']];
  const partOptions = [[1, 2, 3, 4, 6], [4, 8, 12], [4, 8, 12]];
  const phases = ['practice', 'repair', 'ready', 'transfer', 'complete'];
  const issues = ['reference', 'unequal', 'reversed', 'position', 'repartition', 'comparison', 'notation', 'incomplete'];
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const lengthText = value => Number(value.toFixed(2)).toString();
  const bounded = (value, min, max) => Math.min(max, Math.max(min, value));
  const has = skillId => skills.includes(skillId);
  const isNumber = value => Number.isInteger(value) && value >= 0 && value <= 24;
  const fieldValue = value => (value!=='' && value!=null && isNumber(Number(value))) ? String(Number(value)) : '';
  const isPractice = state => state.phase === 'practice' || state.phase === 'repair';
  const goal = index => index === 0 ? [3, 4] : index === 1 ? [6, 8] : [9, 12, 'greater'];
  const transfer = (index, state) => tasks[index].transfers[state.transferIndex % tasks[index].transfers.length];

  function createState(skillId, saved) {
    const index = skills.indexOf(skillId);
    if (index < 0) return null;
    const raw = saved?.version === 1 ? saved : {};
    const parts = partOptions[index].includes(raw.parts) ? raw.parts : partOptions[index][0];
    return {
      version: 1,
      phase: phases.includes(raw.phase) ? raw.phase : 'practice',
      parts,
      marked: index === 0 && isNumber(raw.marked) ? bounded(raw.marked, 0, parts) : 0,
      spacing: raw.spacing === 'rough' && parts > 1 ? 'rough' : 'equal',
      reference: raw.reference === 'spare' ? 'spare' : 'full',
      numerator: fieldValue(raw.numerator),
      denominator: fieldValue(raw.denominator),
      comparison: choices.some(([value]) => value === raw.comparison) ? raw.comparison : '',
      issue: issues.includes(raw.issue) ? raw.issue : '',
      repairedTop: raw.repairedTop === true,
      repairedBottom: raw.repairedBottom === true,
      transferIndex: Number.isSafeInteger(raw.transferIndex) && raw.transferIndex >= 0 ? raw.transferIndex : 0,
      attempts: isNumber(raw.attempts) ? raw.attempts : 0,
      aided: raw.aided === true,
      completed: raw.completed === true,
      independent: raw.independent === true,
      feedback: typeof raw.feedback === 'string' ? raw.feedback.slice(0, 360) : '',
      error: raw.error === true
    };
  }

  function diagnosePractice(index, state) {
    const [n, d, comparison] = goal(index);
    if (state.reference !== 'full') return 'reference';
    if (state.spacing !== 'equal') return 'unequal';
    if (state.numerator && state.denominator && Number(state.numerator) === d && Number(state.denominator) === n) return 'reversed';
    if (state.issue === 'reversed' && (!state.repairedTop || !state.repairedBottom)) return 'reversed';
    if (state.parts !== d) return 'repartition';
    if (index === 0 && state.marked !== n) return 'position';
    if (!state.numerator || !state.denominator || (comparison && !state.comparison)) return 'incomplete';
    if (Number(state.numerator) !== n || Number(state.denominator) !== d) return 'notation';
    if (comparison && state.comparison !== comparison) return 'comparison';
    return '';
  }

  function feedbackFor(issue, index) {
    const [, d] = goal(index);
    const messages = {
      reference: 'Your reference ends before the lantern rail ends. Select the full lantern rail. The 0 and 1 marks must describe that same whole.',
      unequal: 'Those spaces have different lengths. Space the cuts equally, then check how many equal parts span the whole rail.',
      reversed: 'The two counts are switched. Use the marked spaces on top and all the equal spaces on the bottom.',
      position: 'Start at 0 and move one equal space at a time. Place the mark after the third space.',
      repartition: index === 0 ? 'Make four equal spaces from 0 to 1.' :
        index === 1 ? 'Split each fourth into two equal pieces. Keep the marked endpoint in place.' : 'Make twelfths on both rails so each step has the same length.',
      comparison: 'Look at which mark is farther from 0 on the aligned number lines.',
      notation: 'Count the marked spaces for the numerator and all '+d+' equal spaces for the denominator.',
      incomplete: 'Enter the fraction and make any required comparison, then try again.'
    };
    return messages[issue];
  }

  function transition(skillId, saved, action) {
    const index = skills.indexOf(skillId);
    const state = createState(skillId, saved);
    if (!state) return {state};
    const practice = isPractice(state);
    const working = practice || state.phase === 'transfer';
    let focus = null;
    let evidence;
    let completion;
    if (action.type === 'parts' && practice && partOptions[index].includes(action.value)) {
      if (state.parts !== action.value) state.marked = 0;
      state.parts = action.value;
      if (state.parts === 1) state.spacing = 'equal';
    } else if (action.type === 'mark' && practice && index === 0 && isNumber(action.value)) {
      state.marked = bounded(action.value, 0, state.parts);
    } else if (action.type === 'spacing' && practice && (action.value === 'equal' || action.value === 'rough') && state.parts > 1) {
      state.spacing = action.value;
    } else if (action.type === 'reference' && practice && (action.value === 'full' || action.value === 'spare')) {
      state.reference = action.value;
    } else if (action.type === 'field' && working && ['numerator', 'denominator', 'comparison'].includes(action.field)) {
      if (action.field === 'comparison') {
        state.comparison = choices.some(([value]) => value === action.value) ? action.value : '';
      } else {
        state[action.field] = fieldValue(action.value);
      }
    } else if (practice && state.issue === 'reversed' && (action.type === 'fix-top' || action.type === 'fix-bottom')) {
      const marked = index === 0 ? state.marked : fractionParts(index, state.parts);
      if (action.type === 'fix-top' && Number.isInteger(marked)) {
        state.numerator = String(marked);
        state.repairedTop = true;
      } else if (action.type === 'fix-bottom') {
        state.denominator = String(state.parts);
        state.repairedBottom = true;
      }
      state.feedback = state.repairedTop && state.repairedBottom ? 'The two counts are in place. Check the rail again.' : 'Now place the other count.';
      state.error = false;
    } else if (action.type === 'submit' && practice) {
      const issue = diagnosePractice(index, state);
      state.phase = issue ? 'repair' : 'ready';
      if (issue === 'reversed' && state.issue !== 'reversed') {
        state.repairedTop = false;
        state.repairedBottom = false;
      }
      state.issue = issue;
      state.error = !!issue;
      state.feedback = issue ? feedbackFor(issue, index) :
        index === 0 ? 'Three steps of 1/4 reach 3/4 on the rail and number line.' :
        index === 1 ? '3/4 and 6/8 reach the same mark. Each marked fourth became two marked eighths.' :
          '3/4 = 9/12 and 2/3 = 8/12. The first crew’s mark is farther from 0.';
      focus = 'feedback';
      if (!issue) evidence = {status:'practiced'};
    } else if ((action.type === 'begin-transfer' && state.phase === 'ready') ||
      (action.type === 'another-transfer' && (state.phase === 'complete' || (state.phase === 'transfer' && (state.attempts > 0 || state.aided))))) {
      if (action.type === 'another-transfer') state.transferIndex++;
      state.phase = 'transfer';
      state.attempts = 0;
      state.aided = state.transferIndex >= tasks[index].transfers.length;
      state.numerator = state.denominator = state.comparison = state.feedback = '';
      state.error = false;
      focus = 'prompt';
    } else if (action.type === 'hint' && state.phase === 'transfer') {
      state.aided = true;
      state.feedback = tasks[index].hint;
      state.error = false;
      focus = 'feedback';
    } else if (action.type === 'submit' && state.phase === 'transfer') {
      const [, n, d, comparison] = transfer(index, state);
      const denominator = index === 1 ? d : Number(state.denominator);
      if (!state.numerator || (index !== 1 && !state.denominator) || (comparison && !state.comparison)) {
        state.feedback = 'Enter your answer before checking.';
        state.error = true;
      } else {
        state.attempts = Math.min(24, state.attempts+1);
        const correct = Number(state.numerator) === n && denominator === d && (!comparison || state.comparison === comparison);
        state.error = !correct;
        if (!correct) {
          state.feedback = index !== 1 && Number(state.numerator) === d && denominator === n ?
            'The counts are switched. The bottom number names the equal parts in one whole.' :
            'This answer needs another look. Try again for practice or choose a new problem.';
        } else {
          const independent = !state.aided && state.attempts === 1;
          state.phase = 'complete';
          if (!state.completed) completion = true;
          state.completed = true;
          state.independent ||= independent;
          state.feedback = 'Correct. '+n+'/'+d+(comparison ? ' and '+choices.find(([value])=>value===comparison)[1]+'.' : '.')+
            (independent ? ' You demonstrated this skill independently.' : ' Try a new problem any time to demonstrate the skill on your own.');
          if (independent) evidence = {status:'independently-demonstrated', correct:true, aided:false, attempts:1};
        }
      }
      focus = 'feedback';
    }
    return {state,focus,evidence,completion};
  }

  function fractionParts(index, parts) {
    return index === 0 ? 0 : 3*parts/4;
  }

  function cutsFor(parts, spacing) {
    return Array.from({length:parts-1}, (_, i) => {
      const place = i+1;
      return (place - (spacing === 'rough' && place%2 ? .25 : 0)) / parts;
    });
  }

  function markButton(index, place, parts, marked) {
    const name = index === 0 ? 'Place mark at 0' : 'Place mark after '+index+(index===1?' space':' spaces');
    return '<button class="fr-line-button" style="--place:'+place*100+'%" type="button" data-fr-action="mark" data-value="'+index+
      '" aria-label="'+name+'" aria-pressed="'+(index===marked)+'"><span aria-hidden="true">'+(index===0?'0':index===parts?'1':index)+'</span></button>';
  }

  function renderModel({
    whole=48, parts=4, amount=0, mark, cuts, fractionLabel, interactive=false, reference='full', spacing='equal', unitText=false, name=''
  }={}) {
    const marks = Array.isArray(cuts) ? cuts.filter(value => Number.isFinite(value) && value>0 && value<1).sort((a,b)=>a-b) :
      cutsFor(parts,spacing);
    const stops = [0,...marks,1];
    const ratio = typeof mark === 'number' && Number.isFinite(mark) ? mark : stops[amount] ?? 0;
    const displayed = bounded(ratio,0,1)*100;
    const label = fractionLabel ?? (spacing === 'rough' ? 'Unequal spaces' : amount+'/'+parts);
    const coords = {rail: name ? name+' · whole rail' : 'Whole rail', position: name ? name+' number line' : 'Number line from 0 to 1'};
    return '<figure class="fr-board" data-fr-model data-fr-whole="'+whole+'" data-fr-mark="'+ratio+'" data-fr-marked-cm="'+lengthText(ratio*whole)+
      '" aria-label="'+escape(name || 'Lantern rail model')+'"><figcaption><span>'+(name ? escape(name)+' · ' : '')+
      'The whole rail is '+escape(whole)+' cm.</span><strong class="fr-notation">'+escape(label)+'</strong></figcaption>'+
      '<div class="fr-scale" style="--marked:'+displayed+'%"><div class="fr-rail" role="img" aria-label="'+escape(coords.rail)+', '+whole+
      ' centimetres"><div class="fr-shade"></div>'+
      marks.map(stop=>'<i class="fr-cut" style="--place:'+stop*100+'%" aria-hidden="true"></i>').join('')+
      '<i class="fr-pin" aria-hidden="true"></i></div>'+
      (reference === 'spare' ? '<div class="fr-spare"><span>Spare reference · '+lengthText(whole/2)+' cm</span></div>' : '')+
      '<div class="fr-line" role="'+(interactive?'group':'img')+'" aria-label="'+
      escape(coords.position+(interactive?'':', '+label+' marked'))+'"><div class="fr-axis" aria-hidden="true"></div>'+
      (interactive ? stops.map((p,i)=>markButton(i,p,parts,amount)).join('') :
        stops.map(p=>'<i class="fr-tick" style="--place:'+p*100+'%" aria-hidden="true"></i>').join('')+
        '<span class="fr-zero">0</span><span class="fr-one">1</span>')+
      '<i class="fr-needle" aria-hidden="true"></i></div></div>'+
      '<p class="fr-mark-caption">'+lengthText(ratio*whole)+' cm marked'+(ratio>1?' · beyond the end of this rail':'')+
      (unitText && spacing==='equal' ? ' · Each equal space is 1/'+parts+' of a whole.' : '')+'</p></figure>';
  }

  const control = (action, label, value, pressed) => '<button type="button" class="fr-button" data-fr-action="'+action+'"'+
    (value===undefined?'':' data-value="'+value+'"')+(pressed===undefined?'':' aria-pressed="'+pressed+'"')+'>'+label+'</button>';

  function field(state, key, label, min) {
    return '<label>'+label+'<input data-fr-field="'+key+'" name="'+key+'" value="'+escape(state[key])+'" type="number" min="'+min+
      '" max="24" step="1" inputmode="numeric" required></label>';
  }

  function fractionAnswer(state, d, compare) {
    return '<div class="fr-answer">'+field(state,'numerator','Numerator',0)+
      (d ? '<span class="fr-known-unit">Denominator <strong>'+d+'</strong></span>' : field(state,'denominator','Denominator',1))+
      '</div>'+(compare?'<label class="fr-compare">Compare A and B<select name="comparison" data-fr-field="comparison" required>'+
        '<option value="">Choose a comparison</option>'+choices.map(([id,label])=>
          '<option value="'+id+'"'+(state.comparison===id?' selected':'')+'>'+label+'</option>').join('')+'</select></label>':'');
  }

  const selected = (actual, expected) => actual===expected?' selected':'';

  function railWorkspace(index, state, whole, readOnly=false) {
    const {parts,spacing,reference,marked} = state;
    const numerator = index === 0 ? marked : fractionParts(index,parts);
    const cuts = cutsFor(parts,spacing);
    const diagram = renderModel({whole,parts,amount:numerator,cuts,spacing,reference,
      mark:index===0 ? undefined : .75,unitText:index===0,interactive:index===0 && !readOnly,name:index===2?'Crew A':''});
    const secondParts = parts===12 ? 12 : 3;
    const second = index===2 ? renderModel({whole,parts:secondParts,amount:2*secondParts/3,
      mark:2/3,spacing,reference,name:'Crew B'}) : '';
    const originalMark = index===1 ? '<p class="fr-rule">The original mark was 3/4. Its position and measured length stay fixed.</p>' : '';
    if (readOnly) return diagram+second+originalMark;
    const partitions = index===0 ?
      '<label>Number of spaces<select data-fr-select="parts">'+partOptions[index].map(count=>
        '<option value="'+count+'"'+selected(parts,count)+'>'+count+'</option>').join('')+'</select></label>' :
      '<fieldset class="fr-choice"><legend>Repartition the same whole</legend>'+
        control('parts','Use fourths',4,parts===4)+control('parts','Split each fourth in two',8,parts===8)+
        control('parts','Use twelfths',12,parts===12)+'</fieldset>';
    return '<div class="fr-controls">'+partitions+
      '<label>Reference whole<select data-fr-select="reference"><option value="full"'+selected(reference,'full')+
      '>Full lantern rail ('+whole+' cm)</option><option value="spare"'+selected(reference,'spare')+'>Short spare rail ('+
      lengthText(whole/2)+' cm)</option></select></label><fieldset class="fr-choice"><legend>Space the cuts</legend>'+
      control('spacing','Space the cuts equally','equal',spacing==='equal')+
      control('spacing','Use Neri’s rough cuts','rough',spacing==='rough')+'</fieldset></div>'+diagram+second+
      (index===0?'<div class="fr-step">'+control('step-back','One space back',Math.max(marked-1,0))+
        control('step-forward',spacing==='equal'?'Add one unit fraction':'Move one space',Math.min(marked+1,parts))+'</div>':'')+originalMark;
  }

  function feedback(state) {
    // Focused feedback is also announced by its status role for people using assistive technology.
    return '<div class="fr-feedback'+(state.error?' fr-error':'')+'" data-fr-focus="feedback" role="status" tabindex="-1">'+
      escape(state.feedback)+'</div>';
  }

  function practicePage(index, state, whole) {
    const task = tasks[index];
    return '<h2 data-fr-focus="prompt" tabindex="-1">'+task.title+'</h2><p>'+task.story+'</p><p>'+task.direction+'</p>'+
      railWorkspace(index,state,whole)+'<p class="fr-rule">'+task.rule+'</p>'+
      feedback(state)+(state.issue==='reversed'?'<fieldset class="fr-choice fr-repair"><legend>Match the counts to the fraction</legend>'+
        control('fix-top','Use marked spaces on top',undefined,state.repairedTop)+
        control('fix-bottom','Use all spaces on bottom',undefined,state.repairedBottom)+'</fieldset>':'')+
      '<form data-fr-form>'+fractionAnswer(state,null,index===2)+
        '<button type="submit" class="fr-primary">Check the rail</button></form>';
  }

  function transferPage(index, state) {
    const [question,,d] = transfer(index,state);
    return '<h2 data-fr-focus="prompt" tabindex="-1">Try on your own</h2><p>'+question+'</p>'+
      (state.transferIndex>=tasks[index].transfers.length?'<p>These problems are now available for practice.</p>':'')+
      '<form data-fr-form>'+fractionAnswer(state,index===1?d:null,index===2)+
      '<button type="submit" class="fr-primary">Check my answer</button></form>'+feedback(state)+
      '<div class="fr-step">'+control('hint','Get a hint')+
      (state.aided || state.attempts>0 ? control('another-transfer','Try a new problem') : '')+'</div>';
  }

  function mount(element,{skillId,state:saved,onState,onEvidence,onComplete,whole=48,mode='lesson'}={}) {
    const index = skills.indexOf(skillId);
    if (index < 0) return {destroy(){}};
    if (!Number.isFinite(whole) || whole<=0) whole=48;
    const review = mode==='review';
    let state = createState(skillId,review?null:saved);
    const controller = new AbortController();
    function draw() {
      let content;
      if (state.phase==='ready') {
        content = '<h2 data-fr-focus="prompt" tabindex="-1">Your rail is ready</h2>'+
          railWorkspace(index,state,whole,true)+
          feedback(state)+(!review?'<p>Use what you learned on a different problem without the rail.</p>'+
            control('begin-transfer','Try on your own'):'');
      } else if (state.phase==='transfer') {
        content = transferPage(index,state);
      } else if (state.phase==='complete') {
        content = '<h2 data-fr-focus="prompt" tabindex="-1">Transfer complete</h2>'+feedback(state)+
          control('another-transfer','Try a new problem');
      } else {
        content = practicePage(index,state,whole);
      }
      element.innerHTML = '<section class="fr-workshop">'+content+'</section>';
    }
    function apply(action, source, redraw=true) {
      if (review && action.type==='begin-transfer') return;
      const old = state;
      const result = transition(skillId,state,action);
      state = result.state;
      if (!review && JSON.stringify(old)!==JSON.stringify(state)) onState?.(state);
      if (redraw) {
        draw();
        const target = result.focus ? element.querySelector('[data-fr-focus="'+result.focus+'"]') :
          source?.dataset.frAction ? Array.from(element.querySelectorAll('[data-fr-action]')).find(node=>
            node.dataset.frAction===source.dataset.frAction &&
            (node.dataset.value===source.dataset.value || /^step-/.test(source.dataset.frAction))) :
            source?.dataset.frSelect ? element.querySelector('[data-fr-select="'+source.dataset.frSelect+'"]') : null;
        target?.focus({preventScroll:!result.focus});
      }
      if (result.evidence) {
        const {status,...detail} = result.evidence;
        onEvidence?.(skillId,status,detail);
      }
      if (result.completion && !review) onComplete?.(skillId);
    }
    const options = {signal:controller.signal};
    function input(event) {
      const {frField} = event.target.dataset;
      if (frField) apply({type:'field',field:frField,value:event.target.value},null,false);
    }
    element.addEventListener('input',input,options);
    element.addEventListener('change',event=>{
      input(event);
      const name = event.target.dataset.frSelect;
      if (name) apply({type:name,value:name==='parts'?Number(event.target.value):event.target.value},event.target);
    },options);
    element.addEventListener('click',event=>{
      const button = event.target.closest?.('[data-fr-action]');
      if (!button || !element.contains(button)) return;
      const entry = button.dataset.frAction;
      const type = entry==='step-back' || entry==='step-forward' ? 'mark' : entry;
      const value = ['parts','mark'].includes(type) ? Number(button.dataset.value) : button.dataset.value;
      apply({type,value},button);
    },options);
    element.addEventListener('submit',event=>{
      if (!event.target.matches('[data-fr-form]')) return;
      event.preventDefault();
      apply({type:'submit'},event.submitter);
    },options);
    draw();
    onEvidence?.(skillId,'introduced');
    return {destroy(){controller.abort();}};
  }

  const api = Object.freeze({has,skills,createState,transition,renderModel,mount});
  if (typeof module==='object' && module.exports) module.exports=api;
  if (typeof window==='object') window.FractionRail=api;
})();
