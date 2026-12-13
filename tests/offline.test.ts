import { describe,it,expect } from 'vitest';
import { readOfflineCache,offlineLifetime } from '../src/lib/staff/offline';
describe('minimal offline cache',()=>{
 const now=100000000;const cache={owner:'staff',savedAt:now,entries:[{id:'id',ticket_number:'W-01',queue_date:'2026-12-14',row_version:1,status:'WAITING',operationId:'op'}]};
 it('restores only the same staff within the retention period',()=>{expect(readOfflineCache(JSON.stringify(cache),'staff',now)).toEqual(cache);expect(readOfflineCache(JSON.stringify(cache),'other',now)).toBeNull();expect(readOfflineCache(JSON.stringify(cache),'staff',now+offlineLifetime+1)).toBeNull();});
 it('rejects malformed and oversized cache',()=>{expect(readOfflineCache('{','staff',now)).toBeNull();expect(readOfflineCache(JSON.stringify({...cache,entries:Array(501).fill(cache.entries[0])}),'staff',now)).toBeNull();expect(readOfflineCache(JSON.stringify({...cache,savedAt:now+1}),'staff',now)).toBeNull();});
 it('rejects receipt records without manual calls',()=>{expect(readOfflineCache(JSON.stringify({...cache,entries:[{...cache.entries[0],receivedAt:'2026-12-14T00:00:00Z'}]}),'staff',now)).toBeNull();});
});
