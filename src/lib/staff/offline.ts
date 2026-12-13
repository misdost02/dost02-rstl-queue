export const offlineLifetime = 24 * 60 * 60 * 1000;
export type OfflineTicket = { id:string; ticket_number:string; queue_date:string; row_version:number; status:string };
export type OfflineEntry = OfflineTicket & { operationId:string; calledAt?:string; receivedAt?:string };
export type OfflineCache = { owner:string; savedAt:number; entries:OfflineEntry[] };
export function readOfflineCache(raw:string|null,owner:string,now=Date.now()):OfflineCache|null {
  try {
    const c=JSON.parse(raw??'null') as OfflineCache;
    if(!c||c.owner!==owner||!Number.isFinite(c.savedAt)||c.savedAt>now||now-c.savedAt>offlineLifetime||!Array.isArray(c.entries)||c.entries.length>500)return null;
    if(!c.entries.every(t=>typeof t.id==='string'&&typeof t.ticket_number==='string'&&typeof t.queue_date==='string'&&Number.isSafeInteger(t.row_version)&&typeof t.operationId==='string'&&['WAITING','CALLED'].includes(t.status)&&(!t.calledAt||Number.isFinite(Date.parse(t.calledAt)))&&(!t.receivedAt||(!!t.calledAt&&Number.isFinite(Date.parse(t.receivedAt))))))return null;
    return c;
  } catch {return null;}
}
