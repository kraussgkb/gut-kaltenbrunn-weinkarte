function lastBottleBadge(w){return '<span data-last-bottle="'+esc(w.id)+'" class="last-bottle-badge" title="Voraussichtlich noch eine Flasche verfügbar." style="display:none;align-items:center;width:max-content;max-width:100%;box-sizing:border-box;gap:6px;margin:6px 6px 6px 0;padding:5px 10px;border:1px solid #b47725;border-radius:999px;background:#fff2d6;color:#754407;font:700 14px/1.35 Arial,sans-serif;white-space:normal">Letzte Flasche</span>';}
/* WINEFUNDAY_LAST_BOTTLE_V1 */
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function chapters(items,wines){
 const available=new Map(wines.filter(w=>w.active===true&&String(w.price||'').trim()).map(w=>[w.id,w]));const used=new Set();const chapters=[];let chapter,section;
 for(const item of items){
  if(item.type==='chapter'||item.type==='heading'){
   if(!chapter||item.type==='chapter'){chapter={label:item.label,sections:[]};chapters.push(chapter);section=null;}
   else{section={label:item.label,blocks:[]};chapter.sections.push(section);}
  }else{
   const rows=item.ids.map(id=>available.get(id)).filter(Boolean);if(!rows.length)continue;
   if(!chapter){chapter={label:'Weine',sections:[]};chapters.push(chapter);}
   if(!section){section={label:'',blocks:[]};chapter.sections.push(section);}
   rows.forEach(w=>used.add(w.id));section.blocks.push(rows);
  }
 }
 const extra=[...available.values()].filter(w=>!used.has(w.id));if(extra.length)chapters.push({label:'Weitere Weine',sections:[{label:'',blocks:extra.map(w=>[w])}]});
 return chapters.filter(c=>c.sections.some(s=>s.blocks.length));
}
(async()=>{try{
 const path='/klassische-weinkarte-20261211.json';
 const [mres,wres]=await Promise.all([fetch(path,{cache:'no-store'}),fetch('/wines.json',{cache:'no-store'}).catch(()=>null)]);
 if(!mres.ok)throw Error('Die aktuelle Weinkarte ist momentan nicht erreichbar.');
 const structure=await mres.json();
 const live=await (wres?.ok?wres.json().catch(()=>[]):[]);
 const online=new Map((Array.isArray(live)?live:[]).map(w=>[w.id,w]));
 const wines=structure.wines.map(w=>({...online.get(w.id),...w,active:true})),list=chapters(structure.items,wines),seen=new Set();
 const byID=new Map(wines.map(w=>[w.id,w]));
 const detail=(id,label)=>'<a class="feature-name" href="/index.html?id='+encodeURIComponent(id)+'&amp;ansicht=klassisch">'+esc(label)+'</a>';
 const feature=(id,title,body)=>'<section class="menu-chapter" id="'+id+'"><h2>'+esc(title)+'</h2>'+body+'</section>';
 const grouped=(groups,glas)=>groups.map(([title,rows,note])=>'<article class="feature-card"><h3>'+esc(title)+'</h3>'+(note?'<p>'+esc(note)+'</p>':'')+'<div class="feature-variants">'+rows.map(([id,year,price])=>detail(id,year+' · '+price+(glas?' pro Glas':''))).join('')+'</div></article>').join('');
 const pairings=structure.pairs.map(([dish,id,title,desc,price])=>'<article class="feature-card"><p>'+esc(dish)+'</p><h3>'+detail(id,title)+' · '+esc(price)+'</h3><p>'+esc([byID.get(id).producer,byID.get(id).region,byID.get(id).year].join(' · '))+'</p><p>'+esc(desc)+'</p></article>').join('');
 document.getElementById('menu-features').innerHTML=feature('sommeliers-choice','Sommeliers Choice · Zur Gutsküche',pairings)+feature('coravin','Coravin · Raritäten im Glas',grouped(structure.coravin,true))+feature('vertikalen','Vier Vertikalen',grouped(structure.vertical,false));
 document.getElementById('menu-spirits').innerHTML=feature('spirituosen','Spirituosen',structure.spirits.map(([title,_k,sections])=>'<h3>'+esc(title)+'</h3>'+sections.map(([sub,rows])=>'<h4>'+esc(sub)+'</h4>'+rows.map(([name,origin,formats])=>'<div class="spirit-card"><div>'+esc(name)+(origin?'<small>'+esc(origin)+'</small>':'')+'</div><span>'+formats.map(([measure])=>'<span>'+esc(measure)+'</span>').join('')+'</span><b>'+formats.map(([_m,price])=>'<span>'+esc(price)+'</span>').join('')+'</b></div>').join('')).join('')).join(''));
 const row=w=>{const anchor=seen.has(w.id)?'':` id="wein-${esc(w.id)}"`;seen.add(w.id);return `<a class="menu-row"${anchor} href="index.html?id=${encodeURIComponent(w.id)}&ansicht=klassisch" aria-label="${esc(w.name)}, ${esc(w.year)}, ${esc(w.size)}, Details ansehen"><span class="wine-meta">${esc([w.producer,w.town,String(w.size||'').replace(/^Fl\.\s*/, '')].filter(Boolean).join(', '))}<span class="wine-id">${esc(w.id)}</span>${lastBottleBadge(w)}</span><span class="wine-year">${esc(w.year)}</span><span class="wine-price">${esc(w.price)}</span></a>`};
 const render=(list)=>{seen.clear();document.getElementById('contents').innerHTML=list.map((c,i)=>`<a href="#kapitel-${i}">${esc(c.label)}</a>`).join('');
 document.getElementById('menu').innerHTML=list.map((c,i)=>`<section class="menu-chapter" id="kapitel-${i}"><h2>${esc(c.label)}</h2>${c.sections.filter(s=>s.blocks.length).map(s=>(s.label?`<h3>${esc(s.label)}</h3>`:'')+s.blocks.map(rows=>`<div class="menu-wine"><p class="wine-name">${esc(rows[0].name)}</p>${rows.map(row).join('')}</div>`).join('')).join('')}</section>`).join('');
 };render(list);
 const input=document.getElementById('menu-search-input');let lastArticle='',lastOffset=0;function save(){try{sessionStorage.setItem('classicWineListState:v1',JSON.stringify({q:input.value,scrollY:scrollY,lastArticle,lastOffset}));}catch{}}
 document.getElementById('menu').addEventListener('click',e=>{const link=e.target.closest('a.menu-row');if(link){lastArticle=link.id;lastOffset=link.getBoundingClientRect().top;save();}});addEventListener('pagehide',save);document.querySelectorAll('.view-switch a').forEach(a=>a.addEventListener('click',save));

 const applySearch=()=>{const query=input.value.trim();document.getElementById('menu-features').hidden=!!query;document.getElementById('menu-spirits').hidden=!!query;let count=0,hasExact=false;const ids=new Set();const filtered=list.map(c=>({...c,sections:c.sections.map(s=>({...s,blocks:s.blocks.map(rows=>rows.filter(w=>{const matches=WinefundayWineSearch.matches(w,query);if(matches){ids.add(w.id);if(!WinefundayWineSearch.matchInfo(w,query).approximate)hasExact=true;}return matches;})).filter(rows=>rows.length)})).filter(s=>s.blocks.length)})).filter(c=>c.sections.length);count=ids.size;render(filtered);document.getElementById('menu-search-status').textContent=query?(count&&!hasExact?`${count} ähnliche Treffer – meinten Sie diese Weine?`:`${count} passende Weine`):'';const active=document.getElementById('menu-active-search');active.replaceChildren();active.hidden=!query;if(query){const b=document.createElement('button');b.className='active-filter';b.type='button';b.textContent='Suche: '+query+' ×';b.setAttribute('aria-label','Suchfilter '+query+' entfernen');b.onclick=()=>{input.value='';applySearch();searchToggle.focus({preventScroll:true});};active.append(b,document.createTextNode(count+' Treffer'));}save();if(!filtered.length)document.getElementById('menu').innerHTML='<section class="menu-chapter"><h2>Keine passenden Weine</h2><p>Bitte einen anderen Suchbegriff eingeben.</p></section>';};
 input.addEventListener('input',applySearch);
 document.getElementById('menu-search-clear').onclick=()=>{input.value='';applySearch();input.focus();};
 document.getElementById('menu-search-panel').onsubmit=e=>{e.preventDefault();applySearch();input.blur();searchPanel.hidden=true;searchToggle.setAttribute('aria-expanded','false');document.body.classList.remove('menu-search-open');setTimeout(()=>document.getElementById('menu').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'}),300);};
 const restore=new URLSearchParams(location.search).get('restore')==='1'||['reload','back_forward'].includes(performance.getEntriesByType('navigation')[0]?.type);let saved=null;if(restore)try{saved=JSON.parse(sessionStorage.getItem('classicWineListState:v1')||'null');}catch{}if(saved){input.value=typeof saved.q==='string'?saved.q:'';lastArticle=typeof saved.lastArticle==='string'?saved.lastArticle:'';lastOffset=Number(saved.lastOffset)||0;applySearch();let interrupted=false;const stop=()=>{interrupted=true;};for(const e of ['pointerdown','wheel','touchstart','keydown'])addEventListener(e,stop,{once:true,passive:true});const position=()=>{if(interrupted)return;const row=lastArticle&&document.getElementById(lastArticle);if(row)scrollBy(0,row.getBoundingClientRect().top-lastOffset);else scrollTo(0,Math.max(0,Number(saved.scrollY)||0));};requestAnimationFrame(()=>requestAnimationFrame(position));document.fonts?.ready.then(position);}else if(location.hash)document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
 }catch(e){document.getElementById('menu').textContent=e.message;}})();

document.getElementById('menu-to-top').onclick=()=>scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});

