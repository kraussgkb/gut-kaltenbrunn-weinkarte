// WINEFUNDAY_WINE_MAIL_V1 — email stays in the form; no analytics or browser persistence.
let configPromise;
function config(refresh=false){
 if(refresh)configPromise=null;
 return configPromise??=(fetch('/api/wine-mail?action=config',{cache:'no-store'}).then(async r=>{if(!r.ok)throw Error();return r.json();}).catch(()=>({available:false})));
}
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
export async function mountWineMailForm(target,{wineIds,source}){
 if(!target)return;
 const ids=[...new Set(wineIds||[])].slice(0,4),key=source+':'+ids.join('|');
 if(target.dataset.wineMailKey===key)return;
 target.dataset.wineMailKey=key;target.replaceChildren();target.hidden=!ids.length;if(!ids.length)return;
 target.classList.add('wine-mail-panel');
 const title=el('h3','',source==='wine'?'Diesen Wein per E-Mail merken':'Meine Weinempfehlungen per E-Mail erhalten');
 const intro=el('p','','Ihre Auswahl mit Bild, Preis und Direktlink zum späteren Nachlesen.');
 const loading=el('p','wine-mail-status','E-Mail-Versand wird geladen …');loading.setAttribute('role','status');
 target.append(title,intro,loading);
 let current=await config();
 if(!target.isConnected||target.dataset.wineMailKey!==key)return;
 if(!current.available){
  loading.textContent='Der E-Mail-Versand ist gerade nicht verfügbar.';
  const retry=el('button','wine-mail-secondary','Erneut versuchen');retry.type='button';
  retry.onclick=()=>{config(true);delete target.dataset.wineMailKey;mountWineMailForm(target,{wineIds:ids,source});};target.append(retry);return;
 }
 loading.remove();
 const form=el('form','wine-mail-form'),label=el('label','wine-mail-email-label','Ihre E-Mail-Adresse'),email=el('input');
 const unique='wine-mail-'+crypto.randomUUID();email.id=unique;label.htmlFor=unique;email.type='email';email.name='email';email.autocomplete='email';email.autocapitalize='none';email.spellcheck=false;email.required=true;email.maxLength=254;
 const honey=el('label','wine-mail-honey','Website');honey.setAttribute('aria-hidden','true');
 const website=el('input');website.name='website';website.tabIndex=-1;website.autocomplete='off';honey.append(website);
 const opt=el('label','wine-mail-opt'),checkbox=el('input');checkbox.type='checkbox';checkbox.name='newsletter';checkbox.checked=false;
 const optText=el('span','',current.consentText);opt.append(checkbox,optText);
 const note=el('p','wine-mail-note','Die Zusendung Ihrer Auswahl ist unabhängig von der Newsletter-Anmeldung. Ohne zusätzliche Zustimmung erhalten Sie nur die angeforderte Auswahl.');
 const retention=el('p','wine-mail-note','Die Daten zur einmaligen Zusendung werden nach 30 Tagen gelöscht. Eine Newsletter-Anmeldung wird erst nach Bestätigung per E-Mail aktiv.');
 const privacy=el('a','wine-mail-privacy','Datenschutzhinweise');privacy.href='/weinpost-datenschutz.html';privacy.target='_blank';privacy.rel='noopener noreferrer';
 const submit=el('button','wine-mail-submit','Meine Weinauswahl senden');submit.type='submit';
 const status=el('p','wine-mail-status');status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 form.append(label,email,honey,opt,note,retention,privacy,submit,status);target.append(form);
 let busy=false,requestId=crypto.randomUUID(),lastPayload='';
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(busy||!form.reportValidity())return;
  const identity=JSON.stringify([email.value.trim().toLowerCase(),checkbox.checked]);
  if(lastPayload&&lastPayload!==identity)requestId=crypto.randomUUID();lastPayload=identity;
  busy=true;submit.disabled=true;submit.textContent='Auswahl wird versendet …';status.textContent='';
  try{
   const r=await fetch('/api/wine-mail',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'request',requestId,email:email.value,newsletter:checkbox.checked,wineIds:ids,source,consentVersion:current.consentVersion,consentText:current.consentText,formToken:current.formToken,website:website.value}),signal:AbortSignal.timeout(50000)});
   const result=await r.json();
   if(r.ok&&result.ok){
    status.textContent=checkbox.checked?'Ihre Weinauswahl wurde an den Mailserver übergeben. Bitte prüfen Sie Ihr Postfach. Für eine neue Newsletter-Anmeldung enthält die E-Mail zusätzlich einen Bestätigungslink.':'Ihre Weinauswahl wurde an den Mailserver übergeben. Bitte prüfen Sie auch Ihren Spam-Ordner. Durch diese Anfrage wurden Sie nicht zum Newsletter angemeldet.';
    email.value='';checkbox.checked=false;submit.textContent='Weinauswahl versendet';return;
   }
   if(['form_expired','consent_changed'].includes(result.error)){
    current=await config(true);checkbox.checked=false;
    if(current.available)optText.textContent=current.consentText;
    status.textContent='Die Angaben wurden aktualisiert. Bitte prüfen Sie Ihre Auswahl und die optionale Newsletter-Anmeldung erneut.';
   }else if(result.error==='selection_changed')status.textContent='Ein Wein ist auf der aktuellen Karte nicht mehr verfügbar. Bitte stellen Sie Ihre Auswahl erneut zusammen.';
   else if(result.error==='rate_limited')status.textContent='Für diese Anfrage wurden bereits mehrere Zusendungen angefordert. Bitte versuchen Sie es später erneut.';
   else if(result.error==='delivery_pending'){status.textContent='Der Versandstatus ist noch nicht geklärt. Bitte prüfen Sie Ihr Postfach. Es wird keine zweite Nachricht automatisch versendet.';submit.textContent='Versandstatus noch offen';return;}
   else status.textContent='Die Auswahl konnte gerade nicht versendet werden. Bitte versuchen Sie es später erneut.';
  }catch{status.textContent='Die Verbindung wurde unterbrochen. Prüfen Sie bitte zuerst Ihr Postfach. Ein erneuter Versuch mit derselben Auswahl erzeugt keine zweite Nachricht.';}
  finally{busy=false;if(!['Weinauswahl versendet','Versandstatus noch offen'].includes(submit.textContent)){submit.disabled=false;submit.textContent='Meine Weinauswahl senden';}}
 });
}
function detailForm(){
 const target=document.getElementById('wine-mail-detail');
 if(target)mountWineMailForm(target,{wineIds:[new URLSearchParams(location.search).get('id')].filter(Boolean),source:'wine'});
}
const app=document.getElementById('app');
if(app)new MutationObserver(detailForm).observe(app,{childList:true});
detailForm();
