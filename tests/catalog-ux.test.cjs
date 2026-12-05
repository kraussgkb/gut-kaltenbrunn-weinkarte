const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ux = require('../catalog-ux.js');
const wine = (id, size, extra = {}) => ({id, size, name: 'La Cuvée', producer: 'Laurent-Perrier', year: 'NV', category: 'Champagner', country: 'Frankreich', region: 'Champagne', grapes: 'Chardonnay', price: id, image: id + '.webp', ...extra});
test('bottle formats select the original article and prefer 0.75 l', () => {
 const rows = [wine('half','Fl. 0,375l'), wine('magnum','Fl. 1,50l'), wine('standard','Fl. 0,75 l')];
 const snapshot = JSON.stringify(rows), group = ux.groupWines(rows)[0];
 assert.equal(ux.groupWines(rows).length,1);
 assert.equal(ux.selectedWine(group).id,'standard');
 assert.strictEqual(ux.selectedWine(group,'magnum'),rows[1]);
 assert.equal(JSON.stringify(rows),snapshot);
});
test('vintages, producers and blends stay separate', () => {
 const rows = [wine('a','0.75l',{year:'2021'}), wine('b','1.5l',{year:'2022'}), wine('c','3l',{year:'2021',producer:'Other'}), wine('d','6l',{year:'2021',grapes:'Pinot Noir'})];
 assert.equal(ux.groupWines(rows).length,4);
});
test('ambiguous sizes, unknown volume and incomplete identity never hide records', () => {
 const rows = [wine('a','750ml'), wine('b','0,75l'), wine('c','1.5l'), wine('d','Magnum'), wine('e','3l',{producer:''}), wine('f','6l',{year:''})];
 assert.equal(ux.groupWines(rows).length,6);
 assert.deepEqual(ux.groupWines(rows).flatMap(x=>x.variants).map(x=>x.id),rows.map(x=>x.id));
});
test('a filtered article result cannot switch to a different bottle', () => {
 const row=wine('magnum','1.5l'), group=ux.groupWines([row])[0];
 assert.strictEqual(ux.selectedWine(group,'standard'),row);
});
test('taste previews preserve negation and only use existing wording', () => {
 const source='Trocken, keine Zitrusnoten, dafür reife rote Frucht und eine feine Würze. ' + 'Weiterer Text. '.repeat(8);
 const result=ux.tastePreview({taste:source});
 assert.ok(result.includes('keine Zitrusnoten'));
 assert.ok(source.startsWith(result.replace(/…$/,'')));
 assert.equal(ux.tastePreview({sensory:'Nase: Apfel.\nGaumen: Saftig und frisch.'}),'Saftig und frisch.');
 assert.equal(ux.tastePreview({}), '');
});
test('sensory labels are parsed without inventing fields', () => {
 assert.deepEqual(ux.sensoryParts('Auge: Gold.\nNase: Apfel.\nFreier Text.'),[{label:'Auge',value:'Gold.'},{label:'Nase',value:'Apfel.'},{label:'',value:'Freier Text.'}]);
});
test('estate story disclosure retains all words', () => {
 for (const story of ['Kurzer Text.', 'Dr. Beispiel gründete das Haus. Zweiter Satz mit Details. '+ 'Ein weiterer langer Satz. '.repeat(25), 'Ein einziger sehr langer Satz '+ 'mit weiteren Wörtern '.repeat(50)]) {
   const parts=ux.storyParts(story);
   assert.equal([parts.preview,parts.rest].filter(Boolean).join(' '),story.replace(/\s+/g,' ').trim());
   assert.ok(parts.preview.length<=420);
 }
});
test('all active priced records stay reachable after grouping the real catalogue', () => {
 const rows=JSON.parse(fs.readFileSync(require('node:path').join(__dirname,'../wines.json'),'utf8')).filter(w=>w.active===true&&String(w.price||'').trim());
 const groups=ux.groupWines(rows);
 assert.equal(groups.flatMap(g=>g.variants).length,rows.length);
 assert.deepEqual(groups.flatMap(g=>g.variants.map(w=>w.id)).sort(),rows.map(w=>w.id).sort());
 const first=groups.find(g=>g.variants.some(w=>w.id==='CH801-1-NV'));
 assert.equal(first.variants.length,5);
 assert.equal(ux.selectedWine(first).price,'€ 99,00');
 for(const g of groups)for(const w of g.variants)assert.strictEqual(ux.selectedWine(g,w.id),w);
 console.log(JSON.stringify({articles:rows.length,cards:groups.length,groups:groups.filter(g=>g.variants.length>1).length}));
});


