import Papa from 'papaparse';
import type { Analysis } from '../types';
export function download(text:string,name:string,type='text/csv;charset=utf-8'){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
export function exportCSV(a:Analysis){download(Papa.unparse({fields:a.dataset.columns.map(c=>c.name),data:a.dataset.rows}, {escapeFormulae:true}),`${a.name.replace(/[^a-z0-9_-]/gi,'_')}.csv`);}
