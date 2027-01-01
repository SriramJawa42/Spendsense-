const note = v => String(v||"").normalize("NFKC").trim().toLowerCase().replace(/\s+/g," ");
const cents=v=>Math.round(Number(v)*100);
export const fingerprint=x=>JSON.stringify([x.date,x.type,cents(x.amount),note(x.category),note(x.method),x.account||"",note(x.note)]);
// Ignore scheduled and receipt-linked records for deletion; they remain visible as review candidates.
export const protectedRecord=x=>!!(x.rid||x.receiptId);
export function duplicateSets(rows){
 const map=new Map();
 for(const r of rows||[]){if(!r.id||!(Number(r.amount)>0)||!r.date)continue;const k=JSON.stringify([r.date,r.type,cents(r.amount)]);const a=map.get(k)||[];a.push(r);map.set(k,a);}
 return [...map.values()].filter(a=>a.length>1).map(a=>({rows:a,strong:a.every(x=>fingerprint(x)===fingerprint(a[0]))})).sort((a,b)=>Number(b.strong)-Number(a.strong)||b.rows[0].date.localeCompare(a.rows[0].date));
}
export function removeReviewed(rows,selection){
 const keys=new Map(selection.map(x=>[x.id,fingerprint(x)]));
 const groups=duplicateSets(rows);
 const allowed=new Set();
 for(const g of groups){const chosen=g.rows.filter(x=>keys.get(x.id)===fingerprint(x)&&!protectedRecord(x));if(chosen.length<g.rows.length)chosen.forEach(x=>allowed.add(x.id));}
 return {kept:rows.filter(x=>!allowed.has(x.id)),removed:rows.filter(x=>allowed.has(x.id))};
}
