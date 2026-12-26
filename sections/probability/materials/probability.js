'use strict';

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Accepts only web addresses, so a saved link can never run a script. */
function safeUrl(raw) {
  try {
    const u = new URL(String(raw).trim());
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch { return ''; }
}

function youtubeId(raw) {
  const m = String(raw || '').match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
  return m ? m[1] : /^[\w-]{11}$/.test(raw || '') ? raw : '';
}

const LOGO = `<svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="#1f61ec"/><g fill="none" stroke="#fff" stroke-width="2.4"><ellipse cx="20" cy="12.5" rx="8" ry="3.2"/><path d="M12 12.5v15c0 1.8 3.6 3.2 8 3.2s8-1.4 8-3.2v-15"/></g></svg>`;

const PATHS = {
  book: '<path d="M4 5h6a2 2 0 0 1 2 2v13a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v13a2 2 0 0 1 2-2h6z"/>',
  cube: '<path d="m12 3 8 4.5v9L12 21l-8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9"/>',
  target: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4"/>',
  pen: '<path d="m4 20 1-4L16.5 4.5l3 3L8 19z"/>',
  live: '<circle cx="12" cy="12" r="2.5"/><path d="M7 7a7 7 0 0 0 0 10M17 7a7 7 0 0 1 0 10"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  chart: '<path d="M4 20V4M4 20h16M9 16v-5M13 16V8M17 16v-3"/>',
  spark: '<path d="M12 4v16M4 12h16M7 7l10 10M17 7 7 17"/>',
  image: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m5 18 5-5 3 3 3-3 4 4"/>',
  link: '<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
  play: '<path d="M8 5v14l11-7z" fill="currentColor"/>', pause: '<path d="M8 5v14M16 5v14"/>',
  sound: '<path d="M4 10v4h3l5 4V6L7 10zM16 9a4 4 0 0 1 0 6"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  heart: '<path d="M12 20S4 15 4 9.5A4 4 0 0 1 12 8a4 4 0 0 1 8 1.500C20 15 12 20 12 20z"/>',
  text: '<path d="M5 6h14M12 6v13"/>', erase: '<path d="m8 19-4-4 9-9 6 6-7 7zM8 19h12"/>', undo: '<path d="M9 7 4 12l5 5M4 12h10a5 5 0 0 1 0 10"/>'
};
const icon = (n) => `<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${PATHS[n]}</svg>`;




const blue = '#2564e7', dark = '#10486c', teal = '#007d82', white = '#ffffff', pale = '#eef7ff';
const seq = (length, draw) => Array.from({length}, (_,i)=>draw(i)).join('');
function frame(title,inner,height=236,width=400) {
  return `<svg xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${title}" viewBox="0 0 ${width} ${height}" font-family="Segoe UI,Arial,sans-serif" text-anchor="middle" fill="${dark}"><title>${title}</title>${inner}</svg>`;
}
const label = (x,y,s,size=18,color=dark,weight=600) => `<text x="${x}" y="${y}" fill="${color}" font-weight="${weight}" font-size="${size}" dy=".35em">${s}</text>`;
const rect = (x,y,w,h,fill,r=8) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const line = (x,y,a,b,c=dark,w=2) => `<line x1="${x}" y1="${y}" x2="${a}" y2="${b}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const dot = (x,y,r,c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`;
function tile(x,y,text,color=white,w=47,h=49) {
  const ink = [blue,teal,dark].includes(color) ? white : dark;
  return rect(x-w/2,y-h/2+3,w,h,'#23619a38',9)+rect(x-w/2,y-h/2,w,h,color,9)+label(x,y,text,h*.47,ink);
}
function person(x,y,color,name) {
  return `<g transform="translate(${x} ${y})">
    <rect x="-28" y="-35" width="56" height="73" rx="10" fill="#26548e33"/>
    <rect x="-28" y="-38" width="56" height="73" rx="10" fill="${white}"/>
    ${dot(0,-12,17,color)}${dot(0,-16,5.6,white)}
    <path d="M-10 -3 Q-9 -11 0 -9 Q9 -11 10 -3 Q0 5 -10 -3Z" fill="white"/>
    ${label(0,18,name,18,color)}
    </g>`;
}
function pairScene(roles=false) {
  const people = seq(5,i=>person(60+i*70,52,[blue,teal,'#577d9c','#577d9c','#577d9c'][i],'ABCDE'[i]));
  const pair = (x,a,b) => tile(x-28,161,a,a==='A'?blue:teal)+tile(x+28,161,b,b==='A'?blue:teal);
  return people + pair(104,'A','B') + pair(296,'B','A') + label(200,161,roles?'≠':'=',38)
    + label(104,211,roles?'A leads':'Team AB',17) + label(296,211,roles?'B leads':'Team BA',17);
}
function choose(n,k) {
  if (k<0 || k>n) return 0;
  let x=1;
  for(let j=1;j<=k;j++) x = x*(n-j+1)/j;
  return Math.round(x);
}
function pascal(n=5,k=2) {
  const gap=Math.min(52,366/(n+1)), dy=200/(n+1);
  return seq(n+1,r=>seq(r+1,c=>{
    const x=200+(c-r/2)*gap, y=15+(r+.5)*dy;
    const color=r===n&&c===k?blue:r===n-1&&(c===k||c===k-1)?teal:white;
    return rect(x-gap*.45,y-dy*.42,gap*.9,dy*.84,color,5)+label(x,y,choose(r,c),Math.min(dy*.61,18),color===white?dark:white);
  }));
}
function die(x,y,n,selected=false) {
  const points=[[0,0],[-14,-14],[14,14],[-14,14],[14,-14],[-14,0],[14,0]];
  const faces=[[],[0],[1,2],[0,1,2],[1,2,3,4],[0,1,2,3,4],[1,2,3,4,5,6]];
  return rect(x-25,y-22,50,50,'#4578a94d',10)+rect(x-25,y-25,50,50,selected?blue:white,10)+
    faces[n].map(i=>dot(x+points[i][0],y+points[i][1],4.1,selected?white:dark)).join('');
}
function diceScene(selected=[],caption='Six equally likely faces') {
  return seq(6,j=>die(108+j%3*92,54+Math.floor(j/3)*79,j+1,selected.includes(j+1)))+label(200,204,caption,18);
}
function venn(a,b,c,names=['A','B'],below='') {
  return `<circle cx="145" cy="115" r="90" fill="#74a8ff" stroke="#245dc5" stroke-width="2"/>
    <circle cx="255" cy="115" r="90" fill="#60d4ca" fill-opacity=".66" stroke="#007b83" stroke-width="2"/>`
    +label(114,63,names[0],17)+label(286,63,names[1],17)
    +[a,b,c].map((v,j)=>label(111+j*89,119,v,23,'#082f50')).join('')+label(200,222,below,16);
}
function branches(a,b,c,d,title='Parts',onlySource=false) {
  const path = (y,name,amount,detail,color) => {
    let text = line(62,118,159,y,color,3)+tile(159,y,name+'  '+amount,color,110,41);
    if(!onlySource) text+=line(218,y,253,y,color,3)+tile(309,y,detail,white,122,36);
    return text;
  };
  return path(59,'A',a,c,blue)+path(177,'B',b,d,teal)+tile(62,118,title,white,88,34);
}
function distribution(ps,selected=-1,caption='',values=null) {
  const gap=320/ps.length,w=Math.min(64,gap*.67);
  const maximum=Math.max(...ps,.001);
  const bars=ps.map((v,j)=>{
    const h=133*v/maximum,x=40+gap*(j+.5);
    return rect(x-w/2,172-h,w,h,j===selected?teal:blue,4)
      +label(x,155-h,Number(v.toFixed(3)),ps.length>6?12:16)
      +label(x,190,values?values[j]:j,16);
  }).join('');
  return bars + line(33,173,367,173) + label(200,221,caption,16);
}
function waitPlot(t,a,b,start=0) {
  const position = x=>42+(x-start)*316/(t-start);
  return rect(42,65,316,95,white,0)+rect(position(a),65,position(b)-position(a),95,teal,0)
    +line(42,65,358,65)+line(42,160,358,160)+line(position(a),65,position(a),160,blue,2)
    +label(200,33,'Uniform waiting time',18)+[...new Set([start,a,b,t])].map(x=>label(position(x),x===start||x===t?202:178,x,16)).join('');
}
function twoRows(title, entries, end='') {
  const step=Math.min(91,360/entries.length);
  return label(200,41,title,21)+entries.map((v,i)=>tile(200+(i-(entries.length-1)/2)*step,116,v,i%2?teal:blue,step-7,Math.min(44,step*.67))).join('')+label(200,196,end,18);
}
function storyArt(i,k) {
  if(i===0) return [pairScene(),pairScene(true),pascal(),twoRows('Five weeks of growth',['1','0.1','0.004'],'First three terms')][k];
  if(i===1) return [diceScene([6]),diceScene([1,3,5],'Odd faces'),venn('2','4, 6','5',['Even','Above 3'],'Outside both groups · 1, 3'),diceScene([2,4,6],'Three possible faces')][k];
  if(i===2) return [branches('60%','40%','','','Parts',true),branches('600','400','12 faults','20 faults','1,000'),distribution([12,20],0,'Expected faults per 1,000 parts',['Line A','Line B']),twoRows('Exactly two heads',['HHT','HTH','THH'],'Three successful patterns')][k];
  return [twoRows('Two independent tosses',['TT','HT','TH','HH'],'')+[0,1,1,2].map((v,i)=>label(200+(i-1.5)*90,182,v)).join(''),distribution([.25,.5,.25],1,'Number of heads'),distribution([.25,.5,.25],1,'Mean number of heads = 1'),waitPlot(12,3,8)][k];
}
function practiceArt(i,k) {
  const list = [
    [
      ()=>twoRows('Six players',['A','B','C','D','E','F'],'Choose two for one team'),
      ()=>twoRows('Six players',['A','B','C','D','E','F'],'Captain   →   Helper'),
      ()=>twoRows('Tickets',['W','W','W','–','–','–'],'W = winning ticket'),
      ()=>twoRows('Five factors',['1+x','1+x','1+x','1+x','1+x'],'Choose two x terms'),
      ()=>twoRows('Starting price · 100',['2%','2%','2%','2%'],'Four increases'),
      ()=>twoRows('Starting volume · 100 L',['−4%','−4%','−4%'],'Three days'),
      ()=>twoRows('Four books',['A','B','C','D'],'Order the books'),
      ()=>twoRows('Year of study',['1','1','1','1','2','2','2'],'Choose three students'),
      ()=>twoRows('Six factors',['2+x','2+x','2+x','2+x','2+x','2+x'],'Choose three x terms'),
      ()=>twoRows('Starting value · 1,000',['1%','1%','1%','1%'],'Exact value − estimate'),
      ()=>twoRows('Eight students',['S','B','C','D','E','F','G','H'],'S = Sam'),
      ()=>twoRows('A three-digit password',['?','?','?'],'Digits 0 to 9, no repeats')
    ],
    [
      ()=>diceScene(),()=>distribution([.28],-1,'Chance of rain',['Rain']),()=>diceScene(),
      ()=>venn(7,5,3,['A','B'],'Class size · 25'),()=>venn(7,5,3),
      ()=>distribution([.9,.8],-1,'Working probabilities',['Light 1','Light 2']),
      ()=>twoRows('Eight cards',['G','G','G','G','G','R','R','R'],'Draw two cards'),
      ()=>venn('','?','',['A','B'],'P(A or B) = 0.85'),
      ()=>twoRows('Pairs with sum 8',['2,6','3,5','4,4','5,3','6,2'],'Ordered pairs'),
      ()=>venn('','','',['A','B'],'P(A) = 0.4     P(A or B) = 0.7'),
      ()=>die(131,113,6,true)+die(269,113,6)+label(200,35,'At least one six')+label(200,190,'Check both dice'),
      ()=>dot(107,108,74,'#7facf8')+dot(293,108,74,'#63d1ce')+label(107,108,'A · 0.3')+label(293,108,'B · 0.4')
    ],
    [
      ()=>distribution([.92],-1,'Working probability',['Machine']),
      ()=>branches('70%','30%','10% fail','—'),()=>branches('70%','30%','10% fail','20% fail'),
      ()=>twoRows('Five fair tosses',['H/T','H/T','H/T','H/T','H/T'],'Count heads'),
      ()=>twoRows('Four fair tosses',['H/T','H/T','H/T','H/T'],'Exactly two heads'),
      ()=>twoRows('Three days',['0.2','0.2','0.2'],'Chance of delay each day'),
      ()=>twoRows('Three trials',['0.6','0.6','0.6'],'Chance of success each time'),
      ()=>branches('70%','30%','10% fail','20% fail'),
      ()=>branches('50%','50%','3/4 red','1/4 red','Box'),
      ()=>twoRows('Good and faulty parts',['6 good','4 faulty'],'Draw four without replacement'),
      ()=>branches('20%','80%','90% flag','10% flag','Mail')+label(200,221,'A = spam      B = regular mail',16),
      ()=>twoRows('Three guesses',['1/4','1/4','1/4'],'Chance of success per guess')
    ],
    [
      ()=>twoRows('Bus stop',['Books','Time','Buses'],'Count or measure?'),
      ()=>twoRows('Three coin tosses',['H/T','H/T','H/T'],'X counts heads'),
      ()=>twoRows('Probability row',['0.25','0.45','?'],'Total = 1'),
      ()=>distribution([.2,.5,.3],-1,'Values of X'),
      ()=>twoRows('Two fair coin tosses',['TT','HT','TH','HH'],'Count the heads'),
      ()=>waitPlot(20,4,11),()=>waitPlot(10,5,5),
      ()=>distribution([.1,.4,.5],-1,'Values of X'),()=>distribution([.1,.4,.5],-1,'Values of X'),
      ()=>twoRows('P(0), P(1), P(2)',['0.2','?','?'],'Mean = 1.3'),
      ()=>distribution([.75,.25],-1,'Prize before paying the cost',['0 pts','8 pts']),
      ()=>waitPlot(30,18,24,10)
    ]
  ];
  return list[i][k]();
}


const examData = [
['How many pairs can you choose from 9 books?',36,'Divide 9 × 8 by 2.'],
['How many orders are possible for 5 different cards?',120,'Multiply 5 × 4 × 3 × 2 × 1.'],
['Find the coefficient of x² in (1 + x)⁸.',28,'Choose 2 of 8 factors.'],
['Estimate 100(1.03)³ using the first two terms.',109,'Use 100 × (1 + 3 × 0.03).'],
['Choose two of 4 white and 2 black beads without replacement. Find the chance of one of each colour.',8/15,'There are 4 × 2 mixed pairs among 15 pairs.'],
['P(A) = 0.37. Find P(not A).',.63,'Subtract 0.37 from 1.'],
['A fair die shows a number below 5. Given this, find the chance of a 3.',.25,'Only 1, 2, 3 and 4 remain.'],
['P(A) = 0.6, P(B) = 0.35, P(both) = 0.15. Find P(either or both).',.8,'Add both chances and subtract 0.15 once.'],
['P(A) = 0.8 and P(B | A) = 0.3. Find P(both).',.24,'Multiply 0.8 by 0.3.'],
['Two independent machines each fail with probability 0.1. Find the chance at least one fails.',.19,'Subtract 0.9² from 1.'],
['Shop A gets 40% of orders. A is late on 5% of its orders and B on 10% of the rest. Find the total chance of a delay.',.08,'Add 0.4 × 0.05 and 0.6 × 0.10.'],
['Of 50 late orders, 14 came from A. Find the fraction from A among late orders.',.28,'Divide 14 by the total of 50 late orders.'],
['Exactly 3 heads in 5 independent fair tosses. What is the probability?',.3125,'There are 10 ways among 32 outcomes.'],
['A device works with probability 0.7 each time. Find the chance of at least one success in 2 independent trials.',.91,'Both trials fail with probability 0.3².'],
['Find the expected number of successes for 12 independent trials with p = 0.35.',4.2,'Multiply 12 by 0.35.'],
['Complete the distribution row 0.15, 0.25, 0.4, ?.',.2,'The first three entries add up to 0.8.'],
['X takes 1 and 3 with probabilities 0.4 and 0.6. Find E(X).',2.2,'Find 1 × 0.4 + 3 × 0.6.'],
['E(X²) = 10 and E(X) = 3. Find the variance.',1,'Subtract 3² from 10.'],
['X is uniform on [0,16]. Find P(2 < X < 8).',.375,'The length is 6 out of 16.'],
['A continuous variable has a density. Find P(X = 7).',0,'A point has zero area.']];

const cases=[
['How many pairs can we make from 6 cards?','30','15','6 × 5 / 2 = 15','AB and BA are the same pair.','cards'],
['12 students read, 8 draw and 5 do both. How many read or draw?','20','15','12 + 8 − 5 = 15','The 5 students in both groups appear twice.','students'],
['12 faulty parts come from A and 20 from B. Given a faulty part, what is the chance of A?','0.6','0.375','12 / (12 + 20) = 0.375','Use all 32 faults as the new total.','parts'],
['A shop sells 0 or 2 books with probabilities 0.25 and 0.75. Find the mean.','1','1.5','0 × 0.25 + 2 × 0.75 = 1.5','Give each value its own weight.','books']];

const stories = [[["Choose a team","Pick two of five students. A and B make the same team as B and A.","5 × 4 ÷ 2 = 10 teams"],["Give each student a role","A can lead while B takes notes, or they can swap. Count both orders.","5 × 4 = 20 arrangements"],["Read Pascal’s triangle","To find the number of teams, add the two entries above it. Number the top row 0.","C(5, 2) = 4 + 6 = 10"],["Estimate a small change","For five increases of 2%, keep the first three terms. The extra term makes the estimate closer.","1 + 5(0.02) + 10(0.02)² = 1.104"]],[["List the outcomes","Roll one fair die. Each face has the same chance of landing on top.","P(6) = 1/6"],["Use the complement","Rolling an even number and rolling an odd number cover all possible results.","P(odd) = 1 − 3/6 = 1/2"],["Count an overlap once","A means even. B means above 3. The faces 4 and 6 belong to both groups.","P(A or B) = (3 + 3 − 2) / 6"],["Change the sample space","You learn that the roll is even. Only 2, 4 and 6 are possible now.","P(6 | even) = 1/3"]],[["Start with two sources","A makes 60% of all parts. The rest come from B. These shares are the prior probabilities.","P(A) = 0.6     P(B) = 0.4"],["Follow the fault paths","For every 1,000 parts, expect 12 faults from A and 20 from B.","P(fault) = 32/1,000"],["Reverse the question","We know the part is faulty. Among the 32 expected faults, 12 come from A.","P(A | fault) = 12/32 = 37.5%"],["Count repeated successes","In three independent fair tosses, three patterns give exactly two heads. All eight patterns are equally likely.","P(X = 2) = 3/8"]],[["Turn outcomes into numbers","Toss a fair coin twice. Let X count the heads. Two different outcomes give X = 1.","TT → 0,    HT or TH → 1,    HH → 2"],["Build a distribution","Group the four equally likely outcomes by the number of heads. The probabilities add up to 1.","1/4 + 2/4 + 1/4 = 1"],["Find the mean","Multiply each value by its probability. Add the products to get the long-run average.","0 × 0.25 + 1 × 0.5 + 2 × 0.25 = 1"],["Measure a continuous wait","The wait is uniform from 0 to 12 minutes. The area from 3 to 8 gives the probability.","P(3 ≤ X ≤ 8) = 5/12"]]];

const topics = [{"id":"combinatorics","title":"Combinatorics and Newton binomial","intro":"Five students can form ten different pairs. How many choices are there if one student leads and the other takes notes?","formulas":[{"name":"Order matters, no repeats","tex":"A_n^k=\\frac{n!}{(n-k)!}"},{"name":"Order does not matter, no repeats","tex":"C_n^k=\\binom nk=\\frac{n!}{k!(n-k)!}"},{"name":"Equally likely outcomes","tex":"P(A)=\\frac{\\text{ways to get }A}{\\text{all possible ways}}"},{"name":"Newton’s binomial formula","tex":"(a+b)^n=\\sum_{k=0}^{n}\\binom nk a^{n-k}b^k"},{"name":"First two terms for small $|x|$","tex":"(1+x)^n\\approx 1+nx"},{"name":"First three terms for small $|x|$","tex":"(1+x)^n\\approx 1+nx+\\binom n2 x^2"}],"terms":[{"word":"Factorial","text":"Multiply the whole numbers from $1$ to $n$. For example, $4!=24$. We use $0!=1$."},{"word":"Arrangement","text":"Choose $k$ of $n$ different objects in order. If you use all of them, you get a permutation. There are $n!$ permutations."},{"word":"Combination","text":"Choose a group of $k$ objects. A pair AB is the same as BA. Count it once."},{"word":"Favourable outcome","text":"A result that gives the event we want. Count all results in the same way."},{"word":"Binomial coefficient","text":"In $(1+x)^n$, choose $x$ from $k$ of the $n$ factors. There are $\\binom nk$ ways. This is the number before $x^k$."},{"word":"Estimate","text":"A value close to the exact answer. Keep the first terms of the expansion and check the error, especially for large $n$."},{"word":"Permutation","text":"An ordered list of all the objects. Four different books have $4!=24$ orders."}],"examples":[{"task":"A bag has 5 blue balls and 3 gold balls. Each ball has the same chance. Draw 2 without putting the first back. What is the chance of one gold ball?","steps":["Order does not matter. There are $8$ choices for the first ball and $7$ for the second.","Each pair appears twice. There are $\\binom82=8\\cdot7/2=28$ pairs.","Choose one gold and one blue. This gives $3\\cdot5=15$ pairs.","The probability is $\\frac{15}{28}\\approx 0.5357$."]},{"task":"A plant is 100 cm tall. Its height grows by 2% each week. Estimate its height after 5 weeks.","steps":["Each week we multiply by $1.02$. The exact model is $100(1+0.02)^5$.","With two terms we get $100(1+5\\cdot0.02)=110$ cm.","There are $\\binom52=10$ ways to pick two factors. Add $100\\cdot10\\cdot0.02^2=0.4$ cm.","The estimate is $110.4$ cm. The exact model gives $110.40808032$ cm. The error is less than $0.01$ cm."]}],"videos":[{"title":"Combinations | Khan Academy","url":"https://www.youtube.com/watch?v=Zryrco_IrsA"},{"title":"Pascal’s triangle and the binomial theorem | The Organic Chemistry Tutor","url":"https://www.youtube.com/watch?v=s19dWIHficY"}],"questions":[{"text":"Easy · Six players want to train in pairs. How many different pairs can they make?","answer":15,"explain":["Pick a player. There are five possible partners.","There are $6\\cdot5=30$ ordered choices. Each pair appears twice.","Divide by two. The answer is $30/2=15$ pairs."]},{"text":"Easy · From six players, choose a captain and a different helper. How many choices are there?","answer":30,"explain":["Choose one of the six players as captain.","Five players are left for the helper. The roles are different.","Multiply $6\\cdot5=30$. Do not divide by two."]},{"text":"Easy · Three of six tickets win a prize. Choose two tickets at random without replacement. What is the probability that both win?","answer":0.2,"explain":["All pairs are equally likely. There are $\\binom62=15$ pairs.","There are $\\binom32=3$ winning pairs.","Divide the two counts. $P=3/15=0.2$."]},{"text":"Medium · What is the coefficient of $x^2$ in $(1+x)^5$?","answer":10,"explain":["Each dot stands for a factor. Pick two factors to give $x$.","The other factors give $1$. Order does not matter, so the coefficient is $\\binom52=5\\cdot4/2=10$."]},{"text":"Medium · A price starts at 100. It rises by 2% four times. Use the first three terms of the binomial formula to estimate the new price.","answer":108.24,"explain":["Use $x=0.02$ and $n=4$. The first two terms give $1+4x=1.08$.","Add $\\binom42 x^2=6(0.02)^2=0.0024$.","Multiply by the starting price. $100\\cdot1.0824=108.24$."]},{"text":"Medium · A tank holds 100 litres. Each day it loses 4% of the water left. Use only the first two terms to estimate the litres left after three days.","answer":88,"explain":["A loss means $x=-0.04$. The model is $100(1-0.04)^3$.","Use $1+3x=1-3\\cdot0.04=0.88$.","The estimate is $100(0.88)=88$ litres. The exact value is slightly higher."]},{"text":"Medium · How many ways can you put four different books in a row?","answer":24,"explain":["Count the choices for each place. There are four choices, then three, then two, then one.","$4!=4\\cdot3\\cdot2\\cdot1=24$."]},{"text":"Hard · A group has 4 first-year and 3 second-year students. Choose a team of 3 at random. Find the probability of exactly 2 first-year students.","answer":0.5142857142857142,"explain":["Choose 2 of 4 and 1 of 3. This gives $\\binom42\\binom31=18$ teams.","There are $\\binom73=35$ teams. The answer is $18/35$."]},{"text":"Hard · Find the coefficient of $x^3$ in $(2+x)^6$.","answer":160,"explain":["Choose three factors for $x$. There are $\\binom63=20$ ways.","The other three factors each give 2. Multiply $20\\cdot2^3=160$."]},{"text":"Hard · Estimate $1000(1.01)^4$ using the first three terms. What is the absolute error?","options":["0.0401","0.00401","0.000401","0.6"],"answer":1,"explain":["The estimate is $1040.6$. The exact result is $1040.60401$.","Subtract the smaller value from the larger one. The error is $0.00401$."]},{"text":"Challenge · A study group has 8 members. Choose 3 at random. What is the chance that Sam is on the team?","answer":0.375,"explain":["Fix Sam in one place. Choose the other two from seven students.","There are 21 teams with Sam and 56 teams in total. Divide $21/56=3/8$."]},{"text":"Challenge · A password has three different digits. The first digit may be zero. How many passwords are possible?","answer":720,"explain":["The positions are different. There are 10 choices for the first digit.","With no repeats, there are 9 choices next and then 8. Multiply $10\\cdot9\\cdot8=720$."]}]},{"id":"events","title":"Probability of an event","intro":"A fair die shows an even number. Does that change the chance of a six? Learn when to add, when to multiply and which outcomes to count.","formulas":[{"name":"Equally likely outcomes","tex":"P(A)=\\frac{|A|}{|\\Omega|}"},{"name":"Limits","tex":"0\\le P(A)\\le1"},{"name":"Certain and impossible","tex":"P(\\Omega)=1,\\quad P(\\varnothing)=0"},{"name":"Complement","tex":"P(A^c)=1-P(A)"},{"name":"Either event or both","tex":"P(A\\cup B)=P(A)+P(B)-P(A\\cap B)"},{"name":"Given B, if $P(B)>0$","tex":"P(A\\mid B)=\\frac{P(A\\cap B)}{P(B)}"},{"name":"Both events","tex":"P(A\\cap B)=P(B)P(A\\mid B)"},{"name":"Independent events only","tex":"P(A\\cap B)=P(A)P(B)"}],"terms":[{"word":"Sample space","text":"The set of all possible outcomes. An event is a set of outcomes in this space."},{"word":"Complement","text":"All outcomes outside the event."},{"word":"Disjoint events","text":"They cannot happen together. Their overlap is zero."},{"word":"Independent events","text":"Learning about one does not change the chance of the other."},{"word":"Conditional probability","text":"Count only the outcomes that fit the new information."},{"word":"Union","text":"All outcomes in A, in B or in both."},{"word":"Intersection","text":"All outcomes that belong to both events."}],"examples":[{"task":"Of 20 students, 12 study music, 8 study art and 5 study both. Find the chance of at least one club and the chance of music given art.","steps":["Add 12 and 8. The 5 students in both groups appear twice.","Count them once. $(12+8-5)/20=0.75$.","Only 8 study art. Of these, 5 study music. The answer is $5/8=0.625$."]},{"task":"A bag has 3 red and 2 white beads. Draw two without replacement. What is the chance that both are red?","steps":["The first chance is $3/5$.","After a red bead, 2 red beads remain among 4.","Multiply along this path. $\\frac35\\cdot\\frac24=0.3$."]}],"videos":[{"title":"Addition and multiplication rules | The Organic Chemistry Tutor","url":"https://www.youtube.com/watch?v=94AmzeR9n2w"},{"title":"Conditional probability | Khan Academy","url":"https://www.youtube.com/watch?v=6xPkG2pA-TU"}],"questions":[{"text":"Easy · Roll a fair die. What is the probability of a number greater than 4?","answer":0.3333333333333333,"explain":["The possible results are 1 to 6.","Only 5 and 6 work. Divide $2/6=1/3$."]},{"text":"Easy · The chance of rain is 0.28. Find the chance of no rain.","answer":0.72,"explain":["Rain and no rain cover all outcomes.","Take the complement. $1-0.28=0.72$."]},{"text":"Easy · Roll a fair die. Which two events cannot happen together?","options":["Even and above 3","Odd and even","Odd and below 4"],"answer":1,"explain":["Check whether the same face can be in both groups.","No face is both odd and even. The other pairs share at least one face."]},{"text":"Medium · In a class of 25, 7 like only A, 5 like both and 3 like only B. Find the chance of A or B.","answer":0.6,"explain":["Add the three separate regions once.","There are $7+5+3=15$ students. Divide by 25 to get $0.6$."]},{"text":"Medium · The diagram shows 7 in A only, 5 in both and 3 in B only. Find $P(A|B)$.","answer":0.625,"explain":["The condition limits us to the 8 students in B.","Five are also in A. Divide $5/8=0.625$."]},{"text":"Medium · Two independent lights work with probabilities 0.9 and 0.8. Find the chance that both work.","answer":0.72,"explain":["Independence lets you multiply the probabilities.","$0.9\\cdot0.8=0.72$."]},{"text":"Medium · A box contains 5 green and 3 red cards. Draw two without replacement. Find the chance that both are green.","answer":0.35714285714285715,"explain":["The first chance is $5/8$. After a green card the next chance is $4/7$.","Multiply $\\frac58\\cdot\\frac47=\\frac5{14}$."]},{"text":"Hard · If $P(A)=0.65$, $P(B)=0.5$ and $P(A\\cup B)=0.85$, find $P(A\\cap B)$.","answer":0.3,"explain":["Adding A and B counts the overlap twice.","Subtract the union. $0.65+0.5-0.85=0.30$."]},{"text":"Hard · Two fair dice are independent. Given a sum of 8, what is the chance that one die shows 3?","answer":0.4,"explain":["There are five ordered pairs with sum 8. They are equally likely.","Two work, $(3,5)$ and $(5,3)$. The answer is $2/5$."]},{"text":"Hard · A and B are independent. $P(A)=0.4$ and $P(A\\cup B)=0.7$. Find $P(B)$.","answer":0.5,"explain":["The chance of neither is $0.3$. The chance of no A is $0.6$.","Divide $0.3/0.6=0.5$ for no B. Then $P(B)=1-0.5=0.5$."]},{"text":"Challenge · A student rolls two fair independent dice. Given that at least one die shows 6, what is the chance that both show 6?","answer":0.09090909090909091,"explain":["Count six pairs with the first die showing 6 and six with the second showing 6.","The pair (6,6) appears twice. There are 11 possible pairs and only one double six."]},{"text":"Challenge · A and B are disjoint. Their probabilities are 0.3 and 0.4. Which statement is true?","options":["They are independent","They cover every possible outcome","They are dependent"],"answer":2,"explain":["Disjoint events have zero overlap.","Independence would give an overlap of $0.3\\cdot0.4=0.12$. The events are dependent."]}]},{"id":"bayes","title":"Bayes and Bernoulli formulas","intro":"A factory uses two production lines. If a part is faulty, which line did it probably come from? Trace the paths, then study repeated trials.","formulas":[{"name":"Total probability","tex":"P(E)=\\sum_i P(H_i)P(E\\mid H_i)"},{"name":"Bayes, for $P(E)>0$","tex":"P(H_i\\mid E)=\\frac{P(H_i)P(E\\mid H_i)}{P(E)}"},{"name":"Exactly k successes","tex":"P(X=k)=\\binom nk p^k(1-p)^{n-k}"},{"name":"At least one","tex":"P(X\\ge1)=1-(1-p)^n"},{"name":"At most k","tex":"P(X\\le k)=\\sum_{j=0}^{k}P(X=j)"},{"name":"Mean and variance","tex":"E(X)=np,\\quad D(X)=np(1-p)"}],"terms":[{"word":"Hypotheses","text":"Different possible sources. Every outcome must belong to exactly one source. Use sources with positive probability."},{"word":"Prior","text":"The chance of a source before we see the result."},{"word":"Posterior","text":"The chance of a source after we see the result."},{"word":"Bernoulli trial","text":"One trial has two outcomes, success or failure. For the formula, use a fixed number of independent trials with the same success chance each time."},{"word":"Likelihood","text":"The probability of the observed result under a given hypothesis."},{"word":"Binomial distribution","text":"The probabilities of the success counts in a fixed number of independent trials with the same success chance."},{"word":"Total probability","text":"Find the chance of an event by adding the probabilities of the paths that lead to it. The paths must be disjoint and cover all cases."}],"examples":[{"task":"A makes 60% of all parts. B makes the rest. Their fault rates are 2% and 5%. Given a fault, find the chance it came from A.","steps":["Out of 1,000 parts, expect 600 from A and 400 from B.","Expect $600\\cdot0.02=12$ faults from A and $400\\cdot0.05=20$ from B.","The total fault rate is $32/1000=0.032$.","Among the faults, A accounts for $12/32=0.375$."]},{"task":"A sensor detects a signal with probability 0.8 each time. In 3 independent trials, find the chance of exactly 2 detections and of at least one.","steps":["One pattern has probability $0.8^2(0.2)=0.128$.","The miss can be first, second or third. Multiply by 3 to get $0.384$.","For at least one, exclude three misses. $1-0.2^3=0.992$."]}],"videos":[{"title":"Bayes’ theorem | 3Blue1Brown","url":"https://www.youtube.com/watch?v=HZGCoVF3YvM"},{"title":"The binomial distribution | Khan Academy","url":"https://www.youtube.com/watch?v=WWv0RUxDfbs"}],"questions":[{"text":"Easy · A machine works with probability 0.92. What is its failure probability?","answer":0.08,"explain":["Success and failure are the two outcomes.","Subtract $1-0.92=0.08$."]},{"text":"Easy · Line A makes 70% of parts. Of these, 10% fail. What is the chance that a random part is from A and fails?","answer":0.07,"explain":["Follow the path from the start to A and then to failure E.","Multiply $0.7\\cdot0.1=0.07$."]},{"text":"Easy · The two sources are A and B. $P(A)=0.7$. Their failure rates are 0.1 and 0.2. Find the total failure probability.","answer":0.13,"explain":["Use both paths. B has share 0.3.","$0.7\\cdot0.1+0.3\\cdot0.2=0.13$."]},{"text":"Medium · A fair coin is tossed 5 times independently. What is the expected number of heads?","answer":2.5,"explain":["The mean is the number of trials times the chance of success.","$5\\cdot0.5=2.5$. A mean need not be a possible count."]},{"text":"Medium · Find the chance of exactly 2 heads in 4 independent fair tosses.","answer":0.375,"explain":["There are $\\binom42=6$ ways to place the heads.","There are 16 equally likely results. The answer is $6/16=0.375$."]},{"text":"Medium · A bus is late with probability 0.2 each day. Assume independent days. Find the chance of at least one delay in 3 days.","answer":0.488,"explain":["Use the opposite event. All three buses arrive on time with probability $0.8^3$.","Subtract $1-0.512=0.488$."]},{"text":"Medium · Three independent trials have success chance 0.6 each. Find the probability of at most one success.","answer":0.352,"explain":["Include zero successes and one success.","$0.4^3+3\\cdot0.6\\cdot0.4^2=0.352$."]},{"text":"Hard · Line A makes 70% of parts and B makes 30%. Fault rates are 10% and 20%. Given a fault, find the probability of A.","answer":0.5384615384615384,"explain":["Per 100 parts, expect 7 faults from A and 6 from B.","The new total is 13 faults. The share from A is $7/13$."]},{"text":"Hard · Two boxes have equal chances of being picked. In A, 3 of 4 balls are red. In B, 1 of 4 is red. Draw twice from the same box with replacement. Given two reds, find the chance of A.","answer":0.9,"explain":["The chances of two reds in A and B are $9/16$ and $1/16$.","Equal priors cancel. The share for A is $9/(9+1)=0.9$."]},{"text":"Hard · An inspector takes 4 items without replacement from 6 good and 4 faulty items. Why is the usual binomial formula not exact?","options":["Four trials are too few","There are two outcomes","Each draw changes the next chance"],"answer":2,"explain":["Compare the chance of a fault before and after a faulty item is taken.","The chance changes from $4/10$ to $3/9$. The trials are dependent."]},{"text":"Challenge · A filter flags 90% of spam and 10% of regular mail. One fifth of all mail is spam. Given a flag, what is the probability of spam?","answer":0.6923076923076923,"explain":["Out of 100 messages, expect 18 flagged spam messages and 8 flagged regular messages.","Use all 26 flags as the new total. The answer is $18/26=9/13$."]},{"text":"Challenge · A student answers 3 independent questions by guessing. Each has 4 choices and one correct answer. Find the chance of at least 2 correct answers.","answer":0.15625,"explain":["Include exactly two and exactly three correct answers. Each success has probability $1/4$.","Add $3(1/4)^2(3/4)+(1/4)^3=10/64=5/32$."]}]},{"id":"random-variables","title":"Random variables","intro":"How many messages arrive in an hour? How long do you wait for the next one? Learn to tell counts from measurements and build a table of probabilities.","formulas":[{"name":"Distribution law","tex":"p_i=P(X=x_i),\\quad \\sum_i p_i=1"},{"name":"Expected value","tex":"\\mu=E(X)=\\sum_i x_i p_i"},{"name":"Variance","tex":"D(X)=\\sum_i x_i^2p_i-\\mu^2"},{"name":"Standard deviation","tex":"\\sigma=\\sqrt{D(X)}"},{"name":"Area under a density","tex":"P(a\\le X\\le b)=\\int_a^b f(x)\\,dx"},{"name":"Uniform on $[0,T]$ with $0\\le a\\le b\\le T$ and $T>0$","tex":"P(a\\le X\\le b)=\\frac{b-a}{T}"}],"terms":[{"word":"Random variable","text":"A rule that gives a number for each outcome."},{"word":"Discrete","text":"The possible values can be listed. A count of messages can be 0, 1, 2 and so on."},{"word":"Continuous","text":"A waiting time can take any value in an interval. In a continuous model a single point has probability zero."},{"word":"Distribution law","text":"List each possible value once with its probability. All probabilities are between 0 and 1 and their sum is 1."},{"word":"Density","text":"The total area under the curve is 1. Use area to find the probability of an interval."},{"word":"Expected value","text":"The probability-weighted average of the possible values."},{"word":"Variance","text":"The expected squared distance from the mean."}],"examples":[{"task":"A shop sells 0, 1 or 2 notebooks per hour with probabilities 0.2, 0.5 and 0.3. Find the mean and variance.","steps":["Check the total. $0.2+0.5+0.3=1$.","$E(X)=0+1\\cdot0.5+2\\cdot0.3=1.1$.","$E(X^2)=0+1\\cdot0.5+4\\cdot0.3=1.7$.","Subtract the square of the mean. $D(X)=1.7-1.1^2=0.49$."]},{"task":"A bus comes every 12 minutes. Arrivals are uniform over a cycle. What is the chance of waiting between 3 and 8 minutes?","steps":["The whole interval has length 12.","The target interval has length $8-3=5$.","The area is $5/12$. A wait of exactly 3 minutes has probability zero."]}],"videos":[{"title":"Discrete and continuous random variables | Khan Academy","url":"https://www.youtube.com/watch?v=dOr0NKyD31Q"},{"title":"Expected value of a discrete random variable | Khan Academy","url":"https://www.youtube.com/watch?v=qafPcWNUiM8"}],"questions":[{"text":"Easy · Which variable is continuous in a model with exact measurements?","options":["Number of books","Time until a bus arrives","Number of buses"],"answer":1,"explain":["Can the values be counted one by one?","Time can take any value in an interval. The other choices are counts."]},{"text":"Easy · X counts heads in three tosses. How many different values can X take?","answer":4,"explain":["Remember that zero heads is possible.","The values are 0, 1, 2 and 3. There are four."]},{"text":"Easy · A probability row has values 0.25, 0.45 and one missing number. Find it.","answer":0.3,"explain":["Add the known probabilities. The total is 0.70.","Subtract $1-0.70=0.30$."]},{"text":"Medium · X takes 0, 1, 2 with probabilities 0.2, 0.5, 0.3. Find $P(X\\ge1)$.","answer":0.8,"explain":["Include both 1 and 2.","Add $0.5+0.3=0.8$."]},{"text":"Medium · A fair coin is tossed twice independently. What is the chance of exactly one head?","answer":0.5,"explain":["List TT, HT, TH and HH. The counts are not equally likely.","HT and TH both give one head. The chance is $2/4$."]},{"text":"Medium · A waiting time is uniform from 0 to 20 minutes. Find the chance of waiting between 4 and 11 minutes.","answer":0.35,"explain":["The target length is 7. The full length is 20.","The area is $7/20=0.35$."]},{"text":"Medium · For a continuous waiting time uniform on $[0,10]$, find $P(X=5)$.","answer":0,"explain":["A single point has no width.","Its area is zero even though the density is $0.1$."]},{"text":"Hard · X takes 0, 1 and 2 with probabilities 0.1, 0.4 and 0.5. Find its mean.","answer":1.4,"explain":["Weight each value by its probability.","$0+1\\cdot0.4+2\\cdot0.5=1.4$."]},{"text":"Hard · X takes 0, 1 and 2 with probabilities 0.1, 0.4 and 0.5. Find its variance.","answer":0.44,"explain":["The mean is 1.4. The mean of the squares is $0.4+4\\cdot0.5=2.4$.","Subtract $2.4-1.4^2=0.44$."]},{"text":"Hard · X takes 0, 1 and 2. Its mean is 1.3 and $P(X=0)=0.2$. Find $P(X=2)$.","answer":0.5,"explain":["Write $p=P(X=2)$. Then $P(X=1)=0.8-p$.","Solve $0.8-p+2p=1.3$. This gives $p=0.5$."]},{"text":"Challenge · A game pays 8 points with probability 0.25 and zero otherwise. Each play costs 3 points. Find the expected net gain per play.","answer":-1,"explain":["The net gains are 5 points on a win and −3 on a loss.","The mean is $5(0.25)-3(0.75)=-1$."]},{"text":"Challenge · A delivery time is uniform from 10 to 30 minutes. Given that it takes more than 18 minutes, find the chance it takes at most 24 minutes.","answer":0.5,"explain":["The condition leaves the interval from 18 to 30. Its length is 12.","The target length is $24-18=6$. The probability is $6/12=0.5$."]}]}];

const formulas = {"1":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>1\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","7":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>7\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","8":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>8\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","A_n^k=\\frac{n!}{(n-k)!}":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmsubsup>\u003cmi>A\u003c/mi>\u003cmi>n\u003c/mi>\u003cmi>k\u003c/mi>\u003c/msubsup>\u003cmo>=\u003c/mo>\u003cmfrac>\u003cmrow>\u003cmi>n\u003c/mi>\u003cmo stretchy=\"false\">!\u003c/mo>\u003c/mrow>\u003cmrow>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>n\u003c/mi>\u003cmo>−\u003c/mo>\u003cmi>k\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo stretchy=\"false\">!\u003c/mo>\u003c/mrow>\u003c/mfrac>\u003c/mrow>\u003c/semantics>\u003c/math>","C_n^k=\\binom nk=\\frac{n!}{k!(n-k)!}":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmsubsup>\u003cmi>C\u003c/mi>\u003cmi>n\u003c/mi>\u003cmi>k\u003c/mi>\u003c/msubsup>\u003cmo>=\u003c/mo>\u003cmrow>\u003cmo fence=\"true\">(\u003c/mo>\u003cmfrac linethickness=\"0px\">\u003cmi>n\u003c/mi>\u003cmi>k\u003c/mi>\u003c/mfrac>\u003cmo fence=\"true\">)\u003c/mo>\u003c/mrow>\u003cmo>=\u003c/mo>\u003cmfrac>\u003cmrow>\u003cmi>n\u003c/mi>\u003cmo stretchy=\"false\">!\u003c/mo>\u003c/mrow>\u003cmrow>\u003cmi>k\u003c/mi>\u003cmo stretchy=\"false\">!\u003c/mo>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>n\u003c/mi>\u003cmo>−\u003c/mo>\u003cmi>k\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo stretchy=\"false\">!\u003c/mo>\u003c/mrow>\u003c/mfrac>\u003c/mrow>\u003c/semantics>\u003c/math>","P(A)=\\frac{\\text{ways to get }A}{\\text{all possible ways}}":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmfrac>\u003cmrow>\u003cmtext>ways to get \u003c/mtext>\u003cmi>A\u003c/mi>\u003c/mrow>\u003cmtext>all possible ways\u003c/mtext>\u003c/mfrac>\u003c/mrow>\u003c/semantics>\u003c/math>","(a+b)^n=\\sum_{k=0}^{n}\\binom nk a^{n-k}b^k":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>a\u003c/mi>\u003cmo>+\u003c/mo>\u003cmi>b\u003c/mi>\u003cmsup>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmi>n\u003c/mi>\u003c/msup>\u003cmo>=\u003c/mo>\u003cmunderover>\u003cmo>∑\u003c/mo>\u003cmrow>\u003cmi>k\u003c/mi>\u003cmo>=\u003c/mo>\u003cmn>0\u003c/mn>\u003c/mrow>\u003cmi>n\u003c/mi>\u003c/munderover>\u003cmrow>\u003cmo fence=\"true\">(\u003c/mo>\u003cmfrac linethickness=\"0px\">\u003cmi>n\u003c/mi>\u003cmi>k\u003c/mi>\u003c/mfrac>\u003cmo fence=\"true\">)\u003c/mo>\u003c/mrow>\u003cmsup>\u003cmi>a\u003c/mi>\u003cmrow>\u003cmi>n\u003c/mi>\u003cmo>−\u003c/mo>\u003cmi>k\u003c/mi>\u003c/mrow>\u003c/msup>\u003cmsup>\u003cmi>b\u003c/mi>\u003cmi>k\u003c/mi>\u003c/msup>\u003c/mrow>\u003c/semantics>\u003c/math>","(1+x)^n\\approx 1+nx":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>+\u003c/mo>\u003cmi>x\u003c/mi>\u003cmsup>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmi>n\u003c/mi>\u003c/msup>\u003cmo>≈\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>+\u003c/mo>\u003cmi>n\u003c/mi>\u003cmi>x\u003c/mi>\u003c/mrow>\u003c/semantics>\u003c/math>","(1+x)^n\\approx 1+nx+\\binom n2 x^2":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>+\u003c/mo>\u003cmi>x\u003c/mi>\u003cmsup>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmi>n\u003c/mi>\u003c/msup>\u003cmo>≈\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>+\u003c/mo>\u003cmi>n\u003c/mi>\u003cmi>x\u003c/mi>\u003cmo>+\u003c/mo>\u003cmrow>\u003cmo fence=\"true\">(\u003c/mo>\u003cmfrac linethickness=\"0px\">\u003cmi>n\u003c/mi>\u003cmn>2\u003c/mn>\u003c/mfrac>\u003cmo fence=\"true\">)\u003c/mo>\u003c/mrow>\u003cmsup>\u003cmi>x\u003c/mi>\u003cmn>2\u003c/mn>\u003c/msup>\u003c/mrow>\u003c/semantics>\u003c/math>","|x|":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi mathvariant=\"normal\">∣\u003c/mi>\u003cmi>x\u003c/mi>\u003cmi mathvariant=\"normal\">∣\u003c/mi>\u003c/mrow>\u003c/semantics>\u003c/math>","n":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>n\u003c/mi>\u003c/mrow>\u003c/semantics>\u003c/math>","4!=24":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>4\u003c/mn>\u003cmo stretchy=\"false\">!\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>24\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","0!=1":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0\u003c/mn>\u003cmo stretchy=\"false\">!\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>1\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","k":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>k\u003c/mi>\u003c/mrow>\u003c/semantics>\u003c/math>","n!":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>n\u003c/mi>\u003cmo stretchy=\"false\">!\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","(1+x)^n":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>+\u003c/mo>\u003cmi>x\u003c/mi>\u003cmsup>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmi>n\u003c/mi>\u003c/msup>\u003c/mrow>\u003c/semantics>\u003c/math>","x":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>x\u003c/mi>\u003c/mrow>\u003c/semantics>\u003c/math>","\\binom nk":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmo fence=\"true\">(\u003c/mo>\u003cmfrac linethickness=\"0px\">\u003cmi>n\u003c/mi>\u003cmi>k\u003c/mi>\u003c/mfrac>\u003cmo fence=\"true\">)\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","x^k":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmsup>\u003cmi>x\u003c/mi>\u003cmi>k\u003c/mi>\u003c/msup>\u003c/mrow>\u003c/semantics>\u003c/math>","\\binom82=8\\cdot7/2=28":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmrow>\u003cmo fence=\"true\">(\u003c/mo>\u003cmfrac linethickness=\"0px\">\u003cmn>8\u003c/mn>\u003cmn>2\u003c/mn>\u003c/mfrac>\u003cmo fence=\"true\">)\u003c/mo>\u003c/mrow>\u003cmo>=\u003c/mo>\u003cmn>8\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>7\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>2\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>28\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","3\\cdot5=15":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>3\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>5\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>15\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","\\frac{15}{28}\\approx 0.5357":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmfrac>\u003cmn>15\u003c/mn>\u003cmn>28\u003c/mn>\u003c/mfrac>\u003cmo>≈\u003c/mo>\u003cmn>0.5357\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","1.02":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>1.02\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","100(1+0.02)^5":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>100\u003c/mn>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>0.02\u003c/mn>\u003cmsup>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmn>5\u003c/mn>\u003c/msup>\u003c/mrow>\u003c/semantics>\u003c/math>","100(1+5\\cdot0.02)=110":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>100\u003c/mn>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>5\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>0.02\u003c/mn>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>110\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","\\binom52=10":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmrow>\u003cmo fence=\"true\">(\u003c/mo>\u003cmfrac linethickness=\"0px\">\u003cmn>5\u003c/mn>\u003cmn>2\u003c/mn>\u003c/mfrac>\u003cmo fence=\"true\">)\u003c/mo>\u003c/mrow>\u003cmo>=\u003c/mo>\u003cmn>10\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","100\\cdot10\\cdot0.02^2=0.4":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>100\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>10\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmsup>\u003cmn>0.02\u003c/mn>\u003cmn>2\u003c/mn>\u003c/msup>\u003cmo>=\u003c/mo>\u003cmn>0.4\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","110.4":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>110.4\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","110.40808032":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>110.40808032\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","0.01":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0.01\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","6\\cdot5=30":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>6\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>5\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>30\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","30/2=15":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>30\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>2\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>15\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","\\binom62=15":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmrow>\u003cmo fence=\"true\">(\u003c/mo>\u003cmfrac linethickness=\"0px\">\u003cmn>6\u003c/mn>\u003cmn>2\u003c/mn>\u003c/mfrac>\u003cmo fence=\"true\">)\u003c/mo>\u003c/mrow>\u003cmo>=\u003c/mo>\u003cmn>15\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","\\binom32=3":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmrow>\u003cmo fence=\"true\">(\u003c/mo>\u003cmfrac linethickness=\"0px\">\u003cmn>3\u003c/mn>\u003cmn>2\u003c/mn>\u003c/mfrac>\u003cmo fence=\"true\">)\u003c/mo>\u003c/mrow>\u003cmo>=\u003c/mo>\u003cmn>3\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","P=3/15=0.2":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo>=\u003c/mo>\u003cmn>3\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>15\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.2\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","x^2":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmsup>\u003cmi>x\u003c/mi>\u003cmn>2\u003c/mn>\u003c/msup>\u003c/mrow>\u003c/semantics>\u003c/math>","(1+x)^5":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>+\u003c/mo>\u003cmi>x\u003c/mi>\u003cmsup>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmn>5\u003c/mn>\u003c/msup>\u003c/mrow>\u003c/semantics>\u003c/math>","\\binom52=5\\cdot4/2=10":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmrow>\u003cmo fence=\"true\">(\u003c/mo>\u003cmfrac linethickness=\"0px\">\u003cmn>5\u003c/mn>\u003cmn>2\u003c/mn>\u003c/mfrac>\u003cmo fence=\"true\">)\u003c/mo>\u003c/mrow>\u003cmo>=\u003c/mo>\u003cmn>5\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>4\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>2\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>10\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","x=0.02":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>x\u003c/mi>\u003cmo>=\u003c/mo>\u003cmn>0.02\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","n=4":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>n\u003c/mi>\u003cmo>=\u003c/mo>\u003cmn>4\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","1+4x=1.08":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>1\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>4\u003c/mn>\u003cmi>x\u003c/mi>\u003cmo>=\u003c/mo>\u003cmn>1.08\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","\\binom42 x^2=6(0.02)^2=0.0024":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmrow>\u003cmo fence=\"true\">(\u003c/mo>\u003cmfrac linethickness=\"0px\">\u003cmn>4\u003c/mn>\u003cmn>2\u003c/mn>\u003c/mfrac>\u003cmo fence=\"true\">)\u003c/mo>\u003c/mrow>\u003cmsup>\u003cmi>x\u003c/mi>\u003cmn>2\u003c/mn>\u003c/msup>\u003cmo>=\u003c/mo>\u003cmn>6\u003c/mn>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>0.02\u003c/mn>\u003cmsup>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmn>2\u003c/mn>\u003c/msup>\u003cmo>=\u003c/mo>\u003cmn>0.0024\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","100\\cdot1.0824=108.24":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>100\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>1.0824\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>108.24\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","x=-0.04":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>x\u003c/mi>\u003cmo>=\u003c/mo>\u003cmo>−\u003c/mo>\u003cmn>0.04\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","100(1-0.04)^3":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>100\u003c/mn>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>−\u003c/mo>\u003cmn>0.04\u003c/mn>\u003cmsup>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmn>3\u003c/mn>\u003c/msup>\u003c/mrow>\u003c/semantics>\u003c/math>","1+3x=1-3\\cdot0.04=0.88":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>1\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>3\u003c/mn>\u003cmi>x\u003c/mi>\u003cmo>=\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>−\u003c/mo>\u003cmn>3\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>0.04\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.88\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","100(0.88)=88":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>100\u003c/mn>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>0.88\u003c/mn>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>88\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","4!=4\\cdot3\\cdot2\\cdot1=24":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>4\u003c/mn>\u003cmo stretchy=\"false\">!\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>4\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>3\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>2\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>24\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","\\binom42\\binom31=18":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmrow>\u003cmo fence=\"true\">(\u003c/mo>\u003cmfrac linethickness=\"0px\">\u003cmn>4\u003c/mn>\u003cmn>2\u003c/mn>\u003c/mfrac>\u003cmo fence=\"true\">)\u003c/mo>\u003c/mrow>\u003cmrow>\u003cmo fence=\"true\">(\u003c/mo>\u003cmfrac linethickness=\"0px\">\u003cmn>3\u003c/mn>\u003cmn>1\u003c/mn>\u003c/mfrac>\u003cmo fence=\"true\">)\u003c/mo>\u003c/mrow>\u003cmo>=\u003c/mo>\u003cmn>18\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","\\binom73=35":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmrow>\u003cmo fence=\"true\">(\u003c/mo>\u003cmfrac linethickness=\"0px\">\u003cmn>7\u003c/mn>\u003cmn>3\u003c/mn>\u003c/mfrac>\u003cmo fence=\"true\">)\u003c/mo>\u003c/mrow>\u003cmo>=\u003c/mo>\u003cmn>35\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","18/35":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>18\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>35\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","x^3":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmsup>\u003cmi>x\u003c/mi>\u003cmn>3\u003c/mn>\u003c/msup>\u003c/mrow>\u003c/semantics>\u003c/math>","(2+x)^6":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>2\u003c/mn>\u003cmo>+\u003c/mo>\u003cmi>x\u003c/mi>\u003cmsup>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmn>6\u003c/mn>\u003c/msup>\u003c/mrow>\u003c/semantics>\u003c/math>","\\binom63=20":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmrow>\u003cmo fence=\"true\">(\u003c/mo>\u003cmfrac linethickness=\"0px\">\u003cmn>6\u003c/mn>\u003cmn>3\u003c/mn>\u003c/mfrac>\u003cmo fence=\"true\">)\u003c/mo>\u003c/mrow>\u003cmo>=\u003c/mo>\u003cmn>20\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","20\\cdot2^3=160":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>20\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmsup>\u003cmn>2\u003c/mn>\u003cmn>3\u003c/mn>\u003c/msup>\u003cmo>=\u003c/mo>\u003cmn>160\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","1000(1.01)^4":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>1000\u003c/mn>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>1.01\u003c/mn>\u003cmsup>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmn>4\u003c/mn>\u003c/msup>\u003c/mrow>\u003c/semantics>\u003c/math>","1040.6":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>1040.6\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","1040.60401":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>1040.60401\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","0.00401":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0.00401\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","21/56=3/8":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>21\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>56\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>3\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>8\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","10\\cdot9\\cdot8=720":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>10\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>9\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>8\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>720\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","P(A)=\\frac{|A|}{|\\Omega|}":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmfrac>\u003cmrow>\u003cmi mathvariant=\"normal\">∣\u003c/mi>\u003cmi>A\u003c/mi>\u003cmi mathvariant=\"normal\">∣\u003c/mi>\u003c/mrow>\u003cmrow>\u003cmi mathvariant=\"normal\">∣\u003c/mi>\u003cmi mathvariant=\"normal\">Ω\u003c/mi>\u003cmi mathvariant=\"normal\">∣\u003c/mi>\u003c/mrow>\u003c/mfrac>\u003c/mrow>\u003c/semantics>\u003c/math>","0\\le P(A)\\le1":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0\u003c/mn>\u003cmo>≤\u003c/mo>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>≤\u003c/mo>\u003cmn>1\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","P(\\Omega)=1,\\quad P(\\varnothing)=0":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi mathvariant=\"normal\">Ω\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo separator=\"true\">,\u003c/mo>\u003cmspace width=\"1em\"/>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi mathvariant=\"normal\">∅\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>0\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","P(A^c)=1-P(A)":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmsup>\u003cmi>A\u003c/mi>\u003cmi>c\u003c/mi>\u003c/msup>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>−\u003c/mo>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","P(A\\cup B)=P(A)+P(B)-P(A\\cap B)":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmo>∪\u003c/mo>\u003cmi>B\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>+\u003c/mo>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>B\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>−\u003c/mo>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmo>∩\u003c/mo>\u003cmi>B\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","P(A\\mid B)=\\frac{P(A\\cap B)}{P(B)}":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmo>∣\u003c/mo>\u003cmi>B\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmfrac>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmo>∩\u003c/mo>\u003cmi>B\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>B\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003c/mfrac>\u003c/mrow>\u003c/semantics>\u003c/math>","P(A\\cap B)=P(B)P(A\\mid B)":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmo>∩\u003c/mo>\u003cmi>B\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>B\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmo>∣\u003c/mo>\u003cmi>B\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","P(A\\cap B)=P(A)P(B)":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmo>∩\u003c/mo>\u003cmi>B\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>B\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","P(B)>0":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>B\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>&gt;\u003c/mo>\u003cmn>0\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","(12+8-5)/20=0.75":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>12\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>8\u003c/mn>\u003cmo>−\u003c/mo>\u003cmn>5\u003c/mn>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>20\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.75\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","5/8=0.625":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>5\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>8\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.625\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","3/5":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>3\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>5\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","\\frac35\\cdot\\frac24=0.3":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmfrac>\u003cmn>3\u003c/mn>\u003cmn>5\u003c/mn>\u003c/mfrac>\u003cmo>⋅\u003c/mo>\u003cmfrac>\u003cmn>2\u003c/mn>\u003cmn>4\u003c/mn>\u003c/mfrac>\u003cmo>=\u003c/mo>\u003cmn>0.3\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","2/6=1/3":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>2\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>6\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>1\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>3\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","1-0.28=0.72":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>1\u003c/mn>\u003cmo>−\u003c/mo>\u003cmn>0.28\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.72\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","7+5+3=15":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>7\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>5\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>3\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>15\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","0.6":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0.6\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","P(A|B)":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmi mathvariant=\"normal\">∣\u003c/mi>\u003cmi>B\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","0.9\\cdot0.8=0.72":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0.9\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>0.8\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.72\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","5/8":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>5\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>8\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","4/7":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>4\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>7\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","\\frac58\\cdot\\frac47=\\frac5{14}":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmfrac>\u003cmn>5\u003c/mn>\u003cmn>8\u003c/mn>\u003c/mfrac>\u003cmo>⋅\u003c/mo>\u003cmfrac>\u003cmn>4\u003c/mn>\u003cmn>7\u003c/mn>\u003c/mfrac>\u003cmo>=\u003c/mo>\u003cmfrac>\u003cmn>5\u003c/mn>\u003cmn>14\u003c/mn>\u003c/mfrac>\u003c/mrow>\u003c/semantics>\u003c/math>","P(A)=0.65":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>0.65\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","P(B)=0.5":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>B\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>0.5\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","P(A\\cup B)=0.85":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmo>∪\u003c/mo>\u003cmi>B\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>0.85\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","P(A\\cap B)":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmo>∩\u003c/mo>\u003cmi>B\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","0.65+0.5-0.85=0.30":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0.65\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>0.5\u003c/mn>\u003cmo>−\u003c/mo>\u003cmn>0.85\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.30\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","(3,5)":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>3\u003c/mn>\u003cmo separator=\"true\">,\u003c/mo>\u003cmn>5\u003c/mn>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","(5,3)":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>5\u003c/mn>\u003cmo separator=\"true\">,\u003c/mo>\u003cmn>3\u003c/mn>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","2/5":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>2\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>5\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","P(A)=0.4":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>0.4\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","P(A\\cup B)=0.7":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmo>∪\u003c/mo>\u003cmi>B\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>0.7\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","P(B)":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>B\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","0.3":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0.3\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","0.3/0.6=0.5":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0.3\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>0.6\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.5\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","P(B)=1-0.5=0.5":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>B\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>−\u003c/mo>\u003cmn>0.5\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.5\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","0.3\\cdot0.4=0.12":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0.3\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>0.4\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.12\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","P(E)=\\sum_i P(H_i)P(E\\mid H_i)":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>E\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmunder>\u003cmo>∑\u003c/mo>\u003cmi>i\u003c/mi>\u003c/munder>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmsub>\u003cmi>H\u003c/mi>\u003cmi>i\u003c/mi>\u003c/msub>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>E\u003c/mi>\u003cmo>∣\u003c/mo>\u003cmsub>\u003cmi>H\u003c/mi>\u003cmi>i\u003c/mi>\u003c/msub>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","P(H_i\\mid E)=\\frac{P(H_i)P(E\\mid H_i)}{P(E)}":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmsub>\u003cmi>H\u003c/mi>\u003cmi>i\u003c/mi>\u003c/msub>\u003cmo>∣\u003c/mo>\u003cmi>E\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmfrac>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmsub>\u003cmi>H\u003c/mi>\u003cmi>i\u003c/mi>\u003c/msub>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>E\u003c/mi>\u003cmo>∣\u003c/mo>\u003cmsub>\u003cmi>H\u003c/mi>\u003cmi>i\u003c/mi>\u003c/msub>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>E\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003c/mfrac>\u003c/mrow>\u003c/semantics>\u003c/math>","P(X=k)=\\binom nk p^k(1-p)^{n-k}":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo>=\u003c/mo>\u003cmi>k\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmrow>\u003cmo fence=\"true\">(\u003c/mo>\u003cmfrac linethickness=\"0px\">\u003cmi>n\u003c/mi>\u003cmi>k\u003c/mi>\u003c/mfrac>\u003cmo fence=\"true\">)\u003c/mo>\u003c/mrow>\u003cmsup>\u003cmi>p\u003c/mi>\u003cmi>k\u003c/mi>\u003c/msup>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>−\u003c/mo>\u003cmi>p\u003c/mi>\u003cmsup>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmrow>\u003cmi>n\u003c/mi>\u003cmo>−\u003c/mo>\u003cmi>k\u003c/mi>\u003c/mrow>\u003c/msup>\u003c/mrow>\u003c/semantics>\u003c/math>","P(X\\ge1)=1-(1-p)^n":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo>≥\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>−\u003c/mo>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>−\u003c/mo>\u003cmi>p\u003c/mi>\u003cmsup>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmi>n\u003c/mi>\u003c/msup>\u003c/mrow>\u003c/semantics>\u003c/math>","P(X\\le k)=\\sum_{j=0}^{k}P(X=j)":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo>≤\u003c/mo>\u003cmi>k\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmunderover>\u003cmo>∑\u003c/mo>\u003cmrow>\u003cmi>j\u003c/mi>\u003cmo>=\u003c/mo>\u003cmn>0\u003c/mn>\u003c/mrow>\u003cmi>k\u003c/mi>\u003c/munderover>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo>=\u003c/mo>\u003cmi>j\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","E(X)=np,\\quad D(X)=np(1-p)":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>E\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmi>n\u003c/mi>\u003cmi>p\u003c/mi>\u003cmo separator=\"true\">,\u003c/mo>\u003cmspace width=\"1em\"/>\u003cmi>D\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmi>n\u003c/mi>\u003cmi>p\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>−\u003c/mo>\u003cmi>p\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","P(E)>0":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>E\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>&gt;\u003c/mo>\u003cmn>0\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","600\\cdot0.02=12":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>600\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>0.02\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>12\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","400\\cdot0.05=20":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>400\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>0.05\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>20\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","32/1000=0.032":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>32\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>1000\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.032\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","12/32=0.375":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>12\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>32\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.375\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","0.8^2(0.2)=0.128":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmsup>\u003cmn>0.8\u003c/mn>\u003cmn>2\u003c/mn>\u003c/msup>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>0.2\u003c/mn>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>0.128\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","0.384":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0.384\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","1-0.2^3=0.992":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>1\u003c/mn>\u003cmo>−\u003c/mo>\u003cmsup>\u003cmn>0.2\u003c/mn>\u003cmn>3\u003c/mn>\u003c/msup>\u003cmo>=\u003c/mo>\u003cmn>0.992\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","1-0.92=0.08":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>1\u003c/mn>\u003cmo>−\u003c/mo>\u003cmn>0.92\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.08\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","0.7\\cdot0.1=0.07":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0.7\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>0.1\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.07\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","P(A)=0.7":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>A\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>0.7\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","0.7\\cdot0.1+0.3\\cdot0.2=0.13":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0.7\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>0.1\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>0.3\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>0.2\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.13\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","5\\cdot0.5=2.5":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>5\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>0.5\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>2.5\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","\\binom42=6":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmrow>\u003cmo fence=\"true\">(\u003c/mo>\u003cmfrac linethickness=\"0px\">\u003cmn>4\u003c/mn>\u003cmn>2\u003c/mn>\u003c/mfrac>\u003cmo fence=\"true\">)\u003c/mo>\u003c/mrow>\u003cmo>=\u003c/mo>\u003cmn>6\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","6/16=0.375":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>6\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>16\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.375\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","0.8^3":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmsup>\u003cmn>0.8\u003c/mn>\u003cmn>3\u003c/mn>\u003c/msup>\u003c/mrow>\u003c/semantics>\u003c/math>","1-0.512=0.488":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>1\u003c/mn>\u003cmo>−\u003c/mo>\u003cmn>0.512\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.488\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","0.4^3+3\\cdot0.6\\cdot0.4^2=0.352":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmsup>\u003cmn>0.4\u003c/mn>\u003cmn>3\u003c/mn>\u003c/msup>\u003cmo>+\u003c/mo>\u003cmn>3\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>0.6\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmsup>\u003cmn>0.4\u003c/mn>\u003cmn>2\u003c/mn>\u003c/msup>\u003cmo>=\u003c/mo>\u003cmn>0.352\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","7/13":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>7\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>13\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","9/16":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>9\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>16\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","1/16":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>1\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>16\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","9/(9+1)=0.9":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>9\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>9\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>0.9\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","4/10":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>4\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>10\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","3/9":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>3\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>9\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","18/26=9/13":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>18\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>26\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>9\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>13\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","1/4":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>1\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>4\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","3(1/4)^2(3/4)+(1/4)^3=10/64=5/32":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>3\u003c/mn>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>1\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>4\u003c/mn>\u003cmsup>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmn>2\u003c/mn>\u003c/msup>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>3\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>4\u003c/mn>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>+\u003c/mo>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>1\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>4\u003c/mn>\u003cmsup>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmn>3\u003c/mn>\u003c/msup>\u003cmo>=\u003c/mo>\u003cmn>10\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>64\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>5\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>32\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","p_i=P(X=x_i),\\quad \\sum_i p_i=1":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmsub>\u003cmi>p\u003c/mi>\u003cmi>i\u003c/mi>\u003c/msub>\u003cmo>=\u003c/mo>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo>=\u003c/mo>\u003cmsub>\u003cmi>x\u003c/mi>\u003cmi>i\u003c/mi>\u003c/msub>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo separator=\"true\">,\u003c/mo>\u003cmspace width=\"1em\"/>\u003cmunder>\u003cmo>∑\u003c/mo>\u003cmi>i\u003c/mi>\u003c/munder>\u003cmsub>\u003cmi>p\u003c/mi>\u003cmi>i\u003c/mi>\u003c/msub>\u003cmo>=\u003c/mo>\u003cmn>1\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","\\mu=E(X)=\\sum_i x_i p_i":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>μ\u003c/mi>\u003cmo>=\u003c/mo>\u003cmi>E\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmunder>\u003cmo>∑\u003c/mo>\u003cmi>i\u003c/mi>\u003c/munder>\u003cmsub>\u003cmi>x\u003c/mi>\u003cmi>i\u003c/mi>\u003c/msub>\u003cmsub>\u003cmi>p\u003c/mi>\u003cmi>i\u003c/mi>\u003c/msub>\u003c/mrow>\u003c/semantics>\u003c/math>","D(X)=\\sum_i x_i^2p_i-\\mu^2":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>D\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmunder>\u003cmo>∑\u003c/mo>\u003cmi>i\u003c/mi>\u003c/munder>\u003cmsubsup>\u003cmi>x\u003c/mi>\u003cmi>i\u003c/mi>\u003cmn>2\u003c/mn>\u003c/msubsup>\u003cmsub>\u003cmi>p\u003c/mi>\u003cmi>i\u003c/mi>\u003c/msub>\u003cmo>−\u003c/mo>\u003cmsup>\u003cmi>μ\u003c/mi>\u003cmn>2\u003c/mn>\u003c/msup>\u003c/mrow>\u003c/semantics>\u003c/math>","\\sigma=\\sqrt{D(X)}":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>σ\u003c/mi>\u003cmo>=\u003c/mo>\u003cmsqrt>\u003cmrow>\u003cmi>D\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003c/msqrt>\u003c/mrow>\u003c/semantics>\u003c/math>","P(a\\le X\\le b)=\\int_a^b f(x)\\,dx":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>a\u003c/mi>\u003cmo>≤\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo>≤\u003c/mo>\u003cmi>b\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmsubsup>\u003cmo>∫\u003c/mo>\u003cmi>a\u003c/mi>\u003cmi>b\u003c/mi>\u003c/msubsup>\u003cmi>f\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>x\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmtext> \u003c/mtext>\u003cmi>d\u003c/mi>\u003cmi>x\u003c/mi>\u003c/mrow>\u003c/semantics>\u003c/math>","P(a\\le X\\le b)=\\frac{b-a}{T}":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>a\u003c/mi>\u003cmo>≤\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo>≤\u003c/mo>\u003cmi>b\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmfrac>\u003cmrow>\u003cmi>b\u003c/mi>\u003cmo>−\u003c/mo>\u003cmi>a\u003c/mi>\u003c/mrow>\u003cmi>T\u003c/mi>\u003c/mfrac>\u003c/mrow>\u003c/semantics>\u003c/math>","[0,T]":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmo stretchy=\"false\">[\u003c/mo>\u003cmn>0\u003c/mn>\u003cmo separator=\"true\">,\u003c/mo>\u003cmi>T\u003c/mi>\u003cmo stretchy=\"false\">]\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","0\\le a\\le b\\le T":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0\u003c/mn>\u003cmo>≤\u003c/mo>\u003cmi>a\u003c/mi>\u003cmo>≤\u003c/mo>\u003cmi>b\u003c/mi>\u003cmo>≤\u003c/mo>\u003cmi>T\u003c/mi>\u003c/mrow>\u003c/semantics>\u003c/math>","T>0":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>T\u003c/mi>\u003cmo>&gt;\u003c/mo>\u003cmn>0\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","0.2+0.5+0.3=1":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0.2\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>0.5\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>0.3\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>1\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","E(X)=0+1\\cdot0.5+2\\cdot0.3=1.1":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>E\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>0\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>0.5\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>2\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>0.3\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>1.1\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","E(X^2)=0+1\\cdot0.5+4\\cdot0.3=1.7":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>E\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmsup>\u003cmi>X\u003c/mi>\u003cmn>2\u003c/mn>\u003c/msup>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>0\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>0.5\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>4\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>0.3\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>1.7\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","D(X)=1.7-1.1^2=0.49":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>D\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>1.7\u003c/mn>\u003cmo>−\u003c/mo>\u003cmsup>\u003cmn>1.1\u003c/mn>\u003cmn>2\u003c/mn>\u003c/msup>\u003cmo>=\u003c/mo>\u003cmn>0.49\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","8-3=5":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>8\u003c/mn>\u003cmo>−\u003c/mo>\u003cmn>3\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>5\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","5/12":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>5\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>12\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","1-0.70=0.30":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>1\u003c/mn>\u003cmo>−\u003c/mo>\u003cmn>0.70\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.30\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","P(X\\ge1)":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo>≥\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","0.5+0.3=0.8":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0.5\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>0.3\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.8\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","2/4":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>2\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>4\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","7/20=0.35":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>7\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>20\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.35\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","[0,10]":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmo stretchy=\"false\">[\u003c/mo>\u003cmn>0\u003c/mn>\u003cmo separator=\"true\">,\u003c/mo>\u003cmn>10\u003c/mn>\u003cmo stretchy=\"false\">]\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","P(X=5)":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo>=\u003c/mo>\u003cmn>5\u003c/mn>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","0.1":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0.1\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","0+1\\cdot0.4+2\\cdot0.5=1.4":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>0.4\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>2\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>0.5\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>1.4\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","0.4+4\\cdot0.5=2.4":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0.4\u003c/mn>\u003cmo>+\u003c/mo>\u003cmn>4\u003c/mn>\u003cmo>⋅\u003c/mo>\u003cmn>0.5\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>2.4\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","2.4-1.4^2=0.44":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>2.4\u003c/mn>\u003cmo>−\u003c/mo>\u003cmsup>\u003cmn>1.4\u003c/mn>\u003cmn>2\u003c/mn>\u003c/msup>\u003cmo>=\u003c/mo>\u003cmn>0.44\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","P(X=0)=0.2":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo>=\u003c/mo>\u003cmn>0\u003c/mn>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>0.2\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","P(X=2)":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo>=\u003c/mo>\u003cmn>2\u003c/mn>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","p=P(X=2)":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>p\u003c/mi>\u003cmo>=\u003c/mo>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo>=\u003c/mo>\u003cmn>2\u003c/mn>\u003cmo stretchy=\"false\">)\u003c/mo>\u003c/mrow>\u003c/semantics>\u003c/math>","P(X=1)=0.8-p":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>P\u003c/mi>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmi>X\u003c/mi>\u003cmo>=\u003c/mo>\u003cmn>1\u003c/mn>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmn>0.8\u003c/mn>\u003cmo>−\u003c/mo>\u003cmi>p\u003c/mi>\u003c/mrow>\u003c/semantics>\u003c/math>","0.8-p+2p=1.3":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>0.8\u003c/mn>\u003cmo>−\u003c/mo>\u003cmi>p\u003c/mi>\u003cmo>+\u003c/mo>\u003cmn>2\u003c/mn>\u003cmi>p\u003c/mi>\u003cmo>=\u003c/mo>\u003cmn>1.3\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","p=0.5":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmi>p\u003c/mi>\u003cmo>=\u003c/mo>\u003cmn>0.5\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","5(0.25)-3(0.75)=-1":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>5\u003c/mn>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>0.25\u003c/mn>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>−\u003c/mo>\u003cmn>3\u003c/mn>\u003cmo stretchy=\"false\">(\u003c/mo>\u003cmn>0.75\u003c/mn>\u003cmo stretchy=\"false\">)\u003c/mo>\u003cmo>=\u003c/mo>\u003cmo>−\u003c/mo>\u003cmn>1\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","24-18=6":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>24\u003c/mn>\u003cmo>−\u003c/mo>\u003cmn>18\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>6\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>","6/12=0.5":"\u003cmath xmlns=\"http://www.w3.org/1998/Math/MathML\">\u003csemantics>\u003cmrow>\u003cmn>6\u003c/mn>\u003cmi mathvariant=\"normal\">/\u003c/mi>\u003cmn>12\u003c/mn>\u003cmo>=\u003c/mo>\u003cmn>0.5\u003c/mn>\u003c/mrow>\u003c/semantics>\u003c/math>"};

const reasons = [["For the first place you have n choices, then n − 1, and so on for k places. The factorials cancel the unused factors.","Each team has k! orders. Divide the number of ordered lists by k! to count each team once.","When all outcomes have equal chances, each has weight 1 divided by the total count. Add that weight for each favourable outcome.","Pick b from k of the n factors. The other n − k factors give a. Add all possible values of k.","For fixed n and small |x|, the terms with powers 2 and higher are often small. Check the error when n is large.","Choosing two factors to supply x gives the quadratic term. The first omitted power is now 3."],["Give each outcome the same share of 1. The event gets one share for each outcome it contains.","The smallest possible share is zero. The whole sample space has share one.","Every result belongs to the sample space. The empty set contains no outcomes.","An event and its complement partition the sample space, so their probabilities add up to 1.","Adding the two probabilities counts the shared region twice. Subtract one copy.","Restrict the sample space to B. The outcomes also in A make up the required fraction of B.","First find the chance of B. Then take the fraction of B that also belongs to A.","Independence keeps the chance of A the same when we learn that B occurred."],["The sources must cover all possibilities with no overlap. Multiply along each path and add the paths that lead to E.","Among all paths reaching E, keep the share that started at the source you want.","For independent trials with fixed p, each pattern with k successes has the same chance. Count the positions for those successes.","The opposite event is zero successes. Independent failures multiply to give its probability.","The counts 0 through k are disjoint. Add their probabilities.","Each indicator has mean p and variance p(1 − p). The n indicators are independent, so both quantities add."],["Every outcome gives exactly one value of X. Its probability belongs to exactly one entry in the table.","Over many repetitions, the fraction of results near each listed value approaches its probability. Use these shares as weights.","Variance averages squared distances from the mean. Expanding the square gives the second moment minus the squared mean.","Squared distances have squared units. Take a square root to return to the original unit.","The density gives probability per unit of length. Adding narrow strips of area gives the probability of the interval.","The constant height is 1/T. Multiply it by the length b − a to get the area."]];

const movies = [["Choosing a pair",[["Five blue balls and three gold balls","Draw two without replacement.","What is the chance of one gold ball?"],["Count all possible pairs","Each pair appears in two orders.","8 × 7 ÷ 2 = 28 pairs"],["Count the mixed pairs","Each gold ball can go with any blue ball.","3 × 5 = 15 pairs"],["Compare the two counts","15 of the 28 pairs have exactly one gold ball.","P(one gold) = 15 / 28 ≈ 53.6%"]]],["Two clubs",[["Who studies music or art?","In a class of 20, five students study both.","12 study music. 8 study art."],["Count each student once","Subtract the five students counted twice.","12 + 8 − 5 = 15 students"],["Pick a student from the class","All 20 students have the same chance.","P(music or art) = 15 / 20 = 75%"],["Now pick from the art club","Five of the eight art students also study music.","P(music given art) = 5 / 8 = 62.5%"]]],["Where did the fault come from?",[["Follow 1,000 parts","Line A makes 60%. Line B makes the rest.","600 from A and 400 from B"],["Find the expected faults","The fault rates are 2% for A and 5% for B.","600 × 0.02 = 12      400 × 0.05 = 20"],["Add both paths","Each faulty part comes from exactly one line.","P(fault) = (12 + 20) / 1,000 = 3.2%"],["Focus on the faulty parts","Use only the 32 expected faults as the new total.","P(A given fault) = 12 / 32 = 37.5%"]]],["The mean of a random variable",[["How many notebooks sell in an hour?","The shop sells 0, 1 or 2 notebooks.","The bars show their probabilities."],["Check the probability model","All possible sales counts must be included.","0.2 + 0.5 + 0.3 = 1"],["Weight each sales count","Multiply each value by its own probability.","0 × 0.2       1 × 0.5       2 × 0.3"],["Add the weighted values","Over many hours, the average is close to 1.1.","E(X) = 0 + 0.5 + 0.6 = 1.1"]]]];

const tools = [{"name":"GeoGebra","url":"https://www.geogebra.org/probability"},{"name":"Curipod","url":"https://curipod.com/"},{"name":"Web-AR.Studio","url":"https://web-ar.studio/en/"},{"name":"Desmos 3D","url":"https://www.desmos.com/3d?lang=en"}];

const embedded = window !== window.top;
const githubLab = !$('#filmFiles');
const filmSources = githubLab ? topics.map((_,i)=>'materials/lesson-'+i+'.mp4') : JSON.parse($('#filmFiles').textContent);
const view = $('#view');
const report = $('#report');
const parts = [['learn','Learn','book'],['explore','Explore','chart'],['practice','Practice','target'],['tools','Tools','link']];
let current = 0, topic, tab, exercise=0, stopLesson=()=>{};
let storeModule, student;
let subpage='',stopActivity=()=>{};
const practiceModes=[['','Exercises'],['smart','Smart practice'],['generate','Question generator'],['match','Drag & drop'],['life','Real-life probability'],['challenge','Probability challenge']];
function modeLinks(items,section) {
  return `<nav class="row mode-links" aria-label="${section} activities">${items.map(([key,title])=>`<a class="btn" href="${url(section+(key?'/'+key:''))}" ${subpage===key?'aria-current="page"':''}>${title}</a>`).join('')}</nav>`;
}
const rich = text => String(text??'').split(/\$([^$]+)\$/).map((s,i)=>i%2 ? formulas[s] || esc(s) : esc(s)).join('');
const url = (part,index=current) => '#' + topics[index].id + '/' + part;
const button = (title,action,primary=false) => `<button type="button" class="btn${primary?' main':''}" data-action="${action}">${title}</button>`;
const click = (action,fn,host=view) => {const el=$('[data-action="'+action+'"]',host); if(el) el.onclick=fn};
const selectButtons = (names,selected,attr='pick') => `<div class="row pickers">${names.map((name,j)=>`<button class="btn" type="button" ${attr}="${j}" aria-pressed="${selected===j}">${esc(name)}</button>`).join('')}</div>`;
const linkOut = (href,name) => `<a href="${esc(href)}" target="_blank" rel="noopener">${esc(name)}</a>`;
function readSaved(key,fallback) {
  try {return JSON.parse(localStorage.getItem(key))??fallback} catch {return fallback}
}
function save(key,value) {
  try {localStorage.setItem(key,JSON.stringify(value));return true} catch {return false}
}
async function start() {
  $('.logo').innerHTML=LOGO+'<span>Math Lab</span>';
  $('.logo').href=url('learn',0);
  $('#progress').onclick=showProgress;
  if(embedded) {
    document.body.classList.add('compact');
    if(new URLSearchParams(location.search).has('part'))document.body.classList.add('part'); // one activity inside a topic page
    view.insertAdjacentHTML('beforebegin','<nav class="compact-nav stack" aria-label="Probability lab"></nav>');
  }
  if(githubLab && /^https?:/.test(location.protocol) && location.pathname.includes('/sections/probability/')) {
    try {
      const module=await import('../../../assets/store.js');
      storeModule=module;
      student=module.currentUser();
    } catch {}
  }
  loadProgress();
  window.addEventListener('hashchange',navigate);
  navigate();
}
function navigate() {
  stopLesson();
  stopActivity();
  stopActivity=()=>{};
  if(report.open)report.close();
  $('.screen')?.close();
  const raw=location.hash.slice(1);
  const [a,b,mode='']=raw.split('/');
  const fromLab=githubLab && /^[0-3]$/.test(a);
  const key=b?a:new URLSearchParams(location.search).get('t');
  const previous=current;
  current=fromLab?Number(a):Math.max(0,topics.findIndex(t=>t.id===key));
  topic=topics[current];
  const page=b||a;
  tab=fromLab||page==='graph'?'explore':page;
  if(![...parts.map(p=>p[0]),'review','dashboard'].includes(tab))tab=githubLab?'explore':'learn';
  const allowed={practice:practiceModes.map(([id])=>id),explore:['monty'],tools:['calculator'],dashboard:['achievements','certificate'],learn:['vocabulary']};
  subpage=allowed[tab]?.includes(mode)?mode:'';
  if(current!==previous)exercise=0;
  document.title=topic.title+' · Probability · Math Lab';
  $('h1').textContent=tab==='dashboard'?'Personal dashboard':topic.title;
  const mark=active=>active?' aria-current="page"':'';
  const navigation=parts.map(([id,title,ic])=>`<a href="${url(id)}" class="tab"${mark(tab===id)}>${icon(ic)}${title}</a>`).join('');
  $('.tabs').innerHTML=navigation;
  const target=tab==='dashboard'?'learn':tab+(subpage?'/'+subpage:'');
  $('.side').innerHTML='<p>Probability</p>'+topics.map((t,j)=>`<a href="${url(target,j)}"${mark(j===current&&tab!=='dashboard')}><span class="num">${j+1}</span><span>${esc(t.title)}</span></a>`).join('')+
    `<p class="tail">Revision</p><a href="${url('review')}"${mark(tab==='review')}>${icon('list')}Review &amp; final test</a>
    <a href="${url('learn/vocabulary')}">${icon('book')}Vocabulary</a>
    <p class="tail">My learning</p><a href="${url('dashboard')}"${mark(tab==='dashboard'&&!subpage)}>${icon('chart')}Personal dashboard</a>
    <a href="${url('dashboard/achievements')}"${mark(tab==='dashboard'&&subpage==='achievements')}>${icon('spark')}Achievements</a>
    <a href="${url('dashboard/certificate')}"${mark(tab==='dashboard'&&subpage==='certificate')}>${icon('pen')}Certificate</a>`;
  if(embedded){
    $('.compact-nav').innerHTML=`<div class="row"><select aria-label="Topic">${topics.map((t,j)=>`<option value="${j}" ${j===current?'selected':''}>${j+1}. ${esc(t.title)}</option>`).join('')}</select>
      ${button('My progress','compact-report')}</div><div class="row">${[...parts,['review','Review & final test']].map(([id,title])=>`<a class="btn ${id===tab?'main':''}" href="${url(id)}">${title}</a>`).join('')}</div>`;
    $('.compact-nav select').onchange=e=>location.hash=url(target,Number(e.target.value));
    click('compact-report',showProgress,$('.compact-nav'));
  }
  const active=$('.side [aria-current]');
  $('.side').scrollLeft=Math.max(0,active.offsetLeft-14);
  view.innerHTML='';
  if(tab==='practice') {
    const activity={smart:smartPractice,generate:generator,match:matching,life:realLife,challenge:challenge};
    (activity[subpage]||practice)();
  } else if(tab==='learn' && subpage==='vocabulary')vocabulary();
  else if(tab==='explore' && subpage==='monty')monty();
  else if(tab==='tools' && subpage==='calculator')calculator();
  else ({learn,explore,tools:toolPage,review,dashboard})[tab]();
  window.scrollTo(0,0);
}
function worked(x) {
  return `<section class="card stack"><h2>Worked example</h2><p class="quiz-q">${rich(x.task)}</p>
    <ol class="solve"></ol><div><button class="btn" data-step>Show the first step</button></div></section>`;
}
function lessonVideo() {
  const [title,steps]=movies[current];
  const art=[
    seq(8,i=>dot(49+43*i,112,18,i<5?blue:'#fbb53c'))+label(200,47,'One gold and one blue',21),
    venn(7,5,3,['Music','Art']),
    branches('600','400','12 faults','20 faults','1,000'),
    distribution([.2,.5,.3],1,'Notebooks sold')
  ][current];
  return `<figure class="card video">
    <button type="button" class="movie" aria-label="Play ${esc(title)}">${frame(title,art)}<span>${icon('play')}</span></button>
    <figcaption><b>${esc(title)}</b><p class="small muted">Math Lab · 24 s · On-screen text</p></figcaption>
    <details><summary>Read the steps</summary><ol>${steps.map(([heading,body,formula])=>`<li>${esc(heading)}. ${esc(body)} ${esc(formula)}</li>`).join('')}</ol></details></figure>`;
}
function openMovie() {
  const [title]=movies[current];
  const screen=document.createElement('dialog');
  screen.className='screen';
  screen.setAttribute('aria-label',title);
  screen.innerHTML=`<div class="row"><h2 class="grow">${esc(title)}</h2>${button('Close','dismiss')}</div>
    <video playsinline aria-label="${esc(title)}"></video>
    <div class="row">${button('Play','toggle',true)}<input aria-label="Video position" type="range" min="0" max="24" step="0.1" value="0"><span class="num">0:00 / 0:24</span></div>`;
  document.body.append(screen);
  const movie=$('video',screen);
  const bar=$('input',screen);
  const toggle=$('[data-action="toggle"]',screen);
  const update=()=>{
    bar.value=movie.currentTime;
    $('.num',screen).textContent='0:'+String(movie.ended?24:Math.floor(movie.currentTime)).padStart(2,'0')+' / 0:24';
    toggle.textContent=movie.ended?'Replay':movie.paused?'Play':'Pause';
  };
  movie.onloadedmetadata=()=>bar.max=movie.duration;
  movie.ontimeupdate=movie.onplay=movie.onpause=movie.onended=update;
  movie.onerror=()=>{movie.insertAdjacentHTML('afterend','<p>Open “Read the steps” below the video to follow this example.</p>')};
  const play=()=>movie.play().catch(()=>{movie.controls=true});
  toggle.onclick=movie.onclick=()=>movie.paused?play():movie.pause();
  bar.oninput=()=>{movie.currentTime=Number(bar.value)};
  screen.onclose=()=>{movie.pause();screen.remove()};
  click('dismiss',()=>screen.close(),screen);
  movie.src=filmSources[current];
  screen.showModal();
  play();
}
function video(v) {
  const [title,author]=v.title.split(' | ');
  const id=youtubeId(v.url);
  return `<figure class="card video"><div class="player"><button type="button" data-video="${id}" aria-label="Play ${esc(title)}">
    <img loading="lazy" src="https://i.ytimg.com/vi/${id}/hqdefault.jpg" alt="">
    <div hidden class="video-fallback">${esc(author)}</div>
    <span>${icon('play')}</span></button></div>
    <figcaption><b>${esc(title)}</b><p class="small muted">${esc(author)} · ${linkOut(v.url,'Open in YouTube')}</p></figcaption></figure>`;
}
function learn() {
  const lessons=stories[current];
  const next=topics[current+1];
  view.innerHTML=`<div class="stack"><p class="lead">${rich(topic.intro)}</p>
    <section class="card shorts" aria-label="Visual lesson">
      <div class="moments">${lessons.map(([title],j)=>`<button type="button" class="moment"><span class="moment-n">${j+1}</span>${title}<small class="muted">12 s</small></button>`).join('')}</div>
      <div class="short"><div class="short-bars"></div><h3 class="short-title"></h3><div class="short-scene"></div>
        <div class="short-cap" aria-live="polite"></div><div class="short-ctl">${button('Back','prev')+button('Play','play',true)+button('Next','forward')}</div>
      </div>
    </section>
    <h2>Formulas</h2><div class="formulas">${topic.formulas.map((f,j)=>`<article class="formula card"><span class="muted">${rich(f.name)}</span>
      <div class="equation">${formulas[f.tex]}</div><details><summary>Show why</summary><p>${reasons[current][j]}</p></details></article>`).join('')}</div>
    <div class="two"><section class="card stack"><h2>Key words</h2><dl class="terms">${topic.terms.map(x=>`<div><dt>${rich(x.word)}</dt><dd>${rich(x.text)}</dd></div>`).join('')}</dl>
      <div>${button('Study flashcards','cards')}</div></section><div class="stack">${topic.examples.map(worked).join('')}</div></div>
    <h2>Videos and links</h2><div class="videos">${lessonVideo()}${topic.videos.map(video).join('')}</div>
    <div class="row"><a class="btn main" href="${url('practice')}">Try the questions</a><a class="btn" href="${url('explore')}">Explore a model</a>
      ${next?`<a class="btn" href="${url('learn',current+1)}">Next topic · ${esc(next.title)}</a>`:`<a class="btn" href="${url('review')}">Review &amp; final test</a>`}</div></div>`;
  let step=0,elapsed=0,timer=0;
  const play=$('[data-action="play"]');
  function stop() {
    clearInterval(timer);
    timer=0;
    play.innerHTML=icon('play')+(elapsed>=12000?'Replay':'Play');
  }
  stopLesson=stop;
  function showStep(j) {
    step=j;
    elapsed=0;
    const [heading,text,math]=lessons[j];
    $$('.moment').forEach((b,k)=>b.setAttribute('aria-pressed',k===j));
    $('.short-title').textContent=heading;
    $('.short-bars').innerHTML=lessons.map((_,k)=>`<i class="${k===step?'on':k<step?'done':''}"><b style="transform:scaleX(0)"></b></i>`).join('');
    $('.short-scene').innerHTML=frame(heading,storyArt(current,j));
    $('.short-cap').innerHTML=`<div class="short-say">${text}</div><div class="short-math">${math}</div>`;
    $('[data-action="prev"]').disabled=step===0;
    $('[data-action="forward"]').textContent=step===lessons.length-1?'Explore':'Next';
    if(!timer)stop();
  }
  click('prev',()=>showStep(step-1));
  click('forward',()=>{if(step===lessons.length-1)location.hash=url('explore');else showStep(step+1)});
  $$('.moment').forEach((b,k)=>b.onclick=()=>showStep(k));
  play.onclick=()=>{
    if(timer){stop();return}
    if(elapsed>=12000)showStep(0);
    play.innerHTML=icon('pause')+'Pause';
    timer=setInterval(()=>{
      if(document.hidden)return;
      elapsed+=100;
      $('.short-bars .on b').style.transform='scaleX('+elapsed/12000+')';
      if(elapsed>=12000) {
        if(step===lessons.length-1)stop();
        else showStep(step+1);
      }
    },100);
  };
  showStep(0);
  $$('[data-step]').forEach((b,j)=>{
    const steps=topic.examples[j].steps;
    const list=$('ol',b.closest('section'));
    b.onclick=()=>{
      if(list.children.length===steps.length) {
        list.innerHTML='';
        b.textContent='Show the first step';
        return;
      }
      list.insertAdjacentHTML('beforeend','<li>'+rich(steps[list.children.length])+'</li>');
      b.textContent=list.children.length===steps.length?'Start again':'Next step';
    };
  });
  click('cards',()=>{reviewMode=0;location.hash=url('review')});
  $('[data-action=cards]').parentElement.insertAdjacentHTML('beforeend',` <a class="btn" href="${url('learn/vocabulary')}">EN · ҚАЗ · РУС</a>`);
  $('.movie').onclick=()=>{stop();openMovie()};
  $$('[data-video]').forEach(b=>{
    const img=$('img',b);
    img.onerror=()=>{img.hidden=true;$('.video-fallback',b).hidden=false};
    if(img.complete && !img.naturalWidth)img.onerror();
    b.onclick=()=>{
      stop();
      const id=b.dataset.video;
      const player=document.createElement('iframe');
      player.src='https://www.youtube-nocookie.com/embed/'+id+'?autoplay=1&rel=0';
      player.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
      player.referrerPolicy='strict-origin-when-cross-origin';
      player.title=b.getAttribute('aria-label');
      b.replaceWith(player);
    };
  });
}
function toolPage(choice=-1) {
  const prompts=[
    ['Choose a binomial distribution with n = 5 and p = 0.5. Compare the bars for 2 and 3 successes.',
     'Use n = 2 and p = 0.5 to model the number of heads in two fair tosses.',
     'Set n = 3 and p = 0.8. What is the chance of exactly 2 successes?',
     'Choose a binomial model. Move p and compare the mean with the tallest bar.'],
    ['Why do two students make one team but two possible pairs of officers?',
     'Give an example of two events that can happen together. Sketch the overlap.',
     'Why do we divide by the number of faulty parts when the fault is known?',
     'Name one count and one measurement from your trip to class.'],
    ['Build a model of a bag with 3 gold and 5 blue balls. Label the mixed pairs.',
     'Use a die as an AR object. Mark the faces that fit the event “even”.',
     'Show the two production lines and label their fault rates.',
     'Make three columns for 0, 1 and 2 heads. Use heights 1, 2 and 1.'],
    ['Enter z=(1+x)^5 and z=1+5x. Compare both surfaces near x = 0.',
     'Enter z=x+y-xy. For independent events, x and y are probabilities between 0 and 1. The height is the chance of their union.',
     'Enter z=x*y. Let x be the share made by A and y its fault rate. Read the height at x = 0.6 and y = 0.02.',
     'Enter z=x*y*(1-y). For a whole number x of trials and probability y, the height is the binomial variance.']
  ];
  const open=i=>{
    const t=tools[i];
    view.innerHTML=`<div class="stack">${selectButtons(tools.map(t=>t.name),i)}
      <div class="card stack"><h2>${t.name}</h2><p>${prompts[i][current]}</p>
      <div class="row"><a class="btn main" href="${t.url}" target="_blank" rel="noopener">Open ${t.name} ↗</a>
      ${i===1?linkOut('https://curi.live/','Join with a PIN'):''}</div></div>
      <div id="toolbox"></div></div>`;
    $('.pickers').insertAdjacentHTML('afterbegin',`<a class="btn" href="${url('tools/calculator')}">Probability calculator</a>`);
    $$('[pick]').forEach((b,j)=>b.onclick=()=>open(j));
    if(i===0||i===3)$('#toolbox').innerHTML=`<div class="frame"><iframe title="${t.name}" src="${t.url}" allow="fullscreen"></iframe></div>`;
  };
  if(choice<0)calculator();
  else open(choice);
}


const fmt = (x,digits=5)=>Number(x.toFixed(digits)).toString();
const percent = x=>fmt(x*100,3)+'%';
const models = [
  [
    ['Pascal’s triangle','Choose a team. Compare the counts with and without roles.',[['Students (n)',1,9,5],['Team size (k)',0,5,2]]],
    ['Newton’s binomial','Move the growth rate away from zero. Which estimate stays closer?', [['Periods (n)',2,12,5],['Change per period',-15,15,2,'%']]]
  ],
  [
    ['Club overlap','In a class of 20, 12 students study music and 8 study art. Change the overlap.',[['Both clubs',0,8,5]]],
    ['Coin and die','Toss a fair coin and roll a fair die independently. A hit means heads and a roll at least as high as your target.',[['Target roll',1,6,5]]]
  ],
  [
    ['Trace a fault','A and B supply all parts. Compare their production shares with their shares of the faults.',[['Share from A',0,100,60,'%'],['Fault rate in A',0,100,2,'%'],['Fault rate in B',0,100,5,'%']]],
    ['Bernoulli trials','A bus can be late on each of n days. Assume independent days and a fixed delay probability.',[['Days (n)',1,8,3],['Daily delay chance',0,100,20,'%'],['Late days (k)',0,3,1]]]
  ],
  [
    ['Distribution table','X counts heads in n independent tosses. Move p to change the chance of heads.',[['Tosses (n)',1,8,2],['Chance of heads',0,100,50,'%'],['Heads (k)',0,2,1]]],
    ['Uniform waiting time','A bus arrives every T minutes. Assume that arrival at the stop is uniform over one cycle.',[['Bus interval (T)',2,30,12,' min'],['From (a)',0,12,3,' min'],['To (b)',3,12,8,' min']]]
  ]
];
function growthPlot(n,x) {
  const paths=[v=>(1+v)**n,v=>1+n*v,v=>1+n*v+choose(n,2)*v*v];
  const min=Math.min(-.1,1-.15*n),max=1.15**n;
  const y=v=>188-155*(v-min)/(max-min);
  const px=v=>40+320*(v+.15)/.3;
  return line(40,188,360,188)+line(200,26,200,188,'#7295aa',1)
    +[-.15,0,.15].map(v=>label(px(v),210,percent(v),15)).join('')
    +line(px(x),23,px(x),188,dark,1)
    +paths.map((f,i)=>{
      const c=[blue,'#bf5019',teal][i];
      const points=seq(101,k=>{const v=-.15+.003*k;return px(v)+','+y(f(v))+' '});
      return `<polyline points="${points}" fill="none" stroke="${c}" stroke-width="3"/>`+dot(px(x),y(f(x)),5,c);
    }).join('');
}
function explore(mode=0) {
  const set=models[current];
  const [name,task,fields]=set[mode];
  const simulation=(current===1&&mode===1)||(current===2&&mode===1)||(current===3&&mode===0);
  let hits=0, trials=0, simulate;
  view.innerHTML=`<div class="stack">${selectButtons(set.map(m=>m[0]),mode)}
    <div class="explore">
      <div class="card lab"><h2>${name}</h2><div id="chart"></div><div id="extra"></div></div>
      <div class="stack card"><p>${task}</p>
        <div class="controls stack">${fields.map(([title,min,max,value],j)=>`<label for="range${j}">${title}<output id="out${j}" for="range${j}"></output>
          <input id="range${j}" type="range" min="${min}" max="${max}" value="${value}"></label>`).join('')}</div>
        <div class="stats" aria-live="polite"></div>
        <div class="row">${button('Reset','reset')}<a class="btn main" href="${url('practice')}">Practice</a></div></div>
    </div>
    <div id="under" class="stack"></div>
    ${simulation?`<section class="card stack"><h2>Test your prediction</h2>
      <div class="row">${button('Run once','one')+button('+100 runs','hundred')+button('+1,000 runs','thousand',true)+button('Clear','clear')}</div>
      <p id="runs" role="status"></p></section>`:''}</div>`;
  $('.pickers').insertAdjacentHTML('beforeend',`<a class="btn" href="${url('explore/monty')}">Monty Hall game</a>`);
  $$('[pick]').forEach((b,j)=>b.onclick=()=>explore(j));
  const sliders=$$('.controls input');
  const stat=(s,x)=>`<div class="stat"><span class="muted">${s}</span><b>${x}</b></div>`;
  const note=text=>`<p class="notice">${text}</p>`;
  function clear() {
    hits=trials=0;
    if(simulation)$('#runs').textContent='Predict the number of hits in 100 runs, then test it.';
  }
  function draw() {
    clear();
    const n=Number(sliders[0].value);
    if(current===0&&mode===0)sliders[1].max=n;
    if(simulation&&current>1)sliders[2].max=n;
    if(current===3&&mode===1){
      sliders[1].max=n;
      sliders[2].min=sliders[1].value;
      sliders[2].max=n;
    }
    const [a,b,c]=sliders.map((el,j)=>{
      $('#out'+j).textContent=el.value+(fields[j][4]||'');
      return Number(el.value);
    });
    let svg='',info='',under='',extra='';
    if(current===0&&mode===0) {
      svg=pascal(n,b);
      let ordered=1;
      for(let j=0;j<b;j++)ordered*=n-j;
      info=stat('Teams · order does not matter',`C(${n}, ${b}) = ${choose(n,b)}`)+stat('Lists · order matters',`A(${n}, ${b}) = ${ordered.toLocaleString('en-US')}`);
      extra=`<p>Choose k in row ${n}</p><div class="row pick-number">${seq(n+1,j=>`<button class="btn" data-k="${j}" aria-pressed="${b===j}">${j}</button>`)}</div>`;
      under=note(`The coefficient of x<sup>${b}</sup> in (1 + x)<sup>${n}</sup> is <b>${choose(n,b)}</b>. ${b===0||b===n?'There is only one way to choose this group.':'The two green entries above it add up to the blue entry.'}`);
    }
    if(current===0&&mode===1) {
      const x=b/100, exact=(1+x)**n, first=1+n*x, second=first+choose(n,2)*x*x;
      svg=growthPlot(n,x);
      info=stat('Exact growth factor',fmt(exact,8))+stat('Two terms · 1 + nx',fmt(first,8))+stat('Three terms · 1 + nx + C(n,2)x²',fmt(second,8));
      extra='<p><b style="color:#1449b6">Exact</b>　<b style="color:#984016">Two terms</b>　<b style="color:#006568">Three terms</b></p>';
      under=note(`Starting with 100 cm, the exact model gives <b>${fmt(100*exact,6)} cm</b>. Absolute errors are ${fmt(Math.abs(exact-first)*100,6)} cm with two terms and ${fmt(Math.abs(exact-second)*100,6)} cm with three terms. Errors are rounded to six decimal places.`);
    }
    if(current===1&&mode===0) {
      svg=venn(12-a,a,8-a,['Music','Art'],'Neither club · '+a);
      info=stat('Music or art',`(12 + 8 − ${a}) / 20 = ${percent((20-a)/20)}`)
        +stat('Both clubs',`${a} / 20 = ${percent(a/20)}`)+stat('Music given art',`${a} / 8 = ${percent(a/8)}`);
      under=note('The last calculation uses just the eight art students. The numbers show how many students are in each region.');
    }
    if(current===1&&mode===1) {
      svg=['H','T'].map((v,r)=>label(28,73+r*92,v,20)+seq(6,k=>die(76+k*56,73+r*92,k+1,r===0&&k+1>=a))).join('');
      extra='<p>H = heads　 T = tails　 Blue = hit</p>';
      info=stat('P(heads and roll ≥ '+a+')',`½ × ${7-a}/6 = ${percent((7-a)/12)}`)+stat('Favourable outcomes',(7-a)+' of 12');
      simulate=()=>{
        const heads=Math.random()<.5,roll=1+Math.floor(Math.random()*6);
        return [heads&&roll>=a,(heads?'Heads':'Tails')+' and '+roll];
      };
    }
    if(current===2&&mode===0) {
      const left=a*b/10000,right=(100-a)*c/10000,total=left+right;
      svg=branches(a+'%',100-a+'%',fmt(left*1000)+' faults',fmt(right*1000)+' faults','1,000');
      extra='<p>Expected faults per 1,000 parts</p>';
      info=stat('P(fault)',percent(left)+' + '+percent(right)+' = '+percent(total))
        +stat('P(A | fault)',total?percent(left/total):'Undefined · no faults');
      under=note(total?'Multiply along each path. Then divide faults from A by faults from both lines. The expected counts can include fractions.':'A fault has probability zero, so we cannot condition on a fault.');
    }
    if(simulation && current>1) {
      const p=b/100;
      const ps=Array.from({length:n+1},(_,k)=>choose(n,k)*p**k*(1-p)**(n-k));
      const atMost=ps.slice(0,c+1).reduce((s,t)=>s+t,0);
      svg=distribution(ps,c,current===2?'Number of late days':'Number of heads');
      extra='<p>A hit means X = '+c+'. The green bar shows its probability.</p>';
      info=stat('P(X = '+c+')',percent(ps[c]))+stat('P(X ≤ '+c+')',percent(atMost))
        +stat('At least one success',percent(1-ps[0]))+stat('Mean and variance',`${fmt(n*p)} and ${fmt(n*p*(1-p))}`);
      under=`<div class="table-wrap"><table aria-label="Distribution of X"><tbody>
        <tr><th scope="row">x</th>${seq(n+1,k=>'<th scope="col">'+k+'</th>')}<th>Sum</th></tr>
        <tr><th scope="row">P(X = x)</th>${ps.map(v=>'<td>'+fmt(v,5)+'</td>').join('')}<td>1</td></tr></tbody></table></div>
        <p class="small muted">Table entries are rounded to five decimal places.</p>`;
      if(current===2)under+=note('Model check · A storm could affect several days. If delays depend on one another, this binomial model may give a poor prediction.');
      simulate=()=>{
        let count=0;
        for(let j=0;j<n;j++)if(Math.random()<p)count++;
        const unit=current===2?'late day':'head';
        return [count===c,count+' '+unit+(count===1?'':'s')];
      };
    }
    if(current===3&&mode===1) {
      svg=waitPlot(n,b,c);
      info=stat('Interval length',(c-b)+' min')+stat('Probability',`(${c} − ${b}) / ${n} = ${percent((c-b)/n)}`);
      under=note('Set both endpoints to the same value. A single instant has zero width, so its probability is zero.');
    }
    $('#chart').innerHTML=frame(name,svg);
    $('#extra').innerHTML=extra;
    $('.stats').innerHTML=info;
    $('#under').innerHTML=under;
    $$('[data-k]').forEach(el=>el.onclick=()=>{sliders[1].value=el.dataset.k;draw();$('[data-k="'+sliders[1].value+'"]').focus({preventScroll:true})});
  }
  function run(count) {
    let last;
    for(let j=0;j<count;j++) {
      last=simulate();
      trials++;
      if(last[0])hits++;
    }
    $('#runs').textContent=`Last run · ${last[1]}. Hits · ${hits} of ${trials} (${percent(hits/trials)}).`;
  }
  click('one',()=>run(1));click('hundred',()=>run(100));click('thousand',()=>run(1000));click('clear',clear);
  click('reset',()=>explore(mode));
  sliders.forEach(s=>s.oninput=draw);
  draw();
}


let solved, missed, savedOnce=true, examAnswers=[];
function storageKey(tag) {
  const suffix=student?.id?'-'+student.id:'';
  return 'probability-'+tag+suffix;
}
const qid=(t,k)=>'probability/'+t.id+'/'+(k+1);
function loadProgress(){
  solved=new Set(readSaved(storageKey('solved'),[]));
  missed=new Set(readSaved(storageKey('retry'),[]));
  examAnswers=readSaved(storageKey('exam-2'),[]);
  if(!Array.isArray(examAnswers)||examAnswers.length>20)examAnswers=[];
  loadStats();
}
function numeric(raw) {
  const m=raw.replaceAll('−','-').replaceAll(',','.').trim().match(/^([+-]?(?:\d+\.?\d*|\.\d+))(?:\s*\/\s*([+-]?(?:\d+\.?\d*|\.\d+)))?\s*(%)?$/);
  if(!m)return null;
  const numerator=Number(m[1]),denominator=Number(m[2]??1);
  if(!Number.isFinite(denominator)||denominator===0)return null;
  const result=numerator/denominator/(m[3]?100:1);
  return Number.isFinite(result)?result:null;
}
function correctNumber(value,expected) {
  return Number.isInteger(expected)?value===expected:Math.abs(value-expected)<=.000050000001;
}
function showProgress() {
  const completed=topics.reduce((s,t)=>s+t.questions.filter((_,i)=>solved.has(qid(t,i))).length,0);
  const total=topics.reduce((s,t)=>s+t.questions.length,0);
  report.innerHTML=`<div class="row"><h2 class="grow">My progress</h2>${button('Close','close')}</div>
    <p style="margin-top:12px">${completed} of ${total} practice questions solved</p>
    <p class="muted small">${savedOnce?'Saved in this browser.':'Storage unavailable. Progress lasts until you close this page.'}</p>
    ${topics.map((t,j)=>{
      const count=t.questions.filter((q,k)=>solved.has(qid(t,k))).length;
      return `<a class="report-item" href="${url('practice',j)}" data-go="${j}"><div class="row"><span class="grow">${t.title}</span><b>${count}/${t.questions.length}</b></div>
        <progress aria-label="${esc(t.title)}" value="${count}" max="${t.questions.length}"></progress></a>`;
    }).join('')}
    <div class="row" style="margin-top:18px">${button('Personal dashboard','dashboard')+button('Achievements','awards')+button('Certificate','cert')}</div>
    <div class="row" style="margin-top:12px">${missed.size?button('Retry mistakes ('+missed.size+')','mistakes'):''}
      ${button('Final test · '+examAnswers.length+'/20','exam',true)}</div>`;
  click('close',()=>report.close(),report);
  click('dashboard',()=>go('dashboard',current),report);
  click('awards',()=>go('dashboard/achievements',current),report);
  click('cert',()=>go('dashboard/certificate',current),report);
  click('exam',()=>{report.close();reviewMode=2;go('review',current)},report);
  click('mistakes',()=>{report.close();retryNext()},report);
  $$('[data-go]',report).forEach(a=>a.onclick=e=>{
    e.preventDefault();
    report.close();
    const i=Number(a.dataset.go);
    const t=topics[i];
    go('practice',i,Math.max(0,t.questions.findIndex((_,k)=>!solved.has(qid(t,k)))));
  });
  report.showModal();
}
function go(part,index,k=0) {
  const href=url(part,index);
  if(location.hash!==href)history.pushState(null,'',href);
  current=index;
  exercise=k;
  navigate();
}
function retryNext() {
  for(const [j,t] of topics.entries()) {
    const k=t.questions.findIndex((q,k)=>missed.has(qid(t,k)));
    if(k>=0){go('practice',j,k);return}
  }
  showProgress();
}
function practice() {
  const questions=topic.questions;
  const q=questions[exercise];
  const [level,...rest]=q.text.split(' · ');
  const title=rest.length?rest.join(' · '):q.text;
  const id=qid(topic,exercise);
  view.innerHTML=`<div class="stack"><div class="row"><div class="q-nav">${questions.map((_,k)=>`<button type="button" class="btn num" aria-pressed="${exercise===k}">${k+1}</button>`).join('')}</div><span class="grow"></span><span id="count" class="muted"></span></div>
    <div class="card quiz"><div class="quiz-see">${frame('Diagram for question '+(exercise+1),practiceArt(current,exercise))}</div>
    <section class="quiz-ask"><div class="muted small">${esc(level)} · Question ${exercise+1} of ${questions.length}</div>
    <p class="quiz-q">${rich(title)}</p>
    <form class="${q.options?'stack':'row'}">${q.options?`<div class="pick">${q.options.map((o,j)=>`<label class="opt"><input type="radio" name="answer" value="${j}"><span>${rich(o)}</span></label>`).join('')}</div>`:
      `<input type="text" name="answer" aria-label="Your answer" placeholder="Your answer" maxlength="45" autocomplete="off">${q.unit?'<span>'+rich(q.unit)+'</span>':''}`}
      <button class="btn main">Check</button></form>
    ${q.options?'':'<p class="small muted">Enter a number, fraction or percentage. Round to four decimal places if needed.</p>'}
    <div class="fb" role="status"></div></section></div>
    <div class="row">${button('Previous','back')}${button('Next question','next')}<span class="grow"></span>${button('Review & final test','review')+button('My progress','report')}</div></div>`;
  view.insertAdjacentHTML('afterbegin',modeLinks(practiceModes,'practice'));
  function move(k) {
    exercise=k;
    practice();
    $('.q-nav [aria-pressed="true"]').focus({preventScroll:true});
  }
  const buttons=$$('.q-nav button');
  function mark(){
    buttons.forEach((b,k)=>{
      const key=qid(topic,k);
      const retry=missed.has(key);
      const done=solved.has(key);
      b.classList.toggle('retry',retry);
      b.classList.toggle('solved',done&&!retry);
      b.setAttribute('aria-label','Question '+(k+1)+(retry?', try again':done?', solved':''));
    });
    const count=questions.filter((_,k)=>solved.has(qid(topic,k))).length;
    $('#count').textContent=count+' / '+questions.length+' solved';
  }
  mark();
  buttons.forEach((b,k)=>b.onclick=()=>move(k));
  click('back',()=>move(exercise-1));
  $('[data-action="back"]').disabled=exercise===0;
  const last=exercise===questions.length-1;
  if(last)$('[data-action="next"]').textContent='See results';
  click('next',()=>last?showProgress():move(exercise+1));
  click('report',showProgress);
  click('review',()=>location.hash=url('review'));
  const fb=$('.fb');
  const form=$('form');
  const steps=()=>`<details><summary>Show solution</summary><ol>${q.explain.map(s=>'<li>'+rich(s)+'</li>').join('')}</ol></details>`;
  form.oninput=()=>fb.innerHTML='';
  form.onsubmit=e=>{
    e.preventDefault();
    const raw=new FormData(form).get('answer');
    const value=raw===null?null:numeric(raw);
    if(value===null) {
      fb.innerHTML=`<p class="error">${q.options?'Choose one answer.':'Enter a number or fraction with a nonzero denominator.'}</p>`;
      return;
    }
    const ok=q.options?value===q.answer:correctNumber(value,q.answer);
    const repeated=form.dataset.last===String(value);
    form.dataset.last=String(value);
    if(!repeated && (!ok || !solved.has(id) || missed.has(id))){recordAttempt(current,exerciseSkills[current][exercise],ok);tellTeacher(current,'Exercises',title,q.options?q.options[value]:raw,q.options?q.options[q.answer]:fmt(q.answer,6),ok)}
    if(ok){solved.add(id);missed.delete(id)}else missed.add(id);
    savedOnce=save(storageKey('solved'),[...solved])&&save(storageKey('retry'),[...missed]);
    mark();
    fb.innerHTML=ok
      ?`<div class="feedback ok"><strong>Correct</strong>${rich(q.explain.at(-1))}</div>${steps()}
        <div class="row">${button(last?'See results':'Next question','advance',true)}${missed.size?button('Retry mistakes','retry'):''}</div>`
      :`<div class="feedback"><strong>Try again</strong>${rich(q.explain[0])}</div>${steps()}`;
    click('retry',retryNext);
    click('advance',()=>last?showProgress():move(exercise+1));
  };
}


let reviewMode=0;
function review(mode=reviewMode) {
  reviewMode=mode;
  view.innerHTML=`<div class="stack review">${selectButtons(['Flashcards','Find the mistake','Final test','Formula sheet'],mode)}<section id="review" class="card stack"></section></div>`;
  $$('[pick]').forEach((b,j)=>b.onclick=()=>review(j));
  const panel=$('#review');
  function cards(j=0) {
    const item=topic.terms[j];
    panel.innerHTML=`<p class="muted">Card ${j+1} of ${topic.terms.length}</p><div class="flash stack"><h2>${rich(item.word)}</h2><p hidden>${rich(item.text)}</p>
      ${button('Show meaning','flip')}</div><div class="row">${button('Previous','prev')}<span class="grow"></span>${button('Next card','next',true)}</div>`;
    click('flip',()=>{
      const definition=$('.flash p');
      definition.hidden=!definition.hidden;
      $('[data-action="flip"]').textContent=definition.hidden?'Show meaning':'Hide meaning';
    });
    const n=topic.terms.length;
    click('prev',()=>cards((j+n-1)%n));click('next',()=>cards((j+1)%n));
  }
  function mistake() {
    const [question,wrong,right,solution,idea,objects]=cases[current];
    panel.innerHTML=`<h2>Find the mistake</h2><p class="quiz-q">${question}</p>
      <p class="notice">A student suggests <b>${wrong}</b>. What did they miss?</p>
      <form class="row"><input type="text" name="answer" aria-label="Corrected answer" required placeholder="Your answer"><button class="btn main">Check</button></form>
      <div role="status"></div><details><summary>Hint</summary><p>${idea}</p></details>
      <details><summary>Solution</summary><p>${solution}</p></details>
      <h2>Pair activity · 10 minutes</h2><ol class="solve">
      <li>Find the first wrong step on your own (2 min).</li>
      <li>Compare your reasoning with a partner (3 min).</li>
      <li>Explain the correction to the class (3 min).</li>
      <li>Change one number and solve your new problem (2 min).</li></ol>`;
    $('form',panel).onsubmit=e=>{
      e.preventDefault();
      const x=numeric($('input',panel).value);
      $('[role="status"]',panel).textContent=x===null?'Enter a number or fraction.':correctNumber(x,Number(right))?'Correct. '+solution:'Try again. '+idea;
    };
  }
  function sheet() {
    panel.innerHTML=`<div class="row"><h2 class="grow">Formula sheet</h2>${button('Print','print')}</div>`+topics.map(t=>`<h3>${esc(t.title)}</h3><div class="formulas">${t.formulas.map(f=>`<div class="card formula"><span>${rich(f.name)}</span><div class="equation">${formulas[f.tex]}</div></div>`).join('')}</div>`).join('');
    click('print',()=>window.print());
  }
  function finalTest(){
    const step=examAnswers.length;
    const linked=student?.role==='student'&&storeModule;
    if(step===examData.length) {
      const total=examAnswers.filter(a=>a.ok).length;
      panel.innerHTML=`<h2>Final test · ${total} / 20</h2>
        ${topics.map((t,j)=>`<div><b>${examAnswers.slice(j*5,j*5+5).filter(a=>a.ok).length}/5</b> · ${esc(t.title)}</div>`).join('')}
        <div class="answers"><h3>Review your answers</h3>${examAnswers.map((a,j)=>{
          const [text,expected,explain]=examData[j];
          return `<details><summary><strong class="${a.ok?'good-text':'bad-text'}">${j+1} · ${a.ok?'Correct':'Review'}</strong>　${esc(text)}</summary>
            <p>Your answer · ${esc(a.raw)}　 Expected · ${fmt(expected,6)}</p><p>${esc(explain)}</p></details>`;
        }).join('')}</div><div class="row">${button('New attempt','new')+button('Print results','print')}</div>`;
      $('#review h2').insertAdjacentHTML('afterend',certificateNotice(total));
      click('print',()=>window.print());
      click('new',()=>{
        if(!confirm('Start a new attempt? This will replace the test results in this browser.'))return;
        examAnswers=[];save(storageKey('exam-2'),examAnswers);finalTest();
      });
      return;
    }
    const [question,expected]=examData[step];
    panel.innerHTML=`<div class="row"><h2 class="grow">Final test</h2><span class="progression">Question ${step+1} of 20</span></div>
      <progress value="${step}" max="20" aria-label="Questions answered"></progress>
      <p class="muted">${esc(topics[Math.floor(step/5)].title)}</p><p class="quiz-q">${esc(question)}</p>
      <form class="row"><input name="answer" aria-label="Your answer" autocomplete="off" type="text" required maxlength="42" placeholder="e.g. 3/8">
        <button class="btn main">${step===19?'Finish':'Submit and continue'}</button></form>
      <p role="alert" class="bad-text"></p><p>Enter a number, fraction or percentage. Round to four decimal places if needed. Review opens after all 20 questions.</p>
      <p class="small muted">Submitted answers are final for this attempt. ${linked&&!storeModule.DEMO?'Answers go to the Math Lab teacher journal.':'Personal practice on this device.'}</p>`;
    $('form',panel).onsubmit=e=>{
      e.preventDefault();
      if(examAnswers.length!==step)return;
      const raw=$('input',panel).value.trim();
      const value=numeric(raw);
      if(value===null){$('[role="alert"]',panel).textContent='Enter a valid number or fraction.';return}
      const ok=correctNumber(value,expected);
      if(linked){
        const entry={id:storeModule.uid(),owner:student.id,at:Date.now(),name:student.name,email:student.email,
          qid:'probability/final/'+(step+1),topic:'probability/final',topicName:'Probability · Final test',text:question,
          kind:'section',given:raw,right:String(expected),ok,mistake:ok?'':'Wrong answer',live:''};
        storeModule.put('answers',entry);
      }
      examAnswers.push({raw,ok});
      const index=Math.floor(step/5);
      recordAttempt(index,examSkills[index][step%5],ok);
      if(examAnswers.length===examData.length)finishExam();
      savedOnce=save(storageKey('exam-2'),examAnswers);
      finalTest();
      $('input',panel)?.focus({preventScroll:true});
    };
  }
  [cards,mistake,finalTest,sheet][mode]();
}


const translations = [
  [
    ['Факториал','1-ден n-ге дейінгі натурал сандардың көбейтіндісі. 0! = 1.','Факториал','Произведение натуральных чисел от 1 до n. По определению 0! = 1.'],
    ['Орналастыру','n түрлі элементтен k элементті ретімен таңдау. AB мен BA әртүрлі.','Размещение','Выбор k элементов из n с учётом порядка. AB и BA различны.'],
    ['Теру','n элементтен k элементті ретіне қарамай таңдау. AB мен BA бір топты білдіреді.','Сочетание','Выбор k элементов из n без учёта порядка. AB и BA обозначают одну группу.'],
    ['Қолайлы нәтиже','Берілген оқиға орындалатын сынақ нәтижесі.','Благоприятный исход','Результат испытания, при котором заданное событие происходит.'],
    ['Биномдық коэффициент','(1 + x)ⁿ жіктелуіндегі xᵏ мүшесінің коэффициенті. Ол C(n,k) санына тең.','Биномиальный коэффициент','Коэффициент при xᵏ в разложении (1 + x)ⁿ. Он равен C(n,k).'],
    ['Жуық мән','Дәл мәнге жақын сан. Қателікті дәл мәнмен салыстырып табамыз.','Приближённое значение','Число, близкое к точному значению. Величину ошибки находят сравнением с точным значением.'],
    ['Алмастыру','Барлық n элементті белгілі бір ретпен орналастыру. n түрлі элемент үшін n! тәсіл бар.','Перестановка','Упорядочивание всех n элементов. Для n разных элементов существует n! перестановок.']
  ],
  [
    ['Элементар оқиғалар кеңістігі','Тәжірибенің барлық мүмкін нәтижелерінің жиыны.','Пространство элементарных исходов','Множество всех возможных исходов опыта.'],
    ['Қарама-қарсы оқиға','A оқиғасы орындалмаған кезде болатын оқиға. Оның ықтималдығы 1 − P(A).','Противоположное событие','Происходит, когда A не происходит. Его вероятность равна 1 − P(A).'],
    ['Үйлесімсіз оқиғалар','Бір сынақта бірге орындала алмайтын оқиғалар.','Несовместные события','События, которые не могут произойти одновременно в одном испытании.'],
    ['Тәуелсіз оқиғалар','Бір оқиғаның орындалуы екіншісінің ықтималдығына әсер етпейді.','Независимые события','Наступление одного события не меняет вероятность другого.'],
    ['Шартты ықтималдық','B оқиғасы орындалғаны белгілі болғандағы A оқиғасының ықтималдығы. P(B) > 0 болуы керек.','Условная вероятность','Вероятность A при условии, что произошло B. Требуется P(B) > 0.'],
    ['Оқиғалардың бірігуі','Кемінде бір оқиға орындалатын нәтижелер жиыны.','Объединение событий','Исходы, при которых происходит хотя бы одно из событий.'],
    ['Оқиғалардың қиылысуы','Екі оқиға да орындалатын нәтижелер жиыны.','Пересечение событий','Исходы, при которых происходят оба события.']
  ],
  [
    ['Гипотезалар','Нәтиженің ықтимал себептері. Толық ықтималдық формуласында олар барлық жағдайды қамтиды және өзара үйлесімсіз.','Гипотезы','Возможные причины результата. В формуле полной вероятности они несовместны и охватывают все случаи.'],
    ['Априорлық ықтималдық','Жаңа дерек алынғанға дейінгі гипотеза ықтималдығы.','Априорная вероятность','Вероятность гипотезы до получения новых данных.'],
    ['Апостериорлық ықтималдық','Жаңа деректі ескергеннен кейінгі гипотеза ықтималдығы.','Апостериорная вероятность','Вероятность гипотезы с учётом новых данных.'],
    ['Бернулли сынағы','Екі нәтижесі бар сынақ. Мысалы, тиынның елтаңба немесе сан жағымен түсуі.','Испытание Бернулли','Испытание с двумя возможными исходами, например успехом и неудачей.'],
    ['Шындыққа ұқсастық','Берілген гипотеза кезінде байқалған нәтиженің ықтималдығы.','Правдоподобие','Вероятность наблюдаемого результата при заданной гипотезе в дискретной модели.'],
    ['Биномдық үлестірім','Ықтималдығы тұрақты тәуелсіз сынақтардағы табыс санының үлестірімі.','Биномиальное распределение','Распределение числа успехов в заданном числе независимых испытаний с постоянной вероятностью успеха.'],
    ['Толық ықтималдық','Оқиғаға әкелетін барлық өзара үйлесімсіз жолдардың ықтималдықтарын қосамыз.','Полная вероятность','Вероятность события находят, складывая вероятности всех несовместных путей, которые к нему ведут.']
  ],
  [
    ['Кездейсоқ шама','Әрбір мүмкін нәтижеге санды сәйкес қоятын ереже.','Случайная величина','Правило, сопоставляющее каждому исходу число.'],
    ['Дискретті кездейсоқ шама','Мүмкін мәндерін тізіп шығуға болатын шама. Мысалы, хабарламалар саны.','Дискретная случайная величина','Её возможные значения можно перечислить. Пример — число сообщений.'],
    ['Үздіксіз кездейсоқ шама','Аралықтағы кез келген мәнді қабылдай алатын шама. Бір нақты мәннің ықтималдығы нөлге тең.','Непрерывная случайная величина','Может принимать значения в интервале. Вероятность одного конкретного значения равна нулю.'],
    ['Үлестірім заңы','Дискретті шама үшін әр мәнге оның ықтималдығы сәйкес келеді. Ықтималдықтар қосындысы 1-ге тең.','Закон распределения','Для дискретной величины ставит в соответствие каждому значению его вероятность. Сумма вероятностей равна 1.'],
    ['Ықтималдық тығыздығы','Қисық астындағы толық аудан 1-ге тең. Аралықтағы аудан сол аралыққа түсу ықтималдығын береді.','Плотность вероятности','Площадь под графиком на интервале равна вероятности попадания в этот интервал. Полная площадь равна 1.'],
    ['Математикалық күтім','Әр мәнді оның ықтималдығына көбейтіп, нәтижелерін қосамыз.','Математическое ожидание','Для дискретной величины это сумма произведений значений на их вероятности.'],
    ['Дисперсия','Шаманың математикалық күтімінен ауытқу квадратының математикалық күтімі.','Дисперсия','Математическое ожидание квадрата отклонения величины от её среднего.']
  ]
];
function vocabulary() {
  view.innerHTML=`<section class="stack"><div class="row"><h2 class="grow">Vocabulary</h2>
    <a href="${url('learn')}" class="btn">Back to lesson</a></div>
    <div class="row word-search"><input type="search" class="grow" aria-label="Search all languages" placeholder="Search in English, Қазақша or Русский">
    <select aria-label="Filter by topic"><option value="-1">All topics</option>${topics.map((t,i)=>`<option value="${i}">${esc(t.title)}</option>`).join('')}</select></div>
    <div class="word-list"></div></section>`;
  const filter=$('select',view),query=$('input',view);
  filter.value=String(current);
  function drawWords() {
    const word=query.value.trim().toLowerCase();
    const entries=[];
    topics.forEach((t,i)=>{
      if(+filter.value!==-1 && i!==+filter.value)return;
      t.terms.forEach(({word:eng,text},j)=>{
        const [kk,description,ru,definition]=translations[i][j];
        if(![eng,text,kk,description,ru,definition].join(' ').toLowerCase().includes(word))return;
        const columns=[['en','English',eng,rich(text)],['kk','Қазақша',kk,description],['ru','Русский',ru,definition]];
        entries.push(`<article class="card term-row">${columns.map(([lang,language,name,explanation])=>`<div lang="${lang}"><small>${language}</small><h3>${esc(name)}</h3><p>${explanation}</p></div>`).join('')}</article>`);
      });
    });
    $('.word-list').innerHTML=`<p class="small muted" role="status">${entries.length} of ${translations.flat().length} terms</p>`+
      (entries.join('')||'<p>Try a shorter word or choose All topics.</p>');
  }
  filter.onchange=query.oninput=drawWords;
  drawWords();
}


const skillNames=[
  ['Choosing a team','Ordered selections','Binomial estimates','Counting probabilities'],
  ['Complements','Addition rule','Multiplication rule','Conditional probability'],
  ['Total probability','Bayes’ formula','Exactly k successes','At least one success'],
  ['Distribution law','Expected value','Variance','Uniform waiting time']
];
const exerciseSkills=[
  [0,1,3,0,2,2,1,3,0,2,3,1],
  [0,0,1,1,3,2,2,1,3,2,3,2],
  [0,0,0,2,2,3,2,1,1,2,1,2],
  [3,0,0,0,0,3,3,1,2,0,1,3]
];
const examSkills=[[0,1,0,2,3],[0,3,1,2,2],[0,1,2,3,2],[0,1,2,3,3]];
const scenarios=[
  ['A debate team','A relay race','A growing plant','A scholarship draw'],
  ['Weather forecast','Campus clubs','Two solar panels','Sports practice'],
  ['Late orders','Spam filter','Free throws','Bus delays'],
  ['Daily deliveries','Café sales','Game rewards','Train platform']
];
const randomInt=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
function shuffled(list) {
  const values=list.slice();
  for(let j=values.length-1;j>0;j--){
    const k=randomInt(0,j);
    [values[j],values[k]]=[values[k],values[j]];
  }
  return values;
}
function taskData(i,skill) {
  const question=(text,value,hint,solution,art,unit='')=>({i,skill,text,value,hint,solution,art,unit});
  if(i===0) {
    const n=randomInt(5,12),k=randomInt(2,4);
    const count=choose(n,k);
    if(skill===0)return question(`${n} students volunteer for the debate team. How many different teams of ${k} can you make?`,count,
      'Changing the order gives the same team.',`Choose ${k} of ${n}. C(${n}, ${k}) = ${n}! / (${k}! × ${n-k}!) = ${count}.`,
      twoRows('Debate team',[n+' total',k+' join'],'No separate roles'));
    if(skill===1){
      const factors=Array.from({length:k},(_,j)=>n-j);
      const product=factors.reduce((a,b)=>a*b,1);
      return question(`A coach has ${n} runners. How many different running orders are possible for a ${k}-leg relay if each runner runs at most once?`,product,
        'Fill one leg at a time. Each runner can appear only once.',`There are ${n} choices first, then ${n-1}. Multiply ${factors.join(' × ')} = ${product}.`,
        twoRows('Relay legs',factors.map((_,j)=>j+1),n+' runners available'));
    }
    if(skill===2){
      const rate=randomInt(1,5),t=randomInt(3,8);
      const estimate=100+t*rate+choose(t,2)*rate**2/100;
      return question(`A 100 cm plant grows ${rate}% per week for ${t} weeks. Estimate its height using the first three terms of Newton’s binomial formula.`,estimate,
        'Set x equal to the growth rate as a decimal. Use 1 + nx + C(n,2)x².',
        `100 × (1 + ${t} × ${rate/100} + ${choose(t,2)} × ${rate/100}²) = ${fmt(estimate)} cm.`,
        twoRows('Growth per week',[rate+'%',t+' weeks'],'Starting height · 100 cm'),'cm');
    }
    const winners=choose(n-1,k-1);
    return question(`Of ${n} equally eligible students, ${k} receive a scholarship in a random draw without replacement. What is the chance that Mira receives one?`,winners/count,
      'Fix Mira in the group and fill the remaining places.',`C(${n-1}, ${k-1}) / C(${n}, ${k}) = ${winners}/${count} = ${percent(winners/count)}.`,
      twoRows('Scholarship draw',[n,k],'Students and scholarships'));
  }
  if(i===1) {
    const a=randomInt(2,9), b=randomInt(2,9), both=randomInt(1,6);
    if(skill===0){
      const chance=randomInt(1,19)*5;
      return question(`There is a ${chance}% chance of rain during the picnic. What is the probability of no rain?`,1-chance/100,
        'Rain and no rain cover all possibilities.',`1 − ${chance/100} = ${fmt(1-chance/100)}.`,twoRows('Picnic forecast',[chance+'%','?'],'Rain and no rain'));
    }
    if(skill===1){
      const total=a+b+both+randomInt(2,8);
      return question(`In a group of ${total}, ${a+both} study music, ${b+both} study art and ${both} study both. What is the chance that a randomly chosen student studies at least one?`,(a+b+both)/total,
        'Subtract the overlap once.',`(${a+both} + ${b+both} − ${both}) / ${total} = ${a+b+both}/${total}.`,venn(a,both,b,['Music','Art'],'Group size · '+total));
    }
    if(skill===2){
      return question(`Two solar panels operate independently. The chances they supply power today are ${a/10} and ${b/10}. What is the chance that both supply power?`,a*b/100,
        'The panels work independently, so multiply the two probabilities.',`${a/10} × ${b/10} = ${a*b/100}.`,distribution([a/10,b/10],-1,'Power supply',['Panel A','Panel B']));
    }
    return question(`At practice, ${a} students only run, ${b} only swim and ${both} do both. Pick a swimmer at random. What is the chance this student also runs?`,both/(b+both),
      'Only swimmers belong in the denominator.',`There are ${b+both} swimmers. Of these, ${both} also run. Divide ${both}/${b+both}.`,venn(a,both,b,['Run','Swim']));
  }
  if(i===2) {
    const a=randomInt(1,8)/10, b=randomInt(1,4)/10;
    if(skill===0) {
      const c=randomInt(5,8)/10, p=a*b+(1-a)*c;
      return question(`Shop A handles ${percent(a)} of orders. Shop B handles the rest. A is late on ${percent(b)} of its orders and B on ${percent(c)}. Find the probability of a late order.`,p,
        'Add the two paths that lead to a late delivery.',`${a} × ${b} + ${fmt(1-a)} × ${c} = ${fmt(p)}.`,branches(percent(a),percent(1-a),percent(b)+' late',percent(c)+' late','Orders'));
    }
    if(skill===1){
      const sensitivity=randomInt(7,10)/10,positive=a*sensitivity,other=(1-a)*b;
      return question(`Spam makes up ${percent(a)} of emails. A filter flags ${percent(sensitivity)} of spam and ${percent(b)} of regular emails. Given a flag, what is the probability of spam?`,positive/(positive+other),
        'Find the share of all emails that are both spam and flagged. Divide by the total flagged share.',
        `Out of 100 emails, expect ${fmt(100*positive)} flagged spam and ${fmt(100*other)} other flags. Divide ${fmt(100*positive)}/${fmt(100*(positive+other))}.`,
        branches(percent(a),percent(1-a),percent(sensitivity)+' flag',percent(b)+' flag','Emails')+label(200,221,'A = spam      B = regular',16));
    }
    const n=randomInt(3,6), k=randomInt(1,n-1);
    if(skill===2) {
      const p=choose(n,k)*a**k*(1-a)**(n-k);
      return question(`A player scores on each independent free throw with probability ${a}. Find the chance of exactly ${k} successful throws out of ${n}.`,p,
        'Multiply the probability of one pattern by the number of ways to choose the successful throws.',
        `C(${n}, ${k}) × ${a}^${k} × ${fmt(1-a)}^${n-k} = ${fmt(p,8)}.`,twoRows('Free throws',[n,k,percent(a)],'Attempts, target and chance'));
    }
    return question(`A bus is late with probability ${b} on each of ${n} independent days. What is the chance of at least one delay?`,1-(1-b)**n,
      'Start with the chance of no delays.',`1 − ${fmt(1-b)}^${n} = ${fmt(1-(1-b)**n,8)}.`,twoRows('Daily delay chance',Array(n).fill(percent(b)),n+' independent days'));
  }
  const a=randomInt(1,6)/10,b=randomInt(1,3)/10;
  if(skill===0)return question(`A courier makes 0, 1 or 2 deliveries per hour. The first two probabilities are ${a} and ${b}. Find P(X = 2).`,1-a-b,
    'The probabilities of all three outcomes add up to one.',`1 − ${a} − ${b} = ${fmt(1-a-b)}.`,twoRows('Probability row',[a,b,'?'],'Deliveries · 0, 1, 2'));
  if(skill===1) {
    const high=randomInt(3,10), low=randomInt(0,2),mean=low*a+high*(1-a);
    return question(`A café sells ${low} cakes on a quiet day and ${high} on a busy day. The probability of a quiet day is ${a}. Find the expected number sold per day.`,mean,
      'Weight each value by the chance of that type of day.',`${low} × ${a} + ${high} × ${fmt(1-a)} = ${fmt(mean)}.`,
      distribution([a,1-a],-1,'Cakes sold',[low,high]),'cakes');
  }
  if(skill===2){
    const win=randomInt(2,9), variance=win**2*a*(1-a);
    return question(`A game pays ${win} points with probability ${a} and 0 otherwise. What is the variance of the points?`,variance,
      'Find the mean of the squares, then subtract the square of the mean.',`${win}² × ${a} − (${win} × ${a})² = ${fmt(variance)}.`,distribution([1-a,a],-1,'Points',[0,win]));
  }
  const t=randomInt(10,30), start=randomInt(1,5),end=randomInt(start+1,t-1);
  return question(`A train arrives every ${t} minutes. Your wait is uniform from 0 to ${t} minutes. What is the chance you wait between ${start} and ${end} minutes?`,(end-start)/t,
    'Divide the length of the selected interval by the full interval.',`(${end} − ${start}) / ${t} = ${end-start}/${t}.`,waitPlot(t,start,end));
}
function nextTask(i,skill,previous) {
  let task=taskData(i,skill);
  for(let j=0;j<12 && task.text===previous;j++)task=taskData(i,skill);
  return task;
}
function activityPage() {
  view.innerHTML=modeLinks(practiceModes,'practice')+'<section class="stack" id="activity"></section>';
  return $('#activity');
}
function taskPanel(task,next,mode) {
  const panel=$('#task');
  const {text,hint,value,solution,art,unit}=task;
  panel.innerHTML=`<div class="quiz card"><div class="quiz-see">${frame(scenarios[task.i][task.skill],art)}</div>
    <div class="quiz-ask"><span class="muted">${scenarios[task.i][task.skill]}</span><p class="quiz-q">${text}</p>
    <form class="row"><input aria-label="Your answer" type="text" name="answer" required maxlength="48" placeholder="Your answer" autocomplete="off">${unit}
    <button class="btn main">Check</button></form>
    <p class="small muted">Use a fraction, number or percentage. Round to four decimal places if needed.</p>
    <details><summary>Hint</summary><p>${hint}</p></details>
    <div class="fb" role="status"></div><div class="row">${button(mode==='smart'?'Next recommendation':'New question','another')}</div></div></div>`;
  const form=$('form',panel),fb=$('.fb',panel);
  let checked=false,finished=false;
  form.onsubmit=e=>{
    e.preventDefault();
    if(finished)return;
    const result=numeric(form.elements.answer.value);
    if(result===null){fb.textContent='Enter a valid number with a nonzero denominator.';return}
    const ok=correctNumber(result,value);
    if(!checked || ok){recordAttempt(task.i,task.skill,ok);tellTeacher(task.i,mode==='smart'?'Smart practice':mode==='life'?'Real life':'Question generator',text,form.elements.answer.value,fmt(value,6),ok)}
    checked=true;
    if(ok){
      finished=true;
      form.querySelectorAll('button,input').forEach(x=>x.disabled=true);
      if(mode==='life'){
        markUnique('cases',task.i+'-'+task.skill);
        $('[data-case="'+task.skill+'"]').textContent=scenarios[task.i][task.skill]+' ✓';
      }
      fb.innerHTML=`<div class="feedback ok"><strong>Correct</strong>${solution}</div>`;
      $('[data-action=another]',panel).classList.add('main');
    } else {
      fb.innerHTML=`<div class="feedback"><strong>Try again</strong>${hint}</div><details><summary>Show solution</summary><p>${solution} The answer is ${fmt(value,6)}.</p></details>`;
    }
  };
  click('another',()=>next(task.text),panel);
}
function generator() {
  const panel=activityPage();
  panel.innerHTML=`<div class="row"><h2 class="grow">Question generator</h2>
    <select aria-label="Question type" class="fit"><option value="-1">All skills in this topic</option>${skillNames[current].map((name,j)=>`<option value="${j}">${name}</option>`).join('')}</select></div>
    <div id="task"></div>`;
  const select=$('select',panel);
  function show(previous) {
    const skill=+select.value===-1?randomInt(0,3):+select.value;
    taskPanel(nextTask(current,skill,previous),show,'generate');
  }
  select.onchange=()=>show();
  show();
}
function smartPractice() {
  const panel=activityPage();
  function recommend(previous) {
    const {i,skill,reason}=suggestSkill();
    panel.innerHTML=`<div class="card stack"><h2>Smart practice</h2><div><h3>${topics[i].title} · ${skillNames[i][skill]}</h3>
      <p class="muted">${reason} The next recommendation uses results from all four topics.</p></div></div><div id="task"></div>`;
    taskPanel(nextTask(i,skill,previous),recommend,'smart');
  }
  recommend();
}
function realLife() {
  const panel=activityPage();
  const followUps=[
    [
      ['What if the team needs a captain?','Multiply by the team size. Each member of a team can be its captain.'],
      ['What if the running order is decided later?','You need only the group of runners. Divide by the number of ways to arrange them.'],
      ['Will the estimate be above or below the exact height?','The omitted terms are all positive for this growth rate. The estimate falls below the exact height.'],
      ['Could the same calculation work for a merit scholarship?','It assumes everyone is equally likely to be selected. A merit ranking changes that assumption.']
    ],
    [
      ['Does this tell us how much rain will fall?','The forecast describes the chance of rain. A separate model would predict the amount.'],
      ['What if the clubs had no members in common?','Adding the two membership counts would then give the number in at least one club.'],
      ['What might make the panels dependent?','The same cloud could shade both panels. You would then need the chance of power from one panel given the state of the other.'],
      ['What changes if the student is picked from the runners?','Count the same students who do both sports, but divide by the number of runners.']
    ],
    [
      ['Why might a simple average of the two rates mislead us?','A shop with more orders contributes more to the total. Use the order shares as weights.'],
      ['What if spam becomes rarer?','With the same filter settings, the share of spam among flagged messages falls.'],
      ['Could the model change near the end of a game?','Fatigue can change the chance of a successful throw. The binomial model assumes a constant chance.'],
      ['What if one road closure lasts several days?','A shared cause can make the delays dependent. Multiplying daily probabilities would then need more evidence.']
    ],
    [
      ['What if the courier could make three deliveries?','The remaining probability would be shared by two and three deliveries. Another value would be needed.'],
      ['Can the expected number of cakes be a fraction?','Yes. An average over many days can be fractional even when each daily count is a whole number.'],
      ['What happens if every reward doubles?','Each deviation doubles, so every squared deviation and the variance become four times as large.'],
      ['Would the model suit a passenger who checks the timetable?','Passengers who plan their arrival often wait less. A uniform waiting time may then be a poor model.']
    ]
  ];
  function show(j,previous) {
    const names=scenarios[current].map((name,k)=>name+(stats.cases.includes(current+'-'+k)?' ✓':''));
    const [question,idea]=followUps[current][j];
    panel.innerHTML=`<h2>Real-life probability</h2>${selectButtons(names,j,'data-case')}<div id="task"></div>
      <section class="card stack"><h3>Discuss with a partner</h3><p>${question}</p><details><summary>Compare your reasoning</summary><p>${idea}</p></details></section>`;
    $$('[data-case]',panel).forEach((b,k)=>b.onclick=()=>show(k));
    taskPanel(nextTask(current,j,previous),last=>show(j,last),'life');
  }
  const next=scenarios[current].findIndex((_,j)=>!stats.cases.includes(current+'-'+j));
  show(Math.max(0,next));
}


const matchSets=[
  [
    ['Choose 2 of 6 without roles','C(6,2) = 15'],
    ['Choose a captain and a helper from 6','6 × 5 = 30'],
    ['Arrange all 4 books on a shelf','4! = 24'],
    ['First two terms of (1 + x)⁵','1 + 5x']
  ],
  [
    ['Chance that A does not occur','1 − P(A)'],
    ['Chance of A or B, including both','P(A) + P(B) − P(A ∩ B)'],
    ['Chance of A given B, with P(B) > 0','P(A ∩ B) / P(B)'],
    ['Chance of both independent events','P(A) × P(B)']
  ],
  [
    ['Chance of A before seeing E','Prior'],
    ['Chance of E under hypothesis A','Likelihood'],
    ['Chance of A after learning E','Posterior'],
    ['Count successes in n independent trials with fixed p','Binomial distribution']
  ],
  [
    ['Average over many trials','Expected value'],
    ['Expected squared distance from the mean','Variance'],
    ['Number of calls in an hour','Discrete variable'],
    ['Exact time spent waiting','Continuous variable']
  ]
];
function matching() {
  const panel=activityPage();
  const pairs=matchSets[current];
  const order=shuffled([0,1,2,3]);
  if(order.every((x,j)=>j===x))order.push(order.shift());
  let assigned=[null,null,null,null],chosen=null,checked=false;
  panel.innerHTML=`<div class="row"><h2 class="grow">Drag &amp; drop</h2>${button('Reset','reset-match')}</div>
    <p>Drag each card to its match. You can also select a card and then a row. Tap a filled row to return the card.</p>
    <div class="matching"><section class="card stack"><h3>Cards</h3><div class="source-list stack"></div></section>
      <section class="card stack"><h3>Match the pairs</h3><div class="target-list stack"></div></section></div>
    <div class="row">${button('Check matches','check-match',true)}<p id="match-score" role="status"></p></div>`;
  const status=$('#match-score');
  function place(row,card) {
    if(card===null&&assigned[row]===null){status.textContent='Choose a card first.';return}
    const from=card===null?-1:assigned.indexOf(card);
    if(from>=0)assigned[from]=assigned[row];
    assigned[row]=card;
    checked=false;chosen=null;status.textContent='';
    draw();
    $$('[data-slot]')[row].focus({preventScroll:true});
  }
  function draw(){
    $('.source-list').innerHTML=order.map(j=>`<button class="btn piece" draggable="true" data-piece="${j}" aria-pressed="${j===chosen}">${pairs[j][1]}${assigned.includes(j)?' ✓':''}</button>`).join('');
    $('.target-list').innerHTML=pairs.map(([prompt],j)=>{
      const id=assigned[j];
      const mark=checked?(id===j?'✓ ':'↻ '):'';
      return `<div class="slot-row"><span>${prompt}</span><button aria-label="${esc(prompt)} · ${id===null?'empty':pairs[id][1]}" class="btn slot ${checked?(id===j?'right-choice':'wrong-choice'):''}" data-slot="${j}">${mark}${id===null?'Place here':pairs[id][1]}</button></div>`;
    }).join('');
    $$('[data-piece]').forEach(b=>{
      const id=+b.dataset.piece;
      b.onclick=()=>{
        chosen=chosen===id?null:id;
        $$('[data-piece]').forEach(card=>card.setAttribute('aria-pressed',chosen===+card.dataset.piece));
        status.textContent=chosen===null?'':'Select a row for this card.';
      };
      b.ondragstart=e=>{e.dataTransfer.setData('text/plain',String(id));e.dataTransfer.effectAllowed='move'};
    });
    $$('[data-slot]').forEach((b,j)=>{
      b.onclick=()=>place(j,chosen);
      b.ondragover=e=>{e.preventDefault();b.classList.add('over')};
      b.ondragleave=()=>b.classList.remove('over');
      b.ondrop=e=>{
        e.preventDefault();
        const raw=e.dataTransfer.getData('text/plain');
        if(/^[0-3]$/.test(raw))place(j,+raw);
      };
    });
  }
  click('check-match',()=>{
    if(assigned.includes(null)){status.textContent='Match all four cards before checking.';return}
    checked=true;
    const count=assigned.filter((id,j)=>j===id).length;
    tellTeacher(current,'Matching','Match the four pairs',count+' of 4','4 of 4',count===4);
    draw();
    status.textContent=count+' / 4 · '+(count===4?'All pairs are correct.':'Try changing the marked rows.');
    if(count===4){
      markUnique('matches',current);
      status.insertAdjacentHTML('beforeend',` <a href="${url('practice/match',(current+1)%topics.length)}">Next topic</a>`);
    }
  });
  click('reset-match',()=>matching());
  draw();
}


function monty() {
  let prize,first,opened,final,rounds=0,stayWins=0;
  const back=()=>`<div class="row pickers">${models[current].map(([title],j)=>`<button class="btn" data-model="${j}">${title}</button>`).join('')}<button class="btn" aria-pressed="true">Monty Hall game</button></div>`;
  view.innerHTML=`<div class="stack">${back()}<div class="explore">
    <section class="card door-stage"><div class="doors"></div><p id="door-status" aria-live="polite"></p></section>
    <section class="card stack"><h2>Monty Hall game</h2><p>One door hides a gold star. The host knows where it is and always opens an unchosen empty door. If both are empty, the host picks one at random.</p>
    <div id="decision" class="stack"></div><p id="played" class="muted small"></p></section></div>
    <section class="card stack"><div class="row"><h2 class="grow">Compare both strategies</h2>${button('Run 1,000 rounds','simulate',true)+button('Reset','reset-sim')}</div>
      <p>Try staying and switching on the same simulated rounds. Which strategy wins more often?</p>
      <div id="simulation" class="stack" role="status"></div></section></div>`;
  $$('[data-model]').forEach((b,k)=>b.onclick=()=>{
    history.replaceState(null,'',url('explore'));
    subpage='';
    explore(k);
  });
  function begin(){
    prize=randomInt(0,2);
    first=opened=final=-1;
    draw();
  }
  function decide(j) {
    if(final>=0||opened===j)return;
    if(first<0) {
      first=j;
      opened=shuffled([0,1,2].filter(k=>k!==prize&&k!==first))[0];
    } else {
      final=j;
      stats.games++;
      if(final===prize)stats.wins++;
      updateStats();
    }
    draw();
  }
  function draw() {
    const done=final>=0;
    const remaining=3-first-opened;
    $('.doors').innerHTML=seq(3,j=>{
      const open=j===opened||done;
      const picked=(done?final:first)===j;
      const inside=j===prize&&done?'★':'Empty';
      const name='Door '+(j+1)+(open?' · '+inside:'')+(picked?' · selected':'');
      return `<button class="door ${open?'opened':''} ${picked?'chosen':''}" aria-label="${name}" ${open?'disabled':''}>
        <span class="behind ${inside==='★'?'gold':''}">${open?inside:''}</span><span class="door-face">${j+1}</span>
        <span class="door-name">${picked?'Your pick':j===opened?'Host':done?'Door '+(j+1):first>=0?'Switch':'Door '+(j+1)}</span></button>`;
    });
    $$('.door').forEach((b,j)=>b.onclick=()=>decide(j));
    $('#played').textContent=`Your wins · ${stats.wins}　Rounds played · ${stats.games}`;
    if(done) {
      $('#door-status').textContent=(final===prize?'You won! ':'Try another round. ')+'The star was behind door '+(prize+1)+'.';
      $('#decision').innerHTML=`<strong>You ${final===first?'stayed with':'switched from'} door ${first+1}${final===first?'':' to door '+(final+1)}.</strong>
        <p>Your first choice had a 1/3 chance. Switching wins whenever the first pick was wrong. That happens 2/3 of the time.</p>${button('Play again','again',true)}`;
      click('again',begin);
    }else if(first>=0) {
      $('#door-status').textContent=`The host opened door ${opened+1}. It is empty.`;
      $('#decision').innerHTML=`<strong>Keep your first choice or switch?</strong>${button('Stay with door '+(first+1),'stay')+button('Switch to door '+(remaining+1),'switch',true)}`;
      click('stay',()=>decide(first));click('switch',()=>decide(remaining));
    }else {
      $('#door-status').textContent='Pick a door to start.';
      $('#decision').innerHTML='<p class="notice">Before you choose, predict whether switching will help you win.</p>';
    }
  }
  function compare(){
    $('#simulation').innerHTML=[['Stay',stayWins],['Switch',rounds-stayWins]].map(([name,wins])=>
      `<div class="strategy"><strong>${name}</strong><progress aria-label="${name}" value="${wins}" max="${rounds||1}"></progress><span>${rounds?wins+' / '+rounds+' · '+percent(wins/rounds):'No rounds yet'}</span></div>`).join('')+
      (rounds?'<p class="notice">Staying wins when the first choice is right (1/3). Switching wins in the other cases (2/3). Actual frequencies vary.</p>':'');
  }
  click('simulate',()=>{
    for(let j=0;j<1000;j++)if(randomInt(0,2)===randomInt(0,2))stayWins++;
    rounds+=1000;compare();
    stats.simulated=true;updateStats();
  });
  click('reset-sim',()=>{rounds=stayWins=0;compare()});
  begin();compare();
}
const levels=[
  {name:'Easy',seconds:45,count:5,points:100,skills:[[0,0],[0,1],[1,0],[1,2],[3,0],[3,3]]},
  {name:'Medium',seconds:35,count:7,points:150,skills:[[0,3],[1,1],[1,3],[2,0],[2,3],[3,1],[3,3],[0,2]]},
  {name:'Hard',seconds:25,count:10,points:200,skills:[[0,2],[0,3],[1,3],[2,0],[2,1],[2,2],[2,3],[3,1],[3,2],[1,1]]}
];
function gameChoices(task) {
  const n=task.value;
  const decimals=n>=1?2:4;
  const format=x=>fmt(x,decimals);
  const candidates=new Set([format(n)]);
  const chance=n<1;
  for(const x of shuffled(chance?[1-n,n*2,n/2,n+.1,n-.1,n+.03,n+.2]:[n+1,n-1,n*2,n+2,n+5,n*3,n-2])){
    if(x>=0&&(!chance||x<=1))candidates.add(format(x));
    if(candidates.size===4)break;
  }
  return {answer:format(n),options:shuffled([...candidates])};
}
function challenge() {
  const panel=activityPage();
  let timer,deadline,settled,round,score,lives,correct,level,index,questions;
  const cancel=()=>clearInterval(timer);
  stopActivity=cancel;
  function welcome(){
    cancel();
    panel.innerHTML=`<section class="card stack"><h2>Probability challenge</h2><p>Three lives. Pick one answer before time runs out. An incorrect answer or a timeout costs one life. Each round mixes topics.</p>
      <div class="levels">${levels.map((l,j)=>`<div class="level stack"><h3>${l.name}</h3>
        <p>${l.count} questions · ${l.seconds} s each</p><p>${l.points} points per correct answer</p>
        <b>Best score · ${stats.scores[j]}</b>${button('Start '+l.name.toLowerCase(),'level-'+j,j===0)}</div>`).join('')}</div></section>`;
    levels.forEach((l,j)=>click('level-'+j,()=>{
      index=j;level=l;round=score=correct=0;lives=3;
      questions=shuffled(level.skills).slice(0,level.count).map(([i,skill])=>taskData(i,skill));
      ask();
    }));
  }
  function result() {
    cancel();
    if(lives>0)markUnique('levels',index);
    panel.innerHTML=`<section class="card stack"><h2>${lives>0?'Level complete':'Out of lives'}</h2>
      <div class="game-result"><strong>${score} points</strong><p>${level.name} · ${correct} correct in ${round+1} questions · Best score ${stats.scores[index]}</p></div>
      <div class="row">${button('Play again','replay',true)}<a class="btn" href="${url('practice/smart')}">Review weak skills</a><a href="${url('dashboard/achievements')}" class="btn">Achievements</a></div></section>`;
    click('replay',welcome);
  }
  function ask() {
    const task=questions[round], {answer,options}=gameChoices(task);
    settled=false;
    panel.innerHTML=`<section class="card stack game"><div class="row game-head"><b class="grow">${level.name} · ${round+1} / ${level.count}</b>
      <span id="lives"></span><b id="points"></b><span id="time"></span></div>
      <progress aria-label="Time remaining" max="${level.seconds}" value="${level.seconds}"></progress>
      <p class="quiz-q">${task.text}</p><p class="muted small">Choose the closest value. ${task.unit?'Use '+task.unit+'.':''}</p>
      <div class="answers-grid">${options.map(v=>`<button type="button" class="btn" data-choice="${v}">${v}</button>`).join('')}</div>
      <div id="response" class="stack" role="status"></div><div>${button('End round','end')}</div></section>`;
    const bars=$('progress',panel);
    function updateScore(){
      $('#lives').textContent='♥'.repeat(lives)+'♡'.repeat(3-lives);
      $('#lives').setAttribute('aria-label',lives+' lives left');
      $('#points').textContent=score+' pts';
    }
    function finish(choice) {
      if(settled)return;
      settled=true;
      cancel();
      if(performance.now()>=deadline)choice=null;
      const ok=choice===answer;
      if(ok){score+=level.points;correct++}else lives--;
      stats.scores[index]=Math.max(stats.scores[index],score);
      recordAttempt(task.i,task.skill,ok);
      tellTeacher(task.i,'Challenge',task.text,choice===null?'No answer in time':choice,answer,ok);
      updateScore();
      $$('[data-choice]',panel).forEach(b=>{
        b.disabled=true;
        if(b.dataset.choice===answer)b.classList.add('right-choice');
        else if(b.dataset.choice===choice)b.classList.add('wrong-choice');
      });
      const last=lives===0||round+1===level.count;
      $('#response').innerHTML=`<div class="feedback ${ok?'ok':''}"><strong>${ok?'Correct · +'+level.points:choice===null?'Time is up':'Incorrect'} · Answer ${answer}</strong>${task.solution}</div>${button(last?'Results':'Next question','continue',true)}`;
      if(last){$('[data-action=end]').hidden=true;if(lives>0)markUnique('levels',index)}
      click('continue',()=>{if(last)result();else{round++;ask()}});
    }
    function tick(){
      const remaining=Math.max(0,(deadline-performance.now())/1000);
      bars.value=remaining;
      $('#time').textContent=Math.ceil(remaining)+' s';
      if(!remaining)finish(null);
    }
    $$('[data-choice]').forEach(b=>b.onclick=()=>finish(b.dataset.choice));
    click('end',welcome);
    updateScore();
    deadline=performance.now()+level.seconds*1000;
    timer=setInterval(tick,125);
    tick();
  }
  welcome();
}


function factorial(n) {
  let total=1n;
  for(let v=2;v<=n;v++)total*=BigInt(v);
  return total;
}
function calcNumber(n) {
  if(n===0)return '0';
  if(Math.abs(n)<.00000001)return n.toExponential(5);
  return Number(n.toPrecision(10)).toString();
}
const calcFields=[
  ['Objects (n)',8,0,100],['Selected (k)',3,0,100],['P(A)','0.6',0,1],
  ['P(E | A)','2%',0,1],['P(E | other)','5%',0,1],['Trials (n)',5,0,100],
  ['Successes (k)',2,0,100],['Success chance (p)','1/2',0,1]
];
const calculators=[
  ['Combinations',[0,1]],['Permutations',[0]],['Ordered selections',[0,1]],
  ['Total probability',[2,3,4]],['Bayes’ formula',[2,3,4]],['Bernoulli’s formula',[5,6,7]]
];
function compute(which,values) {
  const [n,k,p]=values;
  if([0,2,5].includes(which)&&k>n)throw Error('Choose k between 0 and n.');
  if(which===1) {
    const product=n<2?'By definition, 0! and 1! both equal 1.':n<9?Array.from({length:n},(_,i)=>n-i).join(' × '):n+' × '+(n-1)+' × … × 2 × 1';
    return [String(factorial(n)),['Arrange all '+n+' distinct objects in order.',product,'Multiply the factors to find '+n+'!']];
  }
  if(which===0||which===2){
    const ordered=factorial(n)/factorial(n-k);
    const reasoning=['Choose '+k+' different objects from '+n+'.','Count ordered selections. '+n+'! / '+(n-k)+'! = '+ordered+'.'];
    if(which===2)return [String(ordered),reasoning];
    reasoning.push('Each group has '+k+'! orders. Divide '+ordered+' by '+factorial(k)+'.');
    return [String(ordered/factorial(k)),reasoning];
  }
  if(which===3||which===4) {
    const a=n*k,b=(1-n)*p,all=a+b;
    const steps=[
      `P(A and E) = ${calcNumber(n)} × ${calcNumber(k)} = ${calcNumber(a)}.`,
      `P(other and E) = ${calcNumber(1-n)} × ${calcNumber(p)} = ${calcNumber(b)}.`,
      `P(E) = ${calcNumber(a)} + ${calcNumber(b)} = ${calcNumber(all)}.`
    ];
    if(which===3)return ['P(E) ≈ '+calcNumber(all),steps];
    if(all===0)return ['Undefined',[...steps,'Conditioning on E requires P(E) > 0.']];
    steps.push(`Divide the first path by the total. ${calcNumber(a)} / ${calcNumber(all)} ≈ ${calcNumber(a/all)}.`);
    return ['P(A | E) ≈ '+calcNumber(a/all),steps];
  }
  const count=factorial(n)/(factorial(n-k)*factorial(k));
  const onePattern=p**k*(1-p)**(n-k);
  const probability=Number(count)*onePattern;
  const successes=k?calcNumber(p)+'^'+k:'1';
  const failures=n-k?calcNumber(1-p)+'^'+(n-k):'1';
  return ['P(X = '+k+') ≈ '+calcNumber(probability),[
    `Use ${n} independent trials with the same chance of success. Choose ${k} positions. C(${n}, ${k}) = ${count}.`,
    `One pattern has probability ${successes} × ${failures} ≈ ${calcNumber(onePattern)}.`,
    `Multiply by the number of patterns. ${count} × ${calcNumber(onePattern)} ≈ ${calcNumber(probability)}.`
  ]];
}
function calculator() {
  view.innerHTML=`<div class="stack"><div class="row pickers"><button class="btn" aria-pressed="true">Probability calculator</button>
    ${tools.map((t,j)=>`<button class="btn" pick="${j}">${t.name}</button>`).join('')}</div>
    <h2>Probability calculator</h2><div class="two"><section class="card stack">
    <label class="field"><span>Method</span><select id="method">${calculators.map(([name],j)=>`<option value="${j}">${name}</option>`).join('')}</select></label>
    <form id="calc" class="stack"></form></section><section class="card stack calculation" aria-live="polite"></section></div></div>`;
  $$('[pick]').forEach((b,j)=>b.onclick=()=>toolPage(j));
  const method=$('#method'),form=$('#calc'),result=$('.calculation');
  method.value=String([0,3,4,5][current]);
  function draw() {
    const which=Number(method.value),fields=calculators[which][1];
    form.innerHTML=fields.map((id,j)=>{
      const [name,initial]=calcFields[id];
      return `<label class="field"><span>${name}</span><input type="text" name="v${j}" value="${initial}" maxlength="32" required autocomplete="off"></label>`;
    }).join('')+`<p class="muted small">${which<3?'Enter whole numbers from 0 to 100.':(which===5?'Use 0 to 100 trials. ':'The two sources are A and its complement. ')+'Use 0.5, 1/2 or 50% for a probability.'}</p>
      <div class="row"><button class="btn main">Calculate</button>${button('Reset','clear-calc')}</div>`;
    function solve(){
      try{
        const values=fields.map((id,j)=>{
          const [label,,min,max]=calcFields[id];
          const raw=form.elements['v'+j].value.trim();
          if(max===100 && !/^\d+$/.test(raw))throw Error(label+' must be a whole number.');
          const x=numeric(raw);
          if(x===null || x<min || x>max)throw Error(`${label} must be between ${min} and ${max}.`);
          return x;
        });
        const [answer,steps]=compute(which,values);
        result.innerHTML=`<h3>Result</h3><div class="calc-answer">${answer}</div><h3>How to calculate it</h3><ol class="solve">${steps.map(s=>`<li>${s}</li>`).join('')}</ol>`;
      }catch(error){result.innerHTML=`<p class="bad-text">${esc(error.message)}</p>`}
    }
    form.oninput=()=>result.innerHTML='<p class="muted">Press Calculate to update the steps.</p>';
    form.onsubmit=e=>{e.preventDefault();solve()};
    click('clear-calc',draw);
    solve();
  }
  method.onchange=draw;draw();
}


let stats;
const passScore=16;
function loadStats() {
  const initial={
    skills:skillNames.map(row=>row.map(()=>({attempts:0,right:0,priority:0}))),
    streak:0,longest:0,games:0,wins:0,simulated:false,matches:[],levels:[],cases:[],scores:[0,0,0],
    bestExam:null,earnedOn:null
  };
  stats={...initial,...readSaved(storageKey('stats-v1'),{})};
  if(examAnswers.length===examData.length)finishExam();
}
function updateStats() {
  savedOnce=save(storageKey('stats-v1'),stats)&&savedOnce;
}
function markUnique(field,value) {
  if(stats[field].includes(value))return;
  stats[field].push(value);
  updateStats();
}
/** Every answer in a game of this lab goes to the teacher, in the same table as the answers of the other topics. */
function tellTeacher(i,mode,text,given,right,ok) {
  if(!storeModule||student?.role!=='student')return;
  const words=html=>{const box=document.createElement('div');box.innerHTML=String(html).replace(/\$/g,'');return box.textContent.trim()};
  const task=words(text).replace(/\s+/g,' ');
  storeModule.put('answers',{id:storeModule.uid(),owner:student.id,at:Date.now(),name:student.name,email:student.email,
    qid:'probability/'+topics[i].id+'/'+mode.toLowerCase().replaceAll(' ','-'),topic:'probability/'+topics[i].id,
    topicName:'Probability: '+topics[i].title,text:(mode+': '+task).slice(0,800),kind:'section',
    given:words(given).slice(0,100),right:words(right),ok,mistake:ok?'':'Other mistake',live:''});
}
function recordAttempt(i,skill,ok) {
  const item=stats.skills[i][skill];
  item.attempts++;
  if(ok)item.right++;
  item.priority=ok?Math.max(0,item.priority-2):Math.min(8,item.priority+3);
  stats.streak=ok?stats.streak+1:0;
  stats.longest=Math.max(stats.longest,stats.streak);
  updateStats();
}
function finishExam() {
  const score=examAnswers.filter(answer=>answer.ok).length;
  if(stats.bestExam===null || score>stats.bestExam) {
    stats.bestExam=score;
    if(score>=passScore)stats.earnedOn=new Date().toISOString();
    updateStats();
  }
}
function suggestSkill() {
  const ranked=stats.skills.flatMap((row,i)=>row.map(({attempts,right,priority},skill)=>{
    const misses=attempts-right,rate=attempts?misses/attempts:0;
    const reason=attempts?`${right} correct out of ${attempts}. ${priority?'Practise this skill again after a recent mistake.':'Try another example to check your understanding.'}`:
      'Try this skill to establish your starting level.';
    const weight=priority?10+priority+rate:attempts===0?3:rate+1/(attempts+1);
    return {i,skill,reason,weight:weight+(i===current ? 0.001 : 0)};
  }));
  return ranked.sort((a,b)=>b.weight-a.weight)[0];
}
function totals(row) {
  const attempts=row.reduce((a,s)=>a+s.attempts,0);
  const right=row.reduce((a,s)=>a+s.right,0);
  return {attempts,right,accuracy:attempts?Math.round(right/attempts*100)+'%':'—'};
}
function progressCounts() {
  return topics.map(t=>t.questions.filter((_,j)=>solved.has(qid(t,j))).length);
}
function awards(){
  const done=progressCounts();
  return [
    ['First step','Solve your first practice question.',done.some(n=>n>0)],
    ['On a roll','Give five correct answers in a row.',stats.longest>=5],
    ['Topic complete','Solve all 12 exercises in one topic.',done.includes(12)],
    ['All four topics','Solve all 48 exercises.',done.every(n=>n===12)],
    ['Host’s choice','Play three Monty Hall rounds.',stats.games>=3],
    ['Experimenter','Compare 1,000 Monty Hall rounds.',stats.simulated],
    ['Matchmaker','Complete all four matching sets.',stats.matches.length===4],
    ['Applied probability','Solve four different real-life scenarios.',stats.cases.length>=4],
    ['Challenge winner','Finish one challenge with lives left.',stats.levels.length>0],
    ['Triple victory','Finish all three challenge levels.',stats.levels.length===3],
    ['Course complete','Score 16 or more on the final test.',stats.bestExam>=passScore],
    ['Perfect score','Score 20 out of 20 on the final test.',stats.bestExam===20]
  ];
}
function dashboard(){
  const panelLinks=[['','Overview'],['achievements','Achievements'],['certificate','Certificate']];
  view.innerHTML=modeLinks(panelLinks,'dashboard')+'<section class="stack" id="dashboard"></section>';
  const panel=$('#dashboard');
  const badges=awards(),earned=badges.filter(([, ,unlocked])=>unlocked).length;
  if(subpage==='certificate'){certificate(panel);return}
  if(subpage==='achievements'){
    panel.innerHTML=`<div class="row"><h2 class="grow">Achievements</h2><strong>${earned} / ${badges.length} unlocked</strong></div>
      <div class="badges">${badges.map(([title,goal,unlocked])=>`<article class="card badge ${unlocked?'earned':''}">
        <span class="rosette" aria-hidden="true">${unlocked?'★':'☆'}</span>
        <div><h3>${title}</h3><p>${goal}</p><small>${unlocked?'Unlocked':'In progress'}</small></div></article>`).join('')}</div>`;
    return;
  }
  const all=totals(stats.skills.flat());
  const counts=progressCounts();
  const suggestion=suggestSkill();
  const measures=[
    ['Exercises solved',counts.reduce((a,b)=>a+b,0)+' / 48'],['Answer accuracy',all.accuracy],
    ['Best streak',stats.longest],['Final test best',stats.bestExam===null?'—':stats.bestExam+' / 20']
  ];
  panel.innerHTML=`<div class="measures">${measures.map(([name,value])=>`<section class="card"><span class="muted">${name}</span><strong>${value}</strong></section>`).join('')}</div>
    <div class="notice row"><div class="grow"><b>Recommended · ${skillNames[suggestion.i][suggestion.skill]}</b><p>${suggestion.reason}</p></div>
      <a class="btn main" href="${url('practice/smart')}">Smart practice</a></div>
    <section class="card stack"><h2>Topic progress</h2>
    ${topics.map((t,i)=>{
      const score=totals(stats.skills[i]);
      return `<div class="topic-score"><div><a href="${url('practice',i)}">${t.title}</a>
        <p class="small muted">Attempts · ${score.attempts}　Mistakes · ${score.attempts-score.right}　Accuracy · ${score.accuracy}</p></div>
        <progress aria-label="${t.title}" value="${counts[i]}" max="12"></progress>
        <strong>${counts[i]}/12 · ${Math.round(counts[i]/12*100)}%</strong></div>`;
    }).join('')}
    <div class="row"><span class="muted small grow">Accuracy covers checked answers in this lab. Progress bars count solved exercises.</span>
      ${missed.size?button('Retry mistakes ('+missed.size+')','fix'):''}</div></section>
    <div class="two"><section class="card stack"><h2>Probability challenge</h2>
      ${levels.map((l,j)=>`<p>${l.name} · ${stats.scores[j]} / ${l.count*l.points} pts ${stats.levels.includes(j)?'✓':''}</p>`).join('')}
      <div><a class="btn" href="${url('practice/challenge')}">Start challenge</a></div></section>
      <section class="card stack"><h2>Activities</h2><p>Monty Hall · ${stats.wins} wins in ${stats.games} rounds</p>
      <p>Real-life scenarios · ${stats.cases.length} / 16 solved</p><p>Matching sets · ${stats.matches.length} / 4 complete</p>
      <div><a class="btn" href="${url('dashboard/achievements')}">Achievements · ${earned} / ${badges.length}</a></div></section></div>
    <p class="muted small">${savedOnce?'Your progress is saved in this browser.':'Browser storage is unavailable. Keep this page open.'}</p>`;
  click('fix',retryNext);
}


function certificateNotice(score) {
  const message=score>=passScore?'You earned a certificate of completion.':'Score at least 16/20 to earn a certificate.';
  return `<div class="row notice"><p class="grow">${message}</p>${stats.bestExam>=passScore?`<a class="btn main" href="${url('dashboard/certificate')}">Open certificate</a>`:''}</div>`;
}
function certificate(panel) {
  if(stats.bestExam<passScore) {
    const total=examAnswers.length;
    panel.innerHTML=`<section class="card stack"><h2>Certificate of completion</h2>
      <p>Earn a personalised certificate by scoring at least <b>16 out of 20 (80%)</b> on the final test.</p>
      <div class="notice">${total===20?'Your best score is '+stats.bestExam+' / 20. Review the solutions and start another attempt.':total+' of 20 questions answered.'}</div>
      <div>${button(total===20?'Review final test':total?'Continue final test':'Start final test','take-test',true)}</div></section>`;
    click('take-test',()=>{reviewMode=2;go('review',current)});
    return;
  }
  panel.innerHTML=`<div class="card stack certificate-tools"><h2>Your certificate</h2>
    <label class="field"><span>Full name</span>
      <input id="full-name" type="text" maxlength="70" autocomplete="name" placeholder="Enter your name"></label>
    <div class="row">${button('Download PNG','download',true)+button('Print / Save PDF','print-certificate')}</div></div>
    <canvas id="certificate" width="2100" height="1485" role="img" aria-label="Probability certificate preview"></canvas>`;
  const input=$('#full-name');
  input.value=student?.name||'';
  const canvas=$('#certificate');
  const ctx=canvas.getContext('2d');
  const print=$('[data-action=print-certificate]'),download=$('[data-action=download]');
  const date=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric'}).format(new Date(stats.earnedOn));
  function draw() {
    const name=input.value.trim().replace(/\s+/g,' ');
    print.disabled=download.disabled=!name;
    ctx.fillStyle='#f8fbff';ctx.fillRect(0,0,2100,1485);
    ctx.fillStyle='#ffffff';ctx.fillRect(78,78,1944,1329);
    ctx.strokeStyle='#174592';ctx.lineWidth=6;ctx.strokeRect(58,58,1984,1369);
    ctx.strokeStyle='#c0a166';ctx.lineWidth=3;ctx.strokeRect(81,81,1938,1323);
    function textAt(value,y,size,color='#123866',font='Georgia',weight=400,max=1740) {
      ctx.textAlign='center';
      ctx.fillStyle=color;
      ctx.font=`${weight} ${size}px ${font}, serif`;
      ctx.fillText(value,1050,y,max);
    }
    function rule(y,w){
      ctx.fillStyle='#c0a166';
      ctx.fillRect(1050-w/2,y,w,3);
    }
    for(let row=0;row<5;row++)for(let col=0;col<=row;col++){
      const x=1050+(col-row/2)*36;
      ctx.fillStyle=row===4&&col===2?'#c0a166':row===4?'#087f86':'#2662cc';
      ctx.beginPath();ctx.arc(x,139+row*26,11,0,Math.PI*2);ctx.fill();
    }
    textAt('M A T H   L A B',320,40,'#215bc0','Segoe UI',600);
    textAt('Certificate of Completion',485,119);
    textAt('Presented to',603,48,'#48617c','Segoe UI');
    textAt(name||'Your name',765,100,'#1b55ad','Georgia',600);
    rule(814,1470);
    textAt('for completing the Probability course',921,58);
    textAt('Combinatorics   •   Events   •   Bayes and Bernoulli   •   Random variables',1013,39,'#3e5773','Segoe UI');
    textAt(`Final test     ${stats.bestExam} / 20     ·     ${stats.bestExam*5}%`,1143,56,'#096e76','Segoe UI',600);
    rule(1206,630);
    textAt(date,1282,43,'#123866','Segoe UI');
    textAt('Probability Lab    /    Medina & Amina',1352,34,'#48617c','Segoe UI');
    canvas.setAttribute('aria-label',`${name||'Your name'} · Probability certificate · ${stats.bestExam} / 20 · ${date}`);
  }
  input.oninput=draw;
  draw();
  click('download',()=>{
    const link=document.createElement('a');
    link.href=canvas.toDataURL('image/png');
    link.download='Math-Lab-Probability-Certificate.png';
    link.click();
  });
  click('print-certificate',()=>{
    const style=document.createElement('style');
    style.textContent='@page {size:A4 landscape; margin:0}';
    document.head.append(style);
    window.addEventListener('afterprint',()=>style.remove(),{once:true});
    window.print();
  });
}


start();