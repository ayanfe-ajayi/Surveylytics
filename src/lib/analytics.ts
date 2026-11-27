import type { Cell, Column, Dataset, Kind } from '../types';
export const missing = (v: Cell) => v === null || String(v).trim() === '';
const scales = [ ['strongly disagree','disagree','neutral','agree','strongly agree'], ['very dissatisfied','dissatisfied','neutral','satisfied','very satisfied'], ['never','rarely','sometimes','often','always'] ];
export function infer(name: string, values: Cell[]): Kind {
 const valid = values.filter(v => !missing(v));
 if (/\b(id|email|e-mail|timestamp|phone|matric|registration)\b/i.test(name)) return 'identifier';
 if (!valid.length) return 'categorical';
 const strings = valid.map(v => String(v).trim().toLowerCase());
 if (strings.every(v => ['yes','no','true','false'].includes(v))) return 'boolean';
 if (scales.some(scale => strings.every(v => scale.includes(v)) && new Set(strings).size >= 3)) return 'likert';
 if (valid.every(v => typeof v !== 'boolean' && /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?$/i.test(String(v).trim()) && Number.isFinite(Number(v)))) {
  if (strings.every(v => /^0\d+/.test(v))) return 'identifier';
  return 'numeric';
 }
 if (strings.every(v => /^\d{4}-\d{2}-\d{2}(?:[T ].*)?$/.test(v) && !Number.isNaN(Date.parse(v)))) return 'date';
 return 'categorical';
}
export function stats(dataset: Dataset, column: Column) {
 const index = dataset.columns.findIndex(c => c.id === column.id);
 const valid = dataset.rows.map(row => row[index] ?? null).filter(v => !missing(v));
 const counts = new Map<string, number>();
 valid.forEach(v => { let key = String(v); if (column.kind === 'boolean') key = ['yes','true'].includes(key.trim().toLowerCase()) ? 'Yes' : 'No'; counts.set(key, (counts.get(key) || 0) + 1); });
 let frequency = [...counts].map(([name,count]) => ({name,count,percent:valid.length ? count / valid.length * 100 : 0})).sort((a,b) => b.count-a.count || a.name.localeCompare(b.name));
 if (column.kind === 'likert') { const scale = scales.find(s => frequency.every(f => s.includes(f.name.trim().toLowerCase()))); if(scale) frequency.sort((a,b) => scale.indexOf(a.name.trim().toLowerCase())-scale.indexOf(b.name.trim().toLowerCase())); }
 const numbers = column.kind === 'numeric' ? valid.map(Number).sort((a,b) => a-b) : [];
 const n = numbers.length, mean = n ? numbers.reduce((a,b)=>a+b,0)/n : null;
 const median = n ? (numbers[Math.floor((n-1)/2)] + numbers[Math.floor(n/2)])/2 : null;
 const maxCount = Math.max(0,...frequency.map(f=>f.count));
 const modes = maxCount > 1 ? frequency.filter(f=>f.count===maxCount).map(f=>f.name) : [];
 const numeric = n ? { mean:mean!, median:median!, min:numbers[0], max:numbers[n-1], range:numbers[n-1]-numbers[0], stddev:n>1 ? Math.sqrt(numbers.reduce((s,v)=>s+(v-mean!)**2,0)/(n-1)) : null } : null;
 let chart = frequency;
 if (n && frequency.length > 12) { const min=numbers[0], width=(numbers[n-1]-min)/Math.min(10,Math.ceil(Math.sqrt(n))) || 1; const bins=Array.from({length:Math.min(10,Math.ceil(Math.sqrt(n)))},(_,i)=>({name:`${(min+i*width).toFixed(1)}–${(min+(i+1)*width).toFixed(1)}`,count:0,percent:0})); numbers.forEach(v=>bins[Math.min(bins.length-1,Math.floor((v-min)/width))].count++); chart=bins.map(b=>({...b,percent:b.count/n*100})); }
 return {count:valid.length,missing:dataset.rows.length-valid.length,unique:counts.size,frequency,chart,modes,numeric};
}
export function quality(dataset: Dataset) {
 const seen=new Set<string>(); let duplicates=0;
 dataset.rows.forEach(row=>{const key=JSON.stringify(row);if(seen.has(key)) duplicates++;seen.add(key);});
 const missingCount=dataset.rows.reduce((n,row)=>n+dataset.columns.filter((_,i)=>missing(row[i]??null)).length,0);
 return {duplicates,missing:missingCount,total:dataset.rows.length*dataset.columns.length};
}
export function insights(dataset: Dataset, excluded: string[]) {
 const result:string[]=[];
 dataset.columns.filter(c=>!excluded.includes(c.id)&&!['identifier','date'].includes(c.kind)).forEach(c=>{ const s=stats(dataset,c);if(!s.count)return;if(s.numeric) result.push(`${c.name} has an average of ${s.numeric.mean.toFixed(2)}, ranging from ${s.numeric.min} to ${s.numeric.max}.`);else {const top=[...s.frequency].sort((a,b)=>b.count-a.count)[0];result.push(`The most common response for ${c.name} was “${top.name}” (${top.percent.toFixed(1)}% of valid responses).`);} if(s.missing) result.push(`${c.name} has ${s.missing} missing responses (${(s.missing/dataset.rows.length*100).toFixed(1)}% of records).`); });
 const q=quality(dataset);if(q.duplicates)result.push(`The dataset contains ${q.duplicates} duplicate rows. These records have been preserved.`);
 return result;
}
export function crossTab(dataset: Dataset, left: Column, right: Column) {
 const a=dataset.columns.indexOf(left),b=dataset.columns.indexOf(right);const cells:Record<string,Record<string,number>>=Object.create(null);let total=0;
 dataset.rows.forEach(row=>{if(missing(row[a])||missing(row[b]))return;const x=String(row[a]),y=String(row[b]);cells[x]??=Object.create(null);cells[x][y]=(cells[x][y]||0)+1;total++;});return {cells,total,headers:[...new Set(Object.values(cells).flatMap(Object.keys))]};
}
