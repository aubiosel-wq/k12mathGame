// The harbor crew carries the player's measured quantities from one job to the next.
(() => {
  'use strict';

  const orders = [
    {id:'moon', label:'Moon Bay', description:'Make a signal flag with two teal bands and two white bands.', bands:2},
    {id:'sunrise', label:'Sunrise Shoal', description:'Make a signal flag with three teal bands and one white band.', bands:3}
  ];
  const steps = [
    {lessonId:'3-fractions', station:'ferry', title:'Read the signal flag'},
    {lessonId:'3-equivalence', station:'ferry', title:'Trace the pattern in eighths'},
    {lessonId:'4-equivalent', station:'garden', title:'Stamp the dye order'},
    {lessonId:'4-decimals', station:'garden', title:'Set the dye press'},
    {lessonId:'5-fraction-product', station:'garden', title:'Press the blue dye'},
    {lessonId:'4-fraction-sum', station:'paint', title:'Stir in the binder'},
    {lessonId:'5-fraction-add', station:'paint', title:'Thin the blue base'},
    {lessonId:'4-fraction-whole', station:'paint', title:'Scale the recipe'},
    {lessonId:'5-fraction-divide', station:'paint', title:'Fill the mixing tins'},
    {lessonId:'g6-ratios', station:'paint', title:'Match the harbor teal'},
    {lessonId:'g6-fraction-division', station:'ferry', title:'Portion the marker pots'},
    {lessonId:'g7-proportion', station:'chart', title:'Plot the final post'},
    {lessonId:'g7-percent', station:'chart', title:'Clear the ferry to sail'}
  ];
  const reward = (label,value,display,description) => ({label,value,display,description});
  const bar = (title,denominator,numerator,caption) => ({kind:'bar',title,denominator,numerator,caption});
  const grid = (title,rows,columns,marked,caption) => ({kind:'grid',title,rows,columns,marked,caption});
  const groups = (title,count,perGroup,unit,caption) => ({kind:'groups',title,groups:count,perGroup,unit,caption});
  const build = (label,target,max,unit,initial=0,step=1) => ({label,min:0,max,step,unit,target,initial});
  const choice = (value,label) => ({value:String(value),label});
  function countChoices(correct, alternatives, unit) {
    return [...new Set([correct,...alternatives])].sort((a,b)=>a-b).map(n=>choice(n,n+' '+unit));
  }

  // Each task reads the quantity on the signed slip. Derive earlier slips only
  // when the caller needs to preview a stage without a current voyage.
  function challenge(index,orderId,receipts=[]) {
    const order = orders.find(item=>item.id===orderId) || orders[0];
    if (!steps[index]) return null;
    function slip(i) {
      const saved = receipts[i];
      return saved && Number.isFinite(saved.value) ? saved : challenge(i,order.id,receipts).reward;
    }
    const previous = index ? slip(index-1) : null;
    const from = previous ? previous.label+' · '+previous.display : order.label+' · four equal bands on a 1 m² flag';
    let task;
    switch(index) {
      case 0: {
        const n = order.bands;
        task = {
          intro:'The posts that mark the ferry channel need new flags. Every flag for '+order.label+' must match this one so the next skipper recognizes the route.',
          prompt:'The flag has four equal bands. What fraction of the whole flag is teal?',
          choices:[1,2,3,4].map(i=>choice(i+'/4',i+'/4 of the flag')),answer:n+'/4',
          fraction:{numerator:n,denominator:4},
          model:bar('Skipper’s flag',4,n,'Each band is the same width. Together all four bands cover one square meter.'),
          hint:'Count the teal bands for the top number. Count every band, including the white ones, for the bottom number.',
          explanation:n+' teal bands out of four equal bands cover '+n+'/4 of the flag.',
          reward:reward('Flag pattern',n/4,n+'/4 of the flag','Neri clips the colored pattern to your order for '+order.label+'.')
        }; break;
      }
      case 1: {
        const n = previous.value*8;
        task = {
          intro:'Pip’s tracing frame splits each of our four bands down the middle. Lay the pattern over the frame without stretching the flag.',
          prompt:'Write the teal part of the flag in eighths, keeping the same colored area.',
          model:bar('Tracing frame',8,n,'Each original band is split into two narrower strips. The teal edge stays in the same place.'),
          builder:build('Color the eighths',n,8,'strips'),answer:String(n),choices:countChoices(n,[2,4,6,8],'strips'),
          fraction:{numerator:n,denominator:8,requiresDenominator:true},
          hint:'Take each colored band on Neri’s pattern and give it two smaller pieces. Two pieces together still cover one original band.',
          explanation:previous.display+' covers '+n+'/8 of the same flag. Cutting a band in two changes the piece count and keeps its area.',
          reward:reward('Eight-strip tracing',n,n+'/8 of the flag','The tracing tells Pip how much of the full flag will need color.')
        }; break;
      }
      case 2: {
        const n = previous.value*100/8;
        task = {
          intro:'My stamp counts area in hundredths. Match the amount of teal on Neri’s tracing by inking little squares. Both frames cover one square meter.',
          prompt:'Write the teal area of your tracing in hundredths of a square meter.',
          model:grid('Dye-order stamp',10,10,n,'Each little square covers 1/100 of the flag. A full row contains ten squares.'),
          builder:build('Stamp the colored area',n,100,'squares',0,5),answer:String(n),choices:countChoices(n,[25,50,75,100],'squares'),
          fraction:{numerator:n,denominator:100,requiresDenominator:true},
          hint:'Pair the eighths to get fourths again. One fourth covers 25 of these squares. Count 25 squares for each colored fourth.',
          explanation:previous.value+'/8 of the flag covers the same area as '+n+'/100 of the stamp. Each group of 25 little squares represents one fourth.',
          reward:reward('Dye-order stamp',n,n+'/100 m²','Pip inks the occupied squares so the press can measure the colored area.')
        }; break;
      }
      case 3: {
        const n = previous.value, area = n/100, decimal=area.toFixed(2);
        task = {
          intro:'The stamp measures hundredths of a square meter. My dye press has a decimal dial. Help me enter the area from your stamp.',
          prompt:'Which decimal area should Pip dial in?',
          model:grid('Hundredths dial',10,10,n,'One row is a tenth of a square meter. Each small square is a hundredth.'),
          choices:[choice((area/10).toFixed(3),(area/10).toFixed(3)+' m²'),choice(decimal,decimal+' m²'),choice((area*10).toFixed(1),(area*10).toFixed(1)+' m²')],answer:decimal,
          hint:'The entire square is 1.00 m². Count rows as tenths and leftover squares as hundredths. Your order covers less than the entire square.',
          explanation:n+' hundredths of a square meter is '+decimal+' m². That is the area to color on each flag.',
          reward:reward('Press setting',area,decimal+' m² per flag','The decimal dial records how much flag cloth needs plant dye.')
        }; break;
      }
      case 4: {
        const eighths = previous.value*4;
        const liters = eighths/8;
        const display = liters===.25?'1/4 L':'3/8 L';
        task = {
          intro:'My indigo leaves give half a liter of blue dye for one full square meter of colored cloth. Your dial asks for only part of that area.',
          prompt:'What part of a liter of blue dye does your flag need?',
          model:grid('One-liter tray',2,4,eighths,'The whole tray represents one liter. Its top row holds half a liter. Take your colored share of that top row.'),
          choices:[choice('1/4','1/4 L'),choice('3/8','3/8 L'),choice('1/2','1/2 L'),choice('3/4','3/4 L')],answer:liters===.25?'1/4':'3/8',
          fraction:{numerator:eighths,denominator:8},
          hint:'The top row has four equal scoops of dye. A half-area flag uses two of those scoops. A three-quarter-area flag uses three. Each scoop is 1/8 of the whole liter.',
          explanation:'Taking the flag’s colored share of half a liter uses '+eighths+' eighth-liter scoops, or '+display+'.',
          reward:reward('Pressed indigo',liters,display+' per batch','Carry Pip’s measured blue dye to Sol at the Paint Loft.')
        }; break;
      }
      case 5: {
        const initial = previous.value*8, n=initial+1;
        task = {
          intro:'I’ll turn Pip’s dye into a blue paint base. Put it in my marked pot, then pour in one eighth of a liter of clear binder so the color sticks.',
          prompt:'Write the amount in the pot after adding the binder in eighths of a liter.',
          model:bar('Mixing pot before the binder',8,initial,'Each mark is 1/8 L. The colored marks show the dye Pip sent.'),
          builder:build('Measure the blue mixture',n,8,'eighths',initial),answer:String(n),choices:countChoices(n,[initial,n+1,n+2],'eighths'),
          fraction:{numerator:n,denominator:8,requiresDenominator:true},
          hint:'Use the eighth-liter marks. Begin at the dye level on Pip’s slip and move one mark farther.',
          explanation:initial+'/8 L of dye plus 1/8 L of binder gives '+n+'/8 L of blue mixture.',
          reward:reward('Blue mixture',n/8,n+'/8 L per batch','The marked pot goes to the water tap for thinning.')
        }; break;
      }
      case 6: {
        const initial=previous.value*8,n=initial+2;
        task = {
          intro:'The blue mixture is too thick for my flag brush. The water dipper holds a quarter liter, and the pot is marked in eighths.',
          prompt:'Add the quarter-liter dipper to your pot. Where does the blue base reach, in eighths of a liter?',
          model:bar('Blue base before adding water',8,initial,'The shaded part is the mixture already in the pot. One whole liter has eight equal marks.'),
          builder:build('Set the new fill line',n,8,'eighths',initial),answer:String(n),choices:countChoices(n,[initial,initial+1,n+1],'eighths'),
          fraction:{numerator:n,denominator:8,requiresDenominator:true},
          hint:'Imagine splitting each quarter into two eighths. The water moves the fill line two eighth-sized spaces.',
          explanation:initial+'/8 L + 1/4 L = '+initial+'/8 L + 2/8 L = '+n+'/8 L.',
          reward:reward('Blue-base recipe',n/8,n+'/8 L per batch','Sol ties the finished recipe to the big kettle.')
        }; break;
      }
      case 7: {
        const eighths = previous.value*8;
        const batches = 8, n = previous.value*batches;
        task = {
          intro:'The ferry requested eight batches. I’ve lined up eight pots, each filled to the line you just marked.',
          prompt:'How many whole liters of blue base go into the kettle?',
          model:groups('Eight recipe pots',batches,eighths,'scoop','Each pot holds '+eighths+' eighth-liter scoops. Eight scoops fill one liter.'),
          choices:countChoices(n,[n-1,n*2,n*8],'L'),answer:String(n),
          hint:'Collect one eighth-liter scoop from each of the eight pots. That makes one whole liter. Repeat until all the pots are empty.',
          explanation:'Eight batches of '+eighths+'/8 L hold '+(8*eighths)+' eighths of a liter. Grouping those eighths into whole liters gives '+n+' L.',
          reward:reward('Kettle of blue base',n,n+' L','The eight small batches now fit in one kettle ready for tinning.')
        }; break;
      }
      case 8: {
        const liters=previous.value,n=liters*2;
        task = {
          intro:'We match colors by counting equal-sized tins. Fill my half-liter tins from the blue kettle, right up to each rim.',
          prompt:'How many full half-liter tins can you fill from your kettle?',
          model:groups('Kettle portions',liters,2,'half-liter','Each pair of half-liter portions represents one liter from your kettle.'),
          builder:build('Fill the blue tins',n,16,'tins'),answer:String(n),choices:countChoices(n,[liters,n-2,n+2],'tins'),
          hint:'Try the first liter. It fills two half-liter tins. Count two tins for each whole liter on the kettle slip.',
          explanation:liters+' L divided by 1/2 L per tin fills '+n+' tins. The amount of paint stays the same.',
          reward:reward('Blue mixing tins',n,n+' half-liter tins','Every blue tin now measures the same amount as Sol’s yellow tins.')
        }; break;
      }
      case 9: {
        const blue=previous.value,n=blue/2;
        task = {
          intro:'Here’s the harbor’s teal recipe. Pair two blue tins with one yellow tin. The tins all hold half a liter.',
          prompt:'Use all your blue tins. How many yellow tins keep the color the same?',
          model:groups('Pairs of blue tins',n,2,'tin','One pair of blue tins needs one yellow partner.'),
          choices:countChoices(n,[blue-1,blue,blue*2],'yellow tins'),answer:String(n),
          hint:'Make little teams of two blue tins first. For each team, put one yellow tin beside it.',
          explanation:blue+' blue tins make '+n+' pairs. Adding '+n+' yellow tins keeps the blue-to-yellow ratio at 2 to 1.',
          reward:reward('Teal paint mix',n,blue+' blue + '+n+' yellow tins','Sol sends every half-liter tin in this color mix to Neri at the quay.')
        }; break;
      }
      case 10: {
        const yellow=previous.value,blue=slip(8).value,quarters=(blue+yellow)*2,n=quarters/3;
        task = {
          intro:'Pour Sol’s blue and yellow tins into my cargo vat. Each channel post needs one three-quarter-liter pot of the finished teal paint for its flag.',
          prompt:'How many full marker pots can the ferry carry from this mix?',
          model:grid('Cargo vat in quarter liters',quarters/6,6,quarters,'Each small square is 1/4 L. Three squares fill one marker pot.'),
          builder:build('Fill the marker pots',n,16,'pots'),answer:String(n),choices:countChoices(n,[blue+yellow,n-2,n+2],'pots'),
          hint:'Count both colors. Each half-liter tin holds two quarters. Bundle the quarters in threes to fill the three-quarter-liter pots.',
          explanation:(blue+yellow)+' half-liter tins give '+quarters+' quarter liters. At three quarters per pot, the mix fills '+n+' pots.',
          reward:reward('Marker pots aboard',n,n+' pots of 3/4 L','Neri loads one sealed pot for each post the ferry can visit.')
        }; break;
      }
      case 11: {
        const n=previous.value,cm=n/2,km=cm*3;
        task = {
          intro:'I’ve drawn one post every half centimeter on our chart. The first is half a centimeter from the quay. Your last pot goes to the last post we can paint.',
          prompt:'On this chart, 1 cm stands for 3 km at sea. How far from the quay is your last post?',
          model:groups('Channel chart',cm,2,'post','Each pair of posts adds 1 cm on the chart. The chart key gives 3 km for each centimeter.'),
          builder:build('Plot the voyage distance',km,24,'km'),answer:String(km),choices:countChoices(km,[cm,n,km*2],'km'),
          hint:'Lay two pots along each centimeter of chart. Then count three real kilometers for every centimeter you used.',
          explanation:n+' pots mark '+cm+' cm of chart. At 3 km per centimeter, the last post is '+km+' km from the quay.',
          reward:reward('Plotted route',km,km+' km to the last post','Aya signs the outward route to '+order.label+' and takes it to the fare desk.')
        }; break;
      }
      case 12: {
        const km=previous.value,full=km*4,due=full*3/4;
        task = {
          intro:'We have the paint and your chart. The harbor charges four coins per outward kilometer, with a quarter off for community flag crews. Let’s pay for the trip.',
          prompt:'The discount is 25%. How many coins should we pay to launch the ferry to '+order.label+'?',
          model:bar('Community fare',4,3,'The full fare is four equal shares. The harbor gives one share back and charges for the other three.'),
          choices:countChoices(due,[full,full/4,full*5/4],'coins'),answer:String(due),
          hint:'For each kilometer, lay out four coins. A quarter off takes one coin away from each group of four. Count the three coins left for every kilometer on your route.',
          explanation:km+' km at four coins per kilometer costs '+full+' coins. A quarter off saves '+(full/4)+' coins. The crew pays '+due+'.',
          reward:reward('Sailing clearance',due,due+' coins paid','Aya signals the ferry to set sail for '+order.label+' with your marker pots aboard.')
        }; break;
      }
    }
    return {...task,from};
  }

  window.ISLES_VOYAGE = {orders,steps,challenge};
})();
