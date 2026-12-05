const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const search = require('../wine-search.js');
const ux = require('../catalog-ux.js');
const catalogPath = process.env.WINE_SEARCH_CATALOG || path.join(__dirname, '../wines.json');
const catalog = JSON.parse(fs.readFileSync(catalogPath, 'utf8')).filter(w => w.active === true && String(w.price || '').trim());
const wine = extra => ({id:'WI508-1-24', name:'Gaia & Rey', producer:'Gaja', year:'2024', country:'Italien', grapes:'Chardonnay', region:'Piemont', ...extra});

test('one flagged country option includes both source spellings without modifying records', () => {
  for (const [label, raw] of [['🇮🇹 Italien','Italien'],['🇦🇹 Österreich','Österreich'],['🇪🇸 Spanien','Spanien']]) {
    assert.equal(search.countryLabel(raw),label);
    assert.equal(search.countryLabel(label),label);
    assert.equal(search.countryLabel(' '+raw+' '),label);
  }
  assert.equal(search.countryLabel('Oesterreich'),'🇦🇹 Österreich');
  assert.equal(search.countryLabel('🇦🇹 O\u0308sterreich'),'🇦🇹 Österreich');
  assert.equal(search.countryLabel('🇵🇹 Portugal'),'🇵🇹 Portugal');
  assert.equal(search.countryLabel(''), '');
  const snapshot = JSON.stringify(catalog);
  const labels = [...new Set(catalog.map(w => search.countryLabel(w.country)))];
  assert.equal(labels.length,6);
  assert.ok(labels.every(label => /^\p{Regional_Indicator}{2}\s/u.test(label)));
  assert.equal(JSON.stringify(catalog),snapshot);
});

test('Gaia and Gaja find the full producer selection and exact Gaia matches rank first', () => {
  const expected=catalog.filter(w=>/\bgaja\b/i.test(w.producer)).map(w=>w.id).sort();
  assert.ok(expected.length>=16);
  for (const query of ['Gaia','Gaja','GAIA']) {
    assert.deepEqual(catalog.filter(w=>search.matches(w,query)).map(w=>w.id).sort(),expected);
  }
  const sorted=catalog.filter(w=>search.matches(w,'Gaia')).sort((a,b)=>search.score(a,'Gaia')-search.score(b,'Gaia'));
  assert.ok(/^Gaia/i.test(sorted[0].name));
  assert.ok(search.score(wine(),'Gaia') < search.score(wine({name:'Barbaresco'}),'Gaia'));
  assert.deepEqual(catalog.filter(w=>search.matches(w,'Gaia Rey')).map(w=>w.id).sort(),
    catalog.filter(w=>/\bGaia\b/i.test(w.name)&&/\bRey\b/i.test(w.name)).map(w=>w.id).sort());
});

test('search combines fields, ignores accents and punctuation, and accepts umlaut spelling', () => {
  const white=wine({name:'Grüner Veltliner',producer:'Müller',grapes:'Grüner Veltliner',country:'🇦🇹 Österreich',region:'Wachau'});
  for(const query of ['gruner muller','Gruener Mueller','Wachau Veltliner','Oesterreich','Österreich']) assert.ok(search.matches(white,query),query);
  const tuscan=wine({producer:'Gaja – Ca’Marcanda',name:'Promis Toscana IGT'});
  for(const query of ["Ca' Marcanda", 'Ca Marcanda', 'CaMarcanda', 'Toscana Gaja']) assert.ok(search.matches(tuscan,query),query);
  assert.ok(search.matches(wine({officialName:'Langhe Chardonnay DOC'}),'Langhe DOC'));
  assert.ok(search.matches(wine({name:'Sorì San Lorenzo'}),'Sori Lorenzo'));
  assert.ok(!search.matches(tuscan,'Gaja Riesling'));
});

test('spelling tolerance accepts short-name typos and two edits in long words; IDs and numbers stay exact', () => {
  const w=wine({producer:'Laurent-Perrier',name:'Blanc de Blancs',grapes:'Chardonnay Sauvignon'});
  for(const query of ['Perrir','Chardonay','Sauvginon']) assert.ok(search.matches(w,query),query);
  assert.ok(search.matches(w,'Charnonay'));
  assert.ok(!search.matches(w,'Zxqcharny'));
  assert.ok(search.matches(w,'WI508-1-24'));
  assert.ok(!search.matches(w,'WI508-2-24'));
  assert.ok(search.matches(w,'2024'));
  assert.ok(!search.matches(w,'2023'));
  assert.ok(!search.matches(w,'2025'));
  for(const query of ['constructor','toString','__proto__']) assert.doesNotThrow(()=>search.matches(w,query));
});

