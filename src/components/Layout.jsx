import { useEffect, useRef, useState } from "react";
import { BarChart3, CalendarClock, Compass, Eye, EyeOff, FileText, HelpCircle, Landmark, LayoutGrid, ListTodo, Menu, Moon, PiggyBank, Plus, ReceiptText, ScanLine, Settings, Sparkles, Sun, TrendingUp, Users, Wallet } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { useData } from "../useData";
import { useGroupSync } from "../sync/useGroupSync";
import { applyRecurring } from "../utils";
import { runAutoBackup } from "../backup";
import { useTheme } from "../theme";
import AddModal from "./AddModal";
import Modal from "./Modal";
import { LockScreen, clearPin, lockEnabled } from "./AppLock";
import AdvisorLauncher from "../advisor/AdvisorLauncher";
import Logo from "./Logo";

export const TOOLS = [
  ["scan", "Scan Receipts", "Read amount, date & category from an image", ScanLine, "text-rose-400"],
  ["tasks", "To-Do & Reminders", "Custom lists, grocery & financial tasks", ListTodo, "text-teal-400"],
  ["split", "Split Bills & Groups", "Shared expenses & settlement manager", Users, "text-indigo-400"],
  ["tax", "Income Tax & GST", "AY 2026-27 slabs & GST calculator", FileText, "text-emerald-400"],
  ["sip", "SIP & Mutual Funds", "Systematic investment & compounding growth", TrendingUp, "text-sky-400"],
  ["loan", "Loan & EMI", "Home, car & personal loan amortization", Landmark, "text-amber-400"],
  ["savings", "Savings, FD & RD", "Fixed & recurring deposit interest growth", PiggyBank, "text-rose-400"],
  ["hub", "Financial Hub", "All tools, guides & financial resources", Compass, "text-purple-400"],
];
const MORE = [
  ["split", "Split Bills & Groups", "Shared expenses, who spent what", Users, "text-indigo-400"],
  ["insights", "Insights", "Spending analytics", BarChart3, "text-teal-400"],
  ["budgets", "Budgets", "Category limits and savings goal", PiggyBank, "text-amber-400"],
  ["accounts", "Accounts", "Balances and transfers", Wallet, "text-sky-400"],
  ["scheduled", "Scheduled", "Repeating transactions", CalendarClock, "text-indigo-400"],
  ["scan", "Scan Receipts", "Photo, other languages, AI reading", ScanLine, "text-rose-400"],
  ["settings", "Settings", "Appearance, security, backup", Settings, "text-dim"],
  ["help", "Help", "Guide and FAQ", HelpCircle, "text-teal-400"],
];

