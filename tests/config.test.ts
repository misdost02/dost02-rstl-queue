import { describe, expect, it } from 'vitest';
import { laboratory, sampleCategories } from '../src/lib/config';
describe('approved laboratory configuration', () => {
  it('keeps live intake disabled pending approvals', () => { expect(laboratory.checkInEnabled).toBe(false); });
  it('uses one Counter and Philippine reporting timezone', () => { expect(laboratory.counter).toBe('Counter'); expect(laboratory.timeZone).toBe('Asia/Manila'); });
  it('includes Feeds in the food sequence and excludes swabs', () => {
    expect(sampleCategories).toHaveLength(6);
    expect(sampleCategories.find(c => c.code === 'FEEDS')).toMatchObject({ label: 'Feeds', prefix: 'F' });
    expect(sampleCategories.some(c => String(c.code).includes('SWAB'))).toBe(false);
  });
});
