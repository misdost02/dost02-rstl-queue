'use client';
import { createContext, useContext, useRef, useState, type ReactNode, type KeyboardEvent } from 'react';
import { CalendarDays, FileBarChart, ListOrdered, RefreshCw, UserPlus } from 'lucide-react';
const icons={queue:ListOrdered,assisted:UserPlus,calendar:CalendarDays,offline:RefreshCw,reports:FileBarChart};
const PendingReceipts = createContext<(count:number)=>void>(()=>{});
export function usePendingReceipts(){return useContext(PendingReceipts);}
const tabs=[['queue','Queue'],['assisted','Staff Assisted Check-in'],['calendar','Calendar'],['offline','Offline Syncing'],['reports','Generate Reports']] as const;
type Tab=typeof tabs[number][0];
export function ReceptionNavigation({queue,assisted,calendar,offline,reports}:{queue:ReactNode;assisted:ReactNode;calendar:ReactNode;offline:ReactNode;reports:ReactNode}){
 const [active,setActive]=useState<Tab>('queue');
 const [pending,setPending]=useState(0);
 const buttons=useRef<(HTMLButtonElement|null)[]>([]);
 function keyboard(event:KeyboardEvent<HTMLButtonElement>,index:number){
  let next:number;
  if(event.key==='ArrowRight'||event.key==='ArrowDown')next=(index+1)%tabs.length;
  else if(event.key==='ArrowLeft'||event.key==='ArrowUp')next=(index+tabs.length-1)%tabs.length;
  else if(event.key==='Home')next=0;
  else if(event.key==='End')next=tabs.length-1;
  else return;
  event.preventDefault();setActive(tabs[next][0]);buttons.current[next]?.focus();
 }
 const panels={queue,assisted,calendar,offline,reports};
 return <PendingReceipts.Provider value={setPending}><div className="dash-shell">
  <div role="tablist" aria-label="Reception sections" className="dash-rail">
   {tabs.map(([id,label],index)=>{const Icon=icons[id];return <button key={id} ref={element=>{buttons.current[index]=element;}} id={`reception-tab-${id}`} type="button" role="tab" aria-selected={active===id} aria-controls={`reception-panel-${id}`} tabIndex={active===id?0:-1} onKeyDown={event=>keyboard(event,index)} onClick={()=>setActive(id)} className={`dash-tab ${active===id?'dash-tab-on':''}`}>
    <Icon size={22} aria-hidden="true"/><span>{label}</span>{id==='offline'&&pending>0&&<span aria-live="polite" className="rounded-full bg-amber-200 px-2 py-0.5 text-[10px] text-amber-950">{pending} pending</span>}
   </button>;})}
  </div>
  {/* Keep every panel mounted: section switches must not lose forms or offline state. */}
  <div className="min-w-0">{tabs.map(([id])=><div key={id} role="tabpanel" id={`reception-panel-${id}`} aria-labelledby={`reception-tab-${id}`} hidden={active!==id} tabIndex={0} className="dash-panel">{panels[id]}</div>)}</div>
 </div></PendingReceipts.Provider>;
}