const searchToggle=document.getElementById('menu-search-toggle'),searchPanel=document.getElementById('menu-search-panel');
function positionSearch(){const viewport=window.visualViewport;document.documentElement.style.setProperty('--search-visible-top',`${viewport?.offsetTop||0}px`);}
window.visualViewport?.addEventListener('resize',positionSearch);
window.visualViewport?.addEventListener('scroll',positionSearch);
searchToggle.onclick=()=>{const open=searchPanel.hidden;searchPanel.hidden=!open;searchToggle.setAttribute('aria-expanded',String(open));document.body.classList.toggle('menu-search-open',open);if(open){positionSearch();document.getElementById('menu-search-input').focus({preventScroll:true});}};
searchPanel.addEventListener('keydown',e=>{if(e.key==='Escape'){searchPanel.hidden=true;searchToggle.setAttribute('aria-expanded','false');document.body.classList.remove('menu-search-open');searchToggle.focus({preventScroll:true});}});

/* WINEFUNDAY_LAST_BOTTLE_V1 */

// Only publishes a stock indication; never reads or changes inventory in the browser.
(()=>{if(window.WineLastBottles)return;let articles=new Set(),busy=false,scheduled=false;window.WineLastBottles={};
 const render=()=>{scheduled=false;document.querySelectorAll('[data-last-bottle]').forEach(el=>{el.style.display=articles.has(el.dataset.lastBottle)?'inline-flex':'none';});};
 new MutationObserver(()=>{if(!scheduled){scheduled=true;queueMicrotask(render);}}).observe(document.documentElement,{childList:true,subtree:true});
 async function refresh(){if(busy||document.hidden)return;busy=true;try{const r=await fetch('https://ohyrmkopbjgevgzucila.supabase.co/functions/v1/last-bottle',{cache:'no-store',credentials:'omit',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('unavailable');const d=await r.json();if(!Array.isArray(d.articles)||!d.articles.every(id=>typeof id==='string'))throw Error('invalid');articles=new Set(d.articles);}catch{articles=new Set();}finally{busy=false;render();}}
 refresh();setInterval(refresh,60000);addEventListener('focus',refresh);document.addEventListener('visibilitychange',refresh);
})();
