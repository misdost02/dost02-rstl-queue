import 'server-only';
import { fallbackSummary,type DigestMetrics } from './metrics';
export async function generateSummary(metrics:DigestMetrics):Promise<{bullets:string[];source:'ai'|'fallback'}>{
  const fallback={bullets:fallbackSummary(metrics),source:'fallback' as const};
  const key=process.env.OPENAI_API_KEY,model=process.env.OPENAI_DIGEST_MODEL;
  if(process.env.DIGEST_AI_ENABLED!=='true'||!key||!model)return fallback;
  try{
    const response=await fetch('https://api.openai.com/v1/chat/completions',{
      method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},signal:AbortSignal.timeout(15000),cache:'no-store',
      body:JSON.stringify({model,max_completion_tokens:450,response_format:{type:'json_object'},messages:[
        {role:'system',content:'You summarize laboratory intake aggregates for a manager. Return JSON with exactly one key, bullets, containing exactly 3 concise strings: workload; observed bottleneck/limits; cautious Counter staffing recommendation. Do not invent causes, courier activity, trends, facts, personal information, or additional counters. One receiving Counter exists. Missing waits are not zero. Counts for receipts include carryovers; wait and status counts refer to today arrivals; backlog is all dates. Label operational suggestions as recommendations, not established causes. Use only supplied numeric aggregates.'},
        {role:'user',content:JSON.stringify(metrics)},
      ]}),
    });
    if(!response.ok)return fallback;
    const body=await response.json();const content=body.choices?.[0]?.message?.content;
    if(typeof content!=='string'||content.length>6000)return fallback;
    const parsed=JSON.parse(content);
    if(!parsed||typeof parsed!=='object'||Object.keys(parsed).length!==1||!Array.isArray(parsed.bullets)||parsed.bullets.length!==3||parsed.bullets.some((s:unknown)=>typeof s!=='string'||!s.trim()||s.length>1200))return fallback;
    return {bullets:parsed.bullets.map((s:string)=>s.trim()),source:'ai'};
  }catch{return fallback;}
}
