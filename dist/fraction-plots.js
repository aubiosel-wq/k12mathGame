// Each measured rail length contributes one mark at its fraction on the line plot.
(() => {
  'use strict';

  const skills = Object.freeze(['5-plots']);
  const task = {
    title: 'Measure and plot the rail pieces',
    rule: 'The number line shows length. The height of a stack shows how many pieces have that length. To find a total, count each measurement once. Multiply a repeated measurement by the number of times it appears. To share the total equally, divide by the total number of pieces.',
    examples: [
      {
        title: 'Log rail lengths at the Measure Mesa bench',
        story: 'The Measure Mesa crew has five trim offcuts from lantern rails. Each one came from a rail of the same length. They want to use every offcut to make matching decorations.',
        direction: 'Measure each piece against one full standard rail. Record its fraction on the line plot, then use the completed plot to find the total length and an equal share.',
        parts: 8,
        measurements: [2, 3, 3, 4, 6]
      }
    ],
    transfers: [
      {
        title: 'Ribbon lengths', parts: 8, measurements: [1, 2, 2, 3, 4],
        question: 'A kite maker joins every ribbon strip on this plot end to end. What is the combined length in metres?',
        numerator: 3, denominator: 2
      },
      {
        title: 'Sample-strip lengths', parts: 8, measurements: [1, 1, 5, 7],
        question: 'A paper shop joins all four strips on this plot and cuts the new strip into four equal pieces. How long is one new piece in metres?',
        numerator: 7, denominator: 16
      },
      {
        title: 'Model-wing lengths', parts: 4, measurements: [1, 1, 2, 3],
        question: 'An engineer needs tape along one edge of each model wing on the plot. What is the combined length of those edges in metres?',
        numerator: 7, denominator: 4
      },
      {
        title: 'Footbridge board lengths', parts: 8, measurements: [1, 2, 2, 3, 5],
        question: 'A carpenter compares the longest board with the shortest one. How much longer is the longest board in metres?',
        numerator: 1, denominator: 2
      },
      {
        title: 'Banner-cord lengths', parts: 8, measurements: [1, 1, 1, 4, 5],
        question: 'A crew uses every piece with the shortest length on the plot. What is the total length of just those pieces in metres?',
        numerator: 3, denominator: 8
      },
      {
        title: 'Costume trim lengths', parts: 4, measurements: [1, 1, 2, 2],
        question: 'Four makers split the total length of the trim equally. How many metres does each maker get?',
        numerator: 3, denominator: 8
      },
      {
        title: 'Signal wire lengths', parts: 8, measurements: [1, 2, 2, 5, 5, 7],
        question: 'A technician attaches every wire in the plot to the previous one. What is the total length of the joined wire in metres?',
        numerator: 11, denominator: 4
      },
      {
        title: 'Display-shelf lengths', parts: 8, measurements: [1, 1, 4, 6, 6],
        question: 'At a display shop, what is the difference in metres between the longest and shortest shelf on the plot?',
        numerator: 5, denominator: 8
      }
    ],
    hint: 'Every cross represents one measurement. Use the number under each stack for the length and the number of crosses for how often to use it. Then check what the question asks you to find.',
    reserveTransfer
  };

  const escape = value => String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
  const lengthText = value => Number(value.toFixed(2));

  function tickLabel(index, parts) {
    if (index === 0 || index === parts) return String(index / parts);
    return index + '/' + parts;
  }

  function gcd(a, b) {
    return b === 0 ? a : gcd(b, a % b);
  }

  function reserveTransfer(index) {
    let rank = 0;
    const prompts = [
      ['Twine lengths', 'A lantern maker joins all the lengths of twine on this plot. What is the combined length in metres?'],
      ['Sailcloth strip lengths', 'A crew combines these four pieces and cuts the result into four equal lengths. How long is one equal piece in metres?'],
      ['Painted-rail lengths', 'A builder compares the longest painted rail with the shortest one. What is the difference in metres?']
    ];
    for (const parts of [4, 8]) {
      for (let short = 1; short < parts - 1; short++) {
        for (let middle = short + 1; middle < parts; middle++) {
          for (let long = middle + 1; long <= parts; long++) {
            const stacks = [[short,short,middle,long], [short,middle,middle,long], [short,middle,long,long]];
            for (const measurements of stacks) {
              if (task.transfers.some(problem => problem.parts === parts && problem.measurements.join() === measurements.join())) continue;
              const mode = rank % prompts.length;
              const numerator = mode === 2 ? long - short : measurements.reduce((sum, measurement) => sum + measurement, 0);
              const denominator = mode === 1 ? 4 * parts : parts;
              const factor = gcd(numerator, denominator);
              if (numerator / factor > 24 || denominator / factor > 24) continue;
              if (rank++ === index) {
                const [title, question] = prompts[mode];
                return { title, question, parts, measurements, numerator: numerator / factor, denominator: denominator / factor };
              }
            }
          }
        }
      }
    }
  }

  function linePlot({parts, measurements, title, unit, interactive=false}) {
    const counts = Array(parts + 1).fill(0);
    for (const measurement of measurements) counts[measurement]++;
    const marks = counts.map((count,index) => {
      const label = tickLabel(index, parts);
      const status = count === 1 ? '1 measurement.' : count + ' measurements.';
      const descriptionId = 'fp-count-' + index;
      const content = '<span class="fp-stack" aria-hidden="true">'+
        '<span>×</span>'.repeat(count)+'</span><span class="fp-label">'+label+'</span>'+
        (interactive?'<span class="visually-hidden" id="'+descriptionId+'">'+status+'</span>':'');
      const tick = ' class="fp-tick" data-fp-tick="'+index+'" data-fp-frequency="'+count+
        '" style="--at:'+(100 * index / parts)+'%"';
      return interactive
        ? '<button type="button"'+tick+' data-fr-action="plot-point" data-value="'+index+
          '" aria-label="Plot at '+label+'" aria-describedby="'+descriptionId+'">'+content+'</button>'
        : '<div'+tick+' aria-hidden="true">'+content+'</div>';
    }).join('');
    const table = '<div class="visually-hidden"><table><caption>'+escape(title)+' frequencies</caption>'+
      '<thead><tr><th scope="col">'+escape(unit)+'</th><th scope="col">Number of measurements</th></tr></thead><tbody>'+
      counts.map((count,index) => '<tr><th scope="row">'+tickLabel(index,parts)+'</th><td>'+count+'</td></tr>').join('')+
      '</tbody></table></div>';
    const levels = Math.max(3, ...counts);
    const accessibleTitle = title.endsWith('line plot') ? title : title+' line plot';
    return '<figure class="fp-plot" data-fp-plot aria-label="'+escape(accessibleTitle)+'"><figcaption>'+
      '<strong>'+escape(title)+'</strong><span>Each × marks one measurement.</span></figcaption>'+
      (interactive?'<p class="fp-instruction">Choose a tick for this measurement.</p>':'')+
      '<div class="fp-axis" style="--fp-levels:'+levels+';--fp-slot:'+(100 / parts)+'%">'+marks+'</div>'+
      '<p class="fp-unit">'+escape(unit)+'</p>'+table+'</figure>';
  }

  function measurements(example, {whole, placed, activeMark, measured}, renderModel) {
    const sample = example.measurements[placed.length];
    if (sample === undefined) return '';
    const {parts} = example, candidate = Number.isInteger(activeMark) && activeMark >= 0 && activeMark <= parts;
    const rail = renderModel({
      whole, parts, mark: sample / parts, name: 'Piece '+(placed.length + 1),
      fractionLabel: measured ? tickLabel(sample,parts) : 'Sample endpoint'
    });
    const candidateInk = candidate ? ' data-fp-candidate="'+activeMark+'" style="--fp-candidate:'+(100 * activeMark / parts)+'%"' : '';
    const candidateText = candidate && !measured ? '<p class="fp-candidate-note">Your marker is at '+tickLabel(activeMark,parts)+
      ' of a rail · '+lengthText(whole * activeMark / parts)+' cm.</p>' : '';
    return '<div class="fp-measure'+(measured ? ' fp-measured' : '')+'" data-fp-measure'+candidateInk+'>'+rail+candidateText+'</div>';
  }

  function renderPractice(example, {whole=48, placed=[], activeMark=null, measured=false, measureControls=''}={}, renderModel) {
    const plot = linePlot({
      parts:example.parts, measurements:placed, title:'Rail length line plot', unit:'Fraction of one standard rail',
      interactive:measured && placed.length < example.measurements.length
    });
    const rail = measurements(example,{whole,placed,activeMark,measured},renderModel);
    return '<div class="fp-workspace">'+rail+measureControls+plot+'</div>';
  }

  function renderTransfer(problem) {
    return linePlot({parts:problem.parts, measurements:problem.measurements, title:problem.title, unit:'Length in metres'});
  }

  const tasks = {'5-plots':task};
  const api = Object.freeze({skills, tasks, renderPractice, renderTransfer});
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof window !== 'undefined') window.FractionPlots = api;
})();
