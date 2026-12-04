const endpoint='/weinkeller/wine-mail-api',login=document.getElementById('contact-login'),panel=document.getElementById('contact-panel'),body=document.getElementById('contact-rows'),status=document.getElementById('contact-status'),pageLabel=document.getElementById('contact-page'),prev=document.getElementById('contact-prev'),next=document.getElementById('contact-next'),search=document.getElementById('contact-search'),filter=document.getElementById('contact-filter'),exportButton=document.getElementById('contact-export');
let page=0,busy=false;
const date=value=>value?new Intl.DateTimeFormat('de-DE',{dateStyle:'short',timeStyle:'short',timeZone:'Europe/Berlin'}).format(new Date(value)):'–';
const labels={none:'Nur Weinauswahl',pending:'Bestätigung ausstehend',confirmed:'Newsletter bestätigt',unsubscribed:'Abgemeldet'};
async function call(action){
 return fetch(endpoint,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,page,search:search.value.trim(),filter:filter.value}),signal:AbortSignal.timeout(25000)});
}
async function load(){
 if(busy)return;busy=true;status.textContent='Kontaktliste wird geladen …';prev.disabled=next.disabled=true;
 try{
  const r=await call('contacts');
  if(r.status===401){panel.hidden=true;login.hidden=false;status.textContent='Bitte mit deinem bestehenden Weinkeller-Zugang anmelden. Die Kontaktliste ist ausschließlich für dein Administratorkonto freigegeben.';return;}
  if(!r.ok)throw Error();
  const data=await r.json();login.hidden=true;panel.hidden=false;body.replaceChildren();
  for(const item of data.rows){
   const row=document.createElement('tr');
   for(const value of [item.email,labels[item.newsletter_status]||item.newsletter_status,date(item.requested_at),date(item.confirmed_at),date(item.withdrawn_at),date(item.last_sent_at)]){
    const td=document.createElement('td');td.textContent=value;row.append(td);
   }
   body.append(row);
  }
  status.textContent=data.rows.length?data.rows.length+' Kontakte auf dieser Seite.':'Keine passenden Kontakte gespeichert.';
  pageLabel.textContent='Seite '+(data.page+1);prev.disabled=page===0;next.disabled=!data.hasMore;
 }catch{status.textContent='Die Kontaktverwaltung konnte gerade nicht geladen werden. Bitte erneut versuchen.';}
 finally{busy=false;}
}
document.getElementById('contact-recheck').onclick=load;
document.getElementById('contact-search-form').onsubmit=event=>{event.preventDefault();page=0;load();};
filter.onchange=()=>{page=0;load();};
prev.onclick=()=>{if(page>0){page--;load();}};
next.onclick=()=>{page++;load();};
exportButton.onclick=async()=>{
 exportButton.disabled=true;status.textContent='Bestätigte Newsletterkontakte werden exportiert …';
 try{
  const r=await call('export');if(!r.ok)throw Error();
  const blob=await r.blob(),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='Winefunday-Newsletterkontakte.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
  status.textContent='CSV mit bestätigten Newsletterkontakten erstellt.';
 }catch{status.textContent='Der Export konnte gerade nicht erstellt werden.';}
 finally{exportButton.disabled=false;}
};
load();
