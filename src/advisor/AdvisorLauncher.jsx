import {review} from "./review";
import { useEffect, useRef, useState } from "react";
import { Calculator, Mic, Send, Settings, ShieldCheck, Sparkles, Trash2, Volume2, VolumeX, X } from "lucide-react";
import { useAuth } from "../auth/AuthContext";
import { getAudit } from "../auth/store";
import { useData } from "../useData";
import { DISCLAIMER, MAX_LEN, REFUSALS, checkInput, checkOutput, checkSafety, redact } from "../../shared/guardrail";
import { answer, buildStats, quick } from "./local";
import { registerBlock } from "./service";
import { advancedCalculation } from "./advanced";
import { privateHelp } from "./privateHelp";
import { modelStatus, prepareModel, localModelAnswer } from "./localModel";
import { readChat, writeChat, clearStoredChat } from "./chatStore";
import { uid } from "../utils";
import { useOptions } from "../options";
import { appData, appGuide, draftAction } from "./appTools";
import { transactionIntent } from "./intent";
import { educational } from "./education";
import { listenOnce, speechSupported } from "../speech";
import { calculate, cardText } from "./calc";
import { askData } from "./data";
import { localVoice, setSpeakPref, speak, speakPref, stopSpeaking } from "./voice";
import Logo from "../components/Logo";

// A calculator result: title, rows, optional note.
function CalcCard({ c }) {
  return (
    <div className="min-w-0 w-full">
      <div className="mb-1.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-accent"><Calculator size={13} /> {c.title}</div>
      <dl className="grid gap-1">
        {c.rows.map(([k, v], i) => <div key={i} className={`flex items-baseline justify-between gap-4 ${i === 0 ? "text-base" : "text-sm"}`}><dt className="text-dim">{k}</dt><dd className={`text-right font-bold ${i === 0 || /total|maturity|value|pay|result|each/i.test(k) ? "text-main" : ""}`}>{v}</dd></div>)}
      </dl>
      {c.note && <p className="mt-2 text-[11px] leading-snug text-dim">{c.note}</p>}
    </div>
  );
}
const SKILLS = [
  ["Monthly review","Show my monthly review"], ["Check records","Find duplicate expenses"],
  ["Ask about your money", "How much did I spend on food this month?"],
  ["Scientific calculator", "sqrt(144) + 2^3"],
  ["Finance calculator", "EMI for 5 lakh at 9% for 3 years"],
  ["Say it, we log it", "Add coffee 120"],
  ["Groups and accounts", "Show my group balances"],
  ["Financial health", "Show my financial health"],
  ["Matrix calculator", "determinant [[1,2],[3,4]]"],
  ["Compare loans", "Compare EMI 5 lakh at 9% for 3 years vs 8% for 4 years"],
  ["Fix an issue", "Fix Google sign-in error"],
];

