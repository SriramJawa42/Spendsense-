import {expenses,memberStats} from "../splitMath";
export default function Trends({g,fmt}){
 const rows=expenses(g),sum=(a)=>a.reduce((n,x)=>n+x.amount,0),aggregate=key=>Object.entries(rows.reduce((a,x)=>{const k=key(x);a[k]=(a[k]||0)+x.amount;return a;},{}));
 const months=aggregate(x=>x.date.slice(0,7)).sort((a,b)=>a[0].localeCompare(b[0])).slice(-12),cats=aggregate(x=>x.cat||"Other").sort((a,b)=>b[1]-a[1]),members=memberStats(g);
 const chart=(title,values)=><section className="card"><h3 className="font-semibold mb-4">{title}</h3>{values.length===0?<p className="text-sm text-dim">No expenses yet.</p>:values.map(([k,v])=><div key={k} className="mb-3"><div className="flex justify-between gap-2 text-sm"><span>{k}</span><b>{fmt(v)}</b></div><div className="bg-panel2 rounded-full h-2 mt-1 overflow-hidden"><div className="bg-accent rounded-full h-full" style={{width:100*v/Math.max(...values.map(x=>x[1]),1)+"%"}}/></div></div>)}</section>;
 return <><section className="card"><h3 className="font-semibold">Group spending</h3><p className="text-2xl font-bold mt-2">{fmt(sum(rows))}</p><p className="text-xs text-dim">{rows.length} expenses · settlements excluded</p></section>{chart("Monthly spend",months)}{chart("Category breakdown",cats)}{chart("Paid by members",g.members.map(m=>[m,sum(rows.filter(r=>r.paidBy===m))]).sort((a,b)=>b[1]-a[1]))}</>;
}
