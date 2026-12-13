import { describe, expect, it } from 'vitest';
import { testCheckInEnabled } from '../src/lib/intake/test-gate';
import { laboratory, sampleCategories } from '../src/lib/config';
describe('approved laboratory configuration', () => {
  it('keeps live intake disabled pending approvals', () => { expect(laboratory.checkInEnabled).toBe(false); });
  it('requires an exact preview-only opt-in', () => {
    expect(testCheckInEnabled('preview', 'true')).toBe(true);
    for (const environment of ['production', 'development', undefined, '']) expect(testCheckInEnabled(environment, 'true')).toBe(false);
    for (const flag of [undefined, 'false', 'TRUE', '1']) expect(testCheckInEnabled('preview', flag)).toBe(false);
  });
  it('requires a separate production test opt-in',()=>{expect(testCheckInEnabled('production','true')).toBe(false);expect(testCheckInEnabled('production',undefined,'synthetic-only')).toBe(true);expect(testCheckInEnabled('development','true','synthetic-only')).toBe(false);});
  it('uses one Counter and Philippine reporting timezone', () => { expect(laboratory.counter).toBe('Counter'); expect(laboratory.timeZone).toBe('Asia/Manila'); });
  it('includes Feeds in the food sequence and excludes swabs', () => {
    expect(sampleCategories).toHaveLength(6);
    expect(sampleCategories.find(c => c.code === 'FEEDS')).toMatchObject({ label: 'Feeds', prefix: 'F' });
    expect(sampleCategories.some(c => String(c.code).includes('SWAB'))).toBe(false);
  });
});
