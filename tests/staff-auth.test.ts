import { describe, it, expect } from 'vitest';
import { authorizedStaff } from '../src/lib/auth/authorization';
import { parseStaffAction } from '../src/lib/auth/validation';
const id='11111111-1111-4111-8111-111111111111';
const membership={ user_id:id, active:true, role:'RECEPTIONIST' };
describe('staff authorization decisions',()=>{
  it('requires verified non-anonymous identity and active membership',()=>{
    expect(authorizedStaff({id,is_anonymous:false},membership)).toBe(true);
    expect(authorizedStaff({id,is_anonymous:true},membership)).toBe(false);
    expect(authorizedStaff({id},membership)).toBe(false);
    expect(authorizedStaff(null,membership)).toBe(false);
    expect(authorizedStaff({id,is_anonymous:false},null)).toBe(false);
    expect(authorizedStaff({id,is_anonymous:false},{...membership,active:false})).toBe(false);
    expect(authorizedStaff({id,is_anonymous:false},{...membership,user_id:'other'})).toBe(false);
    expect(authorizedStaff({id,is_anonymous:false},{...membership,role:'CLIENT'})).toBe(false);
  });
});
function form(action='CALL',version='1',note='') { const f=new FormData(); f.set('ticket_id',id);f.set('row_version',version);f.set('action',action);f.set('note',note);return f; }
describe('staff mutation input validation',()=>{
  it('accepts known actions and positive safe row versions',()=>{expect(parseStaffAction(form())).toMatchObject({id,version:1,action:'CALL',note:null});});
  it('requires notes for holds and priority approval',()=>{expect(parseStaffAction(form('HOLD'))).toBe(null);expect(parseStaffAction(form('APPROVE_PRIORITY'))).toBe(null);expect(parseStaffAction(form('HOLD','2',' Sample seal issue '))?.note).toBe('Sample seal issue');});
  it('rejects unknown actions, invalid IDs and unsafe versions',()=>{expect(parseStaffAction(form('DELETE'))).toBe(null);for(const v of ['0','-1','1.5','NaN','99999999999999999']) expect(parseStaffAction(form('CALL',v))).toBe(null);const f=form();f.set('ticket_id','invalid');expect(parseStaffAction(f)).toBe(null);});
  it('rejects oversized notes',()=>{expect(parseStaffAction(form('HOLD','1','x'.repeat(1001)))).toBe(null);});
});
