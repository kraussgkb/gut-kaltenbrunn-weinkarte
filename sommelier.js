import {mountWineMailForm} from './wine-mail-form.js?v=20261204-1';
import {recommend,category,euro} from './sommelier-core.js?v=20261203-ai-live';
import {topicAllowed} from './sommelier-policy.js?v=20261203-flavor-input';
const form=document.getElementById('sommelier-form'),button=document.getElementById('recommend-button'),status=document.getElementById('form-status'),container=document.getElementById('recommendations'),summary=document.getElementById('results-summary'),heading=document.getElementById('results-title'),results=document.querySelector('.results'),thinking=document.getElementById('thinking'),stage=document.getElementById('thinking-stage');
let catalog=null,aiAvailable=false,busy=false,lastView=null,restored=false;
const SESSION_KEY='winefunday.sommelier.selection.v1';
const money=cents=>new Intl.NumberFormat('de-DE',{style:'currency',currency:'EUR'}).format(cents/100);
function el(tag,cls,value){const node=document.createElement(tag);if(cls)node.className=cls;if(value!=null)node.textContent=value;return node;}
function saveSelection(){
 try{
  const fields={kind:form.elements.kind.value,budget:form.elements.budget.value,wish:form.elements.wish.value};
  sessionStorage.setItem(SESSION_KEY,JSON.stringify({version:1,fields,view:lastView,scrollY:Math.max(0,Number(globalThis.scrollY)||0)}));
 }catch{}
}
function restoreSelection(){
 if(restored)return;restored=true;
 try{
  const saved=JSON.parse(sessionStorage.getItem(SESSION_KEY)||'null');
  if(saved?.version!==1||!saved.fields)return;
  const kinds=['','Rotwein','Weißwein','Roséwein','Schaumwein','Alkoholfrei'];
  form.elements.kind.value=kinds.includes(saved.fields.kind)?saved.fields.kind:'';
  form.elements.budget.value=typeof saved.fields.budget==='string'?saved.fields.budget.slice(0,12):'';
  form.elements.wish.value=typeof saved.fields.wish==='string'?saved.fields.wish.slice(0,600):'';
  const view=saved.view,answer=view?.answer,choice=view?.choice;
  if(!answer||answer.wine_related===false||!choice||!Array.isArray(answer.rows)||answer.rows.length>3)return;
  const ceiling=euro(choice.budget);if(!ceiling)return;
  const limit=ceiling+Math.min(2000,Math.floor(ceiling*.15)),byId=new Map(catalog.map(w=>[w.id,w])),seen=new Set();
  function current(item,isUpgrade=false){
   const w=byId.get(item?.wine?.id),price=w&&euro(w.price);
   if(!w||w.active!==true||w._archived||!price||seen.has(w.id)||price>(isUpgrade?limit:ceiling)||(isUpgrade&&price<=ceiling)||(choice.kind&&category(w)!==choice.kind)||!Array.isArray(item.reasons)||!item.reasons.every(x=>typeof x==='string'))return null;
   seen.add(w.id);return {...item,wine:w,price,...(isUpgrade?{extra:price-ceiling}:{})};
  }
  const rows=answer.rows.map(item=>current(item)).filter(Boolean);
  const upgrade=answer.upgrade?current(answer.upgrade,true):null;
  if(answer.rows.length&&!rows.length)return;
  const refreshed={...answer,ceiling,rows,upgrade};
  render(refreshed,choice,{restoring:true});
  const y=Math.max(0,Number(saved.scrollY)||0);
  requestAnimationFrame(()=>requestAnimationFrame(()=>globalThis.scrollTo?.(0,y)));
 }catch{}
}
async function load(){
 button.disabled=true;status.textContent='Die aktuelle Weinkarte wird geladen …';
 try{
  const [r,cap]=await Promise.all([fetch('wines.json',{cache:'no-store',signal:AbortSignal.timeout(15000)}),fetch('/api/sommelier',{cache:'no-store',signal:AbortSignal.timeout(8000)}).then(r=>r.ok?r.json():null).catch(()=>null)]);
  if(!r.ok)throw Error();const data=await r.json();if(!Array.isArray(data))throw Error();catalog=data;aiAvailable=cap?.mode==='ai';button.disabled=false;status.textContent='';restoreSelection();
 }catch{catalog=null;status.replaceChildren(document.createTextNode('Die Weinkarte konnte gerade nicht geladen werden. '));const retry=el('button','','Erneut versuchen');retry.type='button';retry.onclick=load;status.append(retry);}
}
function picture(w){
 if(!w.image)return null;
 try{const u=new URL(w.image,location.origin);if(u.protocol!=='https:'||u.username||u.password)return null;
 const img=el('img','bottle');img.src=u.href;img.alt=w.name+(w.year?' '+w.year:'');img.loading='lazy';img.decoding='async';img.addEventListener('error',()=>img.remove(),{once:true});return img;
 }catch{return null;}
}
function card(item,upgrade=false,index=0){
 const w=item.wine,article=el('article',upgrade?'recommendation recommendation-upgrade':'recommendation'),body=el('div','rec-body'),top=el('div','rec-top'),left=el('div');
 article.style.setProperty('--card-order',index);
 if(upgrade)body.append(el('p','upgrade-label','Eine besondere Entdeckung'),el('p','upgrade-extra','+'+money(item.extra)+' über Ihrem Budget'));
 else body.append(el('p','selection-label','Ihre Auswahl · '+(index+1)));
 left.append(el('span','rec-category',category(w)||w.category),el('h3','',w.name),el('p','producer',w.producer));
 const price=el('div','wine-price',money(item.price));price.append(el('small','','pro Flasche'));top.append(left,price);
 body.append(top,el('p','wine-meta',[w.year,w.size,w.region||w.country].filter(Boolean).join(' · ')),el('p','reason-label','Darum passt dieser Wein'),el('p','reason',item.reasons.join(' ')));
 const link=el('a','profile','Diesen Wein entdecken →');link.href='index.html?id='+encodeURIComponent(w.id)+'&from=sommelier';
 if(upgrade&&item.advantages?.[0])body.append(el('p','upgrade-advantage',item.advantages[0]));
 body.append(link);const img=picture(w);if(img)article.append(img);article.append(body);return article;
}
function render(answer,choice,{restoring=false}={}){
 if(answer.wine_related===false)status.textContent=answer.message||'Bitte stellen Sie eine Frage zu Wein oder beschreiben Sie Ihren Geschmack.';
 container.replaceChildren();heading.textContent=answer.wine_related===false?'Gerne zu Wein und Genuss.':answer.rows.length?'Für Ihren Geschmack ausgewählt':'Ihre Weinfrage';
 summary.textContent=answer.message||('Bis '+money(answer.ceiling)+' pro Flasche'+(choice.kind?' · '+choice.kind:'')+'.');
 if(answer.relaxed)summary.append(document.createTextNode(' Ihre Beschreibung konnten wir noch nicht eindeutig zuordnen. Diese Auswahl berücksichtigt Weinart und Budget.'));
 answer.rows.forEach((item,index)=>container.append(card(item,false,index)));
 if(answer.upgrade)container.append(card(answer.upgrade,true,3));
 else if(!answer.rows.length&&answer.wine_related!==false&&!answer.message){const empty=el('div','empty');empty.append(el('p','','In dieser Weinart und diesem Budget finden wir auf der aktuellen Karte keinen passenden Wein.'),el('p','','Ändern Sie die Weinart oder Ihr Budget. Unser Serviceteam hilft Ihnen gerne persönlich.'));container.append(empty);}
 lastView={answer,choice};
 mountWineMailForm(document.getElementById('selection-mail'),{wineIds:[...answer.rows.map(item=>item.wine.id),...(answer.upgrade?[answer.upgrade.wine.id]:[])],source:'sommelier'});
 if(!restoring)saveSelection();
 results.setAttribute('tabindex','-1');if(!restoring)results.focus({preventScroll:true});
 if(!restoring&&matchMedia('(max-width:760px)').matches)results.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
}
form.addEventListener('submit',async event=>{
 event.preventDefault();if(!catalog||busy)return;
 const choice={kind:form.elements.kind.value,budget:form.elements.budget.value,wish:form.elements.wish.value};
 if(euro(choice.budget)===null){status.textContent='Bitte geben Sie ein gültiges Budget pro Flasche ein.';form.elements.budget.focus();return;}
 if(!topicAllowed(choice.wish)){render({wine_related:false,message:'Hier geht es ausschließlich um Wein und passende Speisen. Fragen Sie zum Beispiel nach einem frischen Weißwein oder einem Wein zu Ihrem Gericht.',rows:[],upgrade:null},choice);return;}
 mountWineMailForm(document.getElementById('selection-mail'),{wineIds:[],source:'sommelier'});
 busy=true;button.disabled=true;button.textContent='Auswahl wird zusammengestellt …';status.textContent='';container.replaceChildren();results.setAttribute('aria-busy','true');thinking.hidden=false;
 stage.textContent=aiAvailable?'Ihr Sommelier überlegt …':'Passende Weine werden gesucht …';
 let answer;
 try{
  if(aiAvailable){
   const r=await fetch('/api/sommelier',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(choice),signal:AbortSignal.timeout(65000)}).catch(()=>null);
   if(r?.status===429){const e=await r.json();throw Error(e.message||'Bitte warten Sie einen Moment vor der nächsten Anfrage.');}
   if(r?.status===400)throw Error('Bitte prüfen Sie Ihre Angaben.');
   if(r?.ok){answer=await r.json();if(answer.mode!=='ai'||!Array.isArray(answer.rows))throw Error('Die Beratung konnte gerade nicht abgeschlossen werden.');}
  }
  if(!answer){
   stage.textContent='Restaurant-Weinkarte wird abgeglichen …';
   await new Promise(resolve=>requestAnimationFrame(resolve));
   answer=recommend(catalog,choice);
   if(aiAvailable)status.textContent='Die persönliche Beratung ist gerade nicht erreichbar. Hier ist eine Auswahl aus unserer Weinkarte.';
   else status.textContent='Auswahl aus der Weinkarte · Die persönliche KI-Beratung ist noch nicht aktiviert.';
  }
  render(answer,choice);
 }catch(e){status.textContent=e.name==='TimeoutError'?'Die Beratung dauert gerade zu lange. Bitte versuchen Sie es erneut.':e.message||'Die Auswahl konnte gerade nicht erstellt werden.';}
 finally{busy=false;button.disabled=false;button.textContent='Meine Weine finden';thinking.hidden=true;results.setAttribute('aria-busy','false');}
});
form.addEventListener('input',saveSelection);
form.addEventListener('change',saveSelection);
container.addEventListener('click',saveSelection);
globalThis.addEventListener?.('pagehide',saveSelection);
load();
