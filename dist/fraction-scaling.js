// Scaling, sharing, and counting groups all use the same whole rail.
(() => {
  'use strict';

  const skills = Object.freeze(['5-fraction-product', '5-fraction-divide']);
  const tasks = {
    '5-fraction-product': {
      rule: 'Split the starting length by the denominator of the scale factor. Use the numerator to count how many pieces you need. This multiplies the numerators and the denominators. A factor below 1 shrinks a positive length, while a factor above 1 enlarges it.',
      nextPractice: 'Practice scaling up',
      examples: [
        {
          operation: 'shrink', amount: [2, 3], factor: [3, 4], wholes: 1,
          title: 'Make a shorter trim piece',
          story: 'Neri set aside 2/3 of a standard lantern rail for the trim. A small lantern needs a piece 3/4 as long as that starting piece.',
          direction: 'Divide the starting length into four equal pieces and mark three of them. Name your result as a fraction of the original whole rail.'
        },
        {
          operation: 'grow', amount: [3, 4], factor: [4, 3], wholes: 2,
          title: 'Make a longer display piece',
          story: 'The draft trim is 3/4 of a standard rail long. Neri needs trim that is 4/3 as long as the draft for the large display lantern.',
          direction: 'Divide the draft length into thirds. Use all three pieces, then add one more piece of that same size. Name your result as a fraction of one standard rail.'
        }
      ],
      transfers: [
        {question: 'A camera rig’s original cord is 4/5 of a metre long. Its replacement is 2/3 as long. What fraction of a metre is the replacement?', numerator: 8, denominator: 15},
        {question: 'A parade banner is 3/5 of a metre wide. The larger banner will be 3/2 as wide. How wide will it be in metres?', numerator: 9, denominator: 10},
        {question: 'A skater starts with 5/6 of a metre of ribbon and uses 2/3 of that length. What fraction of a metre does she use?', numerator: 5, denominator: 9},
        {question: 'A drawing of a wing is 2/3 of a metre wide. A new drawing is 5/2 as wide. How wide is the new drawing in metres?', numerator: 5, denominator: 3},
        {question: 'A seed packet is 3/5 full. A planter uses 3/4 of the seed in it. What fraction of a full packet does the planter use?', numerator: 9, denominator: 20},
        {question: 'A stage model is 3/4 of a metre tall. A prop is 5/3 as tall as the model. How tall is the prop in metres?', numerator: 5, denominator: 4},
        {question: 'A baker has 2/5 of a litre of milk and uses 3/4 of it. What fraction of a litre goes into the dough?', numerator: 3, denominator: 10},
        {question: 'A sketch is 3/5 of a metre tall. A poster is 4/3 as tall as the sketch. How tall is the poster in metres?', numerator: 4, denominator: 5}
      ],
      hint: 'Multiply the two numerators and the two denominators. Compare your answer with the starting amount to check whether it shrank or grew.',
      reserveTransfer: productTransfer
    },
    '5-fraction-divide': {
      rule: 'One kind of division finds the size of each equal share. Another finds how many equal-size portions fit. The first answer measures length, and the second counts pieces. The fraction a/b can also show a ÷ b. For example, four full rails shared by three makers give 4/3 of a rail to each.',
      nextPractice: 'Practice counting groups',
      examples: [
        {
          operation: 'share', amount: [1, 2], divisor: [3, 1], wholes: 1,
          title: 'Share half a rail among three makers',
          story: 'Neri has half a standard lantern rail left. Three makers need equal lengths from that half.',
          direction: 'Split only the half rail into three equal shares. Mark one share and name its length as a fraction of the original full rail.'
        },
        {
          operation: 'groups', amount: [2, 1], divisor: [1, 3], wholes: 2,
          title: 'Find how many thirds fit',
          story: 'Neri has two full rails to fill the trim crate. Each crate slot needs a piece 1/3 of one standard rail long.',
          direction: 'Mark thirds on both full rails and count each piece that fits. Give the total number of pieces.'
        }
      ],
      transfers: [
        {question: 'Four children split 1/3 of a pizza equally. What fraction of the entire pizza does each child get?', numerator: 1, denominator: 12},
        {question: 'A busker has 3 litres of apple juice. Each cup holds 1/4 of a litre. How many full cups can the busker pour?', numerator: 12, denominator: 1, wholeAnswer: true},
        {question: 'Two makers share 1/5 of a metre of felt equally. What fraction of a metre does each maker get?', numerator: 1, denominator: 10},
        {question: 'An illustrator cuts 2 metres of paper into pieces that are each 1/5 of a metre long. How many pieces can she cut?', numerator: 10, denominator: 1, wholeAnswer: true},
        {question: 'Three flower pots share 1/6 of a bag of soil equally. What fraction of the original full bag goes into each pot?', numerator: 1, denominator: 18},
        {question: 'A cook has 4 kilograms of oats and packs them into bags that each hold 1/4 of a kilogram. How many bags can she fill?', numerator: 16, denominator: 1, wholeAnswer: true},
        {question: 'A baker divides 5 pies equally among four tables. How many pies does each table get?', numerator: 5, denominator: 4},
        {question: 'A shop has 5 metres of twine. Each gift needs 1/3 of a metre. How many gifts can it wrap?', numerator: 15, denominator: 1, wholeAnswer: true}
      ],
      hint: 'For sharing, divide the available amount into as many equal shares as there are recipients. For counting portions, see how many of the given size fit in each whole.',
      reserveTransfer: divisionTransfer
    }
  };

  function gcd(a, b) {
    return b === 0 ? a : gcd(b, a % b);
  }

  const fraction = ([numerator, denominator]) => numerator + '/' + denominator;
  const lengthText = value => Number(value.toFixed(2));
  const usedProducts = new Set([
    '2/3 × 3/4', '3/4 × 4/3',
    '4/5 × 2/3', '3/5 × 3/2', '5/6 × 2/3', '2/3 × 5/2',
    '3/5 × 3/4', '3/4 × 5/3', '2/5 × 3/4', '3/5 × 4/3'
  ]);
  const usedDivisions = new Set([
    '1/2 ÷ 3', '2 ÷ 1/3',
    '1/3 ÷ 4', '3 ÷ 1/4', '1/5 ÷ 2', '2 ÷ 1/5',
    '1/6 ÷ 3', '4 ÷ 1/4', '5 ÷ 4', '5 ÷ 1/3'
  ]);

  function fractionText(numerator, denominator) {
    const common = gcd(numerator, denominator);
    return denominator === common ? String(numerator / common) :
      fraction([numerator / common, denominator / common]);
  }

  function productTransfer(index) {
    const grow = index % 2 === 1;
    let rank = Math.floor(index / 2);
    for (let denominator = 3; denominator <= 6; denominator++) {
      for (let source = 1; source < denominator; source++) {
        if (gcd(source, denominator) !== 1) continue;
        for (let cut = 2; cut <= 4; cut++) {
          const taken = grow ? cut + 1 : cut - 1;
          const numerator = source * taken, unit = denominator * cut, common = gcd(numerator, unit);
          const starting = fraction([source, denominator]), factor = fraction([taken, cut]);
          if (usedProducts.has(starting+' × '+factor)) continue;
          if (numerator > 24 || rank-- !== 0) continue;
          return {
            question: 'A puppet’s original scarf is '+starting+' of a metre long. A new scarf is '+
              factor+' as long. What is the length of the new scarf in metres?',
            numerator: numerator / common,
            denominator: unit / common
          };
        }
      }
    }
  }

  function divisionTransfer(index) {
    const groups = index % 2 === 1;
    let rank = Math.floor(index / 2);
    for (let denominator = 2; denominator <= 6; denominator++) {
      for (let count = 2; count <= 5; count++) {
        if (denominator * count > 24) continue;
        const unit = fraction([1, denominator]);
        const expression = groups ? count+' ÷ '+unit : unit+' ÷ '+count;
        if (usedDivisions.has(expression) || rank-- !== 0) continue;
        return groups ? {
          question: 'A repair shop turns '+count+' metres of cable into pieces '+unit+' of a metre long. How many pieces does it get?',
          numerator: denominator * count, denominator: 1, wholeAnswer: true
        } : {
          question: count+' plant trays share '+unit+' of a kilogram of gravel equally. What fraction of a kilogram goes in each tray?',
          numerator: 1, denominator: denominator * count
        };
      }
    }
  }

  function railCards({whole, unit, marked, maxCut=Infinity, minimumRails=1, name}, renderModel) {
    const [n, d] = unit;
    const totalMark = marked * n / d;
    const count = Math.max(minimumRails, Math.ceil(totalMark));
    return Array.from({ length: count }, (_, index) => {
      const railsCaption = count > 1 ? ' · rail '+(index + 1) : '';
      const cuts = [];
      for (let i = Math.floor(index * d / n) + 1; i * n < (index + 1) * d && i * n / d <= maxCut; i++) {
        cuts.push((i * n - index * d) / d);
      }
      const localMark = Math.min(d, Math.max(0, marked * n - index * d));
      return renderModel({
        whole, cuts, lineStart: index, mark: localMark / d, name: name + railsCaption,
        fractionLabel: fractionText(localMark, d)
      });
    }).join('');
  }

  function lengthModel(example, {whole, parts, marked}, renderModel) {
    const share = example.operation === 'share';
    const [n, d] = example.amount;
    const starter = renderModel({
      whole, parts: d, mark: n / d, fractionLabel: fraction(example.amount), name: 'Starting length'
    });
    const outcome = railCards({
      whole, unit: [n, d * parts], marked, maxCut: share ? n / d : Infinity,
      name: share ? 'One share' : 'Scaled length'
    }, renderModel);
    let summary;
    if (share) {
      summary = parts === 1 ? 'All the marked stock goes to one maker.' :
        'The first '+fraction(example.amount)+' is split into '+parts+' equal shares.';
    } else {
      const step = parts === 1 ? 'the full starting length' : fraction([1, parts])+' of the starting length';
      summary = 'Each step is '+lengthText(whole * n / (d * parts))+' cm, or '+step+'. '+
        marked+(marked === 1 ? ' piece is' : ' pieces are')+' marked.';
    }
    return '<div class="fs-start">'+starter+'</div><div class="fs-result">'+outcome+'</div><p class="fs-note">'+summary+'</p>';
  }

  function groupsModel(example, {whole, parts, marked}, renderModel) {
    const stock = railCards({ whole, unit: [1, parts], marked, minimumRails: example.amount[0], name: 'Original stock' }, renderModel);
    const unit = parts === 1 ? 'one full rail' : fraction([1, parts])+' of one full rail';
    return '<div class="fs-result">'+stock+'</div><p class="fs-note">'+marked+(marked === 1 ? ' portion is' : ' portions are')+
      ' marked. Each portion is '+unit+'.</p>';
  }

  function renderPractice(example, state, renderModel) {
    const product = example.factor !== undefined;
    const operationSymbol = product ? '×' : '÷';
    const operationName = product ? ' multiplied by ' : ' divided by ';
    const stock = fractionText(...example.amount);
    const other = fractionText(...(example.factor || example.divisor));
    const content = example.operation === 'groups' ? groupsModel(example,state,renderModel) : lengthModel(example,state,renderModel);
    return '<div class="fs-model" data-fr-scaling-model data-fs-operation="'+example.operation+'" data-fs-parts="'+state.parts+
      '" data-fs-marked="'+state.marked+'"><p class="fs-expression"><span class="visually-hidden">'+stock+operationName+other+
      '</span><span aria-hidden="true">'+stock+' '+operationSymbol+' '+other+'</span></p>'+content+'</div>';
  }

  const api = Object.freeze({skills, tasks, renderPractice});
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.FractionScaling = api;
})();
