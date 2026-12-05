// Read-only stock signal shared by guest and cellar views; never exposes inventory counts.
export function lastBottle(w:any, stock:any):boolean {
 const raw=stock?stock.baseline:w.last_inventory_stock;
 const count=(v:any)=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:typeof v==='string'&&/^\d+(?:[.,]\d+)?$/.test(v.trim())?Number(v.replace(',','.')):null;
 const baseline=count(raw), ordered=stock?count(stock.ordered):0;
 return w.active==='Ja'&&w._archived!==true&&baseline!==null&&ordered!==null&&Math.max(0,baseline-ordered)===1;
}
export async function lastBottleStocks(db:any) {
 const rows:any[]=[];
 for(let offset=0;;offset+=1000){const batch=await db('cellar_stock?select=article,baseline,ordered&order=article.asc&limit=1000&offset='+offset);rows.push(...batch);if(batch.length<1000)break;}
 return new Map(rows.map((s:any)=>[s.article,s]));
}

const url=Deno.env.get('SUPABASE_URL')!,key=Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
async function db(path:string){const r=await fetch(url+'/rest/v1/'+path,{headers:{apikey:key,Authorization:'Bearer '+key}});if(!r.ok)throw Error('catalog unavailable');return await r.json();}
Deno.serve(async(req:Request)=>{
 const origin=req.headers.get('Origin')||'';
 const origins=new Set(['https://www.winefunday.de','https://winefunday.de','https://winefunday-weinkeller.vercel.app','https://team.winefunday.de']);
 const headers:Record<string,string>={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Vary':'Origin'};
 if(origin&&!origins.has(origin))return new Response(JSON.stringify({error:'Ursprung nicht erlaubt'}),{status:403,headers});
 if(origin)headers['Access-Control-Allow-Origin']=origin;
 if(req.method!=='GET')return new Response(JSON.stringify({error:'Nur Lesen erlaubt'}),{status:405,headers:{...headers,Allow:'GET'}});
 try{
  const catalogResponse=await fetch(url+'/functions/v1/weinkeller/api/guest',{headers:{Accept:'application/json'},cache:'no-store'});
  if(!catalogResponse.ok)throw Error('catalog unavailable');
  const catalog=await catalogResponse.json();
  if(!Array.isArray(catalog))throw Error('catalog unavailable');
  const visible=new Set(catalog.filter((w:any)=>w.active===true&&String(w.price||'').trim()).map((w:any)=>w.id)),stocks=await lastBottleStocks(db),ids:string[]=[];
  for(let offset=0;;offset+=1000){
   const rows=await db('cellar_wines?select=id,data&order=id.asc&limit=1000&offset='+offset);
   for(const r of rows)if(visible.has(r.id)&&lastBottle(r.data,stocks.get(r.id)))ids.push(r.id);
   if(rows.length<1000)break;
  }
  return new Response(JSON.stringify({articles:ids,checked_at:new Date().toISOString()}),{headers});
 }catch{return new Response(JSON.stringify({error:'Bestandshinweise momentan nicht verfügbar'}),{status:503,headers});}
});