const PROMPTS = {
  dashboard: ["How can I stay within my budget this month?", "Where can I cut my spending?", "How much should I save each month?"],
  insights: ["Which category should I reduce first?", "Give me a savings plan", "How can I spend less on my top category?"],
  scan: ["How can I keep track of small cash expenses?", "How do I spend less on shopping?"],
  tax: ["Which tax-saving options should I consider?", "Old or new regime: what should I think about?"],
  sip: ["How much should I invest each month?", "How do I pick an SIP amount I can keep up?"],
  loan: ["How can I repay my loan faster?", "Should I prepay my loan or invest?"],
  savings: ["FD or RD: how do I decide?", "How big should my emergency fund be?"],
  split: ["How can I split bills fairly and save money?"],
  tasks: ["Which money tasks should I do every month?"],
  settings: ["How should I set my monthly budget?"],
  records: ["Where is most of my money going?", "How can I spend less on small purchases?"],
  budgets: ["How should I set my category budgets?", "How do I stick to my budget?"],
  accounts: ["How should I split money across my accounts?", "How much should I keep in savings?"],
  scheduled: ["Which bills should I automate?", "How do I cut my subscriptions?"],
};
const QUICK = [["daily", "Daily average spending"], ["predict", "End of month prediction"], ["alert", "Overspending alert level"], ["saving", "Saving target suggestion"]];
const DEFAULT_PROMPTS = ["How can I save more money?", "How can I cut my spending?", "How do I build an emergency fund?"];
export default function AdvisorLauncher({ page }) {
  const { user, can, log } = useAuth();
  const { data, fmt, update: updateData } = useData();
  const [open, setOpen] = useState(false);
  const [msgs, setMsgs] = useState(()=>readChat(user.id));
  useEffect(()=>{writeChat(user.id,msgs);},[user.id,msgs]);
  const [model,setModel] = useState("checking");
  useEffect(()=>{modelStatus().then(setModel);},[]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState("chat");
  const [test, setTest] = useState("");
  const { opts } = useOptions();
  const [canSpeak, setCanSpeak] = useState(false);
  const [listening, setListening] = useState(false);
  const [speakOn, setSpeakOn] = useState(speakPref);
  useEffect(() => { speechSupported().then(setCanSpeak); }, []);
  const toggleSpeak = () => { const n = !speakOn; if(n&&!localVoice()){push({role:"bot",kind:"answer",source:"on-device",text:"No installed local voice for this language. Spoken answers are disabled to protect privacy."});return;} setSpeakOn(n); setSpeakPref(n); if (!n) stopSpeaking(); };
  const say = (t, spoken) => { if (spoken || speakOn) speak(t); };
  const listen = async () => {
    if (listening || busy) return;
    stopSpeaking(); setListening(true);
    const r = await listenOnce();
    setListening(false);
    if (r.text) ask(r.text, { spoken: true });
    else if (r.error) push({ role: "bot", kind: "blocked", text: r.error });
  };
  const pending = useRef(null), lastNumber = useRef(undefined), lastData = useRef(""), usedActions = useRef(new Set()), asking = useRef(false);
  const result = (text, details = {}) => ({kind:details.kind||"answer",speak:text,msg:{role:"bot",kind:"answer",source:"on-device",text,...details}});
  const runTool = (q) => {
    const help=privateHelp(q,data,fmt); if(help)return result(help);
    const report=review(q,data,fmt); if(report)return result(report);
    const follow = lastData.current && /^(?:and\s+)?(?:today|yesterday|last week|this week|last month|this month|this year|(?:last|past) \d+ days?)\??$/i.test(q);
    const query = follow ? lastData.current.replace(/\b(?:today|yesterday|last week|this week|last month|this month|this year|(?:last|past) \d+ days?)\b/gi,"").trim()+" "+q : q;
    const action=draftAction(query,data,opts);
    if(action){pending.current=null;return result(action.type==="task"?`Add task “${action.text}”${action.due?" due "+action.due:""}?`:`Set ${action.type==="budget"?"your monthly budget":action.type==="catBudget"?"your "+action.category+" budget":"your savings target"} to ${fmt(action.amount)}?`,{action,kind:"confirm"});}
    const g=appGuide(query);
    if(g){pending.current=null;return result(g.text,{page:g.page});}
    if(pending.current){const draft=transactionIntent(q,opts,data,pending.current);pending.current=null;if(draft?.kind==="draft"){window.dispatchEvent(new CustomEvent("app:add",{detail:draft.prefill}));const p=draft.prefill;return result(`Draft ready: ${fmt(p.amount)} · ${p.note||p.category}. Review and tap Save.`);}}
    const c=advancedCalculation(query,fmt)||calculate(query,fmt,lastNumber.current);
    if(c){pending.current=null;if(Number.isFinite(c.value))lastNumber.current=c.value;return {kind:"calc",speak:cardText(c),msg:{role:"bot",kind:"calc",source:"on-device",card:c,text:cardText(c)}};}
    const tx=transactionIntent(query,opts,data);
    if(tx?.kind==="draft"){
      pending.current=null;const p=tx.prefill;
      window.dispatchEvent(new CustomEvent("app:add",{detail:p}));
      return result(`I opened the Add form with ${fmt(p.amount)}${p.category?" · "+p.category:""}${p.note?" · "+p.note:""}. Review it and tap Save.`);
    }
    if(tx?.kind==="clarify"){pending.current=tx.pending||null;return result(tx.text);}
    const d=appData(query,data,user,fmt)||askData(query,data,fmt);
    if(d){pending.current=null;lastData.current=query;return result(d,{kind:"data"});}
    return null;
  };
  const confirmAction = (m, accept) => {
    if(usedActions.current.has(m.id))return; usedActions.current.add(m.id);
    if(accept){
      const a=m.action;
      updateData(d=>a.type==="task"?{...d,tasks:[...d.tasks,{id:uid(),list:d.taskLists.includes(a.list)?a.list:d.taskLists[0]||"To-Do",text:a.text,due:a.due,done:false}]}:a.type==="catBudget"?{...d,catBudgets:{...d.catBudgets,[a.category]:a.amount}}:{...d,[a.type]:a.amount});
      log("ai.confirm",a.type);
    }
    setMsgs(list=>list.map(x=>x.id===m.id?{...x,done:accept?"Saved":"Cancelled"}:x));
  };
  const clearChat=()=>{setMsgs([]);pending.current=null;lastData.current="";lastNumber.current=undefined;clearStoredChat(user.id);usedActions.current.clear();};
  const endRef = useRef(), inputRef = useRef(), askRef = useRef();
  const admin = can("ai:use");

  const push = (m) => setMsgs((l) => [...l, { id: uid(), ...m }]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "end" }); }, [msgs, busy, open]);
  useEffect(() => { if (open && view === "chat") inputRef.current?.focus(); }, [open, view]);
  useEffect(() => {
    const onOpen = (e) => { setOpen(true); setView("chat"); modelStatus().then(setModel); if (e.detail?.prompt) setTimeout(() => askRef.current?.(e.detail.prompt, { spoken: !!e.detail.spoken }), 50); };
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("advisor:open", onOpen); window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("advisor:open", onOpen); window.removeEventListener("keydown", onKey); };
  }, []);

  async function ask(raw, o = {}) {
    const q = String(raw ?? text).trim();
    if (asking.current || !q) return;
    push({role:"user",text:redact(q.slice(0,MAX_LEN)).text}); setText("");
    const safety=checkSafety(q);
    if(!safety.ok){push({role:"bot",kind:"blocked",text:safety.message});log("ai.blocked",safety.category);if(["injection","harmful"].includes(safety.category))registerBlock();return;}
    const inputCheck=checkInput(q);
    if(!inputCheck.ok&&inputCheck.category==="action"){push({role:"bot",kind:"blocked",text:inputCheck.message});return;}
    const tool=runTool(safety.text);
    if(tool){push(tool.msg);say(tool.speak,o.spoken);log("ai.ask",`tool:${tool.kind}`);return;}
    const g=checkInput(q);
    if(!g.ok&&g.category!=="off_topic"){push({role:"bot",kind:"blocked",text:g.message});log("ai.blocked",g.category);return;}
    if(g.intent==="greeting")return push({role:"bot",kind:"answer",source:"on-device",text:"Hi! Ask me about finance, maths, your records or any SpendSense tool. General questions are also supported when the optional on-device model is ready."});
    const safe=redact(safety.text).text;
    const known=educational(safe);
    if(known&&!/on-device language model/.test(known)){push({role:"bot",kind:"answer",source:"on-device",text:known});say(known,o.spoken);log("ai.ask","tool:education");return;}
    asking.current=true;setBusy(true);
    try{
      let reply=null,source="on-device",note="";
      // Reliable calculations and actual record lookups always win over model guesses.
      if(/\b(?:budget|save|saving|spend|expense|debt|loan|emi|invest|sip|tax|insurance|income|interest|fd|rd|credit|emergency|retire)\b/i.test(safe)){
        if(/\b(?:how|should|plan|ideas|tips|recommend|suggest|advice|best)\b/i.test(safe))reply=answer(safe,buildStats(data),fmt);
      }
      if(!reply){
        reply=await localModelAnswer(safe);
        if(reply){source="local-model";note="Generated on this device. Verify facts and numerical results; no live information or account access.";}
      }
      if(!reply&&known)reply=known;
      if(!reply)reply="I couldn't confidently answer that with the installed offline tools. Try a more specific question, enter your figures, or check Advisor settings for the optional on-device language model. I will never send your question to a cloud service.";
      if(/\b(invest\w*|sip|stocks?|mutual funds?|prepay|portfolio|retire|deposit)\b/i.test(safe)&&!/I'm not a financial advisor/i.test(reply))reply="I'm not a financial advisor. "+reply;
      const out=checkOutput(reply);
      push({role:"bot",kind:"answer",source,note,advice:true,text:out.ok?out.text:REFUSALS.unavailable});
      say(out.ok?out.text:REFUSALS.unavailable,o.spoken);log("ai.ask",source);
    }finally{asking.current=false;setBusy(false);}
  }
  askRef.current = ask;
  const quickAsk = (kind, label) => {
    push({ role: "user", text: label });
    push({ role: "bot", kind: "answer", source: "on-device", text: quick(kind, buildStats(data), fmt) });
    log("ai.ask", `quick:${kind}`);
  };

  const runTest = async () => {
    if(busy)return;
    setBusy(true);setTest("Preparing local model…");
    try { const ok=await prepareModel(p=>setTest("Downloading model only: "+p+"%"));setModel(await modelStatus());setTest(ok?"Model ready. Questions stay on this device.":"Model unavailable on this device; local calculators remain ready."); }
    finally{setBusy(false);}
  };
  const blocked7d = getAudit().filter((e) => e.userId===user.id && e.action === "ai.blocked" && Date.now() - new Date(e.at) < 7 * 864e5).length;

  if (!can("ai:use")) return null;
  const chips = PROMPTS[page] || DEFAULT_PROMPTS;

  return (
    <>
      {!open && (
        <button onClick={() => { setOpen(true); }} aria-label="Open finance advisor"
          className="no-print fixed bottom-28 right-4 z-40 hidden lg:flex items-center gap-2 rounded-full bg-gradient-to-br from-violet-500 via-indigo-500 to-teal-400 px-4 py-3 text-sm font-bold text-white shadow-xl shadow-indigo-500/40 md:bottom-6 md:right-6">
          <Sparkles size={18} /> <span className="hidden sm:inline">Ask AI</span>
        </button>
      )}
      {open && (
        <section role="dialog" aria-label="Finance advisor" className="no-print pop fixed inset-x-2 bottom-2 top-16 z-50 flex flex-col overflow-hidden rounded-2xl border border-line bg-panel shadow-2xl md:inset-auto md:bottom-6 md:right-6 md:h-[620px] md:w-[400px]">
          <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div className="flex items-center gap-2"><Logo size={32} />
              <div><div className="text-sm font-bold">SpendSense AI</div><div className="text-[11px] text-dim">{model === "available" ? "Private AI · local model ready" : "Private AI · on-device tools"}</div></div></div>
            <div className="flex items-center gap-1">
              <button className={`rounded-lg p-2 hover:bg-panel2 ${speakOn ? "text-accent" : "text-dim"}`} aria-label={speakOn ? "Turn off spoken answers" : "Turn on spoken answers"} aria-pressed={speakOn} onClick={toggleSpeak}>{speakOn ? <Volume2 size={16} /> : <VolumeX size={16} />}</button>
              {msgs.length > 0 && view === "chat" && <button className="rounded-lg p-2 text-dim hover:bg-panel2" aria-label="Clear chat" onClick={clearChat} disabled={busy}><Trash2 size={16} /></button>}
              {admin && <button className={`rounded-lg p-2 hover:bg-panel2 ${view === "settings" ? "text-accent" : "text-dim"}`} aria-label="Advisor settings" onClick={() => setView(view === "chat" ? "settings" : "chat")}><Settings size={16} /></button>}
              <button className="rounded-lg p-2 text-dim hover:bg-panel2" aria-label="Close advisor" onClick={() => setOpen(false)}><X size={18} /></button>
            </div>
          </header>

          {view === "settings" ? (
            <div className="grid flex-1 content-start gap-3 overflow-y-auto p-4 text-sm">
              <div className="rounded-2xl border border-line bg-panel2 p-4"><div className="flex items-center gap-2 font-semibold text-ok"><ShieldCheck size={18}/> Local-only mode</div><p className="mt-2 text-xs text-dim">No cloud advisor, API keys, server URLs or record uploads. Your chat history is stored in this profile on this device. Use Clear chat to remove it.</p></div>
              <div className="rounded-2xl border border-line p-4"><h3 className="font-semibold">On-device language model</h3><p className="mt-2 text-xs text-dim">{model==="available"?"Ready: your device can generate general answers offline.":model==="unavailable"?"Not supported on this browser or device. All built-in finance, record and maths tools still work.":"Optional model setup may require downloading model files. No questions or records are included in the download."}</p>
              {model!=="available"&&model!=="unavailable"&&<button className="btn mt-3" disabled={busy} onClick={runTest}>Prepare local model</button>}
              {test&&<p role="status" className="mt-2 text-xs text-dim">{test}</p>}</div>
              <p className="text-xs text-dim">Local model answers may be inaccurate. Use the exact calculators for finance and maths. No live data access. Blocked requests in the last 7 days: {blocked7d}.</p>
            </div>
          ) : (
            <>
              <div className="flex items-start gap-2 border-b border-line bg-panel2/50 px-4 py-2 text-xs text-dim"><ShieldCheck size={14} className="mt-0.5 shrink-0 text-accent" /> Private workspace · Questions, records and calculations stay on this device. Changes require confirmation.</div>
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {msgs.length === 0 && (
                  <div>
                    <div className="mb-3 rounded-2xl bg-gradient-to-br from-violet-500/15 to-teal-400/10 p-3 text-sm">Hi {user.name.split(" ")[0]}! Calculate, review your money, solve a problem or ask how to use SpendSense.</div>
                    <div className="grid grid-cols-2 gap-2">{SKILLS.map(([t, ex]) => <button key={t} onClick={() => ask(ex)} className="rounded-2xl border border-line bg-panel2/60 p-3 text-left transition hover:border-accent/60"><div className="text-xs font-bold text-accent">{t}</div><div className="mt-1 text-xs text-dim">"{ex}"</div></button>)}</div>
                  </div>
                )}
                {msgs.map((m) => (
                  <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex"}>
                    <div className={`max-w-[90%] min-w-0 break-words whitespace-pre-wrap rounded-2xl px-3 py-2 text-sm ${m.role === "user" ? "bg-accent text-app" : m.kind === "blocked" ? "border border-warn/40 bg-warn/10 text-warn" : "bg-panel2"}`}>
                      {m.kind === "blocked" && <ShieldCheck size={14} className="mb-0.5 mr-1 inline" />}{m.kind === "calc" ? <CalcCard c={m.card} /> : m.text}
                      {m.page && <button className="ghost mt-2" onClick={()=>{window.location.hash=m.page;setOpen(false);}}>Open screen</button>}
                      {m.action && <div className="mt-2 flex gap-2">{m.done?<span className="text-xs font-bold text-ok">{m.done}</span>:<><button className="btn" onClick={()=>confirmAction(m,true)}>Confirm</button><button className="ghost" onClick={()=>confirmAction(m,false)}>Cancel</button></>}</div>}
                      {m.note && <div className="mt-2 text-[11px] text-dim">{m.note}</div>}
                      {m.kind === "answer" && m.role === "bot" && (m.source !== "on-device" || m.advice) && <div className="mt-2 text-[10px] text-dim">{DISCLAIMER}</div>}
                    </div>
                  </div>
                ))}
                {busy && <div className="text-sm text-dim">Thinking…</div>}
                <div ref={endRef} />
              </div>
              <div className="flex gap-1.5 overflow-x-auto px-4 pb-2" aria-label="Instant insights">
                {QUICK.map(([k, l]) => <button key={k} disabled={busy} onClick={() => quickAsk(k, l)} className="shrink-0 rounded-full bg-accent px-3 py-1.5 text-xs font-bold text-app">{l}</button>)}
              </div>
              <div className="flex gap-1.5 overflow-x-auto px-4 pb-2">
                {chips.map((c) => <button key={c} onClick={() => ask(c)} disabled={busy} className="shrink-0 rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-dim hover:border-accent hover:text-main">{c}</button>)}
              </div>
              <form className="flex items-center gap-2 border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); ask(); }}>
                <input ref={inputRef} value={text} maxLength={MAX_LEN} onChange={(e) => setText(e.target.value)} placeholder={listening ? "Listening…" : "Ask about money, maths or the app…"} aria-label="Your question" />
                {canSpeak && <button type="button" onClick={listen} aria-label="Speak your question" className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${listening ? "animate-pulse bg-danger text-white" : "bg-panel2 text-accent"}`}><Mic size={18} /></button>}
                <button className="btn !px-3" aria-label="Send" disabled={busy || !text.trim()}><Send size={16} /></button>
              </form>
            </>
          )}
        </section>
      )}
    </>
  );
}
