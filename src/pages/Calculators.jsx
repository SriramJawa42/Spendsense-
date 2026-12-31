import { useMemo, useState } from "react";
import { useData } from "../useData";
import { makeFmt } from "../utils";
import { newRegime, oldRegime } from "../advisor/taxEstimate";

/* ---------- shared bits ---------- */
function Num({ label, value, set, min = 0, step = "any", hint, range }) {
  return (
    <label className="lbl">{label}
      <input type="number" inputMode="decimal" min={min} step={step} value={value} onChange={(e) => set(e.target.value === "" ? "" : Number(e.target.value))} />
      {range && <input type="range" min={range[0]} max={range[1]} step={range[2]} value={Math.min(range[1], Math.max(range[0], Number(value) || range[0]))} onChange={(e) => set(Number(e.target.value))} aria-label={`${typeof label === "string" ? label : "Value"} slider`} />}
      {hint && <span className="text-xs">{hint}</span>}
    </label>
  );
}
const Stat = ({ label, value, tone }) => <div className="rounded-2xl bg-panel2 p-3"><div className="text-xs text-dim">{label}</div><div className={`text-xl font-extrabold ${tone || ""}`}>{value}</div></div>;
const Head = ({ eyebrow, title, sub }) => <div className="mb-4"><div className="eyebrow">{eyebrow}</div><h2 className="text-2xl font-extrabold">{title}</h2>{sub && <p className="text-sm text-dim">{sub}</p>}</div>;
const num = (v) => Math.max(0, Number(v) || 0);

function GrowthChart({ rows, fmt }) {
  const max = Math.max(1, ...rows.map((r) => r.bal));
  const w = 440 / rows.length, bw = Math.min(28, w * 0.7);
  return (
    <div className="overflow-x-auto"><svg viewBox="0 0 480 190" className="min-w-[420px]" role="img" aria-label="Invested amount and growth by year">
      {rows.map((r, i) => {
        const x = 20 + i * w, hi = (r.inv / max) * 130, hg = (Math.max(0, r.bal - r.inv) / max) * 130;
        return <g key={r.y}><title>{`Year ${r.y}: invested ${fmt(r.inv)}, value ${fmt(r.bal)}`}</title>
          <rect x={x} y={150 - hi} width={bw} height={hi} fill="#60a5fa" /><rect x={x} y={150 - hi - hg} width={bw} height={hg} rx="3" fill="#2dd4bf" />
          {(rows.length <= 12 || i % 2 === 0) && <text x={x + bw / 2} y="168" textAnchor="middle" className="fill-dim text-[10px]">{r.y}y</text>}</g>;
      })}
      <rect x="20" y="177" width="9" height="9" fill="#60a5fa" /><text x="33" y="185" className="fill-dim text-[10px]">Invested</text>
      <rect x="95" y="177" width="9" height="9" fill="#2dd4bf" /><text x="108" y="185" className="fill-dim text-[10px]">Returns</text>
    </svg></div>
  );
}

