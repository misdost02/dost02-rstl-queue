import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/environment';
import { authorizedStaff } from '@/lib/auth/authorization';
import { reportPeriod, summarizeReport, reportRows, reportCsv, type ReportTicket } from '@/lib/staff/reports';
import { reportExcel, reportPdf } from '@/lib/staff/report-exports';
export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
function error(message:string,status:number){return NextResponse.json({error:message},{status,headers});}
export async function GET(request:NextRequest){
 if(!isSupabaseConfigured())return error('Staff reporting is not configured.',503);
 const supabase=await createClient(true);
 const {data:{user},error:authError}=await supabase.auth.getUser();
 if(authError||!user)return error('Sign in again to generate reports.',401);
 const {data:membership,error:memberError}=await supabase.from('staff_members').select('user_id,role,active').eq('user_id',user.id).maybeSingle();
 if(memberError||!authorizedStaff(user,membership))return error('Active staff access required.',403);
 const period=reportPeriod(request.nextUrl.searchParams.get('mode'),request.nextUrl.searchParams.get('period'));
 const format=request.nextUrl.searchParams.get('format')??'json';
 if(!period||!['json','csv','xlsx','pdf'].includes(format))return error('Choose a valid date or month (2000–2099) and export format.',400);
 // Exact count prevents silently exporting a truncated page. Request a bounded,
 // minimal projection in one snapshot; fail closed above the response limit.
 const {data,error:queryError,count}=await supabase.from('intake_tickets').select('status,sample_category,sample_count',{count:'exact'}).gte('queue_date',period.start).lte('queue_date',period.end).order('id').limit(1000);
 if(queryError||!data||count===null)return error('Report could not be loaded. Retry when connected.',503);
 if(count!==data.length)return error('This period exceeds the current 1,000-ticket reporting limit. Generate daily reports for smaller periods.',422);
 const report=summarizeReport(period,data as ReportTicket[]);
 if(format==='json')return NextResponse.json(report,{headers});
 const filename=`rstl-queue-${period.mode}-${period.label}.${format}`;
 const body=format==='csv'?reportCsv(reportRows(report)):format==='xlsx'?reportExcel(report):await reportPdf(report);
 const type=format==='csv'?'text/csv; charset=utf-8':format==='xlsx'?'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':'application/pdf';
 return new Response(typeof body==='string'?body:new Uint8Array(body),{headers:{...headers,'Content-Type':type,'Content-Disposition':`attachment; filename="${filename}"`}});
}
