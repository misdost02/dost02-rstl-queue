import { zipSync, strToU8 } from 'fflate';
import { PDFDocument, StandardFonts } from 'pdf-lib';
import { reportRows, type QueueReport } from './reports';
const xml=(text:string)=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&apos;');
// Minimal standards-compliant XLSX: text cells are inline strings, never formulas.
export function reportExcel(report:QueueReport):Uint8Array {
 const rows=reportRows(report).map((row,index)=>`<row r="${index+1}">${row.map((value,column)=>{const ref=`${String.fromCharCode(65+column)}${index+1}`;return typeof value==='number'?`<c r="${ref}"><v>${value}</v></c>`:`<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`;}).join('')}</row>`).join('');
 const files={
 '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
 '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
 'xl/workbook.xml':'<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Queue report" sheetId="1" r:id="rId1"/></sheets></workbook>',
 'xl/_rels/workbook.xml.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
 'xl/worksheets/sheet1.xml':`<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols><col min="1" max="1" width="50" customWidth="1"/><col min="2" max="2" width="85" customWidth="1"/><col min="3" max="3" width="18" customWidth="1"/></cols><sheetData>${rows}</sheetData></worksheet>`,
 };
 return zipSync(Object.fromEntries(Object.entries(files).map(([name,content])=>[name,strToU8('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+content)])));
}
export async function reportPdf(report:QueueReport):Promise<Uint8Array>{
 const pdf=await PDFDocument.create(),font=await pdf.embedFont(StandardFonts.Helvetica);
 let page=pdf.addPage([842,595]),y=555;
 for(const row of reportRows(report)){
  const text=row.join('  |  ');
  if(y<40){page=pdf.addPage([842,595]);y=555;}
  page.drawText(text,{x:35,y,size:10,font});y-=20;
 }
 return pdf.save();
}
