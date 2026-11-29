// Arithmetic changes how many equal pieces are marked. The reference rail stays fixed.
(() => {
  'use strict';

  const skills = Object.freeze(['4-fraction-sum', '5-fraction-add']);
  const tasks = {
    '4-fraction-sum': {
      title: 'Join and trim rail lengths',
      rule: 'The denominator names the unit. Add or subtract the counts of those units and keep the denominator. One whole can be traded for a full set of units.',
      examples: [
        {
          title: 'Join two rail offcuts',
          story: 'Neri needs a long trim strip for the dockside lantern. One offcut is 3/4 of a standard lantern rail. The other is 2/4 of the same standard length.',
          direction: 'Start at 3/4 and join 2/4 end to end. Keep stepping by fourths when you pass one whole rail.',
          left: [3, 4], right: [2, 4], denominator: 4, operation: 'add', wholes: 2
        },
        {
          title: 'Trim a replacement rail',
          story: 'The replacement strip is one whole rail and 1/6 of a second rail. Neri needs to cut off 5/6 of a standard rail.',
          direction: 'Start at 1 1/6 and step back by sixths. One whole rail holds six sixths, so you can keep subtracting when you pass the join.',
          left: [7, 6], right: [5, 6], denominator: 6, operation: 'subtract', wholes: 2
        }
      ],
      transfers: [
        {question: 'A kite maker joins 5/8 of a metre of ribbon to 6/8 of a metre. How long is the ribbon in eighths of a metre?', numerator: 11, denominator: 8, operation: 'add'},
        {question: 'A gardener has 1 3/8 litres of water and pours out 5/8 of a litre. How much is left in eighths of a litre?', numerator: 6, denominator: 8, operation: 'subtract'},
        {question: 'The morning shift paints 3/5 of a metre of railing. The afternoon shift paints another 4/5 of a metre. How much is painted in fifths of a metre?', numerator: 7, denominator: 5, operation: 'add'},
        {question: 'A spool holds 2 1/4 metres of thread. A tailor cuts off 3/4 of a metre. How much remains in quarters of a metre?', numerator: 6, denominator: 4, operation: 'subtract'},
        {question: 'A band plays for 7/10 of an hour, takes a break, and plays for another 6/10 of an hour. How long does it play in tenths of an hour?', numerator: 13, denominator: 10, operation: 'add'},
        {question: 'A baker mixes 1 2/5 cups of batter and pours 4/5 of a cup onto the griddle. How much batter is left in fifths of a cup?', numerator: 3, denominator: 5, operation: 'subtract'},
        {question: 'A hiker walks 5/6 of a kilometre to a stream and another 4/6 of a kilometre to a lookout. How far did she walk in sixths of a kilometre?', numerator: 9, denominator: 6, operation: 'add'},
        {question: 'A jar holds 1 3/10 litres of juice. The crew drinks 6/10 of a litre. How much is left in tenths of a litre?', numerator: 7, denominator: 10, operation: 'subtract'}
      ].map(problem => ({ ...problem, requiresDenominator: true })),
      reserveTransfer: makeLikeTransfer,
      hint: 'Keep the size of each piece. Add or subtract how many pieces you have. When there is a whole, trade it for the number of pieces shown by the denominator.'
    },
    '5-fraction-add': {
      title: 'Find a common rail unit',
      rule: 'Find a denominator both fractions can use. Rename each operand with equivalent fractions, then add or subtract the numerators. Use the original lengths to check that the result makes sense.',
      examples: [
        {
          title: 'Join a half rail and a third rail',
          story: 'The dock crew has two trim pieces from rails of the same size. One is half a rail long and the other is a third of a rail long.',
          direction: 'Choose equal cuts that line up with both marks. Rename the two lengths with that shared denominator, then step forward by the length of the second piece.',
          left: [1, 2], right: [1, 3], denominator: 6, operation: 'add', wholes: 1
        },
        {
          title: 'Remove a sixth from three fourths',
          story: 'A shelf at the lantern station is 3/4 of a standard rail long. A clamp needs 1/6 of that same standard rail length for clearance.',
          direction: 'Give both lengths the same-size units, rename them, and step back by the clamp’s length. The leftover should be shorter than 3/4.',
          left: [3, 4], right: [1, 6], denominator: 12, operation: 'subtract', wholes: 1
        }
      ],
      transfers: [
        {question: 'A painter uses 2/3 of a litre of blue paint and 1/4 of a litre of white paint. What fraction of a litre does the mixture contain?', numerator: 11, denominator: 12, operation: 'add'},
        {question: 'A carpenter starts with 5/6 of a metre of dowel and cuts off 1/4 of a metre. What fraction of a metre is left?', numerator: 7, denominator: 12, operation: 'subtract'},
        {question: 'A feeder holds 1/5 of a kilogram of seed. A caretaker adds 1/2 of a kilogram. What fraction of a kilogram is in the feeder?', numerator: 7, denominator: 10, operation: 'add'},
        {question: 'A boat has 3/4 of a kilometre to go. It sails another 1/3 of a kilometre. What fraction of a kilometre remains?', numerator: 5, denominator: 12, operation: 'subtract'},
        {question: 'Two laps of a race use separate paths. One is 1/3 of a kilometre and the other is 3/4 of a kilometre. How long is the whole race in kilometres?', numerator: 13, denominator: 12, operation: 'add'},
        {question: 'A pan holds 7/10 of a litre of broth. A cook ladles out 1/5 of a litre. What fraction of a litre is left?', numerator: 5, denominator: 10, operation: 'subtract'},
        {question: 'A musician practises 3/8 of an hour before school and 1/4 of an hour afterward. What fraction of an hour does she practise altogether?', numerator: 5, denominator: 8, operation: 'add'},
        {question: 'A scout has 1 1/2 metres of cord and uses 3/4 of a metre. What fraction of a metre remains?', numerator: 3, denominator: 4, operation: 'subtract'}
      ],
      reserveTransfer: makeUnlikeTransfer,
      hint: 'Look for a multiple shared by the denominators. Multiply each fraction’s numerator and denominator by the same factor. Then use the new numerators to combine the amounts.'
    }
  };

  const fraction = ([numerator, denominator]) => numerator + '/' + denominator;
  const lengthText = value => Number(value.toFixed(2));
  const unitNames = ['', '', 'halves', 'thirds', 'quarters', 'fifths', 'sixths', 'sevenths', 'eighths',
    'ninths', 'tenths', 'elevenths', 'twelfths'];
  function withMixed([numerator, denominator]) {
    const label = fraction([numerator, denominator]);
    if (numerator < denominator) return label;
    const whole = Math.floor(numerator / denominator), remainder = numerator % denominator;
    return label + (remainder ? ' (' + whole + ' ' + fraction([remainder, denominator]) + ')' :
      ' (' + whole + (whole === 1 ? ' whole)' : ' wholes)'));
  }

  function makeLikeTransfer(operation, index) {
    const add = operation === 'add';
    for (let d = 3; d <= 12; d++) {
      for (let first = add ? d - 1 : d + 1; first <= (add ? d - 1 : 2 * d - 2); first++) {
        for (let second = add ? 2 : first - d + 1; second < d; second++) {
          if (add && d === 4 && first === 3 && second === 2) continue;
          if (!add && d === 6 && first === 7 && second === 5) continue;
          if (index-- !== 0) continue;
          const a = fraction([first, d]), b = fraction([second, d]);
          const question = add
            ? 'A sailmaker joins '+a+' of a metre of trim to '+b+' of a metre. What is the new length in '+unitNames[d]+' of a metre?'
            : 'A repair spool holds '+withMixed([first, d])+' metres of line. The crew uses '+b+
              ' of a metre. How much remains in '+unitNames[d]+' of a metre?';
          return { question, numerator: add ? first + second : first - second, denominator: d,
            operation, requiresDenominator: true };
        }
      }
    }
  }

  function gcd(a, b) {
    return b === 0 ? a : gcd(b, a % b);
  }

  function makeUnlikeTransfer(operation, index) {
    const add = operation === 'add';
    for (let first = 2; first <= 12; first++) {
      for (let second = add ? first + 1 : 2; second <= 12; second++) {
        if (first === second) continue;
        const d = first * second / gcd(first, second);
        if (d > 24) continue;
        for (let a = 1; a < first; a++) {
          for (let b = 1; b < second; b++) {
            if (gcd(a, first) !== 1 || gcd(b, second) !== 1) continue;
            const numerator = (a * d / first) + (add ? 1 : -1) * (b * d / second);
            if (numerator < 1 || numerator > 24) continue;
            if (add && first === 2 && second === 3 && a === 1 && b === 1) continue;
            if (!add && first === 4 && second === 6 && a === 3 && b === 1) continue;
            if (index-- !== 0) continue;
            const left = fraction([a, first]), right = fraction([b, second]);
            const question = add
              ? 'A stagehand rolls '+left+' of a metre of tape off one reel and '+right+
                ' of a metre off another. What fraction of a metre has been unrolled?'
              : 'A shopkeeper has '+left+' of a litre of varnish and uses '+right+
                ' of a litre on a shelf. What fraction of a litre is left?';
            return { question, numerator, denominator: d, operation };
          }
        }
      }
    }
  }

  function operandModel({operand, name, whole, parts, renamed, spacing, reference}, renderModel) {
    const [numerator, denominator] = operand;
    const ratio = numerator / denominator;
    const markedParts = (numerator * parts) / denominator;
    const railOptions = { whole, parts, spacing, reference };
    if (ratio <= 1) {
      const fractionLabel = Number.isInteger(markedParts) && renamed !== '' && Number(renamed) === markedParts
        ? fraction([markedParts, parts]) : fraction(operand);
      return renderModel({ ...railOptions, mark: ratio, fractionLabel, name });
    }
    return renderModel({
      ...railOptions, mark: 1, fractionLabel: fraction([parts, parts]), name: name + ' · first rail'
    }) + renderModel({
      ...railOptions, reference: 'full', lineStart: 1, mark: ratio - 1,
      fractionLabel: fraction([numerator - denominator, denominator]), name: name + ' · next rail'
    });
  }

  function operationAxis(example, parts, marked, whole) {
    const start = example.left[0] / example.left[1];
    const current = marked == null ? start : marked / parts;
    const span = example.wholes;
    const wholeMarks = Array.from({ length: span + 1 }, (_, value) =>
      '<span class="fa-whole-tick" style="--at:' + 100 * value / span + '%">' + value + '</span>'
    ).join('');
    const cuts = Array.from({ length: parts * span + 1 }, (_, i) => {
      const boundary = i % parts === 0;
      return '<i class="fa-tick' + (boundary ? ' fa-boundary' : '') +
        '" style="--at:' + 100 * i / (parts * span) + '%"></i>';
    }).join('');
    const note = marked == null ? 'Rename both lengths to move the mark.' :
      'Marked length in rails is ' + withMixed([marked, parts]) + ' · ' + lengthText(current * whole) + ' cm';
    const intervalStart = 100 * Math.min(start, current) / span;
    const intervalWidth = 100 * Math.abs(start - current) / span;
    const direction = current >= start ? 'forward' : 'back';
    return '<figure class="fa-operation"><figcaption><strong>Put the lengths on one line</strong><span>Start at ' +
      withMixed(example.left) + '</span></figcaption><div class="fa-axis" role="img" aria-label="Operation number line from 0 to ' +
      span + '. Starts at ' + withMixed(example.left) + '. ' + note + '">' +
      '<div class="fa-track">' + cuts + wholeMarks + '<i class="fa-jump fa-' + direction +
      '" style="--from:' + intervalStart + '%;--width:' + intervalWidth + '%"></i>' +
      '<i class="fa-start" style="--at:' + 100 * start / span + '%"></i>' +
      '<i class="fa-mark" style="--at:' + 100 * current / span + '%"></i></div></div><p>' + note + '</p></figure>';
  }

  function renderPractice(example, {whole, parts, marked, renamedLeft, renamedRight, spacing, reference}, renderModel) {
    const add = example.operation === 'add';
    const symbol = add ? '+' : '−';
    const rightName = add ? 'Length to add' : 'Length to remove';
    const length = { whole, parts, spacing, reference };
    const commonUnit = parts % example.left[1] === 0 && parts % example.right[1] === 0;
    const unitNote = example.left[1] === example.right[1] || spacing === 'rough' ? '' :
      '<p class="fa-unit-note">' + (commonUnit ? 'Both marks land on cuts of the same size.' :
        'A mark falls between cuts. Choose another number of equal spaces.') + '</p>';
    return '<div class="fa-visuals" data-fr-arithmetic-model><p class="fa-expression"><span class="visually-hidden">' +
      fraction(example.left) + (add ? ' plus ' : ' minus ') + fraction(example.right) + '</span>' +
      '<span aria-hidden="true">' + fraction(example.left) + ' ' + symbol + ' ' + fraction(example.right) + '</span></p>' +
      '<div class="fa-operands">' +
      operandModel({...length, operand: example.left, name: 'Starting length', renamed: renamedLeft}, renderModel) +
      operandModel({...length, operand: example.right, name: rightName, renamed: renamedRight}, renderModel) +
      '</div>' + unitNote + operationAxis(example, parts, marked, whole) + '</div>';
  }

  const api = Object.freeze({skills, tasks, renderPractice});
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.FractionArithmetic = api;
})();