export default function Layout({ page, children }) {
  const { user, logout } = useAuth();
  const { data, update } = useData();
  useGroupSync(user.id, data, update, page);
  const { theme, setTheme } = useTheme();
  const [more, setMore] = useState(false);
  const [adding, setAdding] = useState(false);
  const [locked, setLocked] = useState(() => lockEnabled());
  const hiddenAt = useRef(0), dataRef = useRef(data);
  dataRef.current = data;

  useEffect(() => {
    const onAdd = (e) => {if(!user.mustChange)setAdding(e.detail ? { prefill: e.detail } : true);};
    const onEdit = e => {if(!user.mustChange&&e.detail?.id)setAdding({tx:e.detail});};
    window.addEventListener("app:edit",onEdit);
    window.addEventListener("app:add", onAdd);
    return () => {window.removeEventListener("app:add", onAdd);window.removeEventListener("app:edit",onEdit);};
  }, [user.mustChange]);
  useEffect(() => { update((d) => applyRecurring(d)); }, [update]);
  useEffect(()=>{window.scrollTo({top:0,left:0,behavior:"instant"});},[page,user.id]);
  useEffect(() => {
    const onVis = () => {
      if (document.hidden) { hiddenAt.current = Date.now(); if (dataRef.current.autoBackup) runAutoBackup(user.id, dataRef.current); }
      else if (hiddenAt.current && lockEnabled() && Date.now() - hiddenAt.current > 30000) setLocked(true);
    };
    document.addEventListener("visibilitychange", onVis);
    if (dataRef.current.autoBackup) runAutoBackup(user.id, dataRef.current);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, [user.id]);

  const nav = [["dashboard", "Dashboard", LayoutGrid], ["records", "Records", ReceiptText], ["split", "Split", Users], ["insights", "Insights", BarChart3], ["budgets", "Budgets", PiggyBank], ["accounts", "Accounts", Wallet], ["scheduled", "Scheduled", CalendarClock], ["scan", "Scan", ScanLine]];
  const inMore = !["dashboard", "records", "scan", "split"].includes(page);
  const openAI=()=>window.dispatchEvent(new CustomEvent("advisor:open"));
  const tab = (key, label, Icon) => (
    <a key={key} href={`#${key}`} aria-current={page === key ? "page" : undefined} className={`flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-semibold ${page === key ? "text-accent" : "text-dim"}`}><span className={`grid h-7 w-12 place-items-center rounded-full transition ${page === key ? "bg-accent/15" : ""}`}><Icon size={20} /></span>{label}</a>
  );
  const row = ([key, title, sub, Icon, color]) => (
    <a key={key} href={`#${key}`} onClick={() => setMore(false)} className="flex items-center gap-3 rounded-xl p-2.5 transition hover:bg-panel2">
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-panel2"><Icon size={19} className={color} /></span>
      <span><span className="block text-sm font-semibold">{title}</span><span className="block text-xs text-dim">{sub}</span></span>
    </a>
  );

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only z-50 rounded-lg bg-accent px-3 py-2 font-semibold text-app focus:not-sr-only focus:fixed focus:left-3 focus:top-3">Skip to content</a>
      <header className="no-print sticky top-0 z-40 border-b border-line/70 bg-app/80 backdrop-blur-xl" style={{ paddingTop: "env(safe-area-inset-top)" }}>
        <div className="mx-auto flex max-w-[1600px] items-center justify-between gap-3 px-4 py-2.5">
          <a href="#dashboard" className="flex shrink-0 items-center gap-2.5" aria-label="SpendSense home">
            <Logo size={36} className="drop-shadow-[0_6px_14px_rgba(99,84,240,.45)]" />
            <span className="text-lg font-extrabold tracking-tight">Spend<span className="bg-gradient-to-r from-violet-400 to-teal-300 bg-clip-text text-transparent">Sense</span></span>
          </a>
          <div className="hidden text-sm font-semibold text-dim lg:block">{nav.find(n=>n[0]===page)?.[1]||MORE.find(n=>n[0]===page)?.[1]||TOOLS.find(n=>n[0]===page)?.[1]||"Profile"}</div>
          <div className="flex items-center gap-1.5 text-sm">
            <button className="btn inline-flex items-center gap-1.5" aria-label="Add transaction" disabled={user.mustChange} onClick={() => setAdding(true)}><Plus size={16} /> <span className="hidden sm:inline">Add</span></button>
            <button className="rounded-xl p-2 text-dim hover:bg-panel2 hover:text-main lg:hidden" aria-label="Open menu" onClick={() => setMore(true)}><Menu size={18} /></button>
            <button className="rounded-xl p-2 text-dim hover:bg-panel2 hover:text-main" aria-label={data.privacy ? "Show amounts" : "Hide amounts"} aria-pressed={!!data.privacy} onClick={() => update((d) => ({ ...d, privacy: !d.privacy }))}>{data.privacy ? <EyeOff size={18} /> : <Eye size={18} />}</button>
            <button className="hidden sm:block rounded-xl p-2 text-dim hover:bg-panel2 hover:text-main" aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"} onClick={() => setTheme(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button>
            <a href="#profile" className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-accent/40 to-accent/10 font-bold text-accent ring-1 ring-accent/30" aria-label="Open profile">{user.name[0]?.toUpperCase()}</a>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-[1600px] lg:grid lg:grid-cols-[220px_minmax(0,1fr)]">
      <aside className="no-print hidden lg:block border-r border-line min-h-[calc(100vh-65px)] bg-panel/50 px-3 py-5">
        <nav aria-label="Main menu" className="sticky top-24 grid gap-1">
          {nav.map(([key,label,Icon])=><a key={key} href={`#${key}`} aria-current={page===key?"page":undefined} className={`flex items-center gap-3 p-3 rounded-xl text-sm font-semibold ${page===key?"bg-accent/15 text-accent":"text-dim hover:bg-panel2 hover:text-main"}`}><Icon size={19}/>{label}</a>)}
          <button onClick={openAI} className="flex items-center gap-3 rounded-xl p-3 text-sm font-semibold text-accent hover:bg-panel2"><Sparkles size={19}/> Ask AI</button>
          <button onClick={()=>setMore(true)} className="flex items-center gap-3 rounded-xl p-3 text-sm font-semibold text-dim hover:bg-panel2"><Menu size={19}/> All tools</button>
          <a href="#profile" className="flex items-center gap-3 rounded-xl p-3 text-sm font-semibold text-dim hover:bg-panel2"><Settings size={19}/> Profile & security</a>
        </nav>
      </aside>
      <main id="main" className="w-full min-w-0 max-w-6xl mx-auto px-4 pb-32 pt-6 lg:pb-16"><div key={page} className="page-enter">{children}</div></main>
      </div>

      <nav aria-label="Mobile" className="no-print fixed inset-x-3 z-40 rounded-3xl border border-line bg-panel/90 shadow-2xl shadow-black/40 backdrop-blur-xl lg:hidden" style={{ bottom: "calc(env(safe-area-inset-bottom) + 10px)" }}>
        <div className="mx-auto grid max-w-md grid-cols-5 items-center">
          {tab("dashboard", "Home", LayoutGrid)}
          {tab("records", "Records", ReceiptText)}
          <a href="#scan" aria-label="Scan receipt" aria-current={page==="scan"?"page":undefined} className="flex flex-col items-center gap-0.5 py-1.5 text-[11px] text-accent font-semibold"><span className="grid h-10 w-12 place-items-center rounded-2xl bg-accent text-app"><ScanLine size={23}/></span>Scan</a>
          {tab("split", "Split", Users)}
          <button onClick={openAI} className="flex flex-col items-center gap-0.5 py-1.5 text-[11px] font-semibold text-dim"><span className="grid h-7 w-12 place-items-center"><Sparkles size={20}/></span>AI</button>
        </div>
      </nav>

      {!user.mustChange && <AdvisorLauncher key={user.id} page={page} hideLauncher />}
      {adding && <AddModal {...(adding.tx?{tx:adding.tx}:{})} {...(adding.prefill ? { prefill: adding.prefill } : {})} onClose={() => setAdding(false)} />}
      {more && (
        <Modal title="More" onClose={() => setMore(false)}>
          <div className="eyebrow mb-1 px-2">Money</div>
          {MORE.map(row)}
          <div className="eyebrow mb-1 mt-3 px-2">Tools</div>
          {TOOLS.filter((t) => t[0] !== "scan" && t[0] !== "split").map(row)}
        </Modal>
      )}
      {locked && <LockScreen onUnlock={() => setLocked(false)} onForgot={() => { clearPin(); setLocked(false); logout(); }} />}
    </div>
  );
}
