// WINEFUNDAY_WINE_MAIL_V1 — no email tracking and no free-text profiling.
export const CONSENT_VERSION='wine-mail-2026-12-04-v1';
export const SITE='https://www.winefunday.de';
export const DEFAULT_CONTROLLER={brand:'WINEFUNDAY',legalName:'Dominik Krauß',address:['Kaltenbrunn 1','83703 Gmund'],email:'service@winefunday.com'};
export const escapeHtml=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function normalizedEmail(value){
 if(typeof value!=='string')throw Error('invalid');
 const email=value.trim().toLowerCase();
 if(email.length>254||!/^[^\s@<>,;:"()\\]+@[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,63}$/i.test(email))throw Error('invalid');
 return email;
}
export function operatorReady(c){
 return c&&typeof c.brand==='string'&&c.brand.length>0&&c.brand.length<120&&typeof c.legalName==='string'&&c.legalName.length>0&&c.legalName.length<180&&Array.isArray(c.address)&&c.address.length>0&&c.address.length<=4&&c.address.every(x=>typeof x==='string'&&x.trim()&&x.length<180)&&c.email==='service@winefunday.com';
}
export const consentText=c=>'Ich möchte gelegentlich Weinempfehlungen und Einladungen von '+c.brand+' ('+c.legalName+') per E-Mail erhalten. Ich kann mich jederzeit wieder abmelden.';
export function requestInput(input,controller){
 if(!input||typeof input!=='object'||!operatorReady(controller)||input.website)throw Error('invalid');
 if(!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(input.requestId??'')||!['wine','sommelier','wishlist'].includes(input.source)||typeof input.newsletter!=='boolean')throw Error('invalid');
 if(!Array.isArray(input.wineIds)||input.wineIds.length<1||input.wineIds.length>(input.source==='wishlist'?100:4)||new Set(input.wineIds).size!==input.wineIds.length||!input.wineIds.every(id=>typeof id==='string'&&/^[\p{L}\p{N}._-]{1,60}$/u.test(id)))throw Error('invalid');
 if(input.newsletter&&(input.consentVersion!==CONSENT_VERSION||input.consentText!==consentText(controller)))throw Error('consent_changed');
 return {requestId:input.requestId,email:normalizedEmail(input.email),source:input.source,newsletter:input.newsletter,wineIds:input.wineIds};
}
export function selectionSnapshot(catalog,ids){
 if(!Array.isArray(catalog))throw Error('catalog');
 return ids.map(id=>{
  const w=catalog.find(row=>row.id===id&&row.active===true&&!row._archived&&String(row.price??'').trim());
  if(!w)throw Error('selection_changed');
  let image='';
  if(w.image){try{const u=new URL(w.image,SITE+'/');if(u.origin===SITE&&u.protocol==='https:'&&!u.username&&!u.password)image=u.href;}catch{}}
  return {id:w.id,name:String(w.name??'').slice(0,200),producer:String(w.producer??'').slice(0,200),year:String(w.year??'').slice(0,24),size:String(w.size??'').slice(0,80),price:String(w.price).slice(0,40),image,url:SITE+'/index.html?id='+encodeURIComponent(w.id)};
 });
}
export function wineMail({controller,wines,confirmToken,unsubscribeToken,requestId,source}){
 if(!operatorReady(controller)||!wines.length)throw Error('invalid');
 const h=escapeHtml,brand=controller.brand,title=source==='wishlist'?'Ihre Merkliste':'Ihre Weinauswahl';
 const confirmation=confirmToken?SITE+'/weinpost.html#confirm='+confirmToken:'';
 const unsubscribe=unsubscribeToken?SITE+'/weinpost.html#unsubscribe='+unsubscribeToken:'';
 const instagram='https://www.instagram.com/winefundaysocialclub/';
 const instagramIntro='Entdecken Sie Geschichten, Empfehlungen und besondere Weinmomente im WINEFUNDAY Social Club.';
 const text=[title,...wines.flatMap(w=>[w.name+' · '+w.producer,[w.year,w.size,w.price].filter(Boolean).join(' · '),w.url,'']),
 'Noch mehr Weininspiration?',instagramIntro,'Auf Instagram entdecken: '+instagram,'',
 'Restaurantpreise zum Zeitpunkt Ihrer Anfrage; Verfügbarkeit und Jahrgänge können sich ändern.',
 ...(confirmation?['Sie haben zusätzlich den Newsletter angefordert. Bitte bestätigen Sie Ihre Anmeldung innerhalb von 48 Stunden:',confirmation,'Ohne Bestätigung werden keine Newsletter versendet.']:[]),
 ...(unsubscribe?['Newsletter abbestellen: '+unsubscribe]:[]),
 'Diese Nachricht enthält die von Ihnen angeforderte Weinauswahl. Sie meldet Sie nicht automatisch zum Newsletter an.',
 brand+' · '+controller.legalName,...controller.address,controller.email,'Datenschutz: '+SITE+'/weinpost-datenschutz.html'].join('\n');
 const cards=wines.map(w=>'<tr><td style="padding:18px 0;border-bottom:1px solid #d5ded8">'+(w.image?'<img src="'+h(w.image)+'" alt="'+h(w.name)+'" width="100" style="display:block;max-height:160px;width:auto;max-width:100px;object-fit:contain;margin:0 auto 12px">':'')+'<h2 style="margin:0 0 7px;font-size:21px;color:#004438">'+h(w.name)+'</h2><p style="margin:0 0 8px">'+h(w.producer)+'</p><p>'+h([w.year,w.size,w.price].filter(Boolean).join(' · '))+'</p><p><a href="'+h(w.url)+'" style="color:#004438;font-weight:bold">Wein ansehen</a></p></td></tr>').join('');
 const instagramBlock='<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:24px 0;border-collapse:separate;border-spacing:0"><tr><td align="center" style="padding:24px 18px;border:1px solid #d5ded8;border-radius:12px;background:#f4f2e8;text-align:center"><h2 style="margin:0 0 10px;color:#004438;font-family:Georgia,serif;font-size:23px;line-height:1.25">Noch mehr Weininspiration?</h2><p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#43594d">'+h(instagramIntro)+'</p><table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:0 auto;border-collapse:separate;border-spacing:0"><tr><td align="center" bgcolor="#004438" style="border-radius:8px;mso-padding-alt:12px 20px"><a href="'+instagram+'" target="_blank" rel="noopener noreferrer" style="display:inline-block;padding:12px 20px;color:#ffffff;background:#004438;border-radius:8px;text-decoration:none;font-size:15px;line-height:1.4;font-weight:bold">Auf Instagram entdecken</a></td></tr></table><p style="margin:12px 0 0;color:#52675f;font-size:12px;line-height:1.4">@winefundaysocialclub</p></td></tr></table>';
 const html='<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head><body style="margin:0;background:#f9f6f3;color:#243a32;font-family:Arial,sans-serif"><div style="max-width:600px;margin:0 auto;background:white;padding:28px;border-top:5px solid #004438"><img src="'+SITE+'/winefunday-logo.png" alt="WINEFUNDAY" width="180" style="display:block;width:180px;max-width:100%;height:auto;margin:0 auto 24px"><h1 style="font-family:Georgia,serif;color:#004438;font-size:29px">'+h(title)+'</h1><p>Diese Weine haben Sie auf unserer Weinkarte oder beim digitalen Sommelier ausgewählt.</p><table role="presentation" width="100%">'+cards+'</table>'+instagramBlock+'<p style="font-size:13px;line-height:1.5">Restaurantpreise zum Zeitpunkt Ihrer Anfrage; Verfügbarkeit und Jahrgänge können sich ändern.</p>'+(confirmation?'<div style="padding:18px;background:#eef3ef;border-radius:8px"><h2 style="font-size:20px">Newsletter-Anmeldung bestätigen</h2><p>Sie haben zusätzlich Weinempfehlungen und Einladungen angefordert. Bestätigen Sie Ihre Anmeldung innerhalb von 48 Stunden.</p><p><a href="'+h(confirmation)+'" style="display:inline-block;padding:12px 18px;background:#004438;color:white;border-radius:8px;text-decoration:none">Newsletter-Anmeldung bestätigen</a></p><p style="font-size:13px">Ohne Bestätigung werden keine Newsletter versendet.</p></div>':'')+'<p style="font-size:13px">Diese Nachricht meldet Sie nicht automatisch zum Newsletter an.</p>'+(unsubscribe?'<p><a href="'+h(unsubscribe)+'" style="color:#004438">Newsletter abbestellen</a></p>':'')+'<footer style="border-top:1px solid #d5ded8;margin-top:24px;padding-top:16px;font-size:13px;line-height:1.5">'+h(brand)+' · '+h(controller.legalName)+'<br>'+controller.address.map(h).join('<br>')+'<br><a href="mailto:'+h(controller.email)+'">'+h(controller.email)+'</a><br><a href="'+SITE+'/weinpost-datenschutz.html">Datenschutz</a></footer></div></body></html>';
 return {from:{name:brand,address:'service@winefunday.com'},replyTo:'service@winefunday.com',subject:title+' · '+brand,text,html,messageId:'<wine-selection-'+requestId+'@winefunday.com>'};
}
export function contactsCsv(rows){
 const cell=v=>{let s=String(v??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"';};
 return '\uFEFF'+[['E-Mail','Newsletterstatus','Angemeldet','Bestätigt','Abgemeldet','Letzter Versand'],...rows.map(r=>[r.email,r.newsletter_status,r.requested_at,r.confirmed_at,r.withdrawn_at,r.last_sent_at])].map(r=>r.map(cell).join(';')).join('\r\n')+'\r\n';
}
