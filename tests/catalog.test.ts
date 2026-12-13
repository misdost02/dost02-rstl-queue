import { describe,it,expect } from 'vitest';
import { referenceServices } from '../src/lib/intake/catalog';
import { preparationReminders } from '../src/lib/intake/preparation';
describe('poster reference catalog',()=>{
 it('contains 36 distinct services and packages',()=>{expect(referenceServices).toHaveLength(36);expect(new Set(referenceServices.map(s=>s.id)).size).toBe(36);});
 it('shares water services across both water categories',()=>{for(const s of referenceServices.filter(s=>s.id.startsWith('demo-water-')))expect(s.categories).toEqual(['POTABLE_WATER','WASTEWATER']);});
 it('retains combined phytochemical panel and five separate antimicrobial tests',()=>{expect(referenceServices.find(s=>s.id==='demo-plant-panel')).toMatchObject({family:'PHYTOCHEMICAL',reference_fee_php:487.5});const ast=referenceServices.filter(s=>s.name.startsWith('Antimicrobial'));expect(ast).toHaveLength(5);for(const s of ast)expect(s).toMatchObject({family:'MICROBIOLOGICAL',reference_fee_php:600,method:'Paper Disc Diffusion'});});
 it('preserves package fees without inventing package methods',()=>{expect(referenceServices.filter(s=>s.name.toLowerCase().includes('package')).map(s=>s.reference_fee_php)).toEqual([2000,2800,3200,1200,650,1700,1100]);expect(referenceServices.filter(s=>s.name.toLowerCase().includes('package')).every(s=>s.method===null)).toBe(true);});
 it('keeps supplied microbiological water handling instructions',()=>{const text=preparationReminders('POTABLE_WATER',['MICROBIOLOGICAL']).join(' ');expect(text).toContain('500 mL');expect(text).toContain('sterile container');expect(text).toContain('within 6 hours');expect(text).toContain('collection date and time');});
});
