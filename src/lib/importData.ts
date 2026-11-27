import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { infer, missing } from './analytics';
import type { Cell, Dataset } from '../types';
export const MAX_ROWS=20000, MAX_JSON_BYTES=4*1024*1024;
export function normalize(matrix: unknown[][]): Dataset {
 const warnings:string[]=[];
 const populated=matrix.filter(row=>row.some(v=>v!==null&&v!==undefined&&String(v).trim()!==''));
 if(populated.length!==matrix.length)warnings.push(`${matrix.length-populated.length} completely blank rows were skipped.`);
 if(populated.length<2)throw new Error('Include a header row and at least one response row.');
 if(populated.length-1>MAX_ROWS)throw new Error(`This version supports up to ${MAX_ROWS.toLocaleString()} response rows. Split your dataset before importing.`);
 const width=Math.max(...populated.map(r=>r.length));if(width>150)throw new Error('This version supports up to 150 columns.');
 const names=Array.from({length:width},(_,i)=>String(populated[0][i]??'').trim()||`Unnamed column ${i+1}`);
 if(new Set(names).size!==names.length)warnings.push('Duplicate headers were preserved with unique internal identifiers. Column numbers distinguish them in the review.');
 if(populated.some(r=>r.length!==width))warnings.push('Rows have different widths. Missing cells were preserved as empty; extra columns were retained.');
 const rows:Cell[][]=populated.slice(1).map(row=>Array.from({length:width},(_,i)=>{const v=row[i];if(v===undefined||v===null)return null;if(v instanceof Date)return v.toISOString();if(typeof v==='number')return Number.isFinite(v)?v:String(v);return typeof v==='boolean'?v:String(v);}));
 const columns=names.map((name,i)=>({id:`column_${i}`,name,kind:infer(name,rows.map(r=>r[i]))}));
 columns.forEach((c,i)=>{if(rows.every(r=>missing(r[i])))warnings.push(`“${c.name}” is completely empty and has been retained.`);});
 const data={columns,rows,warnings};if(new TextEncoder().encode(JSON.stringify(data)).length>MAX_JSON_BYTES)throw new Error('Parsed data exceeds the 4 MB storage limit. Split your dataset into smaller files.');return data;
}
export async function readFile(file:File):Promise<{sheets:string[];load:(sheet:string)=>Dataset}> {
 const max=Number(import.meta.env.VITE_MAX_FILE_MB)||10;
 if(file.size>max*1024*1024)throw new Error(`File exceeds the ${max} MB upload limit.`);
 const ext=file.name.split('.').pop()?.toLowerCase();if(!['csv','xlsx','xls'].includes(ext||''))throw new Error('Choose a CSV, XLSX, or XLS file.');
 if(ext==='csv'){const parsed=Papa.parse<string[]>(await file.text(),{skipEmptyLines:false});const errors=parsed.errors.filter(e=>e.code!=='UndetectableDelimiter');if(errors.length)throw new Error(`CSV could not be parsed: ${errors[0].message}`);const data=normalize(parsed.data);return {sheets:['CSV'],load:()=>data};}
 const book=XLSX.read(await file.arrayBuffer(),{type:'array',cellDates:true});if(!book.SheetNames.length)throw new Error('No worksheets found.');return {sheets:book.SheetNames,load:(sheet)=>normalize(XLSX.utils.sheet_to_json<unknown[]>(book.Sheets[sheet],{header:1,defval:null,raw:true}))};
}
