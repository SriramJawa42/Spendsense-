import {useState} from "react";
import { Pencil, RotateCcw, Trash2 } from "lucide-react";
import { MODE_LABEL } from "../splitMath";

const when = (t) => (t ? new Date(t).toLocaleString("en-US", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }) : "");

// Entries (newest first), with edit, delete and restore. Deleted entries stay recoverable until the group is removed.
export default function History({ me, g, rows, deleted, sel, fmt, locked, onEdit, onDelete, onRestore }) {
  const [showFilters,setShowFilters]=useState(false),[query,setQuery]=useState(""),[member,setMember]=useState(""),[category,setCategory]=useState(""),[kind,setKind]=useState(""),[from,setFrom]=useState(""),[to,setTo]=useState(""),[sort,setSort]=useState("new");
  const filtered=rows.filter(i=>(!query||[i.desc,i.from,i.to,i.paidBy,i.cat].join(" ").toLowerCase().includes(query.toLowerCase()))&&(!member||[i.paidBy,i.from,i.to,...(i.split||[])].includes(member))&&(!category||i.cat===category)&&(!kind||i.kind===kind)&&(!from||i.date>=from)&&(!to||i.date<=to));
  return (
    <section className="card">
      <h4 className="mb-2 font-semibold">History{sel ? ` · ${sel.name}` : ""}</h4>
      <div className="flex gap-2 items-end mb-3"><label className="lbl min-w-0 flex-1">Search<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Expense or member"/></label><button className="ghost shrink-0" aria-expanded={showFilters} onClick={()=>setShowFilters(v=>!v)}>Filters{[member,category,kind,from,to].filter(Boolean).length? " ("+[member,category,kind,from,to].filter(Boolean).length+")":""}</button></div>
      {showFilters&&<div className="grid gap-2 grid-cols-2 mb-3">
        <label className="lbl">Member<select value={member} onChange={e=>setMember(e.target.value)}><option value="">All members</option>{g.members.map(m=><option key={m}>{m}</option>)}</select></label>
        <label className="lbl">Type<select value={kind} onChange={e=>setKind(e.target.value)}><option value="">All entries</option><option value="expense">Expenses</option><option value="settle">Settlements</option></select></label>
        <label className="lbl">Category<select value={category} onChange={e=>setCategory(e.target.value)}><option value="">All categories</option>{[...new Set(rows.map(i=>i.cat).filter(Boolean))].map(c=><option key={c}>{c}</option>)}</select></label>
        <label className="lbl">From<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label>
        <label className="lbl">To<input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label>
        <label className="lbl">Sort<select value={sort} onChange={e=>setSort(e.target.value)}><option value="new">Newest first</option><option value="old">Oldest first</option><option value="amount">Highest amount</option></select></label>
        <button className="ghost self-end justify-center" onClick={()=>{setQuery("");setKind("");setMember("");setCategory("");setFrom("");setTo("");setSort("new");}}>Reset filters</button>
      </div>}
      <p className="text-xs text-dim mb-2">{filtered.length} of {rows.length} entries</p>
      {filtered.length === 0 && <p className="text-sm text-dim">{sel ? `No entries for ${sel.name} yet.` : "No expenses yet."}</p>}
      {[...filtered].sort((a,b)=>sort==="amount"?b.amount-a.amount:sort==="old"?(a.date||"").localeCompare(b.date||"")||a.ts-b.ts:(b.date||"").localeCompare(a.date||"")||b.ts-a.ts).map((i) => (
        <div key={i.id} className={`my-3 flex w-fit max-w-full flex-wrap items-center justify-between gap-2 rounded-2xl px-3 py-2 text-sm ${(i.from || i.paidBy) === me ? "ml-auto rounded-tr-sm bg-accent/15" : "rounded-tl-sm bg-panel2"}`}>
          <span className="min-w-0 max-w-full">
            <span className="block text-xs font-bold text-accent">{i.from || i.paidBy}</span>
            <span className="block break-words font-semibold">{i.kind === "settle" ? `${i.from} paid ${i.to}` : i.desc}</span>
            <span className="block text-xs text-dim">
              {i.kind === "settle" ? "Settlement" : `${i.cat || "Other"} · ${i.mode && i.mode !== "equal" ? MODE_LABEL[i.mode] : `split ${i.split.length}`}`} · {i.date}
              {i.ver > 1 && i.by ? ` · edited by ${i.by}` : ""}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-0.5">
            <span className="text-right"><b>{fmt(i.amount)}</b>{sel && i.kind !== "settle" && <span className="block text-xs text-dim">{sel.name}: {fmt(i.myShare)}{i.iPaid ? " · paid" : ""}</span>}</span>
            {i.kind !== "settle" && <button className="rounded-lg p-1.5 text-dim hover:text-accent disabled:opacity-30" aria-label={`Edit ${i.desc}`} disabled={locked} onClick={() => onEdit(i)}><Pencil size={14} /></button>}
            <button className="rounded-lg p-1.5 text-dim hover:text-danger disabled:opacity-30" aria-label={`Delete ${i.kind === "settle" ? "settlement" : i.desc}`} disabled={locked && i.kind !== "settle"} onClick={() => onDelete(i)}><Trash2 size={14} /></button>
          </span>
        </div>
      ))}
      {deleted.length > 0 && (
        <details className="mt-3 border-t border-line pt-2">
          <summary className="cursor-pointer text-sm font-semibold text-dim">Deleted ({deleted.length})</summary>
          {deleted.map((i) => (
            <div key={i.id} className="flex items-center justify-between gap-2 py-1.5 text-sm opacity-80">
              <span className="min-w-0 truncate line-through">{i.kind === "settle" ? `${i.from} paid ${i.to}` : i.desc} · {fmt(i.amount)}</span>
              <button className="ghost !py-1" onClick={() => onRestore(i)}><RotateCcw size={13} /> Restore</button>
            </div>
          ))}
        </details>
      )}
    </section>
  );
}

export function ActivityLog({ log }) {
  const list = [...(log || [])].reverse();
  return (
    <details className="card">
      <summary className="cursor-pointer font-semibold">Activity ({list.length})</summary>
      <div className="mt-2 grid gap-1.5">
        {list.length === 0 && <p className="text-sm text-dim">Changes to this group will show here, with who made them.</p>}
        {list.slice(0, 60).map((l) => <div key={l.id} className="text-sm"><span className="text-xs text-dim">{when(l.at)} · </span><b>{l.by}</b> {l.text}</div>)}
      </div>
    </details>
  );
}
