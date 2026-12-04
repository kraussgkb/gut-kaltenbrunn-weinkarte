import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
import {recommend,category,euro} from '../sommelier-core.js';
import {topicAllowed} from '../sommelier-policy.js';
const source=fs.readFileSync(new URL('../sommelier.js',import.meta.url),'utf8').replace(/^import .*;\n/gm,'');
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this.attrs={};this.handlers={};this.style={setProperty(){}};this.hidden=true;this.value='';this._text='';}
 set textContent(t){this._text=String(t);this.children=[];}get textContent(){return this._text+this.children.map(x=>typeof x==='string'?x:x.textContent).join(' ');}
 append(...x){this.children.push(...x);}replaceChildren(...x){this._text='';this.children=x;}setAttribute(k,v){this.attrs[k]=v;}addEventListener(k,f){this.handlers[k]=f;}focus(){}scrollIntoView(){}remove(){}
}
const storage=new Map(),key='winefunday.sommelier.selection.v1';
const cat=[...Array.from({length:3},(_,i)=>({id:'W'+i,name:'Wein '+i,producer:'Erzeuger',category:'Rotwein',active:true,price:40+i})),{id:'U',name:'Zusatzwein',category:'Rotwein',active:true,price:55}];
const answer={mode:'ai',wine_related:true,message:'Zu Ihrem Gericht.',ceiling:5000,rows:cat.slice(0,3).map(w=>({wine:w,price:w.price*100,reasons:['Individueller Grund '+w.id]})),upgrade:{wine:cat[3],price:5500,extra:500,reasons:['Besonderer Stil.'],advantages:[]}};
async function page(catalog=cat){
 const ids=new Map(['sommelier-form','recommend-button','form-status','recommendations','results-summary','results-title','thinking','thinking-stage','wine-budget','selection-mail'].map(id=>[id,new Element()]));
 const results=new Element(),form=ids.get('sommelier-form'),events={},mailSelections=[];let posts=0,position=null;
 form.elements={kind:{value:''},budget:{value:''},wish:{value:''}};
 const context={mountWineMailForm:(target,selection)=>{mailSelections.push(selection.wineIds);},recommend,category,euro,topicAllowed,console,URL,Intl,AbortSignal,JSON,Map,Number,Math,Response,document:{getElementById:id=>ids.get(id),querySelector:()=>results,createElement:t=>new Element(t),createTextNode:t=>{const e=new Element();e.textContent=t;return e;}},location:{origin:'https://www.winefunday.de'},matchMedia:()=>({matches:false}),requestAnimationFrame:f=>setImmediate(f),scrollY:0,scrollTo:(x,y)=>{position=y;},addEventListener:(name,fn)=>{events[name]=fn;},sessionStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)},fetch:async(url,options={})=>{if(url==='wines.json')return Response.json(catalog);if(!options.method)return Response.json({mode:'ai'});posts++;return Response.json(answer);}};
 vm.createContext(context);vm.runInContext(source,context);await flush();
 return {ids,form,results,events,context,mailSelections,get posts(){return posts;},get position(){return position;}};
}
async function flush(){for(let i=0;i<5;i++)await new Promise(r=>setImmediate(r));}
const first=await page();Object.assign(first.form.elements.kind,{value:'Rotwein'});first.form.elements.budget.value='50';first.form.elements.wish.value='Ich mag trockene Rotweine mit Kirsche';
await first.form.handlers.submit({preventDefault(){}});assert.equal(first.posts,1);assert.equal(first.ids.get('recommendations').children.filter(x=>x.tag==='article').length,4);
assert.deepEqual([...first.mailSelections.at(-1)],['W0','W1','W2','U']);
first.context.scrollY=640;first.events.pagehide();
const back=await page();assert.equal(back.posts,0);assert.equal(back.form.elements.kind.value,'Rotwein');assert.equal(back.form.elements.budget.value,'50');assert.match(back.form.elements.wish.value,/Kirsche/);assert.equal(back.ids.get('recommendations').children.filter(x=>x.tag==='article').length,4);assert.match(back.ids.get('recommendations').textContent,/Individueller Grund W2/);assert.equal(back.position,640);
assert.deepEqual([...back.mailSelections.at(-1)],['W0','W1','W2','U']);
back.context.scrollY=910;back.ids.get('recommendations').handlers.click();const backAgain=await page();assert.equal(backAgain.posts,0);assert.equal(backAgain.position,910);assert.equal(backAgain.ids.get('recommendations').children.filter(x=>x.tag==='article').length,4);
const updated=await page(cat.map(w=>w.id==='W0'?{...w,price:45}:w));assert.equal(updated.posts,0);assert.match(updated.ids.get('recommendations').textContent,/45,00/);
const inactive=await page(cat.map(w=>w.id==='W1'?{...w,active:false}:w));assert.equal(inactive.ids.get('recommendations').children.filter(x=>x.tag==='article').length,3);assert.equal(inactive.posts,0);
storage.set(key,'not-json');const broken=await page();assert.equal(broken.ids.get('recommend-button').disabled,false);assert.equal(broken.ids.get('recommendations').children.length,0);
console.log('PASS: recommendation -> wine profile -> return/reload twice retains inputs, 3+1 cards, reasons and scroll, without new AI calls; fresh prices/status and malformed storage handled.');
