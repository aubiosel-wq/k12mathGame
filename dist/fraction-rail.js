// One fixed rail underlies the physical view, number line, and fraction notation.
(() => {
  'use strict';

  const baseSkills = ['3-fractions', '3-equivalence', '4-equivalent'];
  const commonJS = typeof module==='object' && module.exports;
  const arithmetic = commonJS ? require('./fraction-arithmetic.js') : window.FractionArithmetic;
  const scaling = commonJS ? require('./fraction-scaling.js') : window.FractionScaling;
  const plots = commonJS ? require('./fraction-plots.js') : window.FractionPlots;
  const skills = Object.freeze([...baseSkills, ...(arithmetic?.skills || []), ...(scaling?.skills || []), ...(plots?.skills || [])]);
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
      requiresDenominator: true,
      suppliesDenominator: true,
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
      requiresDenominator: true,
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
  const practiceGoals = [
    {numerator:3, denominator:4},
    {numerator:6, denominator:8, requiresDenominator:true},
    {numerator:9, denominator:12, requiresDenominator:true, comparison:'greater'}
  ];
  const choices = [['less', 'A is less'], ['equal', 'A and B are equal'], ['greater', 'A is greater']];
  const partOptions = [[1, 2, 3, 4, 6], [4, 8, 12], [4, 8, 12]];
  const phases = ['practice', 'repair', 'ready', 'transfer', 'complete'];
  const issues = ['reference', 'unequal', 'reversed', 'position', 'repartition', 'comparison', 'notation', 'incomplete',
    'common-unit', 'renamed', 'step', 'added-denominators', 'zero-denominator', 'wrong-form'];
  const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
  const lengthText = value => Number(value.toFixed(2)).toString();
  const bounded = (value, min, max) => Math.min(max, Math.max(min, value));
  const has = skillId => skills.includes(skillId);
  const isNumber = value => Number.isInteger(value) && value >= 0 && value <= 24;
  function fieldValue(value,max=24) {
    const number=Number(value);
    return value!=='' && value!=null && Number.isInteger(number) && number>=0 && number<=max ? String(number) : '';
  }
  const isPractice = state => state.phase === 'practice' || state.phase === 'repair';
  function transfer(index,state) {
    const {transfers,requiresDenominator,suppliesDenominator}=tasks[index];
    const [question,numerator,denominator,comparison]=transfers[state.transferIndex%transfers.length];
    return {question,numerator,denominator,comparison,requiresDenominator,suppliesDenominator};
  }
  const mathTask = id => arithmetic?.tasks[id];
  const scalingTask = id => scaling?.tasks[id];
  const plotTask = id => plots?.tasks[id];
  const plotAnswerLimit = 96;
  const splitOptions = [1,2,3,4,5,6];
  const isOperation = (value,index) => value.operation === (index===0?'add':'subtract');
  const operationName = index => index===0?'addition':'subtraction';

  function gradeFraction(problem,state) {
    const rawDenominator=problem.wholeAnswer?1:problem.suppliesDenominator?problem.denominator:state.denominator;
    if (rawDenominator==='') return 'incomplete';
    const denominator=Number(rawDenominator);
    if (denominator===0) return 'zero-denominator';
    if (state.numerator==='') return 'incomplete';
    // Field values and expected counts are bounded integers, so these products are exact.
    if (Number(state.numerator)*problem.denominator!==denominator*problem.numerator) return 'notation';
    return problem.requiresDenominator && denominator!==problem.denominator ? 'wrong-form' : '';
  }

  function fractionInputFeedback(issue,denominator) {
    if (issue==='incomplete') return 'Enter your answer before checking.';
    if (issue==='zero-denominator') return 'The denominator must be greater than zero.';
    if (issue==='wrong-form') {
      const units=['','','halves','thirds','quarters','fifths','sixths','sevenths','eighths','ninths','tenths','elevenths','twelfths'];
      const unit=denominator===100?'hundredths':units[denominator];
      const form=unit?'in '+unit+', using '+denominator+' as the denominator':'with a denominator of '+denominator;
      return 'That amount is correct. Rewrite it '+form+'.';
    }
  }

  function commonOptions(example) {
    if (example.denominatorOptions) return example.denominatorOptions;
    const [,left] = example.left, [,right] = example.right, target = example.denominator;
    if (left===right) return [left];
    return [...new Set([left,right,target,left+right,target*2])].filter(value=>value<=24).sort((a,b)=>a-b);
  }

  function unitCounts(example, parts) {
    const [left, right] = [example.left,example.right].map(([n,d]) => n*parts/d);
    return {left,right,end:example.operation==='add'?left+right:left-right};
  }

  function startingMark(example, parts) {
    return example.left[1]===parts && example.right[1]===parts ? example.left[0] : null;
  }

  function scalingLimit(example,parts) {
    if (example.operation==='share') return 1;
    if (example.operation==='groups') return Math.floor(example.wholes*parts);
    const [n,d]=example.amount;
    return Math.min(24,Math.floor(example.wholes*parts*d/n));
  }

  function restorePlot(example,raw) {
    const placed=[];
    for (const value of Array.isArray(raw.plotPlaced)?raw.plotPlaced:[]) {
      if (value!==example.measurements[placed.length] || placed.length===example.measurements.length) break;
      placed.push(value);
    }
    const active=placed.length<example.measurements.length;
    const marked=active && isNumber(raw.marked) && raw.marked<=example.parts ? raw.marked : null;
    return {
      plotPlaced:placed,
      measured:active && raw.measured===true && marked===example.measurements[placed.length],
      marked,
      analysisStep:!active && raw.analysisStep===1 ? 1 : 0
    };
  }

  function createState(skillId, saved) {
    const index = skills.indexOf(skillId);
    if (index < 0) return null;
    const raw = saved?.version === 1 ? saved : {};
    const arithmeticLesson = mathTask(skillId);
    const scalingLesson = scalingTask(skillId);
    const plotLesson = plotTask(skillId);
    const practiceIndex = raw.practiceIndex===1?1:0;
    const example = (arithmeticLesson || scalingLesson)?.examples[practiceIndex];
    const options = arithmeticLesson ? commonOptions(example) : scalingLesson ? splitOptions :
      plotLesson ? [plotLesson.examples[0].parts] : partOptions[index];
    const defaultParts = arithmeticLesson ? example.left[1] : options[0];
    const parts = options.includes(raw.parts) ? raw.parts : defaultParts;
    const limit = arithmeticLesson ? example.wholes*parts : scalingLesson ? scalingLimit(example,parts) : index===0 ? parts : 0;
    const marked = isNumber(raw.marked) ? bounded(raw.marked,0,limit) : arithmeticLesson ? startingMark(example,parts) : 0;
    return {
      version: 1,
      phase: phases.includes(raw.phase) ? raw.phase : 'practice',
      parts,
      marked,
      spacing: raw.spacing === 'rough' && parts > 1 ? 'rough' : 'equal',
      reference: raw.reference === 'spare' ? 'spare' : 'full',
      numerator: fieldValue(raw.numerator,plotLesson?plotAnswerLimit:24),
      denominator: fieldValue(raw.denominator,plotLesson?plotAnswerLimit:24),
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
      error: raw.error === true,
      ...(example ? {practiceIndex} : {}),
      ...(plotLesson ? restorePlot(plotLesson.examples[0],raw) : {}),
      ...(arithmeticLesson ? {
        renamedLeft:fieldValue(raw.renamedLeft), renamedRight:fieldValue(raw.renamedRight),
        transferOperation:raw.transferOperation===1?1:0,
        operationEvidence:[0,1].map(op => [1,2].includes(raw.operationEvidence?.[op]) ? raw.operationEvidence[op] : 0),
        transferRounds:[0,1].map(op =>
          Number.isSafeInteger(raw.transferRounds?.[op]) && raw.transferRounds[op]>=0 ? raw.transferRounds[op] : 0)
      } : {})
    };
  }

  function arithmeticProblem(task,state) {
    const choices = task.transfers.filter(problem=>isOperation(problem,state.transferOperation));
    const round = state.transferRounds[state.transferOperation];
    const operation=state.transferOperation===0?'add':'subtract';
    const fresh=choices[round] || task.reserveTransfer?.(operation,round-choices.length);
    return {problem:fresh || choices[round%choices.length],fresh:!!fresh};
  }

  function arithmeticIssue(example,state) {
    const {parts,marked,numerator,denominator} = state;
    if (parts%example.left[1] || parts%example.right[1]) return 'common-unit';
    if (marked===null) return 'renamed';
    if (marked!==unitCounts(example,parts).end) return 'step';
    const issue=gradeFraction({numerator:marked,denominator:parts,requiresDenominator:true},state);
    if (issue==='notation' && numerator && Number(denominator)===example.left[1]+example.right[1] && Number(denominator)!==parts)
      return 'added-denominators';
    return issue;
  }

  function arithmeticFeedback(issue,example,state) {
    const left = example.left[1], right = example.right[1];
    const words = example.operation==='add'?'right to add':'left to subtract';
    return ({
      'common-unit':'Make cuts that divide both original unit sizes evenly. Choose a number of spaces divisible by '+left+' and '+right+'.',
      renamed:'Build the common units to place the first amount on the rail.',
      step:'Start at the first amount. Move '+words+' one common unit at a time until you have used the full second amount.',
      'added-denominators':'The spaces keep their size as you move. Keep the denominator and combine the counts of those units.',
      incomplete:'Enter the number of marked units and how many of those units make one whole.',
      notation:'The mark counts the units from zero. Keep '+state.parts+' on the bottom because '+state.parts+' of those units fill one whole.'
    })[issue] || fractionInputFeedback(issue,state.parts);
  }

  function resetTransfer(state,fresh) {
    state.phase='transfer';
    state.attempts=0;
    state.aided=!fresh;
    state.numerator=state.denominator=state.comparison=state.feedback='';
    state.error=false;
  }

  function startArithmeticTransfer(task,state,index,advance) {
    if (advance) state.transferRounds[index]++;
    state.transferOperation=index;
    resetTransfer(state,arithmeticProblem(task,state).fresh);
  }

  function checkArithmeticTransfer(task,state) {
    const {problem} = arithmeticProblem(task,state);
    const issue=gradeFraction(problem,state);
    state.error=!!issue;
    if (issue==='incomplete' || issue==='zero-denominator') {
      state.feedback=fractionInputFeedback(issue,problem.denominator);
      return {};
    }
    state.attempts=Math.min(24,state.attempts+1);
    if (issue) {
      state.feedback=fractionInputFeedback(issue,problem.denominator) ||
        'Check whether the amount should grow or shrink. Work again in a single size of part, or choose a fresh problem.';
      return {};
    }
    const op=state.transferOperation;
    const independent=!state.aided && state.attempts===1;
    state.operationEvidence[op]=Math.max(state.operationEvidence[op],independent?2:1);
    state.phase='complete';
    const completion=!state.completed && state.operationEvidence.every(value=>value>0);
    const demonstrated=state.operationEvidence.every(value=>value===2);
    const evidence=!state.independent && demonstrated ?
      {status:'independently-demonstrated',correct:true,aided:false,attempts:1} : undefined;
    state.completed ||= completion;
    state.independent ||= demonstrated;
    state.feedback='Correct. The result is '+problem.numerator+'/'+problem.denominator+
      (independent?'. You solved this '+operationName(op)+' problem on your own.':'. You can try a fresh problem to show this operation on your own.');
    if (evidence) state.feedback+=' You demonstrated addition and subtraction independently.';
    return {evidence,completion};
  }

  function nextArithmeticTransfer(state) {
    const current = state.transferOperation;
    const other = 1 - current;
    return state.operationEvidence[other] <= state.operationEvidence[current] ? other : current;
  }

  function transitionArithmetic(skillId,task,state,action) {
    const example=task.examples[state.practiceIndex];
    const practice=isPractice(state);
    let focus=null, evidence, completion;
    if (practice && action.type==='parts' && commonOptions(example).includes(action.value) && state.parts!==action.value) {
      state.parts=action.value;
      state.renamedLeft=state.renamedRight='';
      state.marked=startingMark(example,state.parts);
    } else if ((practice || state.phase==='transfer') && action.type==='field' &&
      ['numerator','denominator','renamedLeft','renamedRight'].includes(action.field)) {
      state[action.field]=fieldValue(action.value);
      if (practice && (action.field==='renamedLeft' || action.field==='renamedRight')) state.marked=null;
    } else if (practice && action.type==='mark-start') {
      const {left,right}=unitCounts(example,state.parts);
      const shared=state.parts%example.left[1]===0 && state.parts%example.right[1]===0;
      const renamed=state.renamedLeft!=='' && state.renamedRight!=='' &&
        Number(state.renamedLeft)===left && Number(state.renamedRight)===right;
      state.issue=!shared?'common-unit':!renamed?'renamed':'';
      state.marked=state.issue?null:left;
      state.feedback=!shared?arithmeticFeedback('common-unit',example,state):!renamed?
        'Keep each original mark fixed. For each operand, count the new equal spaces between 0 and its mark.' :
        'The first amount is marked. Move one common unit at a time.';
      state.error=!!state.issue;
      focus='feedback';
    } else if (practice && action.type==='move-unit' && state.marked!==null && [-1,1].includes(action.value)) {
      state.marked=bounded(state.marked+action.value,0,example.wholes*state.parts);
      state.feedback='';
      state.error=false;
    } else if (practice && action.type==='reset-mark') {
      if (state.marked!==null) state.marked=unitCounts(example,state.parts).left;
    } else if (practice && action.type==='submit') {
      state.issue=arithmeticIssue(example,state);
      state.phase=state.issue?'repair':'ready';
      state.feedback=state.issue?arithmeticFeedback(state.issue,example,state):
        'The result is '+state.marked+'/'+state.parts+'. The size of each unit stayed the same.';
      state.error=!!state.issue;
      focus='feedback';
      if (!state.issue && state.practiceIndex===1) evidence={status:'practiced'};
    } else if (state.phase==='ready' && state.practiceIndex===0 && action.type==='continue-practice') {
      const next=createState(skillId,{version:1,practiceIndex:1});
      return {state:next,focus:'prompt'};
    } else if (state.phase==='ready' && state.practiceIndex===1 && action.type==='begin-transfer') {
      startArithmeticTransfer(task,state,0,false);
      focus='prompt';
    } else if (state.phase==='transfer' && action.type==='hint') {
      state.aided=true;
      state.feedback=task.hint;
      state.error=false;
      focus='feedback';
    } else if (state.phase==='transfer' && action.type==='submit') {
      ({evidence,completion}=checkArithmeticTransfer(task,state));
      focus='feedback';
    } else if (action.type==='another-transfer' && (state.phase==='complete' ||
      (state.phase==='transfer' && (state.aided || state.attempts>0)))) {
      const next=state.phase==='complete'?nextArithmeticTransfer(state):state.transferOperation;
      startArithmeticTransfer(task,state,next,state.operationEvidence[next]>0 || next===state.transferOperation);
      focus='prompt';
    }
    return {state,focus,evidence,completion};
  }

  function scalingGoal(example) {
    const [n,d]=example.amount;
    if (example.factor) {
      const [factorTop,factorBottom]=example.factor;
      return {parts:factorBottom,marked:factorTop,numerator:n*factorTop,denominator:d*factorBottom};
    }
    const [divisorTop,divisorBottom]=example.divisor;
    const numerator=n*divisorBottom, denominator=d*divisorTop;
    const groups=example.operation==='groups';
    return {
      parts:groups?divisorBottom:divisorTop,
      marked:groups?numerator/denominator:1,
      numerator,denominator,wholeAnswer:groups
    };
  }

  function scalingPracticeCheck(example,state) {
    const goal=scalingGoal(example);
    if (state.parts!==goal.parts) {
      if (example.factor) return 'Split the starting length into '+goal.parts+' equal parts. The denominator of the scale factor names how many parts to make.';
      return example.operation==='share' ?
        'Make '+goal.parts+' equal shares. Each person gets part of the starting length.' :
        'Make '+goal.parts+' equal cuts per whole rail. Each piece must have the length named by the divisor.';
    }
    if (state.marked!==goal.marked) {
      if (example.factor) return 'Include '+goal.marked+' parts of the starting length. Follow the mark along the same number line.';
      return example.operation==='share' ? 'Mark one equal share to see what a single person gets.' :
        'Keep packing one equal piece until the entire starting length is used.';
    }
    const issue=gradeFraction(goal,state);
    if (issue) {
      return fractionInputFeedback(issue,goal.denominator) || (goal.wholeAnswer ?
        'Count how many equal pieces have been packed. This answer is a count of pieces.' :
        'Read the marked length as a fraction of the full lantern rail. The result uses the same whole as the starting mark.');
    }
    return '';
  }

  function freshProblem(task,state) {
    const index=state.transferIndex;
    const fresh=task.transfers[index] || task.reserveTransfer?.(index-task.transfers.length);
    return {problem:fresh || task.transfers[index%task.transfers.length],fresh:!!fresh};
  }

  function transitionFreshTransfer(task,state,action,wrongMessage) {
    let focus=null, evidence, completion;
    if ((state.phase==='ready' && action.type==='begin-transfer') ||
      (action.type==='another-transfer' && (state.phase==='complete' ||
        (state.phase==='transfer' && (state.aided || state.attempts>0))))) {
      if (action.type==='another-transfer') state.transferIndex++;
      resetTransfer(state,freshProblem(task,state).fresh);
      focus='prompt';
    } else if (state.phase==='transfer' && action.type==='hint') {
      state.aided=true;
      state.feedback=task.hint;
      state.error=false;
      focus='feedback';
    } else if (state.phase==='transfer' && action.type==='submit') {
      const {problem}=freshProblem(task,state);
      const issue=gradeFraction(problem,state);
      focus='feedback';
      state.error=!!issue;
      if (issue==='incomplete' || issue==='zero-denominator') {
        state.feedback=fractionInputFeedback(issue,problem.denominator);
        return {state,focus};
      }
      state.attempts=Math.min(24,state.attempts+1);
      if (issue) {
        state.feedback=fractionInputFeedback(issue,problem.denominator) ||
          wrongMessage+' Try again for practice or choose a fresh problem.';
      } else {
        const independent=!state.aided && state.attempts===1;
        state.phase='complete';
        completion=!state.completed;
        state.completed=true;
        const result = problem.wholeAnswer ? problem.numerator : problem.numerator+'/'+problem.denominator;
        state.feedback='Correct. The result is '+result+'. ' + (independent ? 'You solved this problem on your own.' :
          'Try a fresh problem to show what you can do on your own.');
        if (independent && !state.independent)
          evidence={status:'independently-demonstrated',correct:true,aided:false,attempts:1};
        state.independent ||= independent;
      }
    }
    return {state,focus,evidence,completion};
  }

  function transitionScaling(skillId,task,state,action) {
    const example=task.examples[state.practiceIndex];
    const practice=isPractice(state);
    let focus=null, evidence;
    if (practice && action.type==='parts' && splitOptions.includes(action.value) && state.parts!==action.value) {
      state.parts=action.value;
      state.marked=0;
      state.feedback='';
      state.error=false;
    } else if (practice && action.type==='move-unit' && [-1,1].includes(action.value)) {
      state.marked=bounded(state.marked+action.value,0,scalingLimit(example,state.parts));
      state.feedback='';
      state.error=false;
    } else if ((practice || state.phase==='transfer') && action.type==='field' &&
      ['numerator','denominator'].includes(action.field)) {
      state[action.field]=fieldValue(action.value);
    } else if (practice && action.type==='submit') {
      const message=scalingPracticeCheck(example,state);
      state.phase=message?'repair':'ready';
      state.feedback=message || (example.operation==='groups' ?
        'You packed the whole starting length into '+state.numerator+' equal pieces.' :
        'The mark shows '+state.numerator+'/'+state.denominator+' of the same whole rail.');
      state.error=!!message;
      focus='feedback';
      if (!message && state.practiceIndex===1) evidence={status:'practiced'};
    } else if (state.phase==='ready' && state.practiceIndex===0 && action.type==='continue-practice') {
      return {state:createState(skillId,{version:1,practiceIndex:1}),focus:'prompt'};
    } else if (!practice && (state.phase!=='ready' || state.practiceIndex===1)) {
      return transitionFreshTransfer(task,state,action,'Check the amount and how it was scaled or shared.');
    }
    return {state,focus,evidence};
  }

  function checkPlotAnalysis(example,state) {
    const share=state.analysisStep===1;
    const total=state.plotPlaced.reduce((sum,tick)=>sum+tick,0);
    const result={
      numerator:total,
      denominator:example.parts*(share?state.plotPlaced.length:1)
    };
    const issue=gradeFraction(result,state);
    state.error=!!issue;
    if (issue) {
      state.feedback=fractionInputFeedback(issue,result.denominator) || (share ?
        'Divide the combined length by the number of pieces plotted.' :
        'Count every X. Each X adds one piece of the fraction written below it.');
      return {state,focus:'feedback'};
    }
    if (!share) {
      state.analysisStep=1;
      state.feedback='The total is '+state.numerator+'/'+state.denominator+' of one rail. Now share it equally across the same number of pieces.';
      state.numerator=state.denominator='';
      return {state,focus:'prompt'};
    }
    state.phase='ready';
    state.feedback='Your equal shares together have the same total length as the original pieces.';
    return {state,focus:'feedback',evidence:{status:'practiced'}};
  }

  function transitionPlot(task,state,action) {
    const example=task.examples[0];
    const tick=example.measurements[state.plotPlaced.length];
    const practice=isPractice(state);
    const measuring=practice && tick!==undefined;
    const answering=state.phase==='transfer' || (practice && !measuring);
    let focus=null;
    if (answering && action.type==='field' &&
      ['numerator','denominator'].includes(action.field)) {
      state[action.field]=fieldValue(action.value,plotAnswerLimit);
    } else if (measuring && action.type==='measure' &&
      (action.value===null || (isNumber(action.value) && action.value<=example.parts)) && state.marked!==action.value) {
      state.marked=action.value;
      state.measured=false;
      state.feedback='';
      state.error=false;
    } else if (measuring && action.type==='check-measurement') {
      state.measured=state.marked===tick;
      state.error=!state.measured;
      state.feedback=state.measured?'The piece reaches '+tick+'/'+example.parts+'. Choose that tick to place one X.':
        'Start at 0 and count equal spaces to the end of the piece. The whole rail still ends at 1.';
      focus='feedback';
    } else if (measuring && state.measured && action.type==='plot-point') {
      state.error=action.value!==tick;
      if (state.error) {
        state.feedback='Find '+tick+'/'+example.parts+' along the line below the Xs. Place the piece over that tick.';
        focus='feedback';
      } else {
        state.plotPlaced.push(tick);
        state.marked=null;
        state.measured=false;
        state.feedback='One X added at '+tick+'/'+example.parts+'.';
        focus='prompt';
      }
    } else if (practice && !measuring && action.type==='submit') {
      return checkPlotAnalysis(example,state);
    } else if (!practice) {
      return transitionFreshTransfer(task,state,action,'Read the length at each X and check how many pieces the plot shows.');
    }
    return {state,focus};
  }

  function diagnosePractice(index, state) {
    const problem = practiceGoals[index];
    const {numerator:n, denominator:d, comparison} = problem;
    if (state.reference !== 'full') return 'reference';
    if (state.spacing !== 'equal') return 'unequal';
    if (state.numerator && state.denominator && Number(state.numerator) === d && Number(state.denominator) === n) return 'reversed';
    if (state.issue === 'reversed' && (!state.repairedTop || !state.repairedBottom)) return 'reversed';
    if (state.parts !== d) return 'repartition';
    if (index === 0 && state.marked !== n) return 'position';
    const issue = gradeFraction(problem,state);
    if (issue) return issue;
    if (comparison && !state.comparison) return 'incomplete';
    if (comparison && state.comparison !== comparison) return 'comparison';
    return '';
  }

  function feedbackFor(issue, index) {
    const {denominator:d} = practiceGoals[index];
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
    return messages[issue] || fractionInputFeedback(issue,d);
  }

  function transition(skillId, saved, action) {
    const index = skills.indexOf(skillId);
    const state = createState(skillId, saved);
    if (!state) return {state};
    const arithmeticTask = mathTask(skillId);
    if (arithmeticTask) return transitionArithmetic(skillId,arithmeticTask,state,action);
    const scalingLesson = scalingTask(skillId);
    if (scalingLesson) return transitionScaling(skillId,scalingLesson,state,action);
    const plotLesson = plotTask(skillId);
    if (plotLesson) return transitionPlot(plotLesson,state,action);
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
      const problem = transfer(index, state);
      const {numerator:n, denominator:d, comparison, suppliesDenominator} = problem;
      const issue = gradeFraction(problem,state);
      const missingComparison = comparison && !state.comparison;
      if (issue === 'incomplete' || issue === 'zero-denominator' || missingComparison) {
        state.feedback = fractionInputFeedback(issue === 'zero-denominator' ? issue : 'incomplete',d);
        state.error = true;
      } else {
        state.attempts = Math.min(24, state.attempts+1);
        state.error = !!issue || (!!comparison && state.comparison !== comparison);
        if (state.error) {
          const reversed = issue === 'notation' && !suppliesDenominator &&
            Number(state.numerator) === d && Number(state.denominator) === n;
          state.feedback = fractionInputFeedback(issue,d) || (reversed ?
            'The counts are switched. The bottom number names the equal parts in one whole.' :
            issue ? 'Check that your fraction names the same part of the whole. Try again or choose a new problem.' :
              'Your fraction is correct. Check which amount is greater, or whether they are equal.');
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
    whole=48, parts=4, amount=0, mark, cuts, fractionLabel, interactive=false, reference='full', spacing='equal', unitText=false, name='', lineStart=0
  }={}) {
    const marks = Array.isArray(cuts) ? cuts.filter(value => Number.isFinite(value) && value>0 && value<1).sort((a,b)=>a-b) :
      cutsFor(parts,spacing);
    const stops = [0,...marks,1];
    const ratio = typeof mark === 'number' && Number.isFinite(mark) ? mark : stops[amount] ?? 0;
    const displayed = bounded(ratio,0,1)*100;
    const label = fractionLabel ?? (spacing === 'rough' ? 'Unequal spaces' : amount+'/'+parts);
    const coords = {rail: name ? name+' · whole rail' : 'Whole rail',
      position: (name ? name+' · number line' : 'Number line')+' from '+lineStart+' to '+(lineStart+1)};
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
        '<span class="fr-zero">'+lineStart+'</span><span class="fr-one">'+(lineStart+1)+'</span>')+
      '<i class="fr-needle" aria-hidden="true"></i></div></div>'+
      '<p class="fr-mark-caption">'+lengthText(ratio*whole)+' cm marked'+(ratio>1?' · beyond the end of this rail':'')+
      (unitText && spacing==='equal' ? ' · Each equal space is 1/'+parts+' of a whole.' : '')+'</p></figure>';
  }

  const control = (action, label, value, pressed) => '<button type="button" class="fr-button" data-fr-action="'+action+'"'+
    (value===undefined?'':' data-value="'+value+'"')+(pressed===undefined?'':' aria-pressed="'+pressed+'"')+'>'+label+'</button>';

  function field(state, key, label, min, max=24) {
    return '<label>'+label+'<input data-fr-field="'+key+'" name="'+key+'" value="'+escape(state[key])+'" type="number" min="'+min+
      '" max="'+max+'" step="1" inputmode="numeric" required></label>';
  }

  function fractionAnswer(state, d, compare, max) {
    return '<div class="fr-answer">'+field(state,'numerator','Numerator',0,max)+
      (d ? '<span class="fr-known-unit">Denominator <strong>'+d+'</strong></span>' : field(state,'denominator','Denominator',1,max))+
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
    const {question,denominator,comparison,suppliesDenominator} = transfer(index,state);
    return '<h2 data-fr-focus="prompt" tabindex="-1">Try on your own</h2><p>'+question+'</p>'+
      (state.transferIndex>=tasks[index].transfers.length?'<p>These problems are now available for practice.</p>':'')+
      '<form data-fr-form>'+fractionAnswer(state,suppliesDenominator?denominator:null,!!comparison)+
      '<button type="submit" class="fr-primary">Check my answer</button></form>'+feedback(state)+
      '<div class="fr-step">'+control('hint','Get a hint')+
      (state.aided || state.attempts>0 ? control('another-transfer','Try a new problem') : '')+'</div>';
  }

  function arithmeticWorkspace(example,state,whole) {
    return arithmetic.renderPractice(example,{...state,whole},renderModel);
  }

  function arithmeticPracticePage(task,state,whole) {
    const example=task.examples[state.practiceIndex];
    const unlike=example.left[1]!==example.right[1];
    const denominators=commonOptions(example);
    const unit=state.parts===1?'whole':'1/'+state.parts;
    const repartition=unlike?'<label class="fr-common">Common denominator<select data-fr-select="parts">'+denominators.map(count=>
      '<option value="'+count+'"'+selected(state.parts,count)+'>'+count+'</option>').join('')+'</select></label>':'';
    const rename=unlike?'<form data-fr-form="rename" class="fr-rename"><div class="fr-answer">'+
      field(state,'renamedLeft','First renamed numerator',0)+field(state,'renamedRight','Second renamed numerator',0)+
      '</div><button type="submit" class="fr-button">Build the common units</button></form>':'';
    const move=state.marked===null?'':'<fieldset class="fr-choice"><legend>Move by '+unit+' of a whole</legend>'+
      control('move-unit','Move one unit left',-1)+control('move-unit','Move one unit right',1)+
      control('reset-mark','Return to the first mark')+'</fieldset>';
    return '<h2 data-fr-focus="prompt" tabindex="-1">'+escape(example.title)+'</h2><p>'+escape(example.story)+'</p><p>'+
      escape(example.direction)+'</p>'+repartition+arithmeticWorkspace(example,state,whole)+rename+feedback(state)+move+
      '<p class="fr-rule">'+escape(task.rule)+'</p>'+
      '<form data-fr-form="answer"><p>Write the result with '+state.parts+' as the denominator, using the rail’s current unit.</p>'+
      fractionAnswer(state,null,false)+'<button type="submit" class="fr-primary">Check the rail</button></form>';
  }

  function arithmeticPage(task,state,whole,review) {
    if (isPractice(state)) return arithmeticPracticePage(task,state,whole);
    if (state.phase==='ready') {
      const example=task.examples[state.practiceIndex];
      const proceed=state.practiceIndex===0?control('continue-practice','Practice subtraction'):
        review?'':control('begin-transfer','Try on your own');
      return '<h2 data-fr-focus="prompt" tabindex="-1">Your rail is ready</h2>'+
        arithmeticWorkspace(example,state,whole)+feedback(state)+proceed;
    }
    if (state.phase==='complete') {
      const next=nextArithmeticTransfer(state);
      const label=state.operationEvidence[next]===0 ?
        'Try '+operationName(next)+' transfer' : 'Try a new '+operationName(next)+' problem';
      const current=operationName(state.transferOperation);
      const title=state.completed?'Transfer complete':current[0].toUpperCase()+current.slice(1)+' transfer checked';
      return '<h2 data-fr-focus="prompt" tabindex="-1">'+title+'</h2>'+feedback(state)+control('another-transfer',label);
    }
    const {problem,fresh}=arithmeticProblem(task,state);
    return '<h2 data-fr-focus="prompt" tabindex="-1">Try on your own</h2><p>'+escape(problem.question)+'</p>'+
      (!fresh?'<p>These problems are now available for practice.</p>':'')+
      '<form data-fr-form="answer">'+fractionAnswer(state,null,false)+
      '<button type="submit" class="fr-primary">Check my answer</button></form>'+feedback(state)+
      '<div class="fr-step">'+control('hint','Get a hint')+
      (state.aided || state.attempts>0?control('another-transfer','Try a new problem'):'')+'</div>';
  }

  function resultFields(state,wholeAnswer,max) {
    return wholeAnswer ? '<div class="fr-answer">'+field(state,'numerator','Number of pieces',0,max)+'</div>' :
      fractionAnswer(state,null,false,max);
  }

  function freshTransferPage(task,state,renderTransfer,max) {
    if (state.phase==='complete') {
      return '<h2 data-fr-focus="prompt" tabindex="-1">Transfer complete</h2>'+feedback(state)+
        control('another-transfer','Try a new problem');
    }
    const {problem,fresh}=freshProblem(task,state);
    return '<h2 data-fr-focus="prompt" tabindex="-1">Try on your own</h2><p>'+escape(problem.question)+'</p>'+
      (renderTransfer?renderTransfer(problem):'')+
      (!fresh?'<p>These problems are now available for practice.</p>':'')+
      '<form data-fr-form="answer">'+resultFields(state,problem.wholeAnswer,max)+
      '<button type="submit" class="fr-primary">Check my answer</button></form>'+feedback(state)+
      '<div class="fr-step">'+control('hint','Get a hint')+
      (state.aided || state.attempts>0?control('another-transfer','Try a new problem'):'')+'</div>';
  }

  function scalingPracticePage(example,task,state,diagram) {
    const groups=example.operation==='groups', shares=example.operation==='share';
    const splitLabel=groups?'Pieces per whole':shares?'Number of shares':'Parts in the starting length';
    const markLabel=groups?'Pack one piece':shares?'Mark one share':'Include one part';
    const removeLabel=groups?'Unpack one piece':shares?'Clear share mark':'Remove one part';
    return '<h2 data-fr-focus="prompt" tabindex="-1">'+escape(example.title)+'</h2><p>'+escape(example.story)+
      '</p><p>'+escape(example.direction)+'</p><label class="fr-common">'+splitLabel+'<select data-fr-select="parts">'+
      splitOptions.map(parts=>'<option value="'+parts+'"'+selected(state.parts,parts)+'>'+parts+'</option>').join('')+
      '</select></label>'+diagram+
      '<div class="fr-step">'+control('move-unit',markLabel,1)+control('move-unit',removeLabel,-1)+'</div>'+
      '<p class="fr-rule">'+escape(task.rule)+'</p>'+feedback(state)+
      '<form data-fr-form="answer">'+resultFields(state,groups)+'<button type="submit" class="fr-primary">Check the rail</button></form>';
  }

  function scalingPage(task,state,whole,review) {
    if (state.phase==='complete' || state.phase==='transfer') {
      return freshTransferPage(task,state);
    }
    const example=task.examples[state.practiceIndex];
    const diagram=scaling.renderPractice(example,{whole,parts:state.parts,marked:state.marked},renderModel);
    if (state.phase==='ready') {
      const proceed=state.practiceIndex===0?control('continue-practice',escape(task.nextPractice)):
        review?'':control('begin-transfer','Try on your own');
      return '<h2 data-fr-focus="prompt" tabindex="-1">Your rail is ready</h2>'+diagram+feedback(state)+proceed;
    }
    return scalingPracticePage(example,task,state,diagram);
  }

  function plotPage(task,state,whole,review) {
    if (state.phase==='complete' || state.phase==='transfer') {
      return freshTransferPage(task,state,plots.renderTransfer,plotAnswerLimit);
    }
    const example=task.examples[0];
    const piece=state.plotPlaced.length+1;
    const active=piece<=example.measurements.length;
    let measureControls='';
    if (active) {
      const options=Array.from({length:example.parts+1},(_,tick)=>
        '<option value="'+tick+'"'+selected(state.marked,tick)+'>'+tick+'/'+example.parts+'</option>').join('');
      measureControls='<div class="fr-step"><label>Measurement in eighths'+
        '<select data-fr-select="measure"><option value="">Choose a mark</option>'+options+'</select></label>'+
        control('check-measurement','Check the measurement')+'</div>'+feedback(state);
    }
    const diagram=plots.renderPractice(example,{
      whole,placed:state.plotPlaced,activeMark:state.marked,measured:state.measured,measureControls
    },renderModel);
    if (state.phase==='ready') {
      return '<h2 data-fr-focus="prompt" tabindex="-1">Your plot is ready</h2>'+diagram+feedback(state)+
        (!review?control('begin-transfer','Try on your own'):'');
    }
    if (active) {
      return '<h2 data-fr-focus="prompt" tabindex="-1">'+escape(example.title)+'</h2><p>'+escape(example.story)+'</p>'+
        '<p>'+escape(example.direction)+'</p><p><strong>Piece '+piece+' of '+example.measurements.length+
        '</strong></p>'+diagram;
    }
    const share=state.analysisStep===1;
    const question=share?'If you share that total equally among the same number of pieces, how long is each share?':
      'What is the total length of all the pieces, as a fraction of one lantern rail?';
    return '<h2 data-fr-focus="prompt" tabindex="-1">Read your plot</h2><p>'+question+'</p>'+diagram+
      '<p class="fr-rule">'+escape(task.rule)+'</p>'+feedback(state)+
      '<form data-fr-form="answer">'+resultFields(state,false,plotAnswerLimit)+
      '<button type="submit" class="fr-primary">'+(share?'Check the equal share':'Check the total')+'</button></form>';
  }

  function mount(element,{skillId,state:saved,onState,onEvidence,onComplete,whole=48,mode='lesson'}={}) {
    const index = skills.indexOf(skillId);
    if (index < 0) return {destroy(){}};
    if (!Number.isFinite(whole) || whole<=0) whole=48;
    const review = mode==='review';
    const task = mathTask(skillId);
    const scaleLesson = scalingTask(skillId);
    const plotLesson = plotTask(skillId);
    let state = createState(skillId,review?null:saved);
    let redrawId = 0;
    const controller = new AbortController();
    function draw() {
      let content;
      if (task) {
        content=arithmeticPage(task,state,whole,review);
      } else if (scaleLesson) {
        content=scalingPage(scaleLesson,state,whole,review);
      } else if (plotLesson) {
        content=plotPage(plotLesson,state,whole,review);
      } else if (state.phase==='ready') {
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
    async function apply(action, source, redraw=true) {
      if (review && action.type==='begin-transfer') return;
      const drawing = redraw ? ++redrawId : redrawId;
      const old = state;
      const result = transition(skillId,state,action);
      state = result.state;
      if (!review && JSON.stringify(old)!==JSON.stringify(state)) {
        const saving = onState?.(state);
        if (saving?.then) await saving;
      }
      if (redraw && drawing===redrawId && !controller.signal.aborted) {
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
      if (name) {
        const raw=event.target.value;
        const value=name==='measure'?(raw===''?null:Number(raw)):name==='parts'?Number(raw):raw;
        apply({type:name,value},event.target);
      }
    },options);
    element.addEventListener('click',event=>{
      const button = event.target.closest?.('[data-fr-action]');
      if (!button || !element.contains(button)) return;
      const entry = button.dataset.frAction;
      const type = entry==='step-back' || entry==='step-forward' ? 'mark' : entry;
      const value = ['parts','mark','move-unit','plot-point'].includes(type) ? Number(button.dataset.value) : button.dataset.value;
      apply({type,value},button);
    },options);
    element.addEventListener('submit',event=>{
      if (!event.target.matches('[data-fr-form]')) return;
      event.preventDefault();
      apply({type:event.target.dataset.frForm==='rename'?'mark-start':'submit'},event.submitter);
    },options);
    draw();
    onEvidence?.(skillId,'introduced');
    return {destroy(){controller.abort();}};
  }

  const api = Object.freeze({has,skills,createState,transition,renderModel,mount,fieldValue,gradeFraction,fractionInputFeedback});
  if (typeof module==='object' && module.exports) module.exports=api;
  if (typeof window==='object') window.FractionRail=api;
})();