function navigationHarness() {
 const keys=['document','window','addEventListener','requestAnimationFrame','scrollTo','matchMedia'];
 const saved=new Map(keys.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 const listeners=new Map(),frames=[],calls=[];
 const makeButton=()=>{const classes=new Set(),attributes=new Map();return {disabled:false,attributes,classList:{contains:c=>classes.has(c),toggle(c,on){if(on)classes.add(c);else classes.delete(c);}},setAttribute:(k,v)=>attributes.set(k,v)};};
 const top=makeButton(),search=makeButton();
 const input={value:'Riesling',scrollIntoView:o=>calls.push(['scrollInput',o]),focus:o=>calls.push(['focusInput',o])};
 const state={scrollY:0,dialog:false,input:true,reduced:false};
 const on=(name,fn)=>listeners.set(name,fn);
 globalThis.document={querySelector:s=>s==='dialog[open]'&&state.dialog?{}:null,getElementById:id=>id==='q'&&state.input?input:null,addEventListener:on,elementsFromPoint(){throw Error('Ordinary card content must not hide navigation');}};
 globalThis.window={get scrollY(){return state.scrollY;},visualViewport:{addEventListener:(name,fn)=>on('viewport:'+name,fn)}};
 globalThis.addEventListener=on;
 globalThis.requestAnimationFrame=fn=>frames.push(fn);
 globalThis.scrollTo=o=>calls.push(['scrollTop',o]);
 globalThis.matchMedia=()=>({matches:state.reduced});
 const flush=()=>{while(frames.length)frames.shift()();};
 const restore=()=>{for(const [k,d] of saved){if(d)Object.defineProperty(globalThis,k,d);else delete globalThis[k];}};
 ux.installToTop(top,search);flush();
 return {top,search,input,state,calls,flush,restore,fire:name=>{listeners.get(name)?.();flush();}};
}
test('quick navigation remains available over ordinary wine cards and hides at the top', () => {
 const h=navigationHarness();
 try {
  assert.equal(h.top.disabled,true);assert.equal(h.search.disabled,true);
  h.state.scrollY=900;h.fire('scroll');
  for(const button of [h.top,h.search]) {
   assert.equal(button.disabled,false);
   assert.equal(button.classList.contains('visible'),true);
   assert.equal(button.attributes.get('aria-hidden'),'false');
  }
  h.state.scrollY=0;h.fire('scroll');
  assert.equal(h.top.disabled,true);assert.equal(h.search.disabled,true);
  assert.equal(h.top.attributes.get('aria-hidden'),'true');
 } finally {h.restore();}
});
test('search shortcut scrolls and focuses the existing field without changing its query', () => {
 const h=navigationHarness();
 try {
  h.state.scrollY=900;h.fire('scroll');h.search.onclick();
  assert.deepEqual(h.calls,[['scrollInput',{block:'center',behavior:'instant'}],['focusInput',{preventScroll:true}]]);
  assert.equal(h.input.value,'Riesling');
  h.state.input=false;h.fire('pageshow');
  assert.equal(h.search.disabled,true);
  assert.equal(h.top.disabled,false);
  h.calls.length=0;h.search.onclick();
  assert.deepEqual(h.calls,[]);
 } finally {h.restore();}
});
test('quick navigation hides for an open dialog and returns after viewport refresh', () => {
 const h=navigationHarness();
 try {
  h.state.scrollY=900;h.fire('scroll');
  h.state.dialog=true;h.fire('resize');
  assert.equal(h.top.disabled,true);assert.equal(h.search.disabled,true);
  h.state.dialog=false;h.fire('viewport:resize');
  assert.equal(h.top.disabled,false);assert.equal(h.search.disabled,false);
 } finally {h.restore();}
});
test('top shortcut respects reduced motion', () => {
 const h=navigationHarness();
 try {
  h.top.onclick();h.state.reduced=true;h.top.onclick();
  assert.deepEqual(h.calls,[['scrollTop',{top:0,behavior:'smooth'}],['scrollTop',{top:0,behavior:'instant'}]]);
 } finally {h.restore();}
});