function listHarness(saved) {
  const elements=new Map(),storage=new Map();
  if(saved)storage.set('wineListState',JSON.stringify(saved));
  const classList=()=>{const set=new Set();return {contains:x=>set.has(x),add:x=>set.add(x),remove:x=>set.delete(x),toggle(x,on){if(on===undefined)on=!set.has(x);if(on)set.add(x);else set.delete(x);return on;}};};
  const element=()=>({value:'',innerHTML:'',textContent:'',hidden:false,style:{},dataset:{},children:[],classList:classList(),listeners:{},setAttribute(){},addEventListener(type,listener){this.listeners[type]=listener;},focus(){},replaceChildren(...v){this.children=v;},append(...v){this.children.push(...v);},querySelectorAll(){return[];},getBoundingClientRect(){return{top:0};}});
  const get=id=>{if(!elements.has(id))elements.set(id,element());return elements.get(id);};
  const document={getElementById:get,querySelectorAll(){return[];},addEventListener(){},createElement:element};
  const context={document,console,URL,URLSearchParams,Map,Set,WeakMap,Intl,performance:{getEntriesByType(){return[{type:'navigate'}];}},location:{search:saved?'?restore=1':'',href:'https://www.winefunday.de/index.html'},history:{replaceState(){}},sessionStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},addEventListener(){},requestAnimationFrame:fn=>fn(),scrollTo(){},scrollBy(){},scrollY:0,fetch:()=>new Promise(()=>{}),WinefundayWineSearch:search,WinefundayCatalogUX:{...ux,installToTop(){}},__rows:catalog};
  context.window=context;
  vm.createContext(context);
  const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const script=[...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m=>m[1]).find(s=>s.includes('let wines=[],catalog=[];'));
  assert.ok(script);
  vm.runInContext(script,context,{timeout:1000});
  vm.runInContext('catalog=__rows;init()',context,{timeout:3000});
  return {context,get,storage};
}
function assertRendered(h, rows) {
  const groups=ux.groupWines(rows),count=groups.length+' '+(groups.length===1?'Wein':'Weine')+(rows.length!==groups.length?' · '+rows.length+' Flaschengrößen':'');
  assert.equal(h.get('count').textContent,count);
  for(const w of rows)assert.ok(h.get('grid').innerHTML.includes(w.id)||h.get('grid').innerHTML.includes(encodeURIComponent(w.id)),w.id);
}

test('actual list options and country-change handlers retain every live article', () => {
  const h=listHarness();
  const options=vm.runInContext('options("country")',h.context);
  const labels=[...options.matchAll(/<option value="([^"]+)">/g)].map(m=>m[1]);
  assert.equal(labels.length,6);
  for(const label of ['🇮🇹 Italien','🇦🇹 Österreich','🇪🇸 Spanien']){
    assert.equal(labels.filter(x=>x===label).length,1);
    h.get('country').value=label;
    h.get('country').onchange();
    assertRendered(h,catalog.filter(w=>search.countryLabel(w.country)===label));
  }
  h.get('reset').onclick();
  assertRendered(h,catalog);
});

test('actual input handler finds Gaja, exact IDs and preserves selected filters', () => {
  const h=listHarness();
  h.get('q').value='Gaia';
  h.get('q').oninput();
  assertRendered(h,catalog.filter(w=>search.matches(w,'Gaia')));
  assert.ok(/Gaia/.test(h.get('searchSuggestions').innerHTML));
  h.get('q').value='WI508-1-24';
  h.get('q').oninput();
  assertRendered(h,catalog.filter(w=>w.id==='WI508-1-24'));
  h.get('country').value='🇫🇷 Frankreich';
  h.get('country').onchange();
  assertRendered(h,[]);
  assert.equal(h.get('q').value,'WI508-1-24');
});

test('return navigation restores older unflagged country selections to the single flagged option', () => {
  const h=listHarness({q:'Gaja',filters:{country:'Italien'},group:'',chosen:'',advancedOpen:true});
  assert.equal(h.get('country').value,'🇮🇹 Italien');
  assert.equal(h.get('q').value,'Gaja');
  assertRendered(h,catalog.filter(w=>search.matches(w,'Gaja')&&search.countryLabel(w.country)==='🇮🇹 Italien'));
  const saved=JSON.parse(h.storage.get('wineListState'));
  assert.equal(saved.filters.country,'🇮🇹 Italien');
});

