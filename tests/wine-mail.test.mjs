import test from 'node:test';
import assert from 'node:assert/strict';
import {CONSENT_VERSION,DEFAULT_CONTROLLER,consentText,normalizedEmail,requestInput,selectionSnapshot,wineMail,contactsCsv} from '../supabase/functions/wine-mail/core.mjs';
import {createHandler} from '../supabase/functions/wine-mail/handler.mjs';
const controller=DEFAULT_CONTROLLER;
const catalog=[{id:'CH801-1-NV',name:'La Cuvée',producer:'Laurent-Perrier',year:'NV',size:'Fl. 0,75l',price:'€ 99,00',active:true,image:'Weinbilder/CH801-1-NV.webp'},{id:'CH801-2-NV',name:'La Cuvée',producer:'Laurent-Perrier',year:'NV',size:'Fl. 1,50l',price:'€ 199,00',active:true,image:'https://producer.example/bottle.png'}];
const baseInput=()=>({requestId:crypto.randomUUID(),email:'guest@example.test',source:'sommelier',wineIds:['CH801-1-NV'],newsletter:false,website:''});
test('email normalization rejects header injection and malformed addresses',()=>{
 assert.equal(normalizedEmail(' Guest+Wine@Example.test '),'guest+wine@example.test');
 for(const value of ['x@example.test\r\nBcc: other@example.test','<x@example.test>','invalid','x@localhost'])assert.throws(()=>normalizedEmail(value));
});
test('newsletter consent must be an explicit boolean and the current exact statement',()=>{
 assert.equal(requestInput(baseInput(),controller).newsletter,false);
 assert.throws(()=>requestInput({...baseInput(),newsletter:'true'},controller));
 assert.throws(()=>requestInput({...baseInput(),newsletter:true},controller),/consent_changed/);
 assert.equal(requestInput({...baseInput(),newsletter:true,consentVersion:CONSENT_VERSION,consentText:consentText(controller)},controller).newsletter,true);
 assert.throws(()=>requestInput({...baseInput(),website:'bot'},controller));
});
test('selection uses the current original article, price and size, ignoring supplied snapshots',()=>{
 const rows=selectionSnapshot(catalog,['CH801-2-NV']);
 assert.equal(rows[0].price,'€ 199,00');assert.equal(rows[0].size,'Fl. 1,50l');
 assert.equal(rows[0].url,'https://www.winefunday.de/index.html?id=CH801-2-NV');
 assert.equal(rows[0].image,''); // no third-party image request in a recipient's mail client
 assert.throws(()=>selectionSnapshot(catalog,['missing']),/selection_changed/);
 assert.throws(()=>selectionSnapshot([{...catalog[0],active:false}],['CH801-1-NV']));
});
test('emails escape catalogue HTML, retain direct links and never add tracking',()=>{
 const message=wineMail({controller,wines:[{...selectionSnapshot(catalog,['CH801-1-NV'])[0],name:'<script>bad</script>'}],requestId:crypto.randomUUID()});
 assert.ok(message.html.includes('&lt;script&gt;bad&lt;/script&gt;'));
 assert.ok(!message.html.includes('<script>'));assert.ok(!message.html.includes('Newsletter-Anmeldung bestätigen'));
 assert.ok(!/pixel|utm_|open-track|click-track/i.test(message.html));
 assert.ok(message.text.includes('83703 Gmund'));assert.equal(message.from.address,'service@winefunday.com');
 const doi=wineMail({controller,wines:selectionSnapshot(catalog,['CH801-1-NV']),requestId:crypto.randomUUID(),confirmToken:'a'.repeat(64),unsubscribeToken:'b'.repeat(64)});
 assert.ok(doi.html.includes('/weinpost.html#confirm='));assert.ok(doi.html.includes('/weinpost.html#unsubscribe='));
});
test('CSV includes state and neutralizes spreadsheet formulas',()=>{
 const csv=contactsCsv([{email:'=test@example.test',newsletter_status:'confirmed'}]);
 assert.ok(csv.startsWith('\uFEFF'));assert.ok(csv.includes("'=test@example.test"));assert.ok(csv.includes('Newsletterstatus'));
});
function fixture({ownerEmail='d.krauss@kaefer-gut-kaltenbrunn.de',smtpFail=false,uncertain=false}={}){
 let time=1796370000000,sendCount=0,claimCount=0,privateReads=0;
 const requests=new Map(),messages=[];
 const fetcher=async(url,options={})=>{
  const path=String(url),body=options.body?JSON.parse(options.body):{};
  if(path.includes('/weinkeller/api/session'))return Response.json({user:{role:'admin',email:ownerEmail}});
  if(path.endsWith('/wines.json'))return Response.json(catalog);
  if(options.method==='HEAD')return new Response(null,{status:404});
  if(path.includes('wine_mail_settings?'))return Response.json([{controller,enabled:true}]);
  if(path.includes('rpc/gkb_reservation_mail_credentials'))return Response.json({siteToken:'test-only',bridgeToken:'test-only'});
  if(path.includes('/api/bridge/cloud-config'))return Response.json({smtp:{host:'smtps.udag.de',port:465,sender:'service@winefunday.com',username:'test-only',password:'test-only'}});
  if(path.includes('rpc/wine_mail_claim')){
   claimCount++;if(requests.has(body.p_request))return Response.json({send:false,status:requests.get(body.p_request)});
   requests.set(body.p_request,'sending');return Response.json({send:true,confirmationNeeded:body.p_newsletter,unsubscribeIncluded:body.p_newsletter});
  }
  if(path.includes('rpc/wine_mail_finish')){requests.set(body.p_request,body.p_status);return Response.json(true);}
  if(path.includes('wine_mail_contacts?')){privateReads++;return Response.json([]);}
  throw Error('Unexpected fixture request');
 };
 const createTransport=()=>({verify:async()=>{if(smtpFail)throw Error('test-only');},close(){},sendMail:async message=>{sendCount++;messages.push(message);if(uncertain)throw Error('test-only');return {accepted:[message.to.address]};}});
 const handler=createHandler({root:'https://db.example.test',service:'test-only-not-a-real-key',fetcher,createTransport,now:()=>time});
 const call=(body,cookie,origin='https://www.winefunday.de')=>handler(new Request('https://edge.example.test',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json',...(cookie?{Cookie:cookie}:{})},body:JSON.stringify(body)}));
 const form=async()=>{const r=await handler(new Request('https://edge.example.test?action=config'));const cfg=await r.json();time+=600;return cfg;};
 return {handler,call,form,messages,stats:()=>({sendCount,claimCount,privateReads})};
}
test('cross-origin submissions fail before any private access',async()=>{
 const f=fixture(),r=await f.call(baseInput(),null,'https://other.example');
 assert.equal(r.status,403);assert.equal(f.stats().claimCount,0);
});
test('admin access requires the existing fixed owner, not just an admin role',async()=>{
 const f=fixture({ownerEmail:'other@example.test'}),r=await f.call({action:'contacts'},'__Secure-cellar_session_v2='+'f'.repeat(72));
 assert.equal(r.status,401);assert.equal(f.stats().privateReads,0);
 const owner=fixture(),ok=await owner.call({action:'contacts'},'__Secure-cellar_session_v2='+'f'.repeat(72));
 assert.equal(ok.status,200);assert.equal(owner.stats().privateReads,1);
});
test('unauthenticated admin and export calls never read contacts',async()=>{
 const f=fixture();
 for(const action of ['contacts','export'])assert.equal((await f.call({action})).status,401);
 assert.equal(f.stats().privateReads,0);
});
test('missing form proof cannot create a request or send mail',async()=>{
 const f=fixture(),r=await f.call({action:'request',...baseInput()});
 assert.equal(r.status,400);assert.equal(f.stats().claimCount,0);assert.equal(f.stats().sendCount,0);
});
test('accepted SMTP delivery is recorded and retries do not send twice',async()=>{
 const f=fixture(),cfg=await f.form(),body={action:'request',...baseInput(),formToken:cfg.formToken};
 const first=await f.call(body);assert.equal(first.status,200);
 assert.equal((await first.json()).status,'sent');
 const retry=await f.call(body);assert.equal(retry.status,200);assert.equal(f.stats().sendCount,1);
 assert.ok(!f.messages[0].html.includes('#confirm='));
 assert.equal(f.messages[0].to.address,'guest@example.test');
});
test('newsletter request includes a proof link without pre-confirming the subscription',async()=>{
 const f=fixture(),cfg=await f.form(),r=await f.call({action:'request',...baseInput(),newsletter:true,consentVersion:cfg.consentVersion,consentText:cfg.consentText,formToken:cfg.formToken});
 assert.equal(r.status,200);assert.ok(f.messages[0].html.includes('#confirm='));
 assert.ok(!JSON.stringify(await r.json()).includes('#confirm='));
});
test('uncertain SMTP status is not reported as success and never auto-retries',async()=>{
 const f=fixture({uncertain:true}),cfg=await f.form(),body={action:'request',...baseInput(),formToken:cfg.formToken};
 assert.equal((await f.call(body)).status,409);assert.equal((await f.call(body)).status,409);assert.equal(f.stats().sendCount,1);
});
test('SMTP readiness failure leaves the request uncreated',async()=>{
 const f=fixture({smtpFail:true}),cfg=await f.form();assert.equal(cfg.available,false);
 assert.equal((await f.call({action:'request',...baseInput(),formToken:'invalid'})).status,503);assert.equal(f.stats().claimCount,0);
});
test('a GET link cannot confirm a newsletter or unsubscribe a contact',async()=>{
 const f=fixture(),r=await f.handler(new Request('https://edge.example.test?action=confirm&token='+'a'.repeat(64)));
 assert.equal(r.status,400);assert.equal(f.stats().claimCount,0);
});

test('wishlist supports the full marked set beyond four without changing the sommelier limit',()=>{
 const ids=Array.from({length:100},(_,i)=>'W'+i),input={...baseInput(),source:'wishlist',wineIds:ids};
 assert.deepEqual(requestInput(input,controller).wineIds,ids);
 assert.throws(()=>requestInput({...input,wineIds:[...ids,'one-too-many']},controller));
 assert.throws(()=>requestInput({...input,source:'sommelier',wineIds:ids.slice(0,5)},controller));
 assert.throws(()=>requestInput({...input,wineIds:['A','A']},controller));
 const rows=ids.map(id=>({id,name:id,active:true,price:'€ 40,00',size:'Fl. 0,75 l'}));
 const mail=wineMail({controller,wines:selectionSnapshot(rows,ids),source:'wishlist',requestId:crypto.randomUUID()});
 assert.equal(mail.subject,'Ihre Merkliste · WINEFUNDAY');
 for(const id of ids)assert.ok(mail.text.includes('index.html?id='+id+'\n'));
 assert.ok(!mail.html.includes('Newsletter-Anmeldung bestätigen'));
});

test('all wine emails include one direct Instagram link and matching plaintext invitation',()=>{
 const url='https://www.instagram.com/winefundaysocialclub/';
 for(const source of ['wine','sommelier','wishlist']){
  for(const newsletter of [false,true]){
   const message=wineMail({controller,wines:selectionSnapshot(catalog,['CH801-1-NV']),source,requestId:crypto.randomUUID(),confirmToken:newsletter?'a'.repeat(64):null});
   assert.equal(message.html.split('href="'+url+'"').length-1,1);
   assert.equal(message.text.split(url).length-1,1);
   assert.ok(message.html.includes('Noch mehr Weininspiration?'));
   assert.ok(message.text.includes('Entdecken Sie Geschichten, Empfehlungen und besondere Weinmomente im WINEFUNDAY Social Club.'));
   assert.ok(!/instagram[^"\\s]*[?]/i.test(message.html));
   assert.equal(message.html.includes('Newsletter-Anmeldung bestätigen'),newsletter);
  }
 }
});
