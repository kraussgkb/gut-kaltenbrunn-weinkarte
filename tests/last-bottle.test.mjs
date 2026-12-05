import {fileURLToPath} from 'node:url';
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';import {stripTypeScriptTypes} from 'node:module';
const p=fileURLToPath(new URL('../',import.meta.url));
const code=stripTypeScriptTypes(fs.readFileSync(p+'supabase/functions/last-bottle/index.ts','utf8').replace(/^export /gm,''));
let handler,calls=0,fail=false;
const data=[
{id:'RI132-1-19',data:{active:'Ja',price:390,last_inventory_stock:2}},
{id:'UNKNOWN',data:{active:'Ja',price:50,last_inventory_stock:null}},
{id:'INACTIVE',data:{active:'Nein',price:50,last_inventory_stock:1}},
{id:'PRIVATE',data:{active:'Ja',price:50,last_inventory_stock:1}},
{id:'ARCHIVED',data:{active:'Ja',price:50,last_inventory_stock:1,_archived:true}},
{id:'NEW',data:{active:'Ja',price:50,last_inventory_stock:1,_created_via_app:true}}];
const ctx={Request,Response,URL,Map,Set,Date,JSON,Number,Error,Deno:{env:{get:n=>n==='SUPABASE_URL'?'https://test.invalid':'test-only'},serve:fn=>handler=fn},fetch:async(url)=>{calls++;if(fail)return new Response('fail',{status:500});return Response.json(url.includes('/api/guest')?data.filter(w=>w.id!=='PRIVATE').map(w=>({id:w.id,active:w.data.active==='Ja',price:w.data.price})) :url.includes('cellar_stock')?[{article:'RI132-1-19',baseline:2,ordered:1}]:data);}};
vm.createContext(ctx);vm.runInContext(code,ctx);
const request=(method='GET',origin='https://www.winefunday.de')=>new Request('https://test.invalid/last-bottle',{method,headers:{Origin:origin}});
let r=await handler(request()),body=await r.json();assert.equal(r.status,200);assert.deepEqual(body.articles,['RI132-1-19','NEW']);assert.deepEqual(Object.keys(body).sort(),['articles','checked_at']);assert.equal(r.headers.get('Access-Control-Allow-Origin'),'https://www.winefunday.de');let before=calls;assert.equal((await handler(request('POST'))).status,405);assert.equal(calls,before);assert.equal((await handler(request('GET','https://unrelated.invalid'))).status,403);assert.equal(calls,before);fail=true;r=await handler(request());assert.equal(r.status,503);assert.equal(JSON.stringify(await r.json()).includes('test-only'),false);
new vm.Script(fs.readFileSync(p+'klassische-weinkarte.js','utf8'));
const html=fs.readFileSync(p+'index.html','utf8');for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))if(m[1].trim())new vm.Script(m[1]);
const badge=html.slice(html.indexOf('function lastBottleBadge('),html.indexOf('/* WINEFUNDAY_LAST_BOTTLE_V1 */',html.indexOf('function lastBottleBadge(')));const bctx={esc:v=>String(v).replaceAll('"','&quot;')};vm.createContext(bctx);vm.runInContext(badge,bctx);assert.match(bctx.lastBottleBadge({id:'RI132-1-19'}),/data-last-bottle="RI132-1-19"/);assert.match(bctx.lastBottleBadge({id:'<"'}),/&quot;/);
let refresh;const elements=[{dataset:{lastBottle:'RI132-1-19'},style:{}},{dataset:{lastBottle:'OTHER'},style:{}}];let available=true;const cctx={window:{},Set,AbortSignal,queueMicrotask,MutationObserver:class{observe(){}},document:{hidden:false,documentElement:{},querySelectorAll:()=>elements,addEventListener(){}},addEventListener(){},setInterval:fn=>refresh=fn,fetch:async()=>({ok:available,json:async()=>({articles:['RI132-1-19']})})};vm.createContext(cctx);vm.runInContext([...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g)].map(m=>m[1]).find(s=>s.includes('window.WineLastBottles')),cctx);await new Promise(r=>setTimeout(r,0));assert.equal(elements[0].style.display,'inline-flex');assert.equal(elements[1].style.display,'none');available=false;await refresh();assert.equal(elements[0].style.display,'none');
console.log('PASS: public scope, active/archive/unknown filtering, no private counts, read-only methods, origin restrictions, error handling, guest syntax, badge display and removal.');

const stockCases=[
 [{active:'Ja',last_inventory_stock:1},undefined,true],
 [{active:'Ja',last_inventory_stock:null},undefined,false],
 [{active:'Ja',last_inventory_stock:''},undefined,false],
 [{active:'Ja',last_inventory_stock:-1},undefined,false],
 [{active:'Ja',last_inventory_stock:9},{baseline:2,ordered:1},true],
 [{active:'Ja',last_inventory_stock:1},{baseline:null,ordered:0},false],
 [{active:'Ja'},{baseline:1,ordered:0},true],
 [{active:'Ja'},{baseline:1,ordered:1},false],
 [{active:'Ja'},{baseline:2,ordered:0},false],
 [{active:'Ja'},{baseline:'2,0',ordered:'1'},true],
 [{active:'Ja'},{baseline:1,ordered:-1},false],
 [{active:'Ja'},{baseline:1,ordered:null},false],
 [{active:'Nein',last_inventory_stock:1},undefined,false],
 [{active:'Ja',_archived:true,last_inventory_stock:1},undefined,false]
];
for(const [wine,stock,expected]of stockCases)assert.equal(ctx.lastBottle(wine,stock),expected);
console.log('PASS: 14 stock boundary cases; authoritative public catalogue controls the allowed articles.');