test('both wine views load the shared matcher before their search implementation', () => {
  const index=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
  const classic=fs.readFileSync(path.join(__dirname,'../klassische-weinkarte.html'),'utf8');
  const classicJs=fs.readFileSync(path.join(__dirname,'../klassische-weinkarte.js'),'utf8');
  assert.ok(index.indexOf('src="wine-search.js?') < index.indexOf('let wines=[],catalog=[];'));
  assert.ok(classic.indexOf('src="wine-search.js?') < classic.indexOf('src="klassische-weinkarte.js?'));
  assert.ok(classicJs.includes('WinefundayWineSearch.matches(w,query)'));
  console.log(JSON.stringify({articles:catalog.length,countries:[...new Set(catalog.map(w=>search.countryLabel(w.country)))].length,gajaArticles:catalog.filter(w=>search.matches(w,'Gaia')).length}));
});


test('search tolerance never changes official producer or wine names', () => {
  const snapshot=JSON.stringify(catalog);
  for(const w of catalog)for(const query of ['Gaia','Gaja','Opus Eximium'])search.matches(w,query);
  assert.equal(JSON.stringify(catalog),snapshot);
  const original=wine({name:'Gaia & Rey Langhe DOP',producer:'Gaja'});
  assert.ok(search.matches(original,'Gaia'));
  assert.ok(search.matches(original,'Gaja'));
  assert.equal(original.name,'Gaia & Rey Langhe DOP');
  assert.equal(original.producer,'Gaja');
  assert.ok(search.matches(wine({name:'Kurzname',official_name:'Offizieller Name des Weins'}),'offizieller'));
});


test('typo tolerance applies to unrelated wine and producer names, not a special alias list', () => {
  const cases = [
    ['Krug', 'Kurg'], ['Sassicaia', 'Sassicaa'], ['Ornellaia', 'Ornelaia'],
    ['Tignanello', 'Tignanelo'], ['Château Margaux', 'Chateu Margax'],
    ['Laurent-Perrier', 'LaurentPerier'], ['Emrich-Schönleber', 'EmrichSchonlebr'],
    ['Riesling', 'Reisling'], ['Gaja', 'Gaia'], ['Opus Eximium', 'Opus Eximum']
  ];
  for (const [correct, query] of cases) for (const field of ['name','producer']) {
    const row=wine({name:'Other',producer:'Other',[field]:correct});
    assert.ok(search.matches(row,query),field+': '+query);
    assert.ok(search.matchInfo(row,query).approximate,field+': '+query);
    assert.equal(row[field],correct);
  }
  assert.ok(!search.matches(wine({name:'Krug',producer:'Other'}),'Kg'));
  const exact=wine({name:'Krug',producer:'Other'});
  const similar=wine({name:'Kurg',producer:'Other'});
  assert.equal(search.suggestions([similar,exact],'Krug')[0].wine,exact);
  assert.ok(!search.matchInfo(exact,'Krug').approximate);
});

test('each catalogue wine and producer remains findable after common typing errors', () => {
  const snapshot=JSON.stringify(catalog);
  let checked=0;
  for (const row of catalog) for (const field of ['name','producer']) {
    const tokens=String(row[field]).toLowerCase().normalize('NFKD').replace(/\p{M}/gu,'').replace(/ß/gu,'ss').match(/\p{L}{4,35}/gu)||[];
    const token=tokens.sort((a,b)=>b.length-a.length)[0];
    assert.ok(token,row.id+' '+field+' needs a searchable word');
    const middle=Math.floor(token.length/2),replacement=token[middle]==='z'?'x':'z';
    const queries=[
      token.slice(0,middle)+replacement+token.slice(middle+1),
      token.slice(0,middle)+token.slice(middle+1),
      token.slice(0,middle)+replacement+token.slice(middle)
    ];
    const swap=[...token].findIndex((c,i)=>i<token.length-1&&c!==token[i+1]);
    if(swap>=0)queries.push(token.slice(0,swap)+token[swap+1]+token[swap]+token.slice(swap+2));
    for (const query of queries)assert.ok(search.matches(row,query),row.id+' '+field+': '+query+' → '+token);
    checked++;
  }
  assert.equal(checked,catalog.length*2);
  assert.equal(JSON.stringify(catalog),snapshot);
  console.log(JSON.stringify({articlesWithWineAndProducerTypoCoverage:catalog.length,checkedFields:checked}));
});

