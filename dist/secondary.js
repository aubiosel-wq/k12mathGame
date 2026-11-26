// Grade 6–8 domains and high-school conceptual categories follow the CCSS sequence.
// High-school grade placements are a suggested pathway. Calculus lessons are extensions.
(() => {
  const lessons = [];
  const paths = value => value ? value.split(' ') : [];
  const views = ['Try it in the world', 'Picture the pattern', 'Write the mathematics'];
  const quest = (q, correct, alternatives, why) => ({q, correct, alternatives, why});
  function model(type, a, b, caption, label, entries) {
    const rows = entries.map(([input, output, note]) => ({input: String(input), output: String(output), note}));
    return {type, a, b, caption, activity: {label, rows}};
  }
  function lesson(id, realm, title, standard, concept, prereqs, connections, explanations, visual, challenges) {
    const grade = id.match(/^g(\d+)/)[1];
    const makeChallenge = ({q, correct, alternatives, why}, index) => {
      const answer = (lessons.length * 3 + index + 1) % 4;
      const options = alternatives.slice();
      options.splice(answer, 0, correct);
      return {q, options, answer, why};
    };
    lessons.push({id, grade, realm, title, standard, concept, prereqs: paths(prereqs), connections: paths(connections),
      approaches: explanations.map((text, i) => ({title: views[i], text})), model: visual,
      challenges: challenges.map(makeChallenge)});
  }
  const Q = quest;
  const M = model;

  lesson('g6-ratios',3,'Mixing Trail Paint','6.RP','Build equivalent ratios and compare unit rates.','5-fraction-product','g7-proportion g8-slope',[
    'Mix two scoops of blue pigment with three of yellow. A larger batch needs both colors multiplied by the same number to keep the shade.',
    'Draw two parallel rows of cups. Group two in the blue row beside three in the yellow row. Copy the entire group to double the mixture.',
    'The ratio 2:3 is equivalent to 4:6. For 2 scoops of blue, the yellow-per-blue unit rate is 3 ÷ 2 = 1.5.'
  ],M('groups',2,3,'Keep the paint the same shade.','Batch size',[[1,'2 blue + 3 yellow','One recipe'],[2,'4 blue + 6 yellow','Double both colors'],[3,'6 blue + 9 yellow','Triple both colors']]),[
    Q('A batch needs 6 scoops of blue. How many yellow scoops keep the 2:3 shade?','9',['4','6','12'],'Six blue scoops make three batches. Three batches use 3 × 3 yellow scoops.'),
    Q('Which trail cart travels fastest?','21 km in 3 hours',['12 km in 2 hours','15 km in 3 hours','24 km in 4 hours'],'Their speeds are 7, 6, 5 and 6 km per hour. Compare distances for one hour.')
  ]);
  lesson('g6-fraction-division',3,'Portions at the Harbor','6.NS.A','Interpret division by a fraction as a measurement question.','5-fraction-divide 5-fraction-product','g6-ratios',[
    'A jug holds 3/4 liter. Count how many 1/8-liter ladles it fills. Six equal pours empty the jug.',
    'Draw a bar cut into eighths. Shade six pieces for 3/4. Each shaded piece is one ladle.',
    'Find x in x × 1/8 = 3/4. Multiplying both sides by 8 gives (3/4) ÷ (1/8) = 6.'
  ],M('fraction',6,8,'Pour a three-quarter-liter jug into equal ladles.','Ladle size',[['1/8 L','6 ladles','Six eighths fill the jug.'],['1/4 L','3 ladles','Three quarters fill it.'],['1/2 L','1½ ladles','One full ladle and half another.']]),[
    Q('How many 1/6-liter cups can you fill from 2/3 liter?','4',['2','3','6'],'Rewrite 2/3 as 4/6. Each sixth fills one cup.'),
    Q('A rope is 3/2 m long. Measured in lengths of 3/4 m, how long is it?','2 lengths',['1/2 length','9/8 lengths','3 lengths'],'Two copies of 3/4 m make 6/4 m, which is 3/2 m.')
  ]);
  lesson('g6-factors',1,'Festival Cycles','6.NS.B','Use common factors to pack groups and common multiples to synchronize events.','4-factors','g9-factoring',[
    'Pack 12 red flags and 18 gold flags into identical kits. Six kits can each contain two red flags and three gold flags.',
    'Mark lantern flashes every four beats on one strip and every six on another. The first shared mark after zero is beat twelve.',
    'The greatest common factor is the largest shared whole-number divisor. The least common multiple is the smallest shared positive multiple.'
  ],M('groups',2,3,'Split 12 red and 18 gold flags into identical kits.','Number of kits',[[1,'12 red + 18 gold','All flags in a single kit.'],[3,'4 red + 6 gold','Each count is divisible by three.'],[6,'2 red + 3 gold','Six is the maximum number of equal kits.']]),[
    Q('What is the greatest number of identical kits for 20 red and 30 gold flags if every flag is used?','10',['5','20','50'],'The greatest common factor of 20 and 30 is 10. Each kit gets two red and three gold.'),
    Q('Two lanterns flash together now and then every 6 and 8 seconds. When do they next coincide?','24 seconds',['14 seconds','48 seconds','2 seconds'],'The earliest positive multiple shared by 6 and 8 is 24.')
  ]);
  lesson('g6-decimals',1,'Market Ledger','6.NS.B','Compute with multidigit numbers and decimals and track units.','5-decimals 5-operations','g7-percent',[
    'Three lengths of cord cost 2.40 coins apiece. Make three piles of two coins and forty hundredths to obtain 7.20 coins.',
    'Represent 2.4 as two whole grids and four tenths. Three sets contain six wholes and twelve tenths, or 7.2 wholes.',
    'Using hundredths, 240 × 3 = 720 hundredths. For division by a decimal, multiply dividend and divisor by the same power of ten.'
  ],M('groups',3,2,'Bundle cord priced at 2.40 coins per length.','Lengths',[[1,'2.40 coins','240 hundredths'],[3,'7.20 coins','720 hundredths'],[5,'12.00 coins','1,200 hundredths']]),[
    Q('A 7.5 m coil is cut into lengths of 0.3 m. How many full lengths are there?','25',['2.5','250','22.5'],'Rescale both measurements to tenths of a meter. Divide 75 by 3.'),
    Q('Four 1.25 kg sacks and one 0.60 kg sack weigh how much altogether?','5.60 kg',['5.06 kg','7.40 kg','4.60 kg'],'Four times 1.25 is 5.00. Add the remaining 0.60 kg.')
  ]);
  lesson('g6-integers',1,'Above and Below Sea Level','6.NS.C','Compare signed numbers, opposites and absolute distances.','5-coordinates 5-decimals','g7-signed g8-distance',[
    'The diving bell is 4 m below the harbor surface. Its elevation is −4 m, while its distance from the surface is 4 m.',
    'On a vertical number line, +4 and −4 lie the same distance from zero on opposite sides. A point farther down has a smaller elevation.',
    'The absolute value |x| measures distance from zero. Flipping the sign gives the opposite, so −(−4) = 4.'
  ],M('line',4,4,'Compare elevation and distance from water level.','Elevation',[['−6 m','6 m from water level','Below the surface'],['0 m','0 m from water level','At the surface'],['+4 m','4 m from water level','Above the surface']]),[
    Q('Which elevation is lowest?','−9 m',['−3 m','0 m','2 m'],'−9 lies below all the other elevations on a vertical number line.'),
    Q('Which pair of points lies 5 units apart on a horizontal grid line?','(−2, 3) and (3, 3)',['(−2, 3) and (2, 3)','(1, 3) and (3, 3)','(−3, 1) and (−3, 4)'],'At equal height, subtract the horizontal coordinates. 3 − (−2) = 5.')
  ]);
  lesson('g6-expressions',4,'Workshop Formulas','6.EE.A','Translate quantities into expressions and find equivalent forms.','5-expressions','g6-equations g9-factoring',[
    'Each tool kit contains one brush and two pens. For n kits, buy n brushes and 2n pens. Three kits need nine tools.',
    'Draw three bars of length x + 2. Split each into an x-piece and a 2-piece. All three bars together contain three x-pieces and six extra units.',
    'Substitute values for letters to evaluate. Apply the distributive property, a(b + c) = ab + ac, to rewrite without changing the value.'
  ],M('area',3,2,'Three teams each bring x flags and two lanterns.','Flags per team',[[1,'9 items','3(1 + 2) = 3 + 6'],[3,'15 items','3(3 + 2) = 9 + 6'],[5,'21 items','3(5 + 2) = 15 + 6']]),[
    Q('Which expression always equals 4(t + 3)?','4t + 12',['4t + 3','7t','12t'],'Multiply 4 by each term inside the parentheses.'),
    Q('A square garden has side s. What is s² + 2 when s = 5?','27',['12','14','49'],'The exponent squares 5 first. Then 25 + 2 = 27.')
  ]);
  lesson('g6-equations',4,'Balance the Toll Gate','6.EE.B–C','Solve one-step equations, represent inequalities and relate two quantities.','g6-expressions','g7-equations g8-functions',[
    'Your pouch and a three-coin toll together cost eleven coins. Remove the toll to recover the eight coins in the pouch.',
    'Draw a balance with x + 3 on one side and 11 on the other. Taking three units from both sides leaves equal amounts.',
    'Use inverse operations to isolate x. For a rule y = 4x, x is the input and y is the output. An inequality such as x ≥ 8 allows several values.'
  ],M('balance',3,8,'A gate charges three coins plus a pouch price.','Pouch price',[[5,'8 coins total','5 + 3 = 8'],[8,'11 coins total','8 + 3 = 11'],[10,'13 coins total','10 + 3 = 13']]),[
    Q('Solve x/4 = 7 to find the number of supplies shared among four crews.','28',['11','3','7/4'],'Multiply both sides by 4. A total of 28 gives each crew 7 supplies.'),
    Q('A ferry requires a load of at least 6 crates. Which inequality matches the rule?','c ≥ 6',['c > 6','c ≤ 6','c = 6'],'At least six includes six itself and every larger allowable count.')
  ]);
  lesson('g6-nets',5,'Fold the Supply Crate','6.G','Find areas, volumes, and surface areas using decompositions and nets.','5-volume 5-shapes','g7-scale g8-solids',[
    'Unfold a 2 by 3 by 4 crate to measure the wrapping paper. Its net contains three different rectangles, each appearing twice.',
    'Pair opposite faces colored alike. Count square units across the six faces for surface area and stack layers of cubes for volume.',
    'For a rectangular prism of length l, width w and height h, V = lwh and SA = 2(lw + lh + wh). A triangle with base b and perpendicular height h has area bh/2.'
  ],M('solid',2,3,'A 2 by 3 crate grows taller.','Height',[[1,'Volume 6, surface 22','Two 6-unit faces plus 10 side units.'],[2,'Volume 12, surface 32','Each of two layers holds six cubes.'],[4,'Volume 24, surface 52','The wrap covers 52 square units.']]),[
    Q('How much wrap covers a closed cube with edges of 3 cm?','54 cm²',['27 cm²','9 cm²','18 cm²'],'Each of six faces is 3 × 3 = 9 square centimeters.'),
    Q('A triangular sail has a 5 m base and a perpendicular height of 4 m. Find its area.','10 m²',['20 m²','9 m²','40 m²'],'Two matching triangles form a parallelogram with area 20 m².')
  ]);
  lesson('g6-data',2,'The Rainfall Archive','6.SP','Summarize a distribution using center, shape and spread.','5-plots','g7-sampling g9-data',[
    'Storm logs record daily rain of 1, 2, 2, 3 and 12 mm. The extreme final day pulls the average higher than a typical day.',
    'Stack one dot over each observation on a number line. The middle dot is 2, while a long gap separates 12 from the rest.',
    'The mean is the sum divided by the count. The median is the middle ordered value or, for an even count, the mean of the two middle values. Range is maximum minus minimum. The interquartile range measures the spread of the middle half.'
  ],M('plot',2,3,'Change the last day and compare two centers.','Fifth day',[[2,'Mean 2 · median 2','Readings of 1, 2, 2, 3, 2'],[7,'Mean 3 · median 2','Readings of 1, 2, 2, 3, 7'],[12,'Mean 4 · median 2','Readings of 1, 2, 2, 3, 12']]),[
    Q('For trip times 4, 4, 5, 7, 20 minutes, which measure best resists the long delay?','Median, 5 minutes',['Mean, 8 minutes','Range, 16 minutes','Maximum, 20 minutes'],'The ordered middle observation stays 5 even if the longest time grows.'),
    Q('Which question expects a distribution of different answers?','How long do different crews take to cross?',['How many sides does this triangle have?','What is 8 multiplied by 3?','How many meters equal a kilometer?'],'Crews take varying times. A statistical question anticipates variability.')
  ]);

  lesson('g6-spread',2,'Inside the Box Plot','6.SP.B','Read quartiles, interquartile range and mean absolute deviation.','g6-data','g7-sampling g9-data',[
    'Two ferry services can have the same typical wait while one runs less predictably. Compare how far wait times spread around their center.',
    'Order eight wait times and split them into two groups of four. Mark each half’s median. The box between these quartiles describes the middle half of the data.',
    'The interquartile range is Q₃ − Q₁. To compute mean absolute deviation, average the absolute distances of all observations from their mean.'
  ],M('plot',2,5,'Use the median-of-halves rule on waits of 1, 3, 3, 5, 5, 7, 7, 9 minutes.','Landmark',[['Lower quartile','3 min','Median of 1, 3, 3, 5'],['Median','5 min','Mean of the two middle fives'],['Upper quartile','7 min','Median of 5, 7, 7, 9'],['Interquartile range','4 min','7 − 3']]),[
    Q('A box plot extends from Q₁ = 6 to Q₃ = 14. What is the interquartile range?','8',['20','10','14'],'Subtract the lower quartile from the upper one.'),
    Q('Waits are 2, 4 and 6 minutes with mean 4. What is the mean absolute deviation?','4/3 minutes',['0 minutes','2 minutes','4 minutes'],'Distances from 4 are 2, 0 and 2. Their mean is 4/3.')
  ]);

  lesson('g7-proportion',3,'The Scale Cartographer','7.RP','Recognize proportional relationships in tables, equations and maps.','g6-ratios','g8-slope g7-scale',[
    'A trail map labels 2 cm as 10 km. Each centimeter stands for 5 km, so distances scale together as you extend a route.',
    'Plot map lengths and trail distances. Points lie on a straight line through (0,0), because zero map length represents zero distance.',
    'For proportional quantities y = kx. At any nonzero input x, the quotient y/x equals the constant k.'
  ],M('plot',5,0,'A map represents five kilometers per centimeter.','Map length',[[1,'5 km','1 × 5'],[3,'15 km','3 × 5'],[7,'35 km','7 × 5']]),[
    Q('If 4 cm on a map represents 14 km, how far does 6 cm represent?','21 km',['18 km','24 km','28 km'],'Each centimeter represents 3.5 km. Multiply 6 by 3.5.'),
    Q('Which cost rule is proportional to the number of lanterns n?','C = 4n',['C = n + 4','C = 4n + 1','C = n²'],'Only C = 4n has constant cost per lantern and passes through the origin.')
  ]);
  lesson('g7-percent',3,'Trading Post Discounts','7.RP.A.3','Calculate percent change, tax and successive discounts.','g6-ratios g6-decimals','g9-exponential',[
    'A 25% discount on a 40-coin tent removes one quarter of the original price. Pay 30 coins.',
    'Divide a 100-square grid into four equal strips. Cross out one strip for a 25% discount. Three strips remain.',
    'A decrease at rate r multiplies by 1 − r. Successive changes multiply their factors because each change uses the current price.'
  ],M('fraction',3,4,'Apply a discount to a 40-coin tent.','Discount',[['10%','36 coins','40 × 0.90'],['25%','30 coins','40 × 0.75'],['50%','20 coins','40 × 0.50']]),[
    Q('A 60-coin lantern is reduced by 20%. What is its new price?','48 coins',['12 coins','40 coins','72 coins'],'Pay 80% of the original price. 0.8 × 60 = 48.'),
    Q('A 100-coin sail rises 10% in price and then falls 10%. Where does it finish?','99 coins',['100 coins','98 coins','101 coins'],'The second change starts at 110 coins. 110 × 0.90 = 99.')
  ]);
  lesson('g7-signed',1,'The Elevation Ledger','7.NS','Add, subtract, multiply and divide signed rational quantities.','g6-integers g6-fraction-division','g7-equations',[
    'A lift starts 2.5 meters below ground and descends another 1.5 meters. Its final level is −4 meters.',
    'Draw an arrow leftward from −2.5 for a downward change. For three equal drops, place three matching arrows tip to tail.',
    'Subtraction adds an opposite. Multiplication by a negative reverses direction. Two factors of opposite signs have a negative product.'
  ],M('line',3,2,'Start at −2.5 m. Add the chosen vertical change.','Change',[['−1.5 m','−4 m','Move 1.5 m down.'],['+1.5 m','−1 m','Move 1.5 m up.'],['+3 m','+0.5 m','Pass ground level.']]),[
    Q('A balance changes by −1.5 coins each day for four days. What is the total change?','−6 coins',['6 coins','−2.5 coins','−5.5 coins'],'Four equal decreases give 4 × (−1.5) = −6.'),
    Q('The difference between +2°C and −3.5°C is how many degrees?','5.5',['1.5','−1.5','6.5'],'Compute 2 − (−3.5) = 2 + 3.5.')
  ]);
  lesson('g7-equations',4,'The Ferry Contract','7.EE','Use equivalent expressions and solve multistep equations and inequalities.','g6-equations g7-signed','g8-systems',[
    'A ferry charges 5 coins to book and 3 per rider. A 20-coin budget pays the fee first, then covers five riders.',
    'Make a bar with one fixed segment of length 5 and x equal 3-coin segments. Fit the complete bar inside a 20-coin budget.',
    'For 5 + 3x ≤ 20, subtract 5 then divide by 3 to get x ≤ 5. Multiplying or dividing an inequality by a negative reverses its direction.'
  ],M('balance',3,5,'Compare a ferry bill with a 20-coin budget.','Riders',[[3,'14 coins','Within budget'],[5,'20 coins','Exactly the budget'],[6,'23 coins','Above budget']]),[
    Q('A cart costs 4 coins plus 2 coins per mile. How many miles cost exactly 18 coins?','7 miles',['9 miles','11 miles','5 miles'],'Solve 4 + 2m = 18 by subtracting 4, then dividing 14 by 2.'),
    Q('Which condition is equivalent to −2x < 8?','x > −4',['x < −4','x > 4','x < 4'],'Dividing by −2 reverses the comparison and gives x > −4.')
  ]);
  lesson('g7-scale',5,'The Architect’s Pavilion','7.G','Use scale, angle relationships, cross sections and circle measures.','g6-nets g7-proportion','g8-transform g10-circles',[
    'A model pavilion built at twice the old scale has sides twice as long. Its floor needs four copies of the original floor covering.',
    'Stretch a rectangle by a factor of two in both directions. Its grid changes from one original rectangle to two rows of two.',
    'Scaling by k multiplies lengths by k and areas by k². For a circle, circumference is 2πr and area is πr².'
  ],M('area',2,3,'Enlarge a 2 by 3 model floor.','Scale factor',[[1,'Area 6','2 × 3'],[2,'Area 24','4 × 6'],[3,'Area 54','6 × 9']]),[
    Q('A circular pond has radius 4 m. How far around is it?','8π m',['4π m','16π m','2π m'],'Circumference is 2π times radius, or 8π meters.'),
    Q('Slice a cube with a plane parallel to its base and between base and top. What is the cross section?','A square',['A circle','A triangle','A pentagon'],'The cut passes through the four side faces in four equal segments at right angles.')
  ]);
  lesson('g7-sampling',2,'Survey the Ferry Fleet','7.SP.A–B','Use random samples and variability to infer and compare populations.','g6-data','g11-inference',[
    'To estimate the fleet’s average wait, draw ticket numbers from all operating hours. Asking only the first morning boat misses busy afternoons.',
    'Plot sample medians from several random samples. Their spread shows how estimates vary even when selection is fair.',
    'A random sample supports generalization to its population. Compare centers alongside within-group variability to judge whether a difference is substantial.'
  ],M('plot',3,2,'Use the share in each random sample of 20 riders to estimate a fleet share.','Sample',[['A','40% prefer mornings','8 of 20 riders'],['B','50% prefer mornings','10 of 20 riders'],['C','45% prefer mornings','9 of 20 riders']]),[
    Q('Which sample best estimates opinion across the entire fleet?','Random tickets drawn from the full day',['First five morning riders','Only captains','Only riders who complain'],'Sampling from all tickets gives each ticket a chance of selection.'),
    Q('A random sample of 40 crew members includes 10 cooks. Estimate the cooks in a crew of 200.','50',['10','40','80'],'The sample fraction is 10/40 = 1/4. One quarter of 200 is 50.')
  ]);
  lesson('g7-chance',6,'The Spinner Arcade','7.SP.C','Model chance with sample spaces and compare predictions with experiments.','g6-ratios g6-data','g10-probability',[
    'Spin a wheel with eight equal sectors, three green. A green win is possible on three of the eight equally likely outcomes.',
    'List outcomes for two spins in a grid. One axis shows the first spin and the other shows the second. Count cells matching your event.',
    'For equally likely outcomes, P(event) = favorable outcomes / total outcomes. As trials accumulate, the experimental fraction tends to settle near its model probability.'
  ],M('fraction',3,8,'A fair wheel has eight equal sectors.','Green sectors',[[1,'1/8','One winning sector.'],[3,'3/8','Three winning sectors.'],[6,'3/4','Six winning sectors.']]),[
    Q('A fair six-sided die is rolled. What is the probability of a number above 4?','1/3',['1/6','1/2','2/3'],'Two of six faces, 5 and 6, qualify.'),
    Q('A fair coin is flipped twice. What is the chance of exactly one head?','1/2',['1/4','3/4','1'],'HT and TH qualify out of the four equally likely ordered outcomes.')
  ]);

  lesson('g7-angles',5,'The Hinged Footbridge','7.G.B.5','Use complementary, supplementary, vertical and adjacent angles to solve for unknowns.','g7-equations g7-scale','g8-angle-proof',[
    'Two intersecting footpaths create four corners. If one corner measures 65°, a straight walk spanning it and its neighbor sweeps a half-turn.',
    'Outline the X formed by the paths. Adjacent angles forming a straight line sum to 180°. The angle directly across from the first has the same measure.',
    'Vertical angles are equal. A pair forming a straight angle is supplementary and sums to 180°. Complementary angles sum to 90°.'
  ],M('angle',65,115,'Intersect two straight paths and read the neighboring angle.','First angle',[['40°','Neighbor 140°','Together they form a straight angle.'],['65°','Neighbor 115°','The opposite angle is 65°.'],['90°','Neighbor 90°','All four angles are right angles.']]),[
    Q('An angle and its complement differ in size. If the first is 37°, how large is its complement?','53°',['143°','37°','63°'],'Complementary angles sum to 90°, so subtract 37.'),
    Q('Two vertical angles measure 3x + 5 degrees and 50 degrees. What is x?','15',['5','45','25'],'Vertical angles agree. Solve 3x + 5 = 50.')
  ]);

  lesson('g8-roots',1,'The Irrational Trail','8.NS','Locate square roots and distinguish rational and irrational numbers.','g6-integers','g8-distance g11-radicals',[
    'A square tile with area 2 m² has side √2 m. No fraction of whole meters describes that side exactly, but 1.4 m gives a close measurement.',
    'Build squares of area 1 and 4. A square of area 2 must have a side between 1 and 2. Testing 1.4 and 1.5 narrows the interval.',
    'A rational number is a quotient of integers with nonzero denominator. Its decimal terminates or repeats. √2 is irrational, with a nonterminating, nonrepeating decimal.'
  ],M('area',2,2,'Bracket the side length of a square with area 2.','Test side',[['1.4','Area 1.96','The side is a little longer.'],['1.41','Area 1.9881','Still just below 2.'],['1.42','Area 2.0164','The side is shorter than 1.42.']]),[
    Q('Which interval contains √30?','5 to 6',['4 to 5','6 to 7','14 to 16'],'25 < 30 < 36, so the positive root is between 5 and 6.'),
    Q('Which number is irrational?','√7',['√49','0.333… (3 repeats)','−5/8'],'Seven is not a perfect square. Its square root is irrational.')
  ]);
  lesson('g8-exponents',1,'Starlight Notation','8.EE.A','Use integer exponent rules and scientific notation across scales.','g6-expressions g6-decimals','g9-exponential g11-radicals',[
    'Observatory records use 3 × 10⁶ for three million meters. Scientific notation makes the scale visible before you compare distances.',
    'Along a powers-of-ten staircase, each step down divides by ten. Continuing below 10⁰ = 1 explains why 10⁻² = 0.01.',
    'For a nonzero base, aᵐaⁿ = aᵐ⁺ⁿ and a⁻ⁿ = 1/aⁿ. Scientific notation uses a coefficient of magnitude at least 1 and less than 10.'
  ],M('line',3,2,'Keep the coefficient 3 and change the power of ten.','Power',[['−2','0.03','Three hundredths'],['0','3','Three ones'],['4','30,000','Three ten-thousands']]),[
    Q('A speck is 0.00042 m wide. Which is its scientific notation?','4.2 × 10⁻⁴',['42 × 10⁻⁴','4.2 × 10⁴','4.2 × 10⁻³'],'Moving the decimal four places right requires a factor of ten to the power −4.'),
    Q('Simplify (2 × 10³)(3 × 10⁴).','6 × 10⁷',['6 × 10¹²','5 × 10⁷','6 × 10¹'],'Multiply 2 by 3, then add exponents for factors with base 10.')
  ]);
  lesson('g8-slope',4,'Climb the Ridge','8.EE.B','Measure slope as a constant rate and interpret the intercept.','g7-proportion g7-signed','g8-systems g9-linear',[
    'A tank starts with 5 liters and gains 2 liters each minute. Every minute brings the same change, wherever you start timing.',
    'On a graph of volume against time, draw right triangles between pairs of points. Their rise/run is always 2 liters per minute.',
    'For a nonvertical line, slope m = (y₂ − y₁)/(x₂ − x₁). In y = mx + b, b is the output at input zero.'
  ],M('plot',2,5,'A tank starts at 5 L and fills at 2 L/min.','Minutes',[[0,'5 L','The initial value.'],[2,'9 L','A gain of four liters.'],[5,'15 L','A gain of ten liters.']]),[
    Q('A trail rises 30 m over a horizontal run of 150 m. What is its slope?','1/5',['5','1/6','30'],'Rise divided by run is 30/150 = 1/5.'),
    Q('The points (0, 4) and (2, 10) are on a line. Which rule fits?','y = 3x + 4',['y = 4x + 3','y = 6x + 4','y = 3x + 10'],'The intercept is 4 and the rise of 6 over a run of 2 gives slope 3.')
  ]);
  lesson('g8-systems',4,'Where Two Routes Meet','8.EE.C','Solve linear equations and locate simultaneous solutions of linear systems.','g7-equations g8-slope','g9-linear g11-systems',[
    'One guide charges 6 coins plus 2 per hour. A second charges 3 coins per hour. Their prices agree after six hours.',
    'Sketch each cost as a line. At their crossing, the same hour gives the same total price for both guides.',
    'Solve 6 + 2h = 3h to get h = 6, then substitute to get cost 18. Parallel distinct lines have no common solution. Identical lines share every point.'
  ],M('plot',2,6,'Compare guide A (6 + 2h) with guide B (3h).','Hours',[[3,'A 12 · B 9','B costs less.'],[6,'A 18 · B 18','The two plans meet.'],[8,'A 22 · B 24','A costs less.']]),[
    Q('At which point do y = 2x + 1 and y = x + 4 meet?','(3, 7)',['(1, 3)','(4, 9)','(3, 6)'],'Set the expressions equal to get x = 3. Both rules then give y = 7.'),
    Q('How many solutions does 3(x + 2) = 3x + 6 have?','Every real x',['Exactly one','Exactly two','None'],'Distribution gives identical expressions on both sides for every real x.')
  ]);
  lesson('g8-functions',4,'The Function Machine','8.F','Identify functions and compare how their outputs change.','g6-equations g8-slope','g9-features',[
    'A fare schedule lists exactly one price for each passenger count. Different counts may have the same price and still follow a function.',
    'Draw arrows from each input card to an output card. A single input pointing to two different prices would make the schedule ambiguous.',
    'A function assigns one output to each input in its domain. A linear function has constant output differences over equal input steps.'
  ],M('plot',2,1,'This schedule charges one coin plus two per rider.','Riders',[[0,'1 coin','Starting fee'],[1,'3 coins','Two coins more'],[3,'7 coins','Two further riders add four coins.']]),[
    Q('Which table violates the function rule?','(2, 4), (2, 7)',['(1, 3), (2, 3)','(1, 1), (2, 4)','(3, 2), (4, 2)'],'One input, 2, is assigned two different outputs.'),
    Q('For inputs 0, 1, 2, which outputs suggest a constant rate?','3, 7, 11',['1, 2, 4','2, 3, 5','0, 1, 4'],'Two equal input steps each change the output by four.')
  ]);
  lesson('g8-transform',5,'Mirrorbridge Motions','8.G.A','Describe congruence and similarity using transformations.','g7-scale 5-coordinates','g10-congruence g10-similarity',[
    'Turn a tile to fit a mosaic or slide it into place. It keeps all its lengths and angles. Enlarging the whole design changes lengths together.',
    'Trace a shape on transparent paper. Sliding, turning and flipping preserve its fit. Dilation sends points away from a center along rays.',
    'Translations, rotations and reflections preserve distance. A dilation with positive scale k multiplies distances by k. Similar figures permit both kinds of transformations.'
  ],M('plot',2,1,'Transform the marker P = (2, 1).','Motion',[['Slide right 3','(5, 1)','Add 3 to x.'],['Reflect in y-axis','(−2, 1)','Negate x.'],['Dilate ×2 at origin','(4, 2)','Multiply both coordinates by 2.']]),[
    Q('A 90° counterclockwise turn about the origin moves (3, 0) to which point?','(0, 3)',['(0, −3)','(−3, 0)','(3, 3)'],'A point on the positive horizontal axis turns onto the positive vertical axis.'),
    Q('Dilating a 5 cm side by a positive scale factor of 3 produces what length?','15 cm',['8 cm','5/3 cm','25 cm'],'All lengths are multiplied by the scale factor.')
  ]);
  lesson('g8-distance',5,'The Diagonal Shortcut','8.G.B','Use the Pythagorean theorem and its converse in coordinate geometry.','g8-roots g6-integers','g10-coordinates g10-trig',[
    'Travel 3 km east and 4 km north. A straight return crosses the diagonal of a right triangle and measures 5 km.',
    'Build outward squares on the three sides. For a right triangle, the areas of the two leg squares together equal the area of the square on the hypotenuse.',
    'If a and b are perpendicular legs and c is the hypotenuse, a² + b² = c². Differences in x and y give legs for a coordinate distance.'
  ],M('area',3,4,'Compare the squares of the three side lengths.','Right-triangle legs',[['3, 4','Hypotenuse 5','9 + 16 = 25'],['5, 12','Hypotenuse 13','25 + 144 = 169'],['8, 15','Hypotenuse 17','64 + 225 = 289']]),[
    Q('How long is the diagonal of a 6 m by 8 m rectangular field?','10 m',['14 m','7 m','48 m'],'The diagonal is √(36 + 64) = 10 meters.'),
    Q('Which side lengths form a right triangle?','7, 24, 25',['3, 4, 6','5, 6, 7','4, 4, 5'],'49 + 576 = 625, exactly the square of 25.')
  ]);
  lesson('g8-solids',5,'Towers and Domes','8.G.C','Calculate and compare cylinder, cone and sphere volumes.','g6-nets g7-scale','g10-solids',[
    'Pour sand from a cone into a cylinder with the same circular base and height. Three full cones fill the cylinder.',
    'View a cylinder as stacked disks. Their fixed area times the stack height gives the volume. A cone tapers, reducing its volume to one third.',
    'For radius r and height h, V(cylinder) = πr²h and V(cone) = πr²h/3. For a sphere, V = 4πr³/3.'
  ],M('solid',3,6,'Compare solids of radius 3. The cylinder and cone are 6 units high.','Solid',[['Cylinder','54π cubic units','π × 9 × 6'],['Cone','18π cubic units','One third of the cylinder'],['Sphere','36π cubic units','4π × 27 / 3']]),[
    Q('A cylindrical cistern has radius 2 m and height 5 m. What is its volume?','20π m³',['10π m³','25π m³','4π m³'],'Base area is 4π square meters. Multiply by height 5.'),
    Q('A cone shares the base and height of a 90 cm³ cylinder. What is the cone’s volume?','30 cm³',['90 cm³','45 cm³','270 cm³'],'The matching cone occupies one third of the cylinder’s volume.')
  ]);
  lesson('g8-association',2,'Tracks in the Scatterplot','8.SP','Describe associations between paired variables and compare relative frequencies.','g6-data g8-slope','g9-data',[
    'Plot the pack weight and time for each hike. A rising cloud suggests heavier packs are associated with longer times in this sample.',
    'Imagine a line through the center of the cloud. Look for direction, clusters, outliers, and how tightly the cloud follows the line.',
    'A fitted line predicts a response for a given input. For categorical data, compare conditional relative frequencies within groups. Association alone does not establish cause.'
  ],M('plot',2,10,'A fitted hike model predicts time = 10 + 2 × pack weight.','Weight (kg)',[[1,'12 min','Model prediction'],[3,'16 min','Model prediction'],[5,'20 min','Observed 23 min lies 3 min above prediction.']]),[
    Q('A fitted model is t = 12 + 3w. What does 3 mean when w is kg and t is minutes?','3 more predicted minutes per extra kg',['A 3-minute starting time','3 kg per minute','A 12-minute delay per kg'],'The slope measures change in predicted time per unit of pack weight.'),
    Q('12 of 20 walkers and 9 of 10 cyclists wear bright gear. Which group has the higher rate?','Cyclists, at 90%',['Walkers, at 60%','Both are at 75%','Walkers, at 90%'],'Compare rates within the two groups. 9/10 exceeds 12/20.')
  ]);

  lesson('g8-angle-proof',5,'The Parallel Passage','8.G.A.5','Explain transversal angles and the triangle angle-sum theorem.','g7-angles g8-transform','g10-congruence',[
    'A straight road crosses two parallel fences. At each crossing the road meets the fence at the same angle because the fences point in the same direction.',
    'Draw a line through a triangle’s top vertex parallel to its base. Alternate-interior-angle pairs place copies of the two base angles next to the top angle on a straight line.',
    'The three interior angles of a Euclidean triangle sum to 180°. An exterior angle equals the sum of the two remote interior angles.'
  ],M('angle',50,60,'In a triangle one base angle is 50°. Change the other base angle.','Second base angle',[['40°','Vertex 90°','180 − 50 − 40'],['60°','Vertex 70°','180 − 50 − 60'],['90°','Vertex 40°','180 − 50 − 90']]),[
    Q('Two interior angles of a triangle are 48° and 72°. Find the third.','60°',['120°','48°','90°'],'Subtract the two known angles from 180°.'),
    Q('A transversal meets two parallel lines. One alternate interior angle is 64°. What is its partner?','64°',['116°','32°','128°'],'Alternate interior angles are equal when the two lines are parallel.')
  ]);

  lesson('g9-units',2,'The Engineer’s Estimate','HSN-Q','Choose units, define variables and match precision to measurements.','g6-decimals g8-exponents','g10-model',[
    'To estimate tank refill time, record volume in liters and pump rate in liters per minute. Dividing volume by rate leaves minutes.',
    'Write unit labels on each conversion card. Arrange cards so that the starting units cancel and the target units remain.',
    'For positive rate r, time t = V/r. A model’s reported precision should reflect the accuracy of its inputs and the uncertainty in its assumptions.'
  ],M('plot',3,1,'A steady pump delivers 4 liters per minute.','Tank volume',[[12,'3 min','12 L ÷ (4 L/min)'],[30,'7.5 min','30 L ÷ (4 L/min)'],[50,'12.5 min','50 L ÷ (4 L/min)']]),[
    Q('A belt moves 180 meters in 3 minutes. What is its speed in meters per second?','1 m/s',['60 m/s','3 m/s','180 m/s'],'Three minutes is 180 seconds. Divide 180 meters by 180 seconds.'),
    Q('A path length is measured to the nearest meter as 87 m. Which reported length reflects that precision?','87 m',['87.00000 m','Exactly 87.00 m','87.0000001 m'],'The measurement records whole meters. Extra decimal places imply unsupported precision.')
  ]);
  lesson('g9-linear',4,'The Supply Boundary','HSA-CED · HSA-REI','Create and solve linear constraints and justify equation steps.','g8-systems g8-slope','g12-optimize',[
    'A wagon carries at most 24 kg. An x-count of 3 kg crates and a y-count of 2 kg sacks must together weigh at most 24 kg.',
    'Graph the line 3x + 2y = 24. Test (0,0) to choose the affordable side, and keep only nonnegative grid points when counting whole items.',
    'Translate maximum to ≤. Adding equal quantities to both sides preserves equivalence. Feasible solutions satisfy every constraint simultaneously.'
  ],M('balance',3,2,'A wagon can hold 24 kg. Each crate is 3 kg and each sack 2 kg.','Crates',[[0,'At most 12 sacks','24 kg left for sacks'],[4,'At most 6 sacks','12 kg left'],[8,'0 sacks','All 24 kg used']]),[
    Q('A 24 kg wagon already holds four 3 kg crates. How many 2 kg sacks can it still take?','6',['4','8','12'],'Subtract 12 kg, then divide the remaining 12 kg by 2.'),
    Q('Which equation step always preserves the same set of solutions?','Add 4 to both sides',['Multiply both sides by zero','Square both sides','Drop every negative sign'],'Adding 4 is reversible by subtracting 4. The other transformations can change the solution set.')
  ]);
  lesson('g9-factoring',4,'The Garden Expansion','HSA-SSE · HSA-APR','Interpret expressions and factor polynomials using structure.','g6-expressions g6-factors','g9-quadratics g11-polynomials',[
    'A garden has side lengths x + 2 and x + 3. Expanding its area breaks the garden into an x-by-x square, two strips and a corner.',
    'Split the rectangle into four regions labeled x², 2x, 3x and 6. Add the two strips to get 5x.',
    'The area forms (x + 2)(x + 3) and x² + 5x + 6 are equivalent. Factoring reverses multiplication by finding factors whose product recreates all terms.'
  ],M('area',2,3,'Compare factored and expanded garden area.','x',[[1,'12 units²','3 × 4 = 1 + 5 + 6'],[2,'20 units²','4 × 5 = 4 + 10 + 6'],[4,'42 units²','6 × 7 = 16 + 20 + 6']]),[
    Q('Which expression equals x² + 7x + 12?','(x + 3)(x + 4)',['(x + 2)(x + 6)','(x + 1)(x + 12)','(x − 3)(x − 4)'],'The constants multiply to 12 and add to 7.'),
    Q('Factor 9a² − 16.','(3a − 4)(3a + 4)',['(9a − 4)(a + 4)','(3a − 4)²','(3a + 4)²'],'It is the difference (3a)² − 4². The cross terms in the conjugate product cancel.')
  ]);
  lesson('g9-features',4,'Reading a Journey Graph','HSF-IF','Interpret domain, intercepts, extrema, and average rates in context.','g8-functions g8-slope','g11-compose g12-derivative',[
    'A balloon log gives altitude at each minute. Read when it leaves the ground, when it reaches its peak, and when it returns.',
    'Trace a curve from left to right. Rising stretches mean height increases. A horizontal secant between two points marks zero average change over that interval.',
    'The average rate on [a,b] is (f(b) − f(a))/(b − a). Choose a domain consistent with the physical event, such as the time between release and landing.'
  ],M('plot',2,4,'A balloon follows h(t) = 4t − t² from release to landing.','Time',[[0,'0 m','Release'],[1,'3 m','Rising'],[2,'4 m','Peak'],[3,'3 m','Falling'],[4,'0 m','Landing']]),[
    Q('A balloon rises from 12 m at 2 min to 24 m at 5 min. What is its average rate?','4 m/min',['6 m/min','12 m/min','2.4 m/min'],'The height change is 12 meters across 3 minutes.'),
    Q('A ticket machine outputs a total for the number of tickets purchased. Which input domain fits?','Nonnegative integers',['All real numbers','Negative integers','All fractions between 0 and 1'],'Tickets are counted in whole units and the count cannot be negative.')
  ]);
  lesson('g9-quadratics',4,'The Parabolic Arch','HSA-REI.B · HSF-IF.C','Connect quadratic roots, a vertex and equivalent representations.','g9-factoring g9-features','g11-complex g10-coordinates',[
    'An arch rises from ground at x = 0, peaks halfway across, and reaches ground at x = 6. Its height can be modeled by x(6 − x).',
    'Plot pairs equally spaced from x = 3. Their heights match. The top point (3,9) lies on the axis of symmetry.',
    'The same model is −x² + 6x = −(x − 3)² + 9. Factored form shows zeros and vertex form shows the extremum. The quadratic formula solves ax² + bx + c = 0 for a ≠ 0.'
  ],M('plot',3,9,'Trace the arch h = x(6 − x).','Position',[[0,'0 m','Left support'],[1,'5 m','Rising'],[3,'9 m','Highest point'],[5,'5 m','Symmetric point'],[6,'0 m','Right support']]),[
    Q('A glider height is h = −(t − 4)² + 16. When does it reach its maximum?','At t = 4',['At t = 16','At t = 0','At t = −4'],'The squared term is smallest at zero, which occurs when t is 4.'),
    Q('Solve x² − 5x + 6 = 0.','x = 2 or 3',['x = −2 or −3','x = 1 or 6','x = 5 or 6'],'Factor as (x − 2)(x − 3). A product is zero when either factor is zero.')
  ]);
  lesson('g9-exponential',4,'The Doubling Vault','HSF-LE','Distinguish repeated addition from repeated multiplication.','g7-percent g8-exponents','g11-log g12-series',[
    'Vault A gains 3 coins daily. Vault B doubles daily. Equal additions create steady growth, while repeated doubling changes the size of each new gain.',
    'Plot equal input steps. A linear table has equal differences. An exponential table with positive outputs has equal ratios.',
    'A discrete growth model is A(t) = A₀bᵗ. The initial quantity is A₀. A factor 0 < b < 1 gives decay, and b > 1 gives growth for A₀ > 0.'
  ],M('plot',2,3,'Start with three coins and double at the end of each day.','Days',[[0,'3 coins','Initial value'],[1,'6 coins','Multiply by 2'],[2,'12 coins','Multiply by 2 again'],[3,'24 coins','Three doublings']]),[
    Q('A 500-unit stock loses 10% per week. Which model gives its size after t weeks?','500(0.9)ᵗ',['500 − 10t','500(1.1)ᵗ','500(0.1)ᵗ'],'Each week retains 90% of the previous stock.'),
    Q('For inputs 0, 1, 2, 3, which positive outputs follow one exponential rule?','4, 12, 36, 108',['4, 8, 12, 16','4, 9, 16, 25','4, 8, 20, 48'],'Each successive output is three times the preceding one.')
  ]);
  lesson('g9-sequences',4,'Beacon by Beacon','HSF-BF.A · HSF-IF.A','Represent arithmetic and geometric sequences explicitly and recursively.','5-patterns g9-exponential','g12-series',[
    'Lay five stones around the first beacon and three more than the previous count around each later beacon. A recursive rule tells a builder what to do next.',
    'Plot beacon number against its stone count using separate dots. Skipping ahead from beacon 1 to beacon n adds the same difference n − 1 times.',
    'An arithmetic sequence has aₙ = a₁ + (n − 1)d. A geometric sequence has aₙ = a₁rⁿ⁻¹. State the starting index and first term for a recursive rule.'
  ],M('line',5,3,'Build a trail starting with 5 stones and adding 3 at each beacon.','Beacon',[[1,'5 stones','Start'],[2,'8 stones','5 + 3'],[4,'14 stones','5 + 3 × 3'],[8,'26 stones','5 + 7 × 3']]),[
    Q('A sequence starts at 7 and adds 4 each term. What is term 6?','27',['31','24','11'],'There are five additions between terms 1 and 6, giving 7 + 5 × 4.'),
    Q('What recursion describes 2, 6, 18, 54, …?','Start at 2 and triple the last term',['Start at 2 and add 4','Start at 6 and triple the last term','Start at 2 and square the last term'],'The ratio between every two successive terms is 3.')
  ]);
  lesson('g9-data',2,'The Forecast Desk','HSS-ID','Compare distributions, interpret fitted lines and inspect residuals.','g8-association g6-data','g11-inference',[
    'A forecast predicts that a ferry will take 20 minutes. An actual trip taking 24 minutes leaves a positive residual of 4 minutes.',
    'Plot residuals above and below zero. A curved pattern suggests the fitted straight line misses a systematic feature of the data.',
    'Residual = observed − predicted. Correlation describes strength and direction of linear association. To compare distributions, examine center, spread and shape together.'
  ],M('plot',2,10,'The forecast is 20 minutes on this route.','Actual trip',[[16,'Residual −4 min','Faster than predicted'],[20,'Residual 0','Prediction matches'],[24,'Residual +4 min','Slower than predicted']]),[
    Q('A model predicts 35 riders; 29 board. What is the residual?','−6',['6','64','−64'],'Observed minus predicted is 29 − 35 = −6.'),
    Q('Which correlation indicates the strongest linear association?','−0.92',['0.60','−0.25','0.10'],'Strength depends on absolute magnitude. The negative sign shows direction.')
  ]);

  lesson('g9-piecewise',4,'The Harbor Parking Meter','HSF-IF.C.7b','Read and create piecewise functions and distinguish endpoint inclusion.','g9-features g6-equations','g11-compose g12-limits',[
    'A harbor charges four coins for any positive stay up to two hours, then two coins per additional hour prorated continuously. The pricing rule changes at two hours.',
    'Draw a horizontal segment up to two hours and a rising line after it. Filled and open endpoints show which rule owns each boundary.',
    'For 0 < t ≤ 2, C(t) = 4. For t > 2, C(t) = 4 + 2(t−2). Absolute value is another piecewise rule, |x| = x for x ≥ 0 and −x for x < 0.'
  ],M('plot',2,4,'A stay through two hours costs four coins. Extra time costs two coins per hour.','Parking time',[[1,'4 coins','First pricing interval'],[2,'4 coins','End of the flat rate'],[2.5,'5 coins','Half an extra hour'],[4,'8 coins','Two extra hours']]),[
    Q('A delivery rule charges 3 coins for 0 < w ≤ 5 kg and 6 coins for w > 5 kg. What is charged at exactly 5 kg?','3 coins',['6 coins','4.5 coins','No defined charge'],'The ≤ sign places weight 5 in the first interval.'),
    Q('Which expression represents |x − 2| on the interval x < 2?','2 − x',['x − 2','x + 2','−x − 2'],'Here x − 2 is negative, so its absolute value is its opposite.')
  ]);

  lesson('g10-congruence',5,'The Matched Gatehouses','HSG-CO','Prove triangle congruence using rigid motions and sufficient measurements.','g8-transform','g10-construction g10-similarity',[
    'Two carpenters build triangular braces using two fixed sides and the angle between them. Their braces will fit the same opening.',
    'Slide one vertex onto its partner, rotate one side into place, then reflect if needed. The included angle and second side fix the third vertex.',
    'SSS, SAS and ASA give sufficient congruence criteria. Once congruence is established, corresponding parts are equal. AAA specifies shape but leaves size open.'
  ],M('angle',60,3,'Challenge a proposed triangle congruence argument.','Known measurements',[['Three matching sides','SSS guarantees congruence','A rigid motion aligns corresponding vertices.'],['Two sides + included angle','SAS guarantees congruence','The angle fixes the opening between the sides.'],['Three matching angles','Scale is undetermined','A larger similar triangle satisfies the same angles.']]),[
    Q('Both triangles have sides of 4, 5 and 6 cm. Which congruence argument applies?','SSS',['AAA','SAS without any angle','Equal perimeters alone'],'All three corresponding side lengths agree.'),
    Q('A proof establishes ΔABC ≅ ΔDEF in that order. Which side equals BC?','EF',['DE','DF','AB in every triangle'],'B corresponds to E and C to F, so BC corresponds to EF.')
  ]);
  lesson('g10-construction',5,'The Compass Workshop','HSG-CO.D','Explain and justify perpendicular bisectors and angle constructions.','g10-congruence','g10-circles',[
    'A well must sit equally far from two gatehouses. A surveyor marks two points equidistant from both gates and stretches a string through those points.',
    'With identical compass openings wider than half the gate separation, draw arcs centered on each gate. Connect the two arc intersections.',
    'Each intersection lies at equal distances from the segment endpoints. The line through them is the perpendicular bisector, the locus of all such points.'
  ],M('line',4,2,'Gates stand at (−2,0) and (2,0). Test proposed well sites.','Site',[['(0, 0)','2 units from each','The midpoint lies on the bisector.'],['(0, 3)','√13 from each','Any point on x = 0 is equidistant.'],['(1, 0)','3 units and 1 unit','This site lies off the bisector.']]),[
    Q('Where can a point equally distant from A and B lie?','Anywhere on the perpendicular bisector of AB',['Only at the midpoint','Anywhere on line AB','Only at A or B'],'The perpendicular bisector is exactly the set of points equidistant from the endpoints.'),
    Q('For a 10 cm segment, which compass opening lets equal-radius circles at its ends meet at two points?','6 cm',['5 cm','4 cm','2 cm'],'The radius must exceed half the segment. At 5 cm the circles touch at a single point.')
  ]);
  lesson('g10-similarity',5,'Shadow Surveyors','HSG-SRT.A–B','Prove similarity and calculate unknown lengths from corresponding sides.','g8-transform g10-congruence','g10-trig',[
    'At the same time on level ground, a staff and a tower make equal sun angles. Their heights scale in the same ratio as their shadows.',
    'Draw the two right triangles with matching angles in the same orientation. A dilation expands the smaller outline to the larger one.',
    'AA establishes similarity. Keep the order of corresponding sides consistent when setting up a proportion. Scaling lengths by k scales areas by k².'
  ],M('area',2,3,'A 2 m staff casts a 3 m shadow. Use the same sun angle.','Tower shadow',[[6,'Height 4 m','Double the staff triangle.'],[9,'Height 6 m','Triple the staff triangle.'],[15,'Height 10 m','Scale the staff triangle by five.']]),[
    Q('A 1.5 m pole has a 2 m shadow. A tower’s shadow is 12 m. Find its height.','9 m',['16 m','8 m','18 m'],'The tower triangle has scale 12/2 = 6, so its height is 6 × 1.5.'),
    Q('Similar plots have corresponding lengths in a 2:5 ratio. What is the smaller-to-larger area ratio?','4:25',['2:5','4:10','8:125'],'Area scales in two independent length directions, giving the square of the length ratio.')
  ]);
  lesson('g10-trig',5,'Sight the Summit','HSG-SRT.C','Use sine, cosine and tangent to solve right-triangle problems.','g10-similarity g8-distance','g11-trig g10-circles',[
    'A surveyor measures the angle up to a summit and the horizontal distance to its base. Tangent connects that distance to the vertical rise.',
    'Choose the reference angle before naming the opposite and adjacent legs. The hypotenuse always faces the right angle.',
    'For an acute angle θ in a right triangle, sin θ = opposite/hypotenuse, cos θ = adjacent/hypotenuse, and tan θ = opposite/adjacent.'
  ],M('angle',3,4,'A 3–4–5 triangle has a reference angle opposite its 3-unit leg.','Ratio',[['Sine','3/5','Opposite over hypotenuse'],['Cosine','4/5','Adjacent over hypotenuse'],['Tangent','3/4','Opposite over adjacent']]),[
    Q('A ramp rises 5 m and has a horizontal run of 12 m. What is the tangent of its angle above horizontal?','5/12',['5/13','12/13','12/5'],'Use vertical rise over horizontal run.'),
    Q('A 10 m rope makes a 30° angle with level ground. How high is its upper end if its lower end is on the ground?','5 m',['10 m','5√3 m','20 m'],'Height is the opposite side, so it equals 10 sin(30°) = 5.')
  ]);
  lesson('g10-circles',5,'Around the Moon Dial','HSG-C','Use circle theorems, radian measure, arc length and sector area.','g7-scale g10-construction','g11-trig g10-coordinates',[
    'A clock hand sweeps out a slice of its face. A quarter-turn traces a quarter of the circumference and covers a quarter of the face.',
    'Unroll an arc into a straight segment. Measuring its length in units of the radius gives its angle in radians.',
    'For θ in radians, arc length is rθ and sector area is r²θ/2. An inscribed angle has half the measure of its intercepted arc in degrees.'
  ],M('angle',6,90,'Sweep a dial of radius 6 units.','Central angle',[['60°','Arc 2π · sector 6π','One sixth of the circle'],['90°','Arc 3π · sector 9π','One quarter of the circle'],['180°','Arc 6π · sector 18π','One half of the circle']]),[
    Q('A wheel of radius 5 cm turns through 2 radians. How far does a point on the rim travel?','10 cm',['2.5 cm','20π cm','25 cm'],'Arc length is rθ, giving 5 × 2 = 10.'),
    Q('An inscribed angle intercepts an 80° arc. How large is the inscribed angle?','40°',['80°','160°','20°'],'Its vertex lies on the circle, so the angle measures half its intercepted arc.')
  ]);
  lesson('g10-coordinates',5,'The Mapmaker’s Proof','HSG-GPE','Use coordinates to prove geometry claims and write conic equations.','g8-distance g9-quadratics','g12-conics',[
    'Map a watchtower’s coverage by collecting locations exactly 5 km from its base. The boundary points all satisfy the same distance rule.',
    'A point (x,y) and a center (h,k) form a right triangle with legs x − h and y − k. The fixed hypotenuse is the circle’s radius.',
    'A circle with center (h,k) and radius r has equation (x − h)² + (y − k)² = r². Slopes, midpoints and distances also provide coordinate proofs.'
  ],M('plot',3,4,'Test points relative to the circle centered at (0,0) with radius 5.','Point',[['(3, 4)','On the circle','3² + 4² = 25'],['(1, 2)','Inside','1² + 2² = 5, less than 25'],['(5, 3)','Outside','5² + 3² = 34, more than 25']]),[
    Q('Which equation describes a circle centered at (2, −1) with radius 3?','(x − 2)² + (y + 1)² = 9',['(x + 2)² + (y − 1)² = 3','(x − 2)² + (y + 1)² = 3','x² + y² = 9'],'Subtract each center coordinate and square the radius.'),
    Q('What is the midpoint of a trail from (−2, 1) to (6, 5)?','(2, 3)',['(4, 6)','(8, 4)','(2, 2)'],'Average coordinates separately to obtain ((−2 + 6)/2, (1 + 5)/2).')
  ]);
  lesson('g10-solids',5,'The Model City','HSG-GMD','Analyze solid scaling, cross sections and volumes.','g8-solids g10-similarity','g10-model g12-integral',[
    'If a model building triples each dimension, its usable volume grows by a factor of 27. Three directions contribute to the change.',
    'Stack identical layers of cubes. A 3 by 3 footprint gives nine cubes per layer, and three layers give 27 cubes.',
    'Under uniform scale k, surface area scales by k² and volume by k³. Equal-height solids whose cross sections at every level have equal area have equal volumes.'
  ],M('solid',3,3,'Increase the edge length of a cube.','Edge length',[[1,'Surface 6 · volume 1','Six 1×1 faces and one unit cube.'],[2,'Surface 24 · volume 8','Six 2×2 faces and two layers of four cubes.'],[3,'Surface 54 · volume 27','Six 3×3 faces and three layers of nine cubes.']]),[
    Q('A model tower is scaled by a factor of 4 in every direction. By what factor does its volume grow?','64',['4','16','12'],'Volume gains one factor of four for each of three dimensions.'),
    Q('Revolve a filled rectangle about one of its sides. Which solid is swept out?','A cylinder',['A cone','A sphere','A square pyramid'],'Slices perpendicular to the axis sweep disks of equal radius along the height.')
  ]);
  lesson('g10-model',2,'Plan the Reservoir','HSG-MG','Model a site with geometry, units, density and explicit assumptions.','g9-units g10-solids','g12-optimize',[
    'Estimate the water capacity of a pond using footprint area times mean depth. If the floor slopes, measuring several depths improves the estimate.',
    'Divide the pond into equal-area cells and assign each cell a representative depth. The small prisms add to an approximate total volume.',
    'Choose an ideal shape, compute a prediction, then compare against measurements. Describe uncertainty and revise assumptions when the discrepancy matters.'
  ],M('solid',4,3,'A reservoir has a horizontal footprint of 12 m².','Assumed mean depth',[[1,'12 m³','12 × 1'],[1.5,'18 m³','12 × 1.5'],[2,'24 m³','12 × 2']]),[
    Q('A uniform 250 m² bed supports 6 plants per square meter. How many plants does the model predict?','1,500',['250','1,250','41.7'],'Multiply area by density. Square meters cancel in the product.'),
    Q('A cylinder model overestimates a tapered tank’s measured capacity. Which refinement addresses the discrepancy?','Measure the changing cross-sectional area',['Round every measurement up','Increase the assumed radius','Ignore the measurements'],'The taper changes area with height, precisely where the fixed-radius model breaks down.')
  ]);
  lesson('g10-probability',6,'The Conditional Draw','HSS-CP','Use conditional probability, independence and addition rules.','g7-chance g8-association','g11-expectation',[
    'Among 20 crew badges, 12 are blue and 5 of those blue badges carry stars. After learning a badge is blue, restrict attention to the 12 blue badges.',
    'Make a two-way table of badge color and star status. Shade the row for the known condition and count only within that row.',
    'P(A given B) = P(A and B)/P(B) for P(B) > 0. Independent events satisfy P(A and B) = P(A)P(B). For a union, subtract the intersection to avoid counting it twice.'
  ],M('fraction',5,12,'There are 12 blue badges (5 starred) and 8 gold badges (3 starred).','Known color',[['Blue','5/12 starred','Five stars among twelve blue badges.'],['Gold','3/8 starred','Three stars among eight gold badges.'],['Unknown','8/20 starred','Eight stars among all badges.']]),[
    Q('Of 30 hikers, 18 carry maps and 6 of those also carry compasses. Given a map carrier, what is the chance they carry a compass?','1/3',['1/5','3/5','2/3'],'The condition restricts the group to 18 map carriers. Six of them have compasses.'),
    Q('P(A) = 0.4, P(B) = 0.3 and P(A and B) = 0.1. What is P(A or B)?','0.6',['0.7','0.12','0.8'],'Add 0.4 and 0.3, then subtract the overlap 0.1.')
  ]);

  lesson('g11-radicals',1,'Fractional Powers','HSN-RN · HSA-REI.A','Connect rational exponents to roots and check radical-equation solutions.','g8-exponents g8-roots','g11-log g11-complex',[
    'Find the edge of a cube with volume 27. Undoing the third power means taking the cube root. Squaring that edge gives the area of one face.',
    'A cube with three units along each edge has 27 cubes inside and a 9-square-unit face. The same input supports a root followed by a power.',
    'For positive a, aᵐ⁄ⁿ = (ⁿ√a)ᵐ for integer m and positive integer n. Squaring both sides of an equation can introduce extraneous roots. Check candidates in the original equation.'
  ],M('solid',3,3,'Convert a cube’s volume to its edge and face area.','Volume',[[8,'Edge 2 · face area 4','8^(2/3) = 4'],[27,'Edge 3 · face area 9','27^(2/3) = 9'],[64,'Edge 4 · face area 16','64^(2/3) = 16']]),[
    Q('Evaluate 16^(3/4).','8',['12','4','64'],'Its fourth root is 2. Then cube 2 to obtain 8.'),
    Q('Solve √(x + 2) = x over the reals.','x = 2 only',['x = −1 only','x = −1 or 2','No solution'],'Squaring gives (x − 2)(x + 1) = 0. The negative candidate fails the original equation.')
  ]);
  lesson('g11-complex',1,'The Imaginary Compass','HSN-CN','Represent and compute with complex numbers and find nonreal roots.','g9-quadratics g11-radicals','g12-polar',[
    'Track a signal with two components. Real position runs east and imaginary position runs north. Multiplying by i rotates the signal through a quarter turn.',
    'Plot a + bi at (a,b). Four multiplications by i cycle through four quarter turns and return to the initial point.',
    'Define i² = −1. Add corresponding components and multiply by distributing. For real polynomials, nonreal roots occur in conjugate pairs.'
  ],M('plot',1,1,'Start at 1 on the complex plane and rotate counterclockwise.','Quarter turns',[[0,'1','(1, 0)'],[1,'i','(0, 1)'],[2,'−1','(−1, 0)'],[3,'−i','(0, −1)']]),[
    Q('What is (2 + i)(2 − i)?','5',['3','4 − i','4 + i'],'Cross terms cancel and −i² = +1, giving 4 + 1.'),
    Q('What are the complex solutions to x² + 9 = 0?','3i and −3i',['3 and −3','9i and −9i','0 and 9i'],'Both (3i)² and (−3i)² equal −9.')
  ]);
  lesson('g11-polynomials',4,'Zeroes of the Beacon','HSA-APR','Use factors, division, multiplicity and polynomial identities.','g9-factoring g9-quadratics','g11-rational',[
    'A calibration program outputs (x − 2)²(x + 1). A zero output occurs at two sensor settings. Near one setting the signal merely touches zero.',
    'At a root of even multiplicity, the sign stays the same on opposite sides. At a root of odd multiplicity the sign switches. Sketch the crossing and touching behaviors.',
    'The remainder on division by x − a is p(a). Therefore x − a is a factor exactly when p(a) = 0. Repeated factors determine multiplicity.'
  ],M('plot',2,1,'Inspect p(x) = (x − 2)²(x + 1).','Input',[['−2','−16','Left of the crossing'],['−1','0','A simple root'],[0,'4','Positive again'],[2,'0','A double root'],[3,'4','Positive after touching zero']]),[
    Q('What is the remainder when x³ − 2x + 5 is divided by x − 2?','9',['5','7','1'],'Substituting 2 gives 8 − 4 + 5 = 9.'),
    Q('The graph of (x + 4)²(x − 1) touches the axis at which root?','−4',['1','4','−1'],'The squared factor gives −4 even multiplicity. The simple root 1 crosses.')
  ]);
  lesson('g11-rational',4,'An Inverse Journey','HSA-APR.D · HSA-REI.A','Interpret rational functions, exclusions and asymptotes.','g11-polynomials g9-features','g12-limits',[
    'Travel time for a fixed 120 km voyage is 120 divided by speed. Increasing speed lowers time, and a zero speed makes the travel-time formula undefined.',
    'In the positive quadrant the curve bends toward both axes. A speed doubled gives a time halved. A canceled denominator factor instead creates a missing point.',
    'Exclude every zero of the original denominator. Cancel common factors only on the remaining domain. A noncanceled denominator zero can give a vertical asymptote.'
  ],M('plot',3,2,'Travel 120 km at constant positive speed.','Speed',[[20,'6 h','120 ÷ 20'],[40,'3 h','Doubling the speed halves the time.'],[60,'2 h','120 ÷ 60']]),[
    Q('Simplify (x² − 1)/(x − 1) and state the domain restriction.','x + 1, x ≠ 1',['x + 1, all real x','x − 1, x ≠ −1','x², x ≠ 1'],'Factor the numerator and cancel x − 1 while preserving the original excluded input.'),
    Q('Which line is a vertical asymptote of f(x) = 3/(x + 2)?','x = −2',['x = 2','y = −2','y = 0'],'The denominator approaches zero as x approaches −2, with a nonzero numerator.')
  ]);
  lesson('g11-compose',4,'The Conversion Workshop','HSF-BF','Compose, transform and invert functions with attention to domain.','g9-features g7-equations','g11-log g12-derivative',[
    'A workshop doubles a parcel’s weight reading, then adds a fee of 3. To recover the input from the bill, undo those operations in reverse order.',
    'Chain two input-output boxes. Composition follows the boxes forward. Inversion follows the connections backward when each output identifies one input.',
    'For (g ∘ f)(x), apply f first, then g. The inverse of y = 2x + 3 is x = (y − 3)/2. A horizontal shift right by h replaces x with x − h.'
  ],M('balance',2,3,'Feed a reading through doubling and a three-unit surcharge.','Reading',[[1,'5','1 → 2 → 5'],[4,'11','4 → 8 → 11'],[7,'17','7 → 14 → 17']]),[
    Q('If f(x) = x + 2 and g(x) = x², find g(f(3)).','25',['11','9','13'],'First f(3) = 5. Then g(5) = 25.'),
    Q('Which domain restriction makes f(x) = x² invertible on its image?','x ≥ 0',['All real x','−2 ≤ x ≤ 2','x ≠ 0'],'On the nonnegative half-line, each square has exactly one preimage there.')
  ]);
  lesson('g11-log',4,'The Echo Chamber','HSF-LE.A · HSF-BF.B','Use logarithms as inverses to solve exponential equations.','g9-exponential g11-compose','g12-derivative',[
    'A beacon signal doubles each stage. To ask how many stages turn 1 unit into 32, ask which exponent on 2 produces 32.',
    'Reflect the positive exponential curve y = 2ˣ across y = x. Coordinates swap, producing the logarithmic curve on positive inputs.',
    'For b > 0 and b ≠ 1, log_b(y) = x precisely when bˣ = y. In an equation A₀bᵗ = A, solve t = ln(A/A₀)/ln b when the ratio is positive.'
  ],M('plot',2,1,'Recover the number of doublings from final intensity.','Intensity',[[1,'0 doublings','2⁰ = 1'],[8,'3 doublings','2³ = 8'],[32,'5 doublings','2⁵ = 32']]),[
    Q('Find log₃(81).','4',['3','27','9'],'3 × 3 × 3 × 3 = 81.'),
    Q('Solve 5 × 2ᵗ = 60.','t = ln(12)/ln(2)',['t = ln(60)/5','t = 12/2','t = ln(2)/ln(12)'],'Divide by 5, then take logs of 2ᵗ = 12 and isolate t.')
  ]);
  lesson('g11-trig',6,'The Tidal Clock','HSF-TF','Extend trigonometry to the unit circle and model periodic motion.','g10-trig g10-circles','g12-polar g12-trig',[
    'As a wheel rotates, a rim marker’s height rises and falls in a repeating cycle. A tide model can use the same pattern with a different center, amplitude and period.',
    'On a unit circle a ray at angle θ meets (cos θ, sin θ). Move counterclockwise and read off the vertical coordinate to trace sine.',
    'In y = A sin(Bt) + D, amplitude is |A|, period is 2π/|B| for B ≠ 0, and the midline is y = D. The unit circle gives sin²θ + cos²θ = 1.'
  ],M('angle',1,90,'Read coordinates on the counterclockwise unit circle.','Angle',[['0','(1, 0)','Cosine is 1 and sine is 0.'],['π/2','(0, 1)','A quarter turn.'],['π','(−1, 0)','A half turn.'],['3π/2','(0, −1)','Three quarters of a turn.']]),[
    Q('What are the amplitude and midline of h = 2 sin(t) + 5?','Amplitude 2, midline 5',['Amplitude 5, midline 2','Amplitude 7, midline 0','Amplitude 4, midline 5'],'The sine coefficient sets the vertical excursion from the midline.'),
    Q('If θ is in quadrant II and sin θ = 3/5, what is cos θ?','−4/5',['4/5','−3/5','2/5'],'The identity gives magnitude 4/5 and the horizontal coordinate is negative in quadrant II.')
  ]);
  lesson('g11-systems',4,'Intersecting Orbits','HSA-REI.C–D','Solve nonlinear systems using algebra and graph intersections.','g8-systems g9-quadratics','g12-conics',[
    'A surveyor needs common points of a circular boundary and a straight road. Some roads cross twice, some graze the edge, and some miss it.',
    'Draw a circle of radius 5 and slide a horizontal line upward. Watch two intersections merge at the top and then disappear.',
    'Substitute y = k into x² + y² = 25 to get x² = 25 − k². A positive, zero or negative right side gives two, one or no real x-values.'
  ],M('plot',5,3,'Intersect a radius-5 circle with the line y = k.','Line height',[[3,'(−4, 3) and (4, 3)','Two crossings'],[5,'(0, 5)','One tangent point'],[6,'No real intersection','The line lies above the circle.']]),[
    Q('Where do y = x² and y = 4 intersect?','(−2, 4) and (2, 4)',['(4, 2) only','(−4, 4) and (4, 4)','(2, 4) only'],'x² = 4 has both positive and negative square roots as solutions.'),
    Q('How many real intersections do y = x² + 2 and y = 1 have?','0',['1','2','Infinitely many'],'The parabola’s minimum height is 2, above the line.')
  ]);
  lesson('g11-inference',6,'The Expedition Trial','HSS-IC · HSS-ID.A','Distinguish experiments and surveys and reason about sampling uncertainty.','g7-sampling g9-data','g12-normal',[
    'Randomly assign consenting hikers to two hydration schedules to compare effects. Randomly sampling hikers instead helps estimate preferences for a population.',
    'Pool outcomes and reshuffle treatment labels many times under a no-effect model. Compare the observed difference with the reshuffled differences.',
    'Random assignment supports causal inference in a well-controlled experiment. Random sampling supports population inference. A result far out in an appropriate null distribution challenges the null model.'
  ],M('plot',4,2,'In a simulated null model, count trials at least as extreme as the observed result.','Extreme trials out of 1,000',[[5,'Estimated tail probability 0.005','Rare under this model'],[50,'Estimated tail probability 0.05','Five in a hundred'],[300,'Estimated tail probability 0.30','Common under this model']]),[
    Q('Which design best supports a causal claim about two trail signs?','Randomly assign comparable crossings to each sign',['Ask fans of one sign','Compare two different mountains only','Only count crossings with no delays'],'Random assignment reduces systematic differences between groups before treatment.'),
    Q('A randomization test finds 8 of 400 simulated differences at least as extreme as the observed one. Estimate the tail proportion.','0.02',['0.2','0.08','0.98'],'Divide the 8 extreme results by the 400 simulated results.')
  ]);
  lesson('g11-expectation',6,'The Fair-Game Booth','HSS-MD · HSS-CP.B','Compute expected values and compare decisions under uncertainty.','g10-probability g7-chance','g12-counting',[
    'A booth pays 8 tokens on one of four equally likely outcomes and nothing otherwise. Over many plays, the average payout tends toward two tokens per play.',
    'Sketch four equal outcome boxes, put eight tokens in one box, then redistribute evenly to visualize the average payout.',
    'For a discrete random variable X, E[X] = ΣxP(X = x). Subtract the entry fee for expected net gain. Equal expectations can still accompany very different risks.'
  ],M('fraction',1,4,'One in four outcomes pays eight tokens. Mean payout is two.','Entry fee',[[1,'Expected net +1','2 − 1'],[2,'Expected net 0','Fair in expectation'],[3,'Expected net −1','2 − 3']]),[
    Q('A prize is 12 coins with probability 1/3 and zero otherwise. What is the expected payout?','4 coins',['6 coins','12 coins','3 coins'],'Weighting each payout by its probability gives 12 × 1/3 + 0 × 2/3.'),
    Q('Two games both have expected net gain zero. What can still differ?','How widely outcomes vary',['Their expected net gains','Whether their mean is zero','Whether every outcome has probability at most one'],'Expected value alone does not specify the spread or likelihood of particular outcomes.')
  ]);

  lesson('g11-identities',4,'The Coefficient Staircase','HSA-APR.C (+)','Use polynomial identities and the binomial theorem to predict coefficients.','g9-factoring g11-polynomials','g12-counting',[
    'A builder selects either a red or a blue tile at each of four labeled stations. Different orders can give the same final counts of red and blue tiles.',
    'Build Pascal’s triangle by adding neighboring entries to create the row below. Row four reads 1, 4, 6, 4, 1 and counts ways to select each possible number of blue stations.',
    'In (a + b)ⁿ, the coefficient of aⁿ⁻ᵏbᵏ equals the number of ways to choose k of n factors to contribute b. Identities hold for all values in their domain.'
  ],M('groups',4,2,'Expand (a + b)⁴ by choosing which factors supply b.','Number of b factors',[[0,'1 way · a⁴','Choose no positions.'],[1,'4 ways · 4a³b','Any one of the four positions.'],[2,'6 ways · 6a²b²','Choose an unordered pair of positions.'],[3,'4 ways · 4ab³','Choose which single position supplies a.'],[4,'1 way · b⁴','Choose all positions.']]),[
    Q('What is the coefficient of x²y in (x + y)³?','3',['1','2','6'],'There are three choices for the factor supplying y. The other two supply x.'),
    Q('Which statement is a polynomial identity?','(a + b)² = a² + 2ab + b²',['(a + b)² = a² + b²','(a − b)² = a² − b²','(a + b)³ = a³ + b³'],'Distributing both factors of (a + b) produces two copies of ab for every a and b.')
  ]);

  lesson('g12-vectors',6,'Navigation by Components','HSN-VM.A–B (+)','Add displacement vectors and distinguish magnitude from direction.','g8-distance g10-trig','g12-matrices g12-polar',[
    'A boat heads east while a current pushes it north. Over a fixed time, adding the two displacement vectors predicts the boat’s actual displacement.',
    'Place the current arrow’s tail at the boat arrow’s head. The arrow from the first tail to the last head is the resultant.',
    'Adding corresponding components gives (a,b) + (c,d) = (a+c,b+d). The magnitude of (a,b) is √(a²+b²). A scalar changes length and may reverse direction.'
  ],M('plot',3,4,'A vessel travels 3 km east while a current adds a northward displacement.','Northward drift',[[0,'(3, 0) · length 3 km','No drift'],[2,'(3, 2) · length √13 km','Parallelogram diagonal'],[4,'(3, 4) · length 5 km','A 3–4–5 right triangle']]),[
    Q('Add displacements (4, −1) and (−2, 5).','(2, 4)',['(6, −6)','(2, 6)','(−8, −5)'],'Sum east-west components separately from north-south components.'),
    Q('What is the magnitude of vector (−5, 12)?','13',['17','7','169'],'√(25 + 144) = √169 = 13.')
  ]);
  lesson('g12-matrices',6,'The Transformation Engine','HSN-VM.C · HSA-REI.C (+)','Use matrices as transformations and represent linear systems.','g12-vectors g8-systems','g12-optimize',[
    'A drawing engine stores each point as a coordinate column. Applying the same matrix to every column stretches or rotates the entire drawing consistently.',
    'The first and second matrix columns show where the two unit basis arrows land. The transformed grid is built from those images.',
    'For A = [[a,b],[c,d]], A(x,y) = (ax + by, cx + dy). Matrix multiplication represents composition. A square 2×2 matrix is invertible when ad − bc ≠ 0.'
  ],M('plot',2,3,'Transform P = (2, 3) with three common matrices.','Transformation',[['Scale x by 2','(4, 3)','[[2,0],[0,1]]'],['Rotate 90° CCW','(−3, 2)','[[0,−1],[1,0]]'],['Reflect in x-axis','(2, −3)','[[1,0],[0,−1]]']]),[
    Q('Apply [[1, 2], [0, 1]] to the column (3, 4).','(11, 4)',['(3, 10)','(7, 4)','(3, 8)'],'The first row gives 1×3 + 2×4. The second gives 0×3 + 1×4.'),
    Q('Which matrix has determinant zero?','[[1, 2], [2, 4]]',['[[1, 0], [0, 1]]','[[2, 0], [0, 3]]','[[0, −1], [1, 0]]'],'For the first matrix, 1 × 4 − 2 × 2 = 0. Its rows are dependent.')
  ]);
  lesson('g12-conics',5,'The Reflecting Dish','HSG-GPE.A (+)','Describe conic sections by defining distance relationships.','g10-coordinates g11-systems','g12-polar',[
    'In a cross section of a parabolic dish, each point on the rim curve is equally distant from a fixed focus and a fixed line called the directrix.',
    'Move a point along y = x²/4 and compare its distance to (0,1) with its vertical distance to y = −1. The two measurements match.',
    'Squaring the focus and directrix distances gives x² + (y − p)² = (y + p)², or x² = 4py. Ellipses have constant sums of distances to their foci. Hyperbolas have constant absolute differences.'
  ],M('plot',1,4,'For y = x²/4, focus (0,1), directrix y = −1, compare distances.','Point',[['(0,0)','Both distances 1','The vertex lies midway.'],['(2,1)','Both distances 2','The focus is horizontally two units away.'],['(4,4)','Both distances 5','The focus distance uses a 3–4–5 triangle.']]),[
    Q('Which curve is the set of points whose distances to two fixed foci have a constant sum larger than the distance between the foci?','Ellipse',['Hyperbola','Parabola','Straight line'],'An ellipse is defined by that constant sum.'),
    Q('For x² = 12y, where is the focus?','(0, 3)',['(0, 12)','(3, 0)','(0, −3)'],'Compare x² = 4py to obtain p = 3. The focus is p units above the vertex.')
  ]);
  lesson('g12-polar',6,'The Rotating Sky Chart','HSN-CN.B (+) · Precalculus','Connect polar, rectangular, complex and parametric representations.','g11-complex g11-trig g12-vectors','g12-trig',[
    'A radar operator reports distance and bearing. A cartographer records horizontal and vertical position. Both describe the same landmark.',
    'Project a radius-r ray onto the axes. The horizontal shadow is r cos θ and the vertical shadow is r sin θ. Letting θ vary traces a circle.',
    'For a counterclockwise angle from the positive x-axis, x = r cos θ and y = r sin θ. In polar complex form, multiplication multiplies moduli and adds arguments.'
  ],M('angle',2,90,'Convert radius 2 at different bearings to Cartesian coordinates.','Angle',[['0','(2, 0)','East'],['π/2','(0, 2)','North'],['π','(−2, 0)','West'],['3π/2','(0, −2)','South']]),[
    Q('Which rectangular point has radius 4 and angle π/6?','(2√3, 2)',['(2, 2√3)','(4, 0)','(√3, 1)'],'Multiply 4 by cos(π/6) and sin(π/6).'),
    Q('Complex factors have moduli 2 and 3, and arguments π/6 and π/3. What is their product in polar form?','Modulus 6, argument π/2',['Modulus 5, argument π/2','Modulus 6, argument π/18','Modulus 1, argument π/6'],'Multiply the lengths and add the angles.')
  ]);
  lesson('g12-trig',6,'Triangulate the Pass','HSG-SRT.D · HSF-TF.C (+)','Use the laws of sines and cosines and trigonometric identities.','g10-trig g11-trig','g12-polar',[
    'Two scouts travel 3 km and 4 km from camp on paths with a known included angle. The law of cosines gives their separation even without a right triangle.',
    'Think of opening a hinged pair of rods. As the included angle grows from 0° to 180°, the distance between the tips grows from the difference of lengths to their sum.',
    'The law of cosines is c² = a² + b² − 2ab cos C. The law of sines gives a/sin A = b/sin B. Angle addition gives sin(A+B) = sin A cos B + cos A sin B.'
  ],M('angle',3,4,'Find the tip separation of a 3-unit rod and a 4-unit rod sharing a hinge.','Included angle',[['60°','√13 units','25 − 24(1/2) = 13'],['90°','5 units','The cosine term vanishes.'],['120°','√37 units','25 − 24(−1/2) = 37']]),[
    Q('A triangle has sides 5 and 5 enclosing a 60° angle. How long is the opposite side?','5',['5√2','10','√50'],'c² = 25 + 25 − 50(1/2) = 25.'),
    Q('If A = 30°, B = 90° and side a = 4 is opposite A, find side b opposite B.','8',['2','4','4√3'],'By the law of sines, b = 4 sin(90°)/sin(30°) = 8.')
  ]);
  lesson('g12-counting',6,'Signal Codes','HSS-CP.B.9 (+)','Choose between ordered and unordered counting methods.','g10-probability','g11-expectation',[
    'A crew chooses two members from five. Assigning captain and navigator makes order important, while choosing two identical lookout roles does not.',
    'Draw a tree with five first choices and four remaining second choices. For identical roles every pair appears twice, in reverse orders.',
    'For distinct objects without replacement, P(n,k) = n!/(n−k)! counts ordered lists. C(n,k) = P(n,k)/k! counts unordered selections.'
  ],M('groups',5,2,'Select from five different crew members without replacement.','Role setup',[['One captain','5 ways','Five available people'],['Captain + navigator','20 ways','5 × 4 ordered choices'],['Two lookouts','10 ways','20 ÷ 2 interchangeable orders']]),[
    Q('How many 3-symbol signals can be made from 4 distinct flags without repetition if order matters?','24',['12','4','64'],'Use 4 choices, then 3, then 2. Their product is 24.'),
    Q('How many distinct 2-person teams can be chosen from 6 people?','15',['30','12','36'],'There are 6 × 5 ordered pairs. Divide by 2 because team order is irrelevant.')
  ]);
  lesson('g12-normal',6,'Calibrate the Observatory','HSS-ID.A.4 · HSS-IC','Standardize measurements and interpret a normal model critically.','g9-data g11-inference','g11-expectation',[
    'Two instruments report different measurement scales. Comparing deviations in units of each instrument’s standard deviation places unusual readings on a common scale.',
    'Center a bell curve at μ. Stepping right by one standard deviation raises the z-score by one. Stepping left lowers it by one.',
    'For σ > 0, z = (x − μ)/σ. An approximately normal distribution places about 68%, 95%, and 99.7% within one, two, and three standard deviations of the mean.'
  ],M('line',5,2,'Instrument readings have mean 50 and standard deviation 5.','Reading',[[40,'z = −2','Two standard deviations below'],[50,'z = 0','At the mean'],[55,'z = 1','One above'],[60,'z = 2','Two above']]),[
    Q('A roughly normal set of measurements has mean 80 and SD 4. About 95% fall in which interval?','72 to 88',['76 to 84','68 to 92','78 to 82'],'Two standard deviations is 8 units on either side of 80.'),
    Q('A reading of 86 comes from a population with mean 80 and SD 3. What is its z-score?','2',['6','−2','28.7'],'The reading is 6 units above the mean, or 6/3 = 2 standard deviations.')
  ]);
  lesson('g12-series',6,'The Repeating Span','HSA-SSE.B.4 · Precalculus','Sum geometric series and identify a convergence condition.','g9-sequences g9-exponential','g12-limits',[
    'A bridge planner adds spans of 8 m, 4 m, 2 m and so on. Each span halves the remaining distance to 16 m.',
    'Draw a length-16 bar. Fill half, then half of the unfilled length at each stage. Finite partial sums approach the full bar.',
    'For r ≠ 1, Sₙ = a(1 − rⁿ)/(1 − r). This follows by subtracting rSₙ from Sₙ. If |r| < 1, the infinite sum is a/(1 − r).'
  ],M('fraction',1,2,'Accumulate spans starting at eight meters with common ratio one half.','Spans',[[1,'8 m','8 m still unfilled'],[2,'12 m','4 m still unfilled'],[3,'14 m','2 m still unfilled'],[4,'15 m','1 m still unfilled']]),[
    Q('What is the sum of 3 + 6 + 12 + 24?','45',['48','24','42'],'The four terms total 45, also 3(2⁴ − 1)/(2 − 1).'),
    Q('The infinite series 6 + 2 + 2/3 + … has what sum?','9',['8','18','No finite sum'],'The ratio is 1/3, so the limit of the partial sums is 6/(1 − 1/3).')
  ]);
  lesson('g12-optimize',4,'Stock the Expedition','HSA-CED · Modeling extension','Choose a feasible plan that maximizes a linear objective under constraints.','g9-linear g10-model','g12-derivative',[
    'Your crew can carry at most six kits. Water kits weigh 2 units and food kits weigh 1. With eight weight units available, feasible combinations compete for the best reward.',
    'Plot nonnegative water kits x and food kits y. Shade below both x + y = 6 and 2x + y = 8. Slide a reward line 3x + 2y outward until it last touches the region.',
    'A linear objective on a nonempty bounded polygon attains an optimum at a vertex. For integer counts, verify whole-number feasibility. A fractional continuous solution may need a separate integer search.'
  ],M('plot',3,2,'Maximize 3x + 2y with x+y ≤ 6, 2x+y ≤ 8 and x,y ≥ 0.','Feasible corner',[['(0, 0)','Reward 0','No kits'],['(0, 6)','Reward 12','Six food kits'],['(2, 4)','Reward 14','Both resource limits reached'],['(4, 0)','Reward 12','Four water kits']]),[
    Q('Which plan satisfies both x + y ≤ 6 and 2x + y ≤ 8?','(2, 4)',['(3, 3)','(1, 6)','(4, 2)'],'The totals are 6 kits and 8 weight units. Each alternative breaches at least one limit.'),
    Q('At feasible corners (0,0), (0,4), (3,2) and (4,0), where is 2x + 3y largest?','(0,4) and (3,2) tie',['(4,0) only','(0,0) only','(3,2) only'],'The four objective values are 0, 12, 12, and 8. The two middle corners tie.')
  ]);
  lesson('g12-limits',6,'Approach the Missing Point','Calculus extension','Distinguish a limit from a function value and test continuity.','g11-rational g9-features','g12-derivative g12-integral',[
    'A sensor loses its reading at one instant. Nearby readings can still approach a stable value from both earlier and later times.',
    'Draw y = x + 1 with a hole at x = 1. Values on either side move toward height 2 even though the hole leaves that point undefined.',
    'For x ≠ 1, (x² − 1)/(x − 1) = x + 1. Its limit at 1 is 2. Continuity at a requires f(a) to exist and equal the two-sided limit there.'
  ],M('plot',1,2,'Approach x = 1 in (x² − 1)/(x − 1).','Input',[['0.9','1.9','Approach from the left.'],['0.99','1.99','Closer to 2.'],['1','Undefined','The original denominator is zero.'],['1.01','2.01','Approach from the right.']]),[
    Q('For x ≠ 3, f(x) = (x² − 9)/(x − 3). Find its limit at 3.','6',['0','3','No limit'],'Away from 3 the expression equals x + 3. Its nearby values approach 6.'),
    Q('A function approaches 2 from the left and 5 from the right at a point. What is its two-sided limit?','It does not exist',['2','5','3.5'],'The two one-sided limits must agree.')
  ]);
  lesson('g12-derivative',6,'Instant Speed at the Summit','Calculus extension','Interpret a derivative as a limit of average rates and apply a power rule.','g12-limits g9-features','g12-integral g12-optimize',[
    'A cart’s distance after t seconds is t² meters. Estimate its speed at t = 3 using shorter and shorter intervals beginning at 3.',
    'On a position graph, draw secants from (3,9) to points a little farther along. Their slopes approach the tangent slope at (3,9).',
    'f′(a) = lim as h → 0 of [f(a+h) − f(a)]/h when the limit exists. For f(t) = t² the quotient simplifies to 2a+h. The power rule gives (tⁿ)′ = ntⁿ⁻¹ for positive integer n.'
  ],M('plot',3,6,'For s(t) = t², estimate the speed at 3 seconds with forward intervals.','Interval length',[['1 s','7 m/s','(16 − 9)/1'],['0.1 s','6.1 m/s','(9.61 − 9)/0.1'],['0.01 s','6.01 m/s','The speeds approach 6 m/s.']]),[
    Q('If p(t) = 3t² meters, what is the instantaneous velocity at t = 2 seconds?','12 m/s',['6 m/s','3 m/s','24 m/s'],'The derivative is 6t, which equals 12 at t = 2.'),
    Q('A smooth height graph changes from increasing to decreasing at an interior peak. What is its derivative there?','0',['Always positive','Always negative','Equal to its height'],'At a differentiable local extremum the tangent is horizontal.')
  ]);
  lesson('g12-integral',6,'The Reservoir Accumulator','Calculus extension','Interpret a definite integral as signed accumulation and apply the fundamental theorem.','g12-limits g12-derivative','g10-solids',[
    'A flow meter records water entering a tank in liters per minute. Multiply each short time interval by a representative rate and sum to estimate the added water.',
    'Place thin rectangles beneath a flow-rate graph. Their signed areas approximate the net volume change. Finer partitions approach the exact accumulation for continuous rates.',
    'If F′ = f on [a,b] for continuous f, then ∫ₐᵇ f(x) dx = F(b) − F(a). A negative rate contributes negative net change.'
  ],M('area',2,4,'Flow rate r(t) = 2t L/min. Accumulation from time zero is t² liters.','Elapsed time',[[1,'1 L','Triangle area ½ × 1 × 2'],[2,'4 L','Triangle area ½ × 2 × 4'],[3,'9 L','Triangle area ½ × 3 × 6']]),[
    Q('A tank gains 4 L/min for 3 minutes and loses 2 L/min for 1 minute. What is the net change?','+10 L',['+14 L','+6 L','+2 L'],'Signed accumulation is 4 × 3 + (−2) × 1 = 10 liters.'),
    Q('Evaluate the integral of 3x² from 1 to 2.','7',['8','3','9'],'An antiderivative is x³. Evaluate 2³ − 1³ = 7.')
  ]);

  window.SECONDARY_LESSONS = lessons;
})();
