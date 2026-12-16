import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe,it,expect } from 'vitest';
import { ReceptionNavigation } from '../src/components/staff/reception-navigation';
describe('reception navigation initial rendering',()=>{
 const html=()=>renderToStaticMarkup(createElement(ReceptionNavigation,{queue:'queue-content',assisted:'assisted-content',calendar:'calendar-content',offline:'offline-content',reports:'reports-content'}));
 it('provides five accessible horizontal navigation tabs with Queue selected',()=>{
  const result=html();expect(result.match(/role="tab"/g)).toHaveLength(5);expect(result).toContain('aria-label="Reception sections"');expect(result).toContain('aria-selected="true" aria-controls="reception-panel-queue"');for(const label of ['Queue','Staff Assisted Check-in','Calendar','Offline Syncing','Generate Reports'])expect(result).toContain(label);
 });
 it('renders all panel content while hiding inactive panels instead of unmounting them',()=>{
  const result=html();for(const id of ['queue','assisted','calendar','offline','reports'])expect(result).toContain(`${id}-content`);expect(result.match(/hidden=""/g)).toHaveLength(4);expect(result).toContain('aria-labelledby="reception-tab-offline"');
 });
});