test('suggestions use stored names, deduplicate identical formats, and rank exact matches first', () => {
  const rows=[
    wine({id:'A1',name:'Sassicaia',producer:'Tenuta San Guido',year:'2022',size:'0,75 l'}),
    wine({id:'A2',name:'Sassicaia',producer:'Tenuta San Guido',year:'2022',size:'1,5 l'}),
    wine({id:'A3',name:'Sassicaa',producer:'Other',year:'2022'})
  ];
  const found=search.suggestions(rows,'Sassicaa');
  assert.equal(found.length,2);
  assert.equal(found[0].wine,rows[2]);
  assert.equal(found[0].approximate,false);
  assert.equal(found[1].wine.name,'Sassicaia');
  assert.equal(found[1].approximate,true);
  assert.ok(found.every(item=>rows.includes(item.wine)));
  assert.equal(search.suggestions(rows,'zzzzzzzz').length,0);
  assert.equal(search.suggestions(rows,'Sassicaa',1).length,1);
});

test('actual list shows corrected-name suggestions within active filters and clears stale options', () => {
  const h=listHarness();
  h.get('q').value='Sassicaa';
  h.get('q').oninput();
  assertRendered(h,catalog.filter(w=>search.matches(w,'Sassicaa')));
  assert.ok(h.get('searchSuggestions').innerHTML.includes('Sassicaia'));
  assert.ok(h.get('searchSuggestions').innerHTML.includes('Ähnlicher Treffer'));
  assert.ok(h.get('searchMatchStatus').textContent.includes('Meinten Sie'));
  h.get('country').value='🇫🇷 Frankreich';
  h.get('country').onchange();
  assert.equal(h.get('searchSuggestions').innerHTML,'');
  h.get('q').oninput();
  const expected=catalog.filter(w=>search.countryLabel(w.country)==='🇫🇷 Frankreich');
  const suggestions=search.suggestions(expected,'Sassicaa');
  for(const item of suggestions)assert.equal(search.countryLabel(item.wine.country),'🇫🇷 Frankreich');
  assert.equal((h.get('searchSuggestions').innerHTML.match(/class="search-suggestion"/g)||[]).length,suggestions.length);
  assertRendered(h,expected.filter(w=>search.matches(w,'Sassicaa')));
  h.get('reset').onclick();
  assertRendered(h,catalog);
  assert.equal(h.get('searchMatchStatus').hidden,true);
});

test('actual suggestion selection uses the stored spelling and retains the chosen wine', () => {
  const h=listHarness();
  const row=catalog.find(w=>/Sassicaia/i.test(w.name));
  assert.ok(row);
  h.get('q').value='Sassicaa';
  h.get('q').oninput();
  const correct=[row.name,row.producer,row.year].filter(Boolean).join(' ');
  h.get('searchSuggestions').onclick({target:{closest:()=>({dataset:{query:correct}})}});
  assert.equal(h.get('q').value,correct);
  assertRendered(h,catalog.filter(w=>search.matches(w,correct)));
  assert.ok(h.get('grid').innerHTML.includes(row.id)||h.get('grid').innerHTML.includes(encodeURIComponent(row.id)));
  assert.equal(h.get('searchSuggestions').innerHTML,'');
});


