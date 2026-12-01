export const normalize=v=>String(v??'').normalize('NFD').replace(/\p{Diacritic}/gu,'').replace(/ß/g,'ss').toLowerCase();
export function euro(value){
 if(typeof value==='number')return Number.isFinite(value)&&value>0?Math.round(value*100):null;
 let s=String(value??'').replace(/€|EUR|\s/gi,'').trim();
 if(s.includes(','))s=s.replace(/\./g,'').replace(',','.');
 if(!/^\d+(?:\.\d{1,2})?$/.test(s))return null;
 const n=Number(s);return Number.isFinite(n)&&n>0?Math.round(n*100):null;
}
export function category(w){const s=normalize(w.category);return /alkoholfrei/.test(s)?'Alkoholfrei':/rose/.test(s)?'Roséwein':/weiss/.test(s)?'Weißwein':/rot/.test(s)?'Rotwein':/champ|sekt|cremant|prosecco|schaum/.test(s)?'Schaumwein':'';}
const stop=new Set('ich mir mich mag gerne gern einen eine ein der die das den dem und oder mit ohne kein keine nicht bitte wein weine weinen am liebsten etwas zum zur fur von wie suche trinken trinke z b trocken trockener trockene rotwein weisswein rosewein'.split(' '));
const words=v=>[...new Set(normalize(v).match(/[a-z0-9]{3,}/g)||[])].filter(x=>!stop.has(x));
const grapes=w=>words(String(w.grapes||'').replace(/pinot noir|spatburgunder/g,'pinotnoir'));
const text=w=>normalize([w.name,w.producer,w.region,w.country,w.grapes,w.note,w.sensory,w.taste,w.pairing,w.aging,w.assessment?.character,...(w.assessment?.pairings||[])].join(' '));
function reference(catalog,query){
 const generic=new Set('sangiovese chardonnay riesling pinot noir cabernet merlot weissburgunder grauburgunder spatburgunder sauvignon blanc prosecco champagner'.split(' '));const tokens=words(query).filter(t=>!generic.has(t));if(!tokens.length)return null;
 const ranked=catalog.map(w=>{const s=normalize([w.name,w.producer,w.id].join(' '));const name=words(w.name);const matches=tokens.filter(t=>s.includes(t));const hitName=name.filter(t=>tokens.includes(t));return {w,score:matches.length+(hitName.length?2:0),hits:matches.length,name:hitName.length};}).filter(x=>x.name&&x.hits);
 ranked.sort((a,b)=>b.score-a.score||Number(b.w.year||0)-Number(a.w.year||0)||String(a.w.id).localeCompare(String(b.w.id)));
 const best=ranked[0];return best&&(best.hits>=2||best.name===1&&ranked.every(x=>normalize(x.w.name)===normalize(best.w.name)))?best.w:null;
}
const axes=[
 {label:'Frische',pattern:/frisch|frische|knackig|lebendig|zitrus/,key:'frische',target:9},
 {label:'Leichter Körper',pattern:/leicht|filigran|schlank/,key:'körper',target:3},
 {label:'Kräftiger Körper',pattern:/kraftig|vollmundig|opulent|gehaltvoll|schwer/,key:'körper',target:9},
 {label:'Weiche Tannine',pattern:/weich|seidig|samtig|wenig tannin/,key:'tannin',target:3},
 {label:'Frucht',pattern:/fruchtig|fruchtbetont/,key:'frucht',target:9},
 {label:'Wenig Holz',pattern:/ohne holz|kein(?:e[nrsm]?)? holz|wenig holz|kein(?:e[nrsm]?)? barrique/,key:'holz',target:1},
 {label:'Wenig Säure',pattern:/wenig saure|mild|saurearm|nicht sauer/,key:'säure',target:3},
 {label:'Lebendige Säure',pattern:/viel saure|saurebetont/,key:'säure',target:9}
];
export function recommend(catalog,{kind='',budget,wish=''}){
 const ceiling=euro(budget);if(ceiling===null)throw Error('Bitte ein Budget größer als 0 eingeben, zum Beispiel 60 oder 60,50.');
 const query=normalize(wish),tokens=words(wish),ref=reference(catalog,wish);
 const requested=axes.filter(x=>x.pattern.test(query));const dry=/\btrocken\w*\b/.test(query)&&!/(nicht|kein\w*) trocken/.test(query);
 const refWords=ref?grapes(ref):[];
 let pool=catalog.filter(w=>w.active===true&&w._archived!==true&&euro(w.price)!==null&&euro(w.price)<=ceiling+Math.min(2000,Math.floor(ceiling*.15))&&(!kind||category(w)===kind));
 if(dry)pool=pool.filter(w=>!/halbtrocken|lieblich|suss/.test(normalize([w.taste,w.note].join(' '))));
 const grapeNames=['Riesling','Chardonnay','Sauvignon Blanc','Cabernet Sauvignon','Sangiovese','Merlot','Spätburgunder','Pinot Noir','Grauburgunder','Weißburgunder','Grüner Veltliner','Syrah','Shiraz','Tempranillo','Nebbiolo'];
 const negated=g=>new RegExp('(?:kein\\w*|ohne|nicht)\\s+'+normalize(g)).test(query);
 const excludedGrapes=grapeNames.filter(g=>negated(g));
 if(excludedGrapes.length)pool=pool.filter(w=>!excludedGrapes.some(g=>normalize(w.grapes).includes(normalize(g))));
 const namedGrapes=grapeNames.filter(g=>query.includes(normalize(g))&&!negated(g));
 const grapePool=namedGrapes.length?pool.filter(w=>euro(w.price)<=ceiling&&namedGrapes.some(g=>normalize(w.grapes).includes(normalize(g)))):[];
 const grapeMissing=namedGrapes.length>0&&grapePool.length===0;
 if(grapePool.length)pool=grapePool;
 const scored=pool.map(w=>{
  const hay=text(w),reasons=[],matches=[];let score=0,evidence=0;
  if(namedGrapes.some(g=>normalize(w.grapes).includes(normalize(g)))){score+=8;evidence++;reasons.push('Passende Rebsorte zu Ihrem Wunsch.');}
  if(ref){
   if(w.id===ref.id){score+=12;reasons.push('Ihr genannter Wein ist auf unserer Karte.');evidence++;}
   const overlap=grapes(w).filter(g=>refWords.includes(g));if(overlap.length){score+=7;reasons.push('Rebsorten wie bei Ihrem Lieblingswein.');evidence++;}
   if(w.region&&normalize(w.region)===normalize(ref.region)){score+=3;reasons.push('Gleiche Weinregion wie Ihr Lieblingswein.');evidence++;}
   if(category(w)===category(ref))score+=2;
   let distance=0,n=0;for(const k of ['körper','säure','tannin','frucht','holz','frische']){const a=w.assessment?.[k],b=ref.assessment?.[k];if(typeof a==='number'&&typeof b==='number'){distance+=Math.abs(a-b);n++;}}
   if(n>=3){const similarity=1-distance/(n*10);score+=similarity*6;if(similarity>=.8){reasons.push('Ähnliches Stilprofil auf unserer Weinkarte.');evidence++;}}
  }
  for(const pref of requested){const value=w.assessment?.[pref.key];if(typeof value==='number'&&value>=0&&value<=10){const fit=1-Math.abs(value-pref.target)/10;score+=fit*4;if(Math.abs(value-pref.target)<=2){matches.push(pref.label);evidence++;}}}
  for(const token of tokens){if(hay.includes(token)){score+=1.5;evidence++;}}
  if(dry&&/\btrocken\w*\b/.test(hay)){score+=3;evidence++;matches.push('Trocken');}
  if(/kirsch/.test(query)&&/kirsch/.test(hay)){score+=5;evidence++;reasons.unshift('Die Weinbeschreibung nennt Kirscharomen – passend zu Ihrem Wunsch.'+(dry&&/\btrocken\w*\b/.test(hay)?' Auch der trockene Stil entspricht Ihrer Vorliebe.':''));}
  if(matches.length)reasons.push(matches.slice(0,2).join(' · ')+': passend zu Ihrem Wunsch.');
  if(!reasons.length&&tokens.some(t=>hay.includes(t)))reasons.push('Ihr Wunsch findet sich in der Weinbeschreibung wieder.');
  if(!reasons.length)reasons.push(kind?'Passende Weinart innerhalb Ihres Budgets.':'Innerhalb Ihres Budgets auf unserer Restaurant-Weinkarte.');
  return {wine:w,price:euro(w.price),score,evidence,reasons:reasons.slice(0,2)};
 });
 scored.sort((a,b)=>b.score-a.score||a.price-b.price||String(a.wine.id).localeCompare(String(b.wine.id)));
 const personalized=!!wish.trim(),within=scored.filter(x=>x.price<=ceiling),matched=within.filter(x=>x.evidence>0),rows=(personalized&&matched.length?matched:within).slice(0,3);
 let upgrade=null;
 if(rows.length===3){
  const minimumFit=Math.min(...rows.map(x=>x.score));
  const criticScore=v=>typeof v==='number'&&v>=50&&v<=100?v:typeof v==='string'&&/^\s*\d{2,3}(?:[.,]\d)?\s*(?:\/100|Punkte?|points?)?\s*$/i.test(v)?Number(v.match(/\d+(?:[.,]\d)?/)[0].replace(',','.')):null;
  const complexity=w=>{const n=w.assessment?.['komplexität'];return typeof n==='number'&&n>=0&&n<=10?n:null;};
  const maxComplexity=Math.max(...rows.map(x=>complexity(x.wine)??-1));
  const criticNames={parker:'Wine Advocate',spectator:'Wine Spectator',falstaff:'Falstaff',decanter:'Decanter'};
  const candidates=scored.filter(x=>x.price>ceiling&&x.score>=minimumFit&&(!personalized||x.evidence>0)).map(item=>{
   const advantages=[];let gain=0;
   for(const [field,label] of Object.entries(criticNames)){
    const value=criticScore(item.wine[field]),base=rows.map(x=>criticScore(x.wine[field]));
    if(value!==null&&base.every(x=>x!==null)&&value>Math.max(...base)&&value<=100){advantages.push(label+': '+value+' Punkte – höher bewertet als die drei Budgetvorschläge.');gain=Math.max(gain,value-Math.max(...base));}
   }
   const c=complexity(item.wine);if(c!==null&&rows.every(x=>complexity(x.wine)!==null)&&c>maxComplexity){advantages.push('Mehr Komplexität im WINEFUNDAY-Stilprofil als die drei Budgetvorschläge.');gain=Math.max(gain,c-maxComplexity);}
   return {...item,advantages,gain,extra:item.price-ceiling};
  }).filter(x=>x.advantages.length);
  candidates.sort((a,b)=>b.score-a.score||b.gain-a.gain||a.extra-b.extra||String(a.wine.id).localeCompare(String(b.wine.id)));
  upgrade=candidates[0]||null;
 }
 return {rows,upgrade,reference:ref,ceiling,relaxed:grapeMissing||personalized&&!matched.length,total:within.length};
}
