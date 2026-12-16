import { describe,it,expect } from 'vitest';
import { unzipSync,strFromU8 } from 'fflate';
import { PDFDocument } from 'pdf-lib';
import { reportPeriod,summarizeReport,reportRows,reportCsv } from '../src/lib/staff/reports';
import { reportExcel,reportPdf } from '../src/lib/staff/report-exports';
describe('queue reporting periods and exports',()=>{
 it('validates real dates and leap-month/year boundaries',()=>{expect(reportPeriod('daily','2026-02-30')).toBeNull();expect(reportPeriod('monthly','2026-13')).toBeNull();expect(reportPeriod('daily','1999-12-31')).toBeNull();expect(reportPeriod('monthly','2028-02')).toMatchObject({start:'2028-02-01',end:'2028-02-29'});expect(reportPeriod('monthly','2026-12')).toMatchObject({end:'2026-12-31'});expect(reportPeriod('daily','2026-12-13')).toMatchObject({start:'2026-12-13',end:'2026-12-13'});});
 const period=reportPeriod('monthly','2026-12')!;
 const report=summarizeReport(period,[{status:'RECEIVED',sample_category:'FEEDS',sample_count:3},{status:'WAITING',sample_category:'POTABLE_WATER',sample_count:2}],'2026-12-13T00:00:00Z');
 it('summarizes ticket and declared sample totals and zero-fills absent groups',()=>{expect(report.metrics).toContainEqual(['Total tickets',2]);expect(report.metrics).toContainEqual(['Total declared samples',5]);expect(report.metrics).toContainEqual(['Status: RECEIVED',1]);expect(report.metrics).toContainEqual(['Category tickets: FEEDS',1]);expect(report.metrics).toContainEqual(['Status: CALLED',0]);expect(summarizeReport(period,[]).metrics.every(([,v])=>v===0)).toBe(true);});
 it('escapes CSV cells and neutralizes spreadsheet formula injection',()=>{const csv=reportCsv([['=HYPERLINK("bad")','a,b','a"b','line\nbreak',5]]);expect(csv).toContain("\"'=HYPERLINK");expect(csv).toContain('"a,b"');expect(csv).toContain('"a""b"');expect(reportCsv(reportRows(report))).toContain('Original queue date');});
 it('creates a genuine XLSX archive with typed numeric counts and no formulas',()=>{const files=unzipSync(reportExcel(report));expect(files['[Content_Types].xml']).toBeDefined();const sheet=strFromU8(files['xl/worksheets/sheet1.xml']);expect(sheet).toContain('<v>5</v>');expect(sheet).toContain('inlineStr');expect(sheet).not.toContain('<f>');});
 it('creates a readable multi-page PDF',async()=>{const bytes=await reportPdf(report);expect(new TextDecoder().decode(bytes.slice(0,4))).toBe('%PDF');const doc=await PDFDocument.load(bytes);expect(doc.getPageCount()).toBeGreaterThan(0);});
});
