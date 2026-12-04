// WINEFUNDAY_WISHLIST_V1 — no account, device fingerprint or saved email address.
import {WishlistStore,WISHLIST_KEY,WISHLIST_LIMIT} from './wishlist-store.mjs?v=20261204-1';
import {mountWineMailForm} from './wine-mail-form.js?v=20261204-wishlist';
let storage;try{storage=localStorage;}catch{}
const store=new WishlistStore(storage),page=document.getElementById('wishlist-list');
let catalogue=null,loading=false,busy=false,renderPending=false,frame=0,toastTimer;
const element=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
function wineGlassIcon(){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true');
 svg.classList.add('wishlist-wineglass');
 const bowl=document.createElementNS(svg.namespaceURI,'path');bowl.classList.add('wishlist-glass-bowl');
 bowl.setAttribute('d','M12 5.2C9.8 1.8 4 2.5 4 6.8c0 3.3 4 6 8 8.7 4-2.7 8-5.4 8-8.7 0-4.3-5.8-5-8-1.6Z');
 const stem=document.createElementNS(svg.namespaceURI,'path');stem.classList.add('wishlist-glass-stem');
 stem.setAttribute('d','M12 15.5V22M8 22h8');
 svg.append(bowl,stem);return svg;
}
function announce(text){
 let note=document.getElementById('wishlist-feedback');
 if(!note){note=element('p','wishlist-feedback');note.id='wishlist-feedback';note.setAttribute('role','status');document.body.append(note);}
 clearTimeout(toastTimer);note.textContent=text;note.hidden=false;toastTimer=setTimeout(()=>{note.hidden=true;},6000);
}
function heart(id,name=''){
 const b=element('button','wishlist-heart');b.type='button';b.dataset.wishlistId=id;b.dataset.wishlistName=name;b.append(wineGlassIcon());updateHeart(b);return b;
}
function updateHeart(button){
 const selected=store.read().includes(button.dataset.wishlistId),name=button.dataset.wishlistName;
 const text=(selected?'Aus der Merkliste entfernen':'Auf die Merkliste setzen')+(name?': '+name:'');
 button.setAttribute('aria-label',text);button.setAttribute('aria-pressed',String(selected));button.title=text;button.disabled=busy;
}
function navLink(){
 const a=element('a','wishlist-link');a.href='merkliste.html';a.append(wineGlassIcon(),document.createTextNode('Merkliste '),element('span','wishlist-count','0'));return a;
}
function decorate(){
 document.querySelectorAll('.wine-card,.recommendation').forEach(card=>{
  if(card.querySelector('.wishlist-heart'))return;
  const link=card.querySelector('a.card-open,a.profile');if(!link)return;
  const id=new URL(link.href,location.href).searchParams.get('id');if(!id)return;
  const button=heart(id,card.querySelector('h2,h3')?.textContent||'');
  if(card.classList.contains('wine-card'))card.append(button);
  else{const actions=element('div','wishlist-rec-actions');link.replaceWith(actions);actions.append(link,button);}
 });
 const content=document.querySelector('.detail-summary .content'),title=content?.querySelector('h1'),id=new URLSearchParams(location.search).get('id');
 if(title&&id&&!content.querySelector('.wishlist-heart')){
  const row=element('div','wishlist-title');title.replaceWith(row);row.append(title,heart(id,title.textContent));
 }
 const results=document.querySelector('.resultbar');
 if(results){
  if(!document.querySelector('.wishlist-toolbar')){
   const bar=element('nav','wishlist-toolbar');bar.setAttribute('aria-label','Meine Weinauswahl');bar.append(navLink());results.before(bar);
  }
 }else{
  const nav=document.querySelector('.detail-nav')||document.querySelector('body>header');
  if(nav&&!nav.querySelector('.wishlist-link'))nav.append(navLink());
 }
 sync();
}
function sync(){
 const count=store.read().length;
 document.querySelectorAll('.wishlist-count').forEach(n=>{if(n.textContent!==String(count))n.textContent=String(count);});
 document.querySelectorAll('.wishlist-link').forEach(n=>n.setAttribute('aria-label','Merkliste, '+count+' Weine'));
 document.querySelectorAll('.wishlist-heart').forEach(updateHeart);
 const note=document.getElementById('wishlist-storage-note');
 if(note)note.textContent=store.persisted?'Ihre Merkliste bleibt in diesem Browser auf diesem Gerät gespeichert. Beim Löschen der Browserdaten kann sie verloren gehen.':'Dieser Browser lässt die dauerhafte Speicherung gerade nicht zu. Ihre Merkliste bleibt nur für diese geöffnete Seite erhalten.';
}
function setBusy(value){busy=value;sync();if(!busy&&renderPending){renderPending=false;render();}}
function mailSelection(ids){
 const target=document.getElementById('wishlist-mail');
 mountWineMailForm(target,{wineIds:ids,source:'wishlist',onBusyChange:setBusy});
}
function render(){
 if(!page)return;
 if(busy){renderPending=true;return;}
 const ids=store.read(),empty=document.getElementById('wishlist-empty'),status=document.getElementById('wishlist-status');
 page.replaceChildren();empty.hidden=!!ids.length;
 document.getElementById('wishlist-total').textContent=ids.length+' '+(ids.length===1?'gemerkter Wein':'gemerkte Weine');
 if(!ids.length){status.textContent='';mailSelection([]);sync();return;}
 if(!catalogue){mailSelection([]);status.textContent=loading?'Ihre Weine werden geladen …':'Ihre Merkliste ist gespeichert. Die aktuelle Weinkarte konnte gerade nicht geladen werden.';sync();return;}
 const byId=new Map(catalogue.map(w=>[w.id,w])),unavailable=[];
 for(const id of ids){
  const w=byId.get(id),available=w?.active===true&&!w._archived&&String(w.price??'').trim();
  const row=element('article','wishlist-item'),body=element('div','wishlist-item-body');
  if(available){
   try{
    let image='Weinbilder/'+encodeURIComponent(w.id)+'.webp';
    const candidate=globalThis.WINE_IMAGE_OVERRIDES?.[w.id]||w.image;
    if(candidate)try{const original=new URL(candidate,location.origin);if(['https://www.winefunday.de',location.origin].includes(original.origin)&&!original.username&&!original.password)image=original.href;}catch{}
    const url=new URL(image,location.origin);
    if(['https://www.winefunday.de',location.origin].includes(url.origin)&&!url.username&&!url.password){
     const img=element('img','wishlist-bottle');img.src=url.href;img.alt=w.name||'Wein';img.loading='lazy';img.decoding='async';img.addEventListener('error',()=>img.remove(),{once:true});row.append(img);
    }
   }catch{}
   const h=element('h2'),a=element('a','',w.name||id);a.href='index.html?id='+encodeURIComponent(id)+'&from=wishlist';h.append(a);
   body.append(h,element('p','wishlist-producer',w.producer||''),element('p','wishlist-meta',[w.year,w.size].filter(Boolean).join(' · ')),element('strong','wishlist-price',String(w.price)));
  }else{
   unavailable.push(id);body.append(element('h2','','Wein derzeit nicht verfügbar'),element('p','wishlist-meta','Artikel '+id),element('p','','Dieser Wein ist nicht mehr auf der aktuellen Karte. Er bleibt hier, bis Sie ihn entfernen.'));
  }
  row.append(body,heart(id,w?.name||id));page.append(row);
 }
 status.textContent=unavailable.length?'Bitte entfernen Sie die nicht verfügbaren Weine, bevor Sie Ihre Merkliste versenden.':'';
 mailSelection(unavailable.length?[]:ids);sync();
}
async function loadCatalogue(){
 if(loading)return;loading=true;render();const retry=document.getElementById('wishlist-retry');retry.hidden=true;
 try{
  const response=await fetch('wines.json',{cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!response.ok)throw Error();const data=await response.json();if(!Array.isArray(data))throw Error();catalogue=data;
 }catch{catalogue=null;retry.hidden=false;}
 finally{loading=false;render();}
}
document.addEventListener('click',event=>{
 const button=event.target.closest?.('button.wishlist-heart');if(!button||busy)return;
 event.preventDefault();event.stopPropagation();
 const buttons=[...document.querySelectorAll('#wishlist-list .wishlist-heart')],index=buttons.indexOf(button);
 const result=store.toggle(button.dataset.wishlistId);
 if(result.limit){announce('Sie können bis zu '+WISHLIST_LIMIT+' Weine merken. Entfernen Sie zuerst einen Wein.');return;}
 if(!result.persisted)announce('Die dauerhafte Speicherung ist blockiert. Diese Auswahl bleibt nur auf der geöffneten Seite erhalten.');
 if(page){render();const next=document.querySelectorAll('#wishlist-list .wishlist-heart');(next[Math.min(index,next.length-1)]||document.querySelector('.wishlist-page h1'))?.focus();}
 else sync();
});
globalThis.addEventListener('storage',event=>{
 if(event.key!==WISHLIST_KEY&&event.key!==null)return;store.refresh();if(page)render();else sync();
});
globalThis.addEventListener('pageshow',()=>{store.refresh();if(page)render();else decorate();});
const root=document.getElementById('app')||document.getElementById('recommendations');
if(root)new MutationObserver(records=>{
 if(!records.some(m=>m.target===root||m.target.id==='grid'))return;
 if(!frame)frame=requestAnimationFrame(()=>{frame=0;decorate();});
}).observe(root,{childList:true,subtree:true});
decorate();
if(page){document.getElementById('wishlist-retry').onclick=loadCatalogue;loadCatalogue();}
