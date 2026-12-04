// WINEFUNDAY_WINE_MAIL_V1 — fixed destination; private cookies only on the owner route.
const ROOT='https://ohyrmkopbjgevgzucila.supabase.co/functions/v1/wine-mail';
const ORIGINS=new Set(['https://www.winefunday.de','https://winefunday.de']);
export default async function handler(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');res.setHeader('Referrer-Policy','no-referrer');
 if(!['GET','POST'].includes(req.method)){res.setHeader('Allow','GET, POST');return res.status(405).json({error:'method'});}
 const origin=req.headers.origin||'';
 if(req.method==='POST'&&!ORIGINS.has(origin))return res.status(403).json({error:'origin'});
 if(origin&&!ORIGINS.has(origin))return res.status(403).json({error:'origin'});
 const url=new URL(req.url,'https://www.winefunday.de');
 const action=req.method==='GET'?url.searchParams.get('action')||'config':'';
 if(req.method==='GET'&&!['config','readiness'].includes(action))return res.status(400).json({error:'invalid'});
 let body;
 if(req.method==='POST'){
  if(!String(req.headers['content-type']||'').toLowerCase().startsWith('application/json'))return res.status(415).json({error:'content_type'});
  try{body=typeof req.body==='string'?JSON.parse(req.body):req.body;}catch{return res.status(400).json({error:'invalid'});}
  if(!body||Buffer.byteLength(JSON.stringify(body))>16384)return res.status(413).json({error:'size'});
 }
 const headers={'Content-Type':'application/json',Origin:origin||'https://www.winefunday.de'};
 const owner=body&&['contacts','export'].includes(body.action);
 if(owner){
  const cookies=String(req.headers.cookie||'').split(';').map(s=>s.trim()).filter(s=>/^(?:__Secure-cellar_session_v2|cellar_session)=[a-f0-9-]{72}$/.test(s)).slice(0,8);
  if(!cookies.length)return res.status(401).json({error:'login_required'});
  headers.Cookie=cookies.join('; ');
 }
 const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||req.socket?.remoteAddress||'unknown').split(',')[0].trim();
 headers['X-Wine-Client-IP']=ip.slice(0,128);
 try{
  const response=await fetch(ROOT+(req.method==='GET'?'?action='+action:''),{method:req.method,headers,body:body?JSON.stringify(body):undefined,redirect:'error',signal:AbortSignal.timeout(45000)});
  res.statusCode=response.status;
  res.setHeader('Content-Type',response.headers.get('Content-Type')||'application/json');
  if(response.headers.get('Content-Disposition'))res.setHeader('Content-Disposition',response.headers.get('Content-Disposition'));
  if(response.headers.get('Retry-After'))res.setHeader('Retry-After',response.headers.get('Retry-After'));
  res.end(Buffer.from(await response.arrayBuffer()));
 }catch{return res.status(503).json({error:'unavailable'});}
}
