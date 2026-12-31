import {useState} from "react";
import {Download, RotateCcw} from "lucide-react";
import {useData} from "../useData";
import {repayment} from "../loan";
import {downloadFile,line} from "../reports";
import {today} from "../utils";

const initial={amount:2500000,rate:8.5,term:20,extra:0};
const period=n=>[Math.floor(n/12)?Math.floor(n/12)+"y":"",n%12?n%12+"m":""].filter(Boolean).join(" ")||"0m";
const dateAt=(start,n)=>{
  const [y,m]=start.split("-").map(Number);
  return new Date(y,m-1+n,1).toLocaleDateString("en-IN",{month:"short",year:"numeric"});
};
export default function LoanPlanner(){
  const {fmt,data}=useData();
  const [f,set]=useState(initial),[unit,units]=useState("Years"),[monthly,view]=useState(false),[limit,more]=useState(12);
  const [first,start]=useState(today().slice(0,7));
  const [compare,pin]=useState(null);
  const months=unit==="Years"?Math.round(Number(f.term)*12):Number(f.term);
  const valid=f.rate!==""&&Number(f.term)>0&&first.length===7&&Number(first.slice(0,4))>=1900&&Number(first.slice(0,4))<=9900;
  const base=valid&&repayment(+f.amount,+f.rate,months);
  const plan=base&&repayment(+f.amount,+f.rate,months,+f.extra);
  const field=(key,title,min,max,step,range)=> <label className="lbl">{title}
    <input aria-label={title} type="number" inputMode="decimal" value={f[key]} min={min} max={max} step={step} onChange={e=>set({...f,[key]:e.target.value})}/>
    {range&&<input type="range" aria-label={title+" slider"} min={range[0]} max={range[1]} step={range[2]} value={Math.min(range[1],Math.max(range[0],+f[key]))} onChange={e=>set({...f,[key]:e.target.value})}/>}
  </label>;
  function csv(){
    const rows=plan.rows.map(r=>line(dateAt(first,r.index-1),...[r.payment,r.principal,r.interest,r.balance].map(n=>n.toFixed(2))));
    downloadFile("SpendSense-EMI.csv",[line("Month","Payment "+data.currency,"Principal","Interest","Balance"),...rows].join("\n"));
  }
  return <div className="mx-auto max-w-4xl">
    <div className="mb-4 flex items-center justify-between gap-2"><div><div className="eyebrow">Loan planner</div><h2 className="text-2xl font-extrabold">Loan & EMI</h2></div>
    <button className="ghost" onClick={()=>{set(initial);units("Years");start(today().slice(0,7));pin(null);more(12);view(false)}}><RotateCcw size={14}/>Reset</button></div>
    {plan?<div className="hero mb-4" aria-live="polite">
      <div className="text-sm">Monthly EMI · {period(months)}</div>
      <div className="my-1 text-3xl font-bold">{fmt(base.emi)}</div>
      {+f.extra>0&&<p className="text-sm">First payment including extra · {fmt(plan.rows[0].payment)}</p>}
      <div className="mt-5 grid grid-cols-2 gap-3 text-sm"><div>Total interest<b className="block text-lg">{fmt(plan.interest)}</b></div><div>Total payable<b className="block text-lg">{fmt(plan.total)}</b></div></div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/25"><div className="h-full bg-teal-200" style={{width:(100*f.amount/plan.total)+"%"}}/></div>
      <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs"><span>Principal {Math.round(100*f.amount/plan.total)}%</span><span>Last payment · {dateAt(first,plan.months-1)}</span></div>
    </div>:<p className="card text-warn" role="alert">Enter a positive amount up to 1 trillion, a rate from 0 to 100%, a term of 1–600 whole months and a valid start month. Extra payments must be nonnegative.</p>}
    <section className="card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">Loan details</h3>
        <div className="rounded-xl bg-panel2 p-1">{["Years","Months"].map(u=><button key={u} className={"pill "+(unit===u?"pill-on":"")} aria-pressed={unit===u} onClick={()=>{if(u!==unit){set({...f,term:u==="Months"?months:+(months/12).toFixed(4)});units(u)}}}>{u}</button>)}</div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {field("amount","Loan amount ("+data.currency+")",.01,1e12,.01,[0,20000000,50000])}
        {field("rate","Annual interest (%)",0,100,"any",[0,25,.1])}
        {field("term","Tenure ("+unit.toLowerCase()+")",unit==="Years"?1/12:1,unit==="Years"?50:600,unit==="Years"?"any":1,unit==="Years"?[1,50,1]:[1,600,1])}
        {field("extra","Extra per month",0,1e12,.01,[0,50000,500])}
        <label className="lbl">First payment<input type="month" value={first} onChange={e=>start(e.target.value)}/></label>
        <button className="ghost self-end justify-center" disabled={!plan} onClick={()=>pin({plan,...f,months})}>{compare?"Replace comparison":"Save for comparison"}</button>
      </div>
      <p className="mt-3 text-xs text-dim">Fixed rate, monthly reducing balance, no fees. Years round to whole months. The final payment can be smaller. Comparisons last until you leave this page.</p>
      {plan&&+f.extra>0&&<div className="mt-3 rounded-xl bg-ok/10 p-3 text-sm text-ok">Save {fmt(base.interest-plan.interest)} in interest · Finish {base.months-plan.months} months earlier</div>}
    </section>
    {plan&&compare&&<section className="card"><div className="flex items-center justify-between"><h3 className="font-bold">Compare loans</h3><button className="ghost" onClick={()=>pin(null)}>Clear</button></div>
    <div className="mt-3 grid grid-cols-3 gap-2 text-right text-sm"><span/><b>Saved</b><b>Current</b>
    {["Amount","Rate","Monthly EMI","Extra","Payoff","Interest","Total"].map((label,i)=><div className="contents" key={label}><span className="text-left text-dim">{label}</span>{[compare,{...f,plan}].map((x,j)=><span key={j}>{[fmt(+x.amount),x.rate+"%",fmt(x.plan.emi),fmt(+x.extra),period(x.plan.months),fmt(x.plan.interest),fmt(x.plan.total)][i]}</span>)}</div>)}</div>
    <p className="mt-3 text-sm text-accent">{Math.abs(plan.total-compare.plan.total)<0.005?"Both plans have the same total.":"Current total is "+fmt(Math.abs(plan.total-compare.plan.total))+(plan.total<compare.plan.total?" lower.":" higher.")}</p></section>}
    {plan&&<section className="card"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h3 className="font-bold">Repayment schedule</h3><button className="ghost" disabled={data.privacy} onClick={csv}><Download size={15}/>Monthly CSV</button></div>
    <div className="mb-3 flex gap-2">{["Yearly","Monthly"].map((v,i)=><button key={v} className={"pill "+(monthly===!!i?"pill-on":"")} aria-pressed={monthly===!!i} onClick={()=>{view(!!i);more(12)}}>{v}</button>)}</div>
    {(monthly?plan.rows:plan.years).slice(0,limit).map(r=><details key={r.index} className="border-t border-line py-3 text-sm">
      <summary className="cursor-pointer"><b>{monthly?dateAt(first,r.index-1):"Year "+r.index}</b> · {fmt(r.payment)} <span className="block text-xs text-dim">Balance {fmt(r.balance)}</span></summary>
      <div className="flex flex-wrap justify-between gap-2 rounded-xl bg-panel2 p-3"><span>Principal {fmt(r.principal)}</span><span>Interest {fmt(r.interest)}</span></div>
    </details>)}
    {limit<(monthly?plan.rows:plan.years).length&&<button className="ghost w-full justify-center" onClick={()=>more(limit+12)}>Show more</button>}</section>}
  </div>
}
