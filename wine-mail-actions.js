const form=document.getElementById('wine-post-action'),title=document.getElementById('wine-post-title'),message=document.getElementById('wine-post-message'),button=document.getElementById('wine-post-submit');
const values=new URLSearchParams(location.hash.slice(1)),action=values.has('confirm')?'confirm':values.has('unsubscribe')?'unsubscribe':'',token=values.get(action)||'';
history.replaceState(null,'',location.pathname);
if(!action||!/^[a-f0-9]{64}$/.test(token)){title.textContent='Weinpost';message.textContent='Öffnen Sie den vollständigen Link aus Ihrer E-Mail.';form.hidden=true;}
else{
 title.textContent=action==='confirm'?'Newsletter-Anmeldung bestätigen':'Newsletter abbestellen';
 message.textContent=action==='confirm'?'Mit Ihrer Bestätigung erhalten Sie gelegentlich Weinempfehlungen und Einladungen von WINEFUNDAY, Dominik Krauß. Sie können sich jederzeit wieder abmelden.':'Wenn Sie fortfahren, erhalten Sie keine weiteren Newsletter von WINEFUNDAY.';
 button.textContent=title.textContent;
 form.addEventListener('submit',async event=>{
  event.preventDefault();button.disabled=true;message.textContent='Ihre Anfrage wird verarbeitet …';
  try{
   const r=await fetch('/api/wine-mail',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,token}),signal:AbortSignal.timeout(20000)}),data=await r.json();
   if(!r.ok||!data.ok)throw Error();
   message.textContent=action==='confirm'?'Ihre Newsletter-Anmeldung ist bestätigt.':'Sie sind vom Newsletter abgemeldet. Sie erhalten keine weiteren Newsletter.';form.hidden=true;
  }catch{message.textContent='Der Link ist abgelaufen oder gerade nicht verfügbar. Bitte fordern Sie bei Bedarf eine neue Anmeldung an oder schreiben Sie an service@winefunday.com.';button.disabled=false;}
 });
}
