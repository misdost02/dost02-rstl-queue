import { NextRequest,NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/environment';
import { authorizedStaff } from '@/lib/auth/authorization';
import { sanitizeMetrics } from '@/lib/digest/metrics';
import { generateSummary } from '@/lib/digest/summary';
export const dynamic='force-dynamic';
export async function POST(request:NextRequest){
  const reply=(body:unknown,status=200)=>NextResponse.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
  // Cookie-authenticated POST needs explicit same-origin protection outside Server Actions.
  const origin=request.headers.get('origin');
  let sameOrigin=false;
  try {
    const parsed=new URL(origin??'');
    // Next's internal nextUrl may use 0.0.0.0 behind the preview proxy. Compare
    // the actual Host, never an arbitrary X-Forwarded-Host supplied by a caller.
    const host=request.headers.get('host')??request.nextUrl.host;
    sameOrigin=parsed.origin===origin&&parsed.host===host&&(parsed.protocol==='https:'||(parsed.protocol==='http:'&&/^(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?$/.test(host)));
  }catch{/* Missing or malformed Origin is rejected. */}
  if(!sameOrigin)return reply({error:'Same-origin request required.'},403);
  if(!isSupabaseConfigured())return reply({error:'Report service is not configured.'},503);
  try{
    const client=await createClient(true);
    const {data:{user},error}=await client.auth.getUser();
    if(error||!user)return reply({error:'Staff sign-in required.'},401);
    if(user.is_anonymous!==false)return reply({error:'Staff access required.'},403);
    const {data:membership,error:membershipError}=await client.from('staff_members').select('user_id,role,active').eq('user_id',user.id).maybeSingle();
    if(membershipError||!authorizedStaff(user,membership))return reply({error:'Staff access required.'},403);
    const {data:raw,error:metricsError}=await client.rpc('get_daily_digest_metrics');
    if(metricsError){if(metricsError.code==='P0001'&&metricsError.message?.startsWith('Report cooldown:'))return reply({error:'Please wait 60 seconds between reports.'},429);return reply({error:'Daily metrics are unavailable. Please retry later.'},503);}
    const metrics=sanitizeMetrics(raw);const summary=await generateSummary(metrics);
    return reply({metrics,...summary});
  }catch{return reply({error:'Report could not be generated. Please retry later.'},503);}
}