function regionChoices(h) {
  const decode=s=>s.replace(/&amp;|&quot;|&#39;|&lt;|&gt;/g,x=>({'&amp;':'&','&quot;':'"','&#39;':"'",'&lt;':'<','&gt;':'>'}[x]));
  return [...h.get('region').innerHTML.matchAll(/<option value="([^"]*)">/g)].map(m=>decode(m[1]));
}
const normalizedRegion=w=>w.region==='Côtes de Provence'?'Provence':w.region;
const expectedRegions=country=>['',...new Set(catalog.filter(w=>!country||search.countryLabel(w.country)===country).map(normalizedRegion).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'de'));

test('region choices follow every selected country, including mixed flagged source labels', () => {
  const snapshot=JSON.stringify(catalog),h=listHarness();
  assert.deepEqual(regionChoices(h),expectedRegions(''));
  for(const country of new Set(catalog.map(w=>search.countryLabel(w.country)))) {
    h.get('country').value=country;
    h.get('country').onchange();
    assert.deepEqual(regionChoices(h),expectedRegions(country),country);
    assertRendered(h,catalog.filter(w=>search.countryLabel(w.country)===country));
  }
  assert.equal(JSON.stringify(catalog),snapshot);
});

test('changing country clears an incompatible region while retaining the search and other filters', () => {
  const h=listHarness();
  h.get('country').value='🇮🇹 Italien';
  h.get('country').onchange();
  h.get('region').value='Piemont';
  h.get('region').onchange();
  h.get('q').value='Gaja';
  h.get('q').oninput();
  h.get('producer').value='Gaja';
  h.get('producer').onchange();
  h.get('country').value='🇫🇷 Frankreich';
  h.get('country').onchange();
  assert.equal(h.get('region').value,'');
  assert.equal(h.get('q').value,'Gaja');
  assert.equal(h.get('producer').value,'Gaja');
  assert.deepEqual(regionChoices(h),expectedRegions('🇫🇷 Frankreich'));
  const saved=JSON.parse(h.storage.get('wineListState'));
  assert.equal(saved.filters.region,'');
  assert.equal(saved.filters.country,'🇫🇷 Frankreich');
});

test('removing the country filter expands regions and preserves the valid selected region', () => {
  const h=listHarness();
  h.get('country').value='🇮🇹 Italien';
  h.get('country').onchange();
  h.get('region').value='Piemont';
  h.get('region').onchange();
  const chip=h.get('active-filters').children.find(b=>b.textContent==='Land: 🇮🇹 Italien ×');
  assert.ok(chip);
  chip.onclick();
  assert.equal(h.get('country').value,'');
  assert.equal(h.get('region').value,'Piemont');
  assert.deepEqual(regionChoices(h),expectedRegions(''));
  assertRendered(h,catalog.filter(w=>normalizedRegion(w)==='Piemont'));
  h.get('reset').onclick();
  assert.equal(h.get('region').value,'');
  assert.deepEqual(regionChoices(h),expectedRegions(''));
  assertRendered(h,catalog);
});

test('return navigation restores compatible country-region filters and repairs incompatible saved pairs', () => {
  const good=listHarness({q:'Gaja',filters:{country:'Italien',region:'Piemont'},group:'',chosen:'',advancedOpen:true});
  assert.equal(good.get('country').value,'🇮🇹 Italien');
  assert.equal(good.get('region').value,'Piemont');
  assert.deepEqual(regionChoices(good),expectedRegions('🇮🇹 Italien'));
  assertRendered(good,catalog.filter(w=>search.countryLabel(w.country)==='🇮🇹 Italien'&&normalizedRegion(w)==='Piemont'&&search.matches(w,'Gaja')));
  const bad=listHarness({q:'',filters:{country:'Frankreich',region:'Piemont'},group:'',chosen:'',advancedOpen:true});
  assert.equal(bad.get('region').value,'');
  assert.deepEqual(regionChoices(bad),expectedRegions('🇫🇷 Frankreich'));
  assertRendered(bad,catalog.filter(w=>search.countryLabel(w.country)==='🇫🇷 Frankreich'));
});


test('changing bottle size updates the chosen article once without refocusing the size picker', () => {
  const h=listHarness(),bundle=ux.groupWines(catalog).find(b=>b.variants.some(w=>w.id==='CH801-1-NV'));
  assert.ok(bundle&&bundle.variants.length>1);
  const originalCreate=h.context.document.createElement;
  let selectFocus=0,linkFocus=0,replacements=0,generatedHtml='';
  const next={querySelector(selector){
    if(selector==='select')return {focus(){selectFocus++;}};
    if(selector==='.card-open')return {focus(){linkFocus++;}};
    return null;
  }};
  h.context.document.createElement=tag=>{
    if(tag!=='template')return originalCreate(tag);
    return {get innerHTML(){return generatedHtml;},set innerHTML(value){generatedHtml=value;},content:{firstElementChild:next}};
  };
  const node={dataset:{wineGroup:bundle.key},replaceWith(value){assert.equal(value,next);replacements++;}};
  const handler=h.get('grid').listeners.change;
  assert.equal(typeof handler,'function');
  for(const row of bundle.variants) {
    const select={value:row.id,closest:selector=>selector==='[data-wine-group]'?node:null};
    handler({target:{closest:selector=>selector==='[data-size-choice]'?select:null}});
    assert.ok(generatedHtml.includes('index.html?id='+encodeURIComponent(row.id)),row.id+' detail link');
    assert.ok(generatedHtml.includes('<option value="'+row.id+'" selected>'),row.id+' selected format');
    assert.ok(generatedHtml.includes(row.price),row.id+' price');
    assert.ok(generatedHtml.includes('data-last-bottle="'+row.id+'"'),row.id+' stock badge uses selected article');
    const saved=JSON.parse(h.storage.get('wineListState'));
    assert.equal(saved.selectedSizes[bundle.key],row.id);
  }
  assert.equal(replacements,bundle.variants.length);
  assert.equal(selectFocus,0,'The native size picker must not be opened again by focus');
  assert.equal(linkFocus,bundle.variants.length,'Keyboard focus stays at the updated wine card');
});
