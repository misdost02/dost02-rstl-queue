'use client';
import { createContext, useContext, useRef, useState, type ReactNode, type KeyboardEvent } from 'react';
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
  if(event.key==='ArrowRight')next=(index+1)%tabs.length;
  else if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;
  else if(event.key==='Home')next=0;
  else if(event.key==='End')next=tabs.length-1;
  else return;
  event.preventDefault();setActive(tabs[next][0]);buttons.current[next]?.focus();
 }
 const panels={queue,assisted,calendar,offline,reports};
 return <PendingReceipts.Provider value={setPending}>
  <div role="tablist" aria-label="Reception sections" className="mb-7 flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-slate-100 p-1.5">
   {tabs.map(([id,label],index)=><button key={id} ref={element=>{buttons.current[index]=element;}} id={`reception-tab-${id}`} type="button" role="tab" aria-selected={active===id} aria-controls={`reception-panel-${id}`} tabIndex={active===id?0:-1} onKeyDown={event=>keyboard(event,index)} onClick={()=>setActive(id)} className={`min-h-12 shrink-0 whitespace-nowrap rounded-xl px-5 py-3 text-sm font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${active===id?'bg-teal-700 text-white shadow-sm':'text-slate-700 hover:bg-white'}`}>
    {label}{id==='offline'&&pending>0&&<span aria-live="polite" className="ml-2 rounded-full bg-amber-200 px-2 py-0.5 text-xs text-amber-950">{pending} pending</span>}
   </button>)}
  </div>
  {/* Keep every panel mounted: section switches must not lose forms or offline state. */}
  {tabs.map(([id])=><div key={id} role="tabpanel" id={`reception-panel-${id}`} aria-labelledby={`reception-tab-${id}`} hidden={active!==id} tabIndex={0}>{panels[id]}</div>)}
 </PendingReceipts.Provider>;
}
