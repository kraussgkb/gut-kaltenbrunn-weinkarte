import {createHmac,randomUUID} from 'node:crypto';
const URL='https://ohyrmkopbjgevgzucila.supabase.co/rest/v1/rpc/sommelier_quota';
// Micro USD. Rounded up from the pinned model's $0.75/$4.50 rates.
// Input UTF-8 bytes conservatively bound token count; reserve before every paid call.
export const reservedCost=body=>Math.ceil(Buffer.byteLength(body,'utf8')*.8+2400*5+5000);
export const actualCost=usage=>usage&&Number.isSafeInteger(usage.input_tokens)&&Number.isSafeInteger(usage.output_tokens)&&usage.input_tokens>=0&&usage.output_tokens>=0?Math.ceil(usage.input_tokens*.8+usage.output_tokens*5+100):null;
export function configured(env){return env.SOMMELIER_AI_ENABLED==='true'&&!!env.OPENAI_API_KEY&&env.SOMMELIER_MODEL==='gpt-5.4-mini-2026-03-17'&&!!env.SOMMELIER_QUOTA_TOKEN&&!!env.SOMMELIER_SUPABASE_KEY;}
export function quotaClient(env,fetcher,ip){
 const id=randomUUID(),ipHash=createHmac('sha256',env.SOMMELIER_QUOTA_TOKEN).update(new Date().toISOString().slice(0,10)+'|'+ip).digest('hex');
 async function call(p_action,extra){const r=await fetcher(URL,{method:'POST',headers:{apikey:env.SOMMELIER_SUPABASE_KEY,'Content-Type':'application/json'},body:JSON.stringify({p_token:env.SOMMELIER_QUOTA_TOKEN,p_action,p_id:id,...extra}),signal:AbortSignal.timeout(6000)});if(!r.ok)throw Error('quota_unavailable');return r.json();}
 return {reserve:amount=>call('reserve',{p_iphash:ipHash,p_reserve:amount}),settle:amount=>call('settle',{p_actual:amount})};
}
