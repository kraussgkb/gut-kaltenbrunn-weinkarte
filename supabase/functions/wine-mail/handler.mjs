import {CONSENT_VERSION,SITE,operatorReady,consentText,requestInput,selectionSnapshot,wineMail,contactsCsv} from './core.mjs';
const OWNER='d.krauss@kaefer-gut-kaltenbrunn.de';
const ORDER_SITE='https://gut-kaltenbrunn-bestellungen.dominik511618.chatgpt.site';
const ALLOWED=new Set([SITE,'https://winefunday.de']);
const encoder=new TextEncoder();
const hex=bytes=>Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');
const randomToken=()=>hex(crypto.getRandomValues(new Uint8Array(32)));
export function createHandler({root,service,createTransport,fetcher=fetch,now=()=>Date.now()}){
 const key=crypto.subtle.importKey('raw',encoder.encode(service),{name:'HMAC',hash:'SHA-256'},false,['sign','verify']);
 const digest=async value=>hex(await crypto.subtle.digest('SHA-256',encoder.encode(value)));
 const sign=async value=>hex(await crypto.subtle.sign('HMAC',await key,encoder.encode(value)));
 let smtpCache=null,smtpUntil=0,probePromise=null,probeUntil=0,probeOk=false,catalogCache=null,catalogUntil=0;
 async function db(path,method='GET',body){
  const r=await fetcher(root+'/rest/v1/'+path,{method,headers:{apikey:service,Authorization:'Bearer '+service,'Content-Type':'application/json',Prefer:'return=representation'},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error('database');
  return r.status===204?null:r.json();
 }
 async function settings(){return (await db('wine_mail_settings?id=eq.main&select=controller,enabled'))[0]||{};}
 async function smtp(){
  if(smtpCache&&now()<smtpUntil)return smtpCache;
  const credentials=await db('rpc/gkb_reservation_mail_credentials','POST',{});
  const r=await fetcher(ORDER_SITE+'/api/bridge/cloud-config',{method:'POST',headers:{'Content-Type':'application/json',Origin:ORDER_SITE,'OAI-Sites-Authorization':'Bearer '+credentials.siteToken,'x-gkb-bridge':credentials.bridgeToken,'x-gkb-mailer':'cloud'},body:'{}',redirect:'error',signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error('mail_setup');
  const data=await r.json(),c=data.smtp;
  if(c?.host!=='smtps.udag.de'||Number(c.port)!==465||c.sender!=='service@winefunday.com'||!c.username||!c.password)throw Error('mail_setup');
  smtpCache=c;smtpUntil=now()+300000;return c;
 }
 async function transport(){
  const c=await smtp();
  return createTransport({host:c.host,port:465,secure:true,auth:{user:c.username,pass:c.password},tls:{minVersion:'TLSv1.2'},connectionTimeout:8000,greetingTimeout:8000,socketTimeout:15000,logger:false,debug:false});
 }
 async function mailReady(){
  if(now()<probeUntil)return probeOk;
  if(!probePromise)probePromise=(async()=>{
   let t;
   try{t=await transport();await t.verify();probeOk=true;}catch{probeOk=false;}
   finally{t?.close();probeUntil=now()+(probeOk?300000:30000);probePromise=null;}
   return probeOk;
  })();
  return probePromise;
 }
 async function catalog(){
  if(catalogCache&&now()<catalogUntil)return catalogCache;
  const r=await fetcher(SITE+'/wines.json',{cache:'no-store',signal:AbortSignal.timeout(12000)});
  if(!r.ok)throw Error('catalog');
  const data=await r.json();if(!Array.isArray(data))throw Error('catalog');
  catalogCache=data;catalogUntil=now()+60000;return data;
 }
 async function formProof(value){
  if(typeof value!=='string')return false;
  const [stamp,nonce,signature]=value.split('.');
  if(!/^\d{13}$/.test(stamp??'')||!/^[a-f0-9]{64}$/.test(nonce??'')||!/^[a-f0-9]{64}$/.test(signature??''))return false;
  const age=now()-Number(stamp);if(age<500||age>1800000)return false;
  const bytes=Uint8Array.from(signature.match(/../g),p=>parseInt(p,16));
  return crypto.subtle.verify('HMAC',await key,bytes,encoder.encode('form:'+stamp+'.'+nonce));
 }
 async function owner(req){
  const cookies=String(req.headers.get('cookie')||'').split(';').map(s=>s.trim()).filter(s=>/^(?:__Secure-cellar_session_v2|cellar_session)=[a-f0-9-]{72}$/.test(s)).slice(0,8);
  if(!cookies.length)return false;
  const r=await fetcher(SITE+'/weinkeller/api/session',{headers:{Cookie:cookies.join('; ')},redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!r.ok)return false;
  const data=await r.json();return data.user?.role==='admin'&&data.user?.email?.toLowerCase()===OWNER;
 }
 function contactFilter(input){
  const state=['none','pending','confirmed','unsubscribed'].includes(input.filter)?input.filter:'';
  const search=String(input.search||'').trim().toLowerCase().slice(0,200);
  let suffix=state?'&newsletter_status=eq.'+state:'';
  if(search){if(!/^[a-z0-9@._+\-]+$/.test(search))throw Error('invalid');suffix+='&email=ilike.'+encodeURIComponent('*'+search.replace(/[_%]/g,'\\$&')+'*');}
  return suffix;
 }
 return async req=>{
  const origin=req.headers.get('origin')||'';
  const headers={'Cache-Control':'no-store','Content-Type':'application/json','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff',Vary:'Origin'};
  if(ALLOWED.has(origin)){headers['Access-Control-Allow-Origin']=origin;headers['Access-Control-Allow-Credentials']='true';}
  const reply=(data,status=200,extra={})=>new Response(JSON.stringify(data),{status,headers:{...headers,...extra}});
  if(origin&&!ALLOWED.has(origin))return reply({error:'origin'},403);
  if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...headers,'Access-Control-Allow-Methods':'GET, POST, OPTIONS','Access-Control-Allow-Headers':'content-type'}});
  if(!['GET','POST'].includes(req.method))return reply({error:'method'},405);
  try{
   if(req.method==='GET'){
    const action=new URL(req.url).searchParams.get('action')||'config';
    if(!['config','readiness'].includes(action))return reply({error:'invalid'},400);
    const config=await settings(),c=config.controller;
    const ready=await mailReady(),operator=!!operatorReady(c),available=!!config.enabled&&operator&&ready;
    if(action==='readiness')return reply({storageReady:true,mailReady:ready,operatorReady:operator,available});
    if(!available)return reply({available:false});
    const stamp=String(now()),nonce=randomToken(),payload=stamp+'.'+nonce;
    return reply({available:true,controller:c,consentVersion:CONSENT_VERSION,consentText:consentText(c),formToken:payload+'.'+await sign('form:'+payload)});
   }
   if(!ALLOWED.has(origin))return reply({error:'origin'},403);
   if(!String(req.headers.get('content-type')||'').toLowerCase().startsWith('application/json'))return reply({error:'content_type'},415);
   const raw=await req.text();if(encoder.encode(raw).length>16384)return reply({error:'size'},413);
   let input;try{input=JSON.parse(raw);}catch{return reply({error:'invalid'},400);}
   if(!input||typeof input!=='object')return reply({error:'invalid'},400);
   if(['contacts','export'].includes(input.action)){
    if(!await owner(req))return reply({error:'login_required'},401);
    const filter=contactFilter(input),select='id,email,created_at,last_sent_at,newsletter_status,requested_at,confirmed_at,withdrawn_at';
    if(input.action==='contacts'){
     const page=Math.min(100,Math.max(0,Math.floor(Number(input.page)||0)));
     const rows=await db('wine_mail_contacts?select='+select+filter+'&order=created_at.desc,id.asc&limit=101&offset='+(page*100));
     return reply({rows:rows.slice(0,100),hasMore:rows.length>100,page});
    }
    // A marketing export always contains confirmed subscriptions only.
    const exportFilter=contactFilter({...input,filter:'confirmed'}),rows=[];
    for(let page=0;page<20;page++){
     const batch=await db('wine_mail_contacts?select='+select+exportFilter+'&order=created_at.asc,id.asc&limit=500&offset='+(page*500));
     rows.push(...batch);if(batch.length<500)break;
    }
    return new Response(contactsCsv(rows),{headers:{...headers,'Content-Type':'text/csv; charset=utf-8','Content-Disposition':'attachment; filename="Winefunday-Newsletterkontakte.csv"'}});
   }
   if(['confirm','unsubscribe'].includes(input.action)){
    if(typeof input.token!=='string'||!/^[a-f0-9]{64}$/.test(input.token))return reply({error:'invalid_link'},400);
    const hash=await digest(input.token);
    const tokens=await db('wine_mail_tokens?token_hash=eq.'+hash+'&kind=eq.'+input.action+'&select=contact_id&limit=1');
    if(!tokens.length)return reply({error:'invalid_link'},400);
    const contacts=await db('wine_mail_contacts?id=eq.'+encodeURIComponent(tokens[0].contact_id)+'&select=email&limit=1');
    if(!contacts.length)return reply({error:'invalid_link'},400);
    const result=await db('rpc/wine_mail_token_action','POST',{p_hash:hash,p_action:input.action,p_email_hash:await sign('email:'+contacts[0].email)});
    return result?.ok?reply({ok:true,status:input.action==='confirm'?'confirmed':'unsubscribed'}):reply({error:'invalid_link'},400);
   }
   if(input.action!=='request')return reply({error:'invalid'},400);
   const config=await settings();if(!config.enabled||!operatorReady(config.controller)||!await mailReady())return reply({error:'unavailable'},503);
   if(!await formProof(input.formToken))return reply({error:'form_expired'},400);
   let data;
   try{data=requestInput(input,config.controller);}catch(e){return reply({error:e.message==='consent_changed'?'consent_changed':'invalid'},400);}
   let wines;
   try{wines=selectionSnapshot(await catalog(),data.wineIds);}catch(e){return reply({error:e.message==='selection_changed'?'selection_changed':'unavailable'},e.message==='selection_changed'?409:503);}
   // Reuse at most one exact, existing first-party bottle asset per selected article.
   await Promise.all(wines.filter(w=>!w.image).map(async w=>{
    const url=SITE+'/Weinbilder/'+encodeURIComponent(w.id)+'.webp';
    try{const r=await fetcher(url,{method:'HEAD',signal:AbortSignal.timeout(3000)});if(r.ok&&String(r.headers.get('content-type')||'').startsWith('image/'))w.image=url;}catch{}
   }));
   const confirmToken=randomToken(),unsubscribeToken=randomToken();
   const claim=await db('rpc/wine_mail_claim','POST',{p_request:data.requestId,p_email:data.email,p_source:data.source,p_wines:wines,p_newsletter:data.newsletter,p_confirm_hash:await digest(confirmToken),p_unsubscribe_hash:await digest(unsubscribeToken),p_email_hash:await sign('email:'+data.email),p_ip_hash:await sign('ip:'+new Date(now()).toISOString().slice(0,10)+':'+(req.headers.get('x-wine-client-ip')||req.headers.get('x-forwarded-for')||'unknown')),p_consent_version:CONSENT_VERSION,p_consent_text:consentText(config.controller)});
   if(claim.error)return reply({error:claim.error},claim.error==='rate_limited'?429:503,claim.error==='rate_limited'?{'Retry-After':'300'}:{});
   if(!claim.send)return claim.status==='sent'?reply({ok:true,status:'sent'}):reply({error:'delivery_pending'},409);
   const message=wineMail({controller:config.controller,wines,confirmToken:claim.confirmationNeeded?confirmToken:null,unsubscribeToken:claim.unsubscribeIncluded?unsubscribeToken:null,requestId:data.requestId,source:data.source});
   let t,status='failed';
   try{
    t=await transport();
    const sent=await t.sendMail({...message,to:{address:data.email}});
    status=sent.accepted?.some(address=>String(address).toLowerCase()===data.email)?'sent':'failed';
   }catch(e){
    // Once DATA may have reached SMTP, never automatically send the message again.
    const definite=['CONN','AUTH','EHLO','HELO','MAIL FROM','RCPT TO'].includes(e?.command)||!!e?.responseCode;
    status=definite?'failed':'uncertain';
   }finally{t?.close();}
   await db('rpc/wine_mail_finish','POST',{p_request:data.requestId,p_status:status});
   return status==='sent'?reply({ok:true,status:'sent'}):reply({error:status==='uncertain'?'delivery_pending':'unavailable'},status==='uncertain'?409:503);
  }catch{return reply({error:'unavailable'},503);}
 };
}
