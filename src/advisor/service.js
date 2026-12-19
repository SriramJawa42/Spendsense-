import { isNative } from "../native";

const CFG = "finexpenser:advisor-config";
const BLOCKS = "finexpenser:advisor-blocks";
const LOCK = "finexpenser:advisor-lock";
export const defaultConfig = { enabled: true, cloudAI: false, url: "", code: "", share: false, scanAI: false };

export function getConfig() {
  try { const saved = JSON.parse(localStorage.getItem(CFG) || "{}"); return { ...defaultConfig, ...saved, cloudAI: saved.cloudAI === true, scanAI: saved.scanOptInV11 === true && saved.scanAI === true }; } catch { return { ...defaultConfig }; }
}
export function saveConfig(c) { try { localStorage.setItem(CFG, JSON.stringify(c)); } catch { /* ignore */ } }

// Five blocked requests within ten minutes pauses the advisor for five minutes (stops people probing the rules).
export function registerBlock() {
  const now = Date.now();
  let list = [];
  try { list = JSON.parse(sessionStorage.getItem(BLOCKS) || "[]").filter((t) => now - t < 600000); } catch { list = []; }
  list.push(now);
  try { sessionStorage.setItem(BLOCKS, JSON.stringify(list)); } catch { /* ignore */ }
  if (list.length >= 5) { try { localStorage.setItem(LOCK, String(now + 300000)); sessionStorage.removeItem(BLOCKS); } catch { /* ignore */ } }
}
export function lockedFor() {
  try { return Math.max(0, Number(localStorage.getItem(LOCK) || 0) - Date.now()); } catch { return 0; }
}

export function advisorBase(cfg) {
  const explicit=(cfg.url||"").trim();
  if(explicit){const u=new URL(explicit);if((u.protocol!=="https:"&&!(u.protocol==="http:"&&["localhost","127.0.0.1"].includes(u.hostname)))||u.username||u.password||u.pathname!=="/"||u.search||u.hash)throw new Error("Use an HTTPS server origin.");return u.origin;}
  const shared=(localStorage.getItem("spendsense:split-server")||import.meta.env.VITE_SPLIT_SERVER_URL||"").trim();
  if(!shared)return "";
  const u=new URL(shared);
  if((u.protocol!=="https:"&&!(u.protocol==="http:"&&["localhost","127.0.0.1"].includes(u.hostname)))||u.username||u.password||u.pathname!=="/"||u.search||u.hash)throw new Error("Use an HTTPS server origin.");
  return u.origin;
}
function authHeader(base){try{const v=JSON.parse(sessionStorage.getItem("spendsense:verified-session")||"null");return v?.expires>Date.now()&&v.base===base?{"x-spendsense-session":v.session}:{};}catch{return {};}}
export async function askServer({ question, page, summary, previousQuestion, language }, cfg) {
  if (!serverPossible(cfg)) return {ok:false,error:"cloud_disabled"};
  let base;try{base=advisorBase(cfg);}catch{return {ok:false,error:"invalid_server"};}
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 55000);
  try {
    const r = await fetch(`${base}/api/advisor`, {
      method: "POST", signal: ctrl.signal,
      headers: { "content-type": "application/json", ...(cfg.code ? { "x-advisor-code": cfg.code } : {}), ...authHeader(base) },
      body: JSON.stringify({ question, page, summary, previousQuestion, language }),
    });
    const j = await r.json().catch(() => null);
    return j || { ok: false, error: "bad_response" };
  } catch { return { ok: false, error: "network" }; }
  finally { clearTimeout(timer); }
}

// The app can call the server when it is hosted with the server (website) or when a server address is set (APK).
const serverReachable = cfg => {try{return cfg.enabled && (!!advisorBase(cfg) || !isNative());}catch{return false;}};
export const serverPossible = cfg => cfg.cloudAI === true && serverReachable(cfg);
export const scanServerPossible = cfg => cfg.scanAI === true && serverReachable(cfg);

// Sends one receipt photo to the server's AI reader (only when the person has switched AI reading on).
export async function askScan(payload, cfg) {
  if (!scanServerPossible(cfg)) return {ok:false,error:"cloud_disabled"};
  let base;try{base=advisorBase(cfg);}catch{return {ok:false,error:"invalid_server"};}
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 45000);
  try {
    const r = await fetch(`${base}/api/scan`, {
      method: "POST", signal: ctrl.signal,
      headers: { "content-type": "application/json", ...(cfg.code ? { "x-advisor-code": cfg.code } : {}), ...authHeader(base) },
      body: JSON.stringify(payload),
    });
    return (await r.json().catch(() => null)) || { ok: false, error: "bad_response" };
  } catch { return { ok: false, error: "network" }; }
  finally { clearTimeout(timer); }
}
