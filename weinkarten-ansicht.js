(()=>{
 function enhance(){
  const card=document.querySelector('.filter-card');if(card&&!card.querySelector('.view-switch')){const nav=document.createElement('nav');nav.className='view-switch';nav.setAttribute('aria-label','Ansicht der Weinkarte');nav.innerHTML='<a href="index.html?restore=1" aria-current="page">Weine entdecken & suchen</a><a href="klassische-weinkarte.html">Klassische Weinkarte</a><a class="sommelier-link" href="sommelier.html">Digitaler Sommelier</a>';card.prepend(nav);}
  const back=document.getElementById('backToResults');if(back&&new URLSearchParams(location.search).get('ansicht')==='klassisch'){back.textContent='Zur klassischen Weinkarte';back.onclick=()=>{
   let ref;try{ref=new URL(document.referrer);}catch(e){}
   // Reuse the PDF/list entry. Opening it again traps Back between it and this wine.
   // PDF viewers may omit the referrer, so do not require a particular PDF filename.
   if(history.length>1&&(!ref||ref.origin===location.origin)){history.back();return;}
   const target=new URL('/klassische-weinkarte.html',location.origin);
   if(ref&&ref.origin===location.origin&&ref.pathname==='/klassische-weinkarte.html'&&ref.searchParams.get('ansicht')==='liste'){
    target.searchParams.set('ansicht','liste');target.searchParams.set('restore','1');
    target.hash='wein-'+(new URLSearchParams(location.search).get('id')||'');
   }
   // Direct links have no classic entry to return to; replace the profile instead.
   location.replace(target.href);
  };}
  if(back&&new URLSearchParams(location.search).get('from')==='sommelier'){back.textContent='Zum digitalen Sommelier';back.onclick=()=>{location.href='sommelier.html';};}
  if(back&&new URLSearchParams(location.search).get('from')==='weinkeller'){back.textContent='Zurück zum Weinkeller';back.onclick=()=>{location.href='/weinkeller/index.html?restore=1&id='+encodeURIComponent(new URLSearchParams(location.search).get('id')||'');};}
 }
 const style=document.createElement('style');style.textContent='.view-switch{display:flex;gap:6px;border:1px solid #aab9b1;border-radius:10px;padding:5px;background:white;margin-bottom:20px}.view-switch{flex-wrap:wrap}.view-switch a{flex:1 1 160px;text-align:center;padding:12px 8px;border-radius:6px;color:#004438;text-decoration:none;font-weight:700}.view-switch a[aria-current=page]{background:#004438;color:white}.view-switch a.sommelier-link{background:#9b5b16;color:#fff;border:1px solid #9b5b16;box-shadow:0 2px 6px #63390024}.view-switch a.sommelier-link:hover{background:#7b4310;border-color:#7b4310}.view-switch a:focus-visible{outline:3px solid #b3772d;outline-offset:3px}@media(max-width:600px){.view-switch a{font-size:14px;padding:10px 6px}}';document.head.append(style);
 new MutationObserver(enhance).observe(document.getElementById('app'),{childList:true});enhance();
})();