/* ---------- Income Tax & GST ---------- */
// Existing tax formulas shared with chat.
export function TaxGst() {
  const fmt = makeFmt("INR");
  const [gross, setGross] = useState(1500000);
  const [salaried, setSalaried] = useState(true);
  const [c80, setC80] = useState(150000);
  const [d80, setD80] = useState(25000);
  const [hra, setHra] = useState(0);
  const [hl, setHl] = useState(0);
  const [other, setOther] = useState(0);
  const ded = Math.min(num(c80), 150000) + num(d80) + num(hra) + Math.min(num(hl), 200000) + num(other);
  const nw = newRegime(num(gross), salaried), od = oldRegime(num(gross), ded, salaried);
  const better = nw.total === od.total ? "" : nw.total < od.total ? "New regime" : "Old regime";

  const [amt, setAmt] = useState(1000);
  const [rate, setRate] = useState(18);
  const [custom,setCustom] = useState(false);
  const [mode, setMode] = useState("add");
  const r = num(rate) / 100;
  const base = mode === "add" ? num(amt) : num(amt) / (1 + r);
  const gst = base * r;

  return (
    <div className="mx-auto max-w-3xl">
      <Head eyebrow="Tax" title="Income Tax & GST" sub="FY 2025-26 (AY 2026-27) slabs. FY 2026-27 slabs are unchanged." />
      <section className="card grid gap-3 sm:grid-cols-2">
        <Num label="Annual gross income (₹)" value={gross} set={setGross} range={[300000, 5000000, 50000]} />
        <label className="lbl">Income type<select value={salaried ? "s" : "o"} onChange={(e) => setSalaried(e.target.value === "s")}><option value="s">Salaried (standard deduction)</option><option value="o">Other / business</option></select></label>
        <div className="sm:col-span-2 text-sm font-semibold">Old regime deductions</div>
        <Num label="80C (max 1,50,000)" value={c80} set={setC80} range={[0, 150000, 10000]} /><Num label="80D health insurance" value={d80} set={setD80} range={[0, 100000, 5000]} />
        <Num label="HRA exemption" value={hra} set={setHra} /><Num label="Home loan interest (max 2,00,000)" value={hl} set={setHl} range={[0, 300000, 10000]} />
        <Num label="Other deductions" value={other} set={setOther} />
      </section>
      <section className="card">
        <div className="grid gap-3 sm:grid-cols-2">
          {[["New regime", nw], ["Old regime", od]].map(([n, x]) => (
            <div key={n} className={`rounded-2xl border p-4 ${better === n ? "border-accent" : "border-line"}`}>
              <div className="mb-2 flex items-center justify-between font-bold">{n}{better === n && <span className="rounded-full bg-accent/20 px-2 py-0.5 text-xs text-accent">Lower tax</span>}</div>
              <div className="grid gap-1 text-sm"><div className="flex justify-between"><span className="text-dim">Taxable income</span><span>{fmt(x.ti)}</span></div><div className="flex justify-between"><span className="text-dim">Tax after rebate</span><span>{fmt(x.tax)}</span></div><div className="flex justify-between"><span className="text-dim">Cess (4%)</span><span>{fmt(x.cess)}</span></div><div className="flex justify-between border-t border-line pt-1 text-base font-extrabold"><span>Total tax</span><span>{fmt(x.total)}</span></div></div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-dim">New regime: nil to 4L, then 5%, 10%, 15%, 20%, 25%, 30% in 4L steps, standard deduction 75,000, rebate up to 60,000 for taxable income up to 12L with marginal relief just above. Old regime: nil to 2.5L, 5%, 20%, 30%, standard deduction 50,000, rebate 12,500 up to 5L. Assumes a resident individual under 60. Surcharge for very high incomes is not modelled. This is an estimate, not tax advice; check incometax.gov.in.</p>
      </section>
      <Head eyebrow="GST" title="GST calculator" sub="Common slabs after the 2025 GST rationalisation: 5%, 18% and 40% (plus 0% and special rates)." />
      <section className="card grid gap-3 sm:grid-cols-3">
        <Num label="Amount" value={amt} set={setAmt} />
        <label className="lbl">GST rate<select value={custom?"custom":rate} onChange={e=>{setCustom(e.target.value==="custom");setRate(e.target.value==="custom"?"":Number(e.target.value))}}>{[0, 5, 18, 40].map((x) => <option key={x} value={x}>{x}%</option>)}<option value="custom">Custom</option></select></label>
        {custom && <Num label="Rate % (custom)" value={rate} set={setRate} />}
        <label className="lbl sm:col-span-3">Mode<select value={mode} onChange={(e) => setMode(e.target.value)}><option value="add">Add GST to amount (exclusive)</option><option value="remove">Remove GST from amount (inclusive)</option></select></label>
        <Stat label="Base amount" value={fmt(base)} /><Stat label={`GST (CGST ${fmt(gst / 2)} + SGST ${fmt(gst / 2)})`} value={fmt(gst)} /><Stat label="Total" value={fmt(base + gst)} tone="text-accent" />
      </section>
    </div>
  );
}

/* ---------- SIP & Mutual Funds ---------- */
export function Sip() {
  const { fmt } = useData();
  const [type, setType] = useState("sip");
  const [amount, setAmount] = useState(10000);
  const [rate, setRate] = useState(12);
  const [years, setYears] = useState(10);
  const [step, setStep] = useState(0);
  const valid=amount>0 && rate!=="" && rate>=0 && rate<=100 && years>=1 && years<=100 && Number.isInteger(+years) && (type==="lump" || (step>=0 && step<=100));
  const res = useMemo(() => {
    if(!valid)return {rows:[],inv:0,bal:0};
    const i = num(rate) / 1200, rows = [];
    let bal = 0, inv = 0, m = num(amount);
    if (type === "lump") { for (let y = 1; y <= Math.min(100,num(years)); y++) rows.push({ y, inv: num(amount), bal: num(amount) * Math.pow(1 + num(rate) / 100, y) }); return { rows, inv: num(amount), bal: rows.length ? rows[rows.length - 1].bal : num(amount) }; }
    for (let y = 1; y <= Math.min(100,num(years)); y++) { for (let k = 0; k < 12; k++) { bal = (bal + m) * (1 + i); inv += m; } rows.push({ y, inv, bal }); m *= 1 + num(step) / 100; }
    return { rows, inv, bal };
  }, [type, amount, rate, years, step]);
  return (
    <div className="mx-auto max-w-3xl">
      <Head eyebrow="Invest" title="SIP & Mutual Funds" sub="Projection at a constant assumed return. Actual market returns vary and are not guaranteed." />
      <section className="card grid gap-3 sm:grid-cols-2">
        <label className="lbl sm:col-span-2">Type<select value={type} onChange={(e) => setType(e.target.value)}><option value="sip">Monthly SIP</option><option value="lump">Lumpsum</option></select></label>
        <Num label={type === "sip" ? "Monthly investment" : "Lumpsum amount"} value={amount} set={setAmount} range={type === "sip" ? [500, 100000, 500] : [10000, 5000000, 10000]} />
        <Num label="Expected return (% per year)" value={rate} set={setRate} range={[1, 30, 0.5]} />
        <Num label="Time (years)" value={years} set={setYears} range={[1, 40, 1]} min={1} step={1} />
        {type === "sip" && <Num label="Yearly step-up (%)" value={step} set={setStep} range={[0, 20, 1]} hint="Increase the SIP by this much each year." />}
      </section>
      {!valid?<p className="card text-warn" role="alert">Use a positive amount, 1–100 whole years and rates from 0 to 100%.</p>:<section className="card">
        <div className="mb-4 grid gap-3 sm:grid-cols-3"><Stat label="Invested" value={fmt(res.inv)} /><Stat label="Estimated returns" value={fmt(res.bal - res.inv)} tone="text-ok" /><Stat label="Total value" value={fmt(res.bal)} tone="text-accent" /></div>
        {res.rows.length > 0 && <GrowthChart rows={res.rows} fmt={fmt} />}
      </section>}
    </div>
  );
}

/* ---------- Loan & EMI ---------- */
export {default as Loan} from "./LoanPlanner";

/* ---------- Savings: FD & RD ---------- */
export function Savings() {
  const { fmt } = useData();
  const [tab, setTab] = useState("fd");
  const [P, setP] = useState(100000);
  const [rate, setRate] = useState(7);
  const [years, setYears] = useState(5);
  const [freq, setFreq] = useState(4);
  const [dep, setDep] = useState(5000);
  const [months, setMonths] = useState(60);
  const valid=rate!==""&&rate>=0&&rate<=100&&(tab==="fd"?P>0&&years>0&&years<=100:dep>0&&Number.isInteger(+months)&&months>=1&&months<=1200);
  const fd = num(P) * Math.pow(1 + num(rate) / 100 / freq, freq * num(years));
  let rd = 0; for (let k = 1; k <= Math.min(1200,num(months)); k++) rd += num(dep) * Math.pow(1 + num(rate) / 400, (4 * (num(months) - k + 1)) / 12);
  const invested = tab === "fd" ? num(P) : num(dep) * num(months), maturity = tab === "fd" ? fd : rd;
  return (
    <div className="mx-auto max-w-3xl">
      <Head eyebrow="Deposits" title="Savings, FD & RD" sub="Maturity estimates. Banks may compute interest slightly differently." />
      <div className="mb-3 flex gap-1.5"><button className={`pill border border-line ${tab === "fd" ? "pill-on" : ""}`} onClick={() => setTab("fd")}>Fixed Deposit</button><button className={`pill border border-line ${tab === "rd" ? "pill-on" : ""}`} onClick={() => setTab("rd")}>Recurring Deposit</button></div>
      <section className="card grid gap-3 sm:grid-cols-2">
        {tab === "fd" ? (<><Num label="Deposit amount" value={P} set={setP} range={[10000, 5000000, 10000]} /><Num label="Interest rate (% per year)" value={rate} set={setRate} range={[1, 20, 0.1]} /><Num label="Tenure (years)" value={years} set={setYears} range={[1, 10, 1]} /><label className="lbl">Compounding<select value={freq} onChange={(e) => setFreq(Number(e.target.value))}><option value={4}>Quarterly</option><option value={12}>Monthly</option><option value={2}>Half-yearly</option><option value={1}>Yearly</option></select></label></>)
          : (<><Num label="Monthly deposit" value={dep} set={setDep} range={[500, 100000, 500]} /><Num label="Interest rate (% per year)" value={rate} set={setRate} range={[1, 20, 0.1]} /><Num label="Tenure (months)" value={months} set={setMonths} range={[6, 120, 6]} step={1} /></>)}
      </section>
      {!valid?<p className="card text-warn" role="alert">Check your deposit, annual rate (0–100%) and duration (up to 100 years, whole months for RD).</p>:<section className="card grid gap-3 sm:grid-cols-3"><Stat label="Total deposited" value={fmt(invested)} /><Stat label="Interest earned" value={fmt(maturity - invested)} tone="text-ok" /><Stat label="Maturity value" value={fmt(maturity)} tone="text-accent" /></section>}
    </div>
  );
}
