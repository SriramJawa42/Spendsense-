import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { hashPassword, newSalt, passwordIssue } from "./crypto";
import { addAudit, getSession, getUsers, saveSession, saveUsers } from "./store";
import { dropData } from "../dataStore";
import { can as canRole } from "./permissions";
import { uid } from "../utils";
import { isNative } from "../native";
import { bioDisable, bioEnable, bioEnabledFor, bioLastUser, bioRemember, bioVerify } from "./biometric";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

const IDLE_MS = 30 * 60 * 1000;
const MAX_FAILS = 5;
const LOCK_MS = 5 * 60 * 1000;
const USERNAME_RE = /^[a-z0-9_.]{3,20}$/;
const eligible = (u) => !!(u?.phoneUid || u?.googleSub || (isNative() && u?.localProfile === true));

async function makeUser({ username, name, email, role, password, mustChange }) {
  const salt = newSalt();
  return {
    id: uid(), username: username.toLowerCase(), name, email: email || "", role, active: true,
    salt, hash: await hashPassword(password, salt), createdAt: new Date().toISOString(),
    lastLogin: null, failed: 0, lockedUntil: 0, mustChange: !!mustChange,
  };
}

import { sendCode, googleProof, endCloudSession } from "./provider";

export function AuthProvider({ children }) {
  const [users, setUsers] = useState(getUsers);
  const [sessionId, setSessionId] = useState(() => getSession()?.verified === true && Date.now()-getSession().at < IDLE_MS ? getSession().uid : null);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState("");
  const usersRef = useRef(users);
  usersRef.current = users;

  const commit = useCallback((next) => { usersRef.current = next; setUsers(next); saveUsers(next); }, []);

  const user = users.find((u) => u.id === sessionId && eligible(u) && u.active) || null;
  const userRef = useRef(user);
  userRef.current = user;

  useEffect(() => { let active=true; endCloudSession().finally(()=>{if(active)setReady(true)}); return ()=>{active=false}; }, []);
  const pending = useRef(null);

  const log = useCallback((action, detail = "") => {
    const u = userRef.current;
    addAudit({ userId: u?.id, username: u?.username || "anonymous", action, detail, ok: true });
  }, []);

  const logout = useCallback((reason) => {
    const u = userRef.current;
    if (u) addAudit({ userId: u.id, username: u.username, action: "logout", detail: reason || "Signed out", ok: true });
    void endCloudSession();
    saveSession(null);
    setSessionId(null);
    if (reason) setNotice("You were signed out because the session was idle for 30 minutes.");
  }, []);

  // Idle timeout
  useEffect(() => {
    if (!user) return undefined;
    let last = Date.now();
    const bump = () => { last = Date.now(); };
    const events = ["click", "keydown", "mousemove", "touchstart"];
    events.forEach((e) => window.addEventListener(e, bump));
    const timer = setInterval(() => { if (Date.now() - last > IDLE_MS) logout("Session expired (idle)"); }, 30000);
    return () => { events.forEach((e) => window.removeEventListener(e, bump)); clearInterval(timer); };
  }, [user?.id, logout]);

  // ---- Authentication ----
  const denied = {ok:false,error:"Check your username, email, mobile number or password."};
  function enter(u, method) {
    if (!u?.active || !eligible(u)) return denied;
    pending.current=null;
    const current={...u,failed:0,lockedUntil:0,lastLogin:new Date().toISOString()};
    const list=usersRef.current;
    commit(list.some(x=>x.id===u.id)?list.map(x=>x.id===u.id?current:x):[...list,current]);
    saveSession({uid:u.id,at:Date.now(),verified:true});
    setSessionId(u.id);
    bioRemember(u.id);
    addAudit({userId:u.id,username:u.username,action:"login",detail:method,ok:true});
    return {ok:true};
  }
  async function checkPassword(u,password) {
    if (!u?.active || u.lockedUntil>Date.now() || u.passwordEnabled===false) return false;
    if ((await hashPassword(password,u.salt))===u.hash) return true;
    const failed=(u.failed||0)+1;
    commit(usersRef.current.map(x=>x.id===u.id?{...x,failed:failed>=MAX_FAILS?0:failed,lockedUntil:failed>=MAX_FAILS?Date.now()+LOCK_MS:0}:x));
    addAudit({userId:u.id,username:u.username,action:"login",detail:"Incorrect password",ok:false});
    return false;
  }
  async function login(phone,password) {
    const u=usersRef.current.find(x=>x.passwordEnabled && ((x.phoneUid && x.phone===phone) || (x.googleSub && x.googleEmail===phone.trim().toLowerCase()) || (isNative() && x.localProfile === true && x.username===phone.trim().toLowerCase())));
    return await checkPassword(u,password)?enter(u,"Password"):denied;
  }
  // A new device-only profile is not a Google/phone verified identity and does not inherit any existing records.
  async function createLocalProfile({username,name,password}) {
    if (!isNative()) return denied;
    const error=await validateNew({username,name,password});
    if(error) return {ok:false,error};
    const u=await makeUser({username:username.trim(),name:name.trim(),role:usersRef.current.length?"user":"admin",password});
    if(usersRef.current.some(x=>x.username===u.username)) return {ok:false,error:"That username is taken."};
    return enter({...u,localProfile:true,passwordEnabled:true},"Device-only password");
  }
  function acceptProof(identity) {
    const list=usersRef.current;
    const u=list.find(x=>x.phoneUid===identity.phoneUid || x.phone===identity.phone);
    if (u) return u.phoneUid===identity.phoneUid && u.phone===identity.phone?enter(u,"Mobile OTP"):denied;
    return {error:"Mobile recovery requires an existing verified profile on this device."};
  }
  async function requestOtp(phone,resend) {
    pending.current=null;
    if(!usersRef.current.some(u=>u.active && u.phoneUid && u.phone===phone))return denied;
    const challenge=await sendCode(phone,resend);
    if (challenge.verified) return acceptProof(challenge.verified);
    pending.current=challenge;
    return {sent:true};
  }
  async function verifyOtp(code) {
    const c=pending.current;
    if(!c?.confirm) return denied;
    const identity=await c.confirm(code);
    return pending.current===c?acceptProof(identity):denied;
  }
  async function finish({mode,username,password}) {
    const c=pending.current;
    if(!c?.google || c.expires<Date.now()) return {error:"Session expired. Sign in with Google again."};
    const g=c.google;
    let u;
    if(mode==="new"){
      const random=crypto.randomUUID();
      u=await makeUser({name:g.name || g.email.split("@")[0],email:g.email,username:"u"+random.replaceAll("-","").slice(0,14),role:usersRef.current.length?"user":"admin",password:random});
      u.passwordEnabled=false;
    } else {
      u=usersRef.current.find(x=>!x.googleSub && !x.phoneUid && !x.localProfile && x.username===username.trim().toLowerCase());
      if(!u || (u.username==="admin" && u.mustChange) || !await checkPassword(u,password)) return denied;
      u={...u,passwordEnabled:true};
    }
    if(pending.current!==c || c.expires<Date.now() || usersRef.current.some(x=>x.googleSub===g.sub)) return denied;
    return enter({...u,googleSub:g.sub,googleEmail:g.email},"Google");
  }

  // Fingerprint sign-in for the account enrolled on this device (the password still works as a fallback).
  const loginBiometric = async () => {
    setNotice("");
    const id = bioLastUser();
    const u = id && usersRef.current.find((x) => x.id === id);
    if (!eligible(u) || !u.active || !bioEnabledFor(id)) return { ok: false, error: "Sign in, then turn on fingerprint in Settings." };
    if (u.lockedUntil > Date.now()) return { ok: false, error: `Too many attempts. Try again in ${Math.ceil((u.lockedUntil - Date.now()) / 60000)} min.` };
    const v = await bioVerify(u.id, "Sign in to SpendSense");
    if (!v.ok) return v;
    return enter(u,"Device biometrics");
  };
  async function loginGoogle() {
    const g=await googleProof();
    if (!g.sub || !g.email) return denied;
    const list=usersRef.current;
    const match=list.find(x=>x.googleSub===g.sub);
    if(match)return enter({...match,googleEmail:g.email},"Google");
    if(list.some(x=>x.googleSub && x.googleEmail===g.email)) return denied;
    const legacy=list.find(x=>!x.googleSub && !x.localProfile && x.googleEmail===g.email);
    if(legacy)return enter({...legacy,googleSub:g.sub,passwordEnabled:legacy.passwordEnabled??false},"Google");
    pending.current={google:g,expires:Date.now()+300000};
    if(list.some(x=>x.active && !x.googleSub && !x.localProfile && !(x.username==="admin" && x.mustChange)))return {setup:true};
    return finish({mode:"new"});
  }
  async function linkGoogle() {
    const id=userRef.current?.id;
    const g=await googleProof();
    if(userRef.current?.googleSub && userRef.current.googleSub!==g.sub) return {error:"Choose the Google account already linked to this profile."};
    if(!id || id!==userRef.current?.id) return denied;
    if(usersRef.current.some(x=>x.id!==id && (x.googleSub===g.sub || x.googleEmail===g.email))) return {error:"Google account already linked."};
    commit(usersRef.current.map(x=>x.id===id?{...x,googleSub:g.sub,googleEmail:g.email}:x));
    log("security.google_link");
    return {ok:true};
  }
  const enableFingerprint = async () => { const r = await bioEnable(userRef.current); if (r.ok) log("security.fingerprint_on", "Fingerprint sign-in enabled"); return r; };
  const disableFingerprint = () => { bioDisable(userRef.current.id); log("security.fingerprint_off", "Fingerprint sign-in removed"); };

  const validateNew = async ({ username, name, password }) => {
    const uname = username.trim().toLowerCase();
    if (!USERNAME_RE.test(uname)) return "Username must be 3–20 characters: letters, numbers, dot or underscore.";
    if (!name.trim()) return "Enter a display name.";
    const issue = passwordIssue(password);
    if (issue) return issue;
    if (usersRef.current.some((x) => x.username === uname)) return "That username is taken.";
    return "";
  };

  // ---- Authorization-guarded user management (admin) ----
  const guard = () => canRole(userRef.current?.role, "users:manage");
  const adminsLeft = (list) => list.filter((u) => u.role === "admin" && u.active).length;

  const createUser = async (f) => {
    if (!guard()) return { ok: false, error: "You don't have permission to do this." };
    const error = await validateNew(f);
    if (error) return { ok: false, error };
    const u = await makeUser({ ...f, name: f.name.trim(), email: (f.email || "").trim(), mustChange: true });
    commit([...usersRef.current, u]);
    log("user.create", `${u.username} (${u.role})`);
    return { ok: true };
  };

  const updateUser = (id, patch) => {
    if(usersRef.current.some(x=>x.id===id && x.googleSub && x.id!==userRef.current?.id))return denied;
    if (!guard()) return { ok: false, error: "You don't have permission to do this." };
    const next = usersRef.current.map((u) => (u.id === id ? { ...u, ...patch } : u));
    if (adminsLeft(next) < 1) return { ok: false, error: "At least one active admin is required." };
    commit(next);
    const t = next.find((u) => u.id === id);
    log("user.update", `${t.username}: ${Object.keys(patch).map((k) => `${k}=${patch[k]}`).join(", ")}`);
    return { ok: true };
  };

  const resetPassword = async (id, password, mustChange = true) => {
    if(usersRef.current.some(x=>x.id===id && x.googleSub && x.id!==userRef.current?.id))return denied;
    if (!guard()) return { ok: false, error: "You don't have permission to do this." };
    const issue = passwordIssue(password);
    if (issue) return { ok: false, error: issue };
    const salt = newSalt();
    const hash = await hashPassword(password, salt);
    commit(usersRef.current.map((u) => (u.id === id ? { ...u, salt, hash, passwordEnabled:true, mustChange, failed: 0, lockedUntil: 0 } : u)));
    log("user.password_reset", usersRef.current.find((u) => u.id === id)?.username || id);
    return { ok: true };
  };

  const deleteUser = (id) => {
    if(usersRef.current.some(x=>x.id===id && x.googleSub && x.id!==userRef.current?.id))return denied;
    if (!guard()) return { ok: false, error: "You don't have permission to do this." };
    if (id === userRef.current.id) return { ok: false, error: "You can't delete your own account." };
    const target = usersRef.current.find((u) => u.id === id);
    const next = usersRef.current.filter((u) => u.id !== id);
    if (adminsLeft(next) < 1) return { ok: false, error: "At least one active admin is required." };
    commit(next);
    dropData(id);
    log("user.delete", `${target?.username} and their data`);
    return { ok: true };
  };

  // ---- Self-service ----
  const updateProfile = ({ name, email, contactPhone }) => {
    const u = userRef.current;
    if (!name.trim()) return { ok: false, error: "Enter a display name." };
    commit(usersRef.current.map((x) => (x.id === u.id ? { ...x, name: name.trim(), email: email.trim(), contactPhone: (contactPhone??u.contactPhone??"").trim() } : x)));
    log("profile.update", "Name or email changed");
    return { ok: true };
  };

  const changePassword = async (oldPw, newPw) => {
    const u = userRef.current;
    if (u.passwordEnabled && (await hashPassword(oldPw, u.salt)) !== u.hash) return { ok: false, error: "Current password is incorrect." };
    const issue = passwordIssue(newPw);
    if (issue) return { ok: false, error: issue };
    if (newPw === oldPw) return { ok: false, error: "Choose a different password." };
    const salt = newSalt();
    const hash = await hashPassword(newPw, salt);
    commit(usersRef.current.map((x) => (x.id === u.id ? { ...x, salt, hash, passwordEnabled:true, mustChange: false } : x)));
    log("password.change", "Own password changed");
    return { ok: true };
  };

  const value = {
    ready, user, users: user ? users.filter(x=>!x.googleSub || x.id===user.id) : users, notice, clearNotice: () => setNotice(""),
    login, createLocalProfile, loginGoogle, linkGoogle, loginBiometric, enableFingerprint, disableFingerprint, bioEnabled: (id) => bioEnabledFor(id), requestOtp, verifyOtp, finish, cancelOtp:()=>{pending.current=null;}, logout, log, createUser, updateUser, resetPassword, deleteUser, updateProfile, changePassword,
    can: (perm) => !(user?.googleSub && ["dashboard:all","audit:all"].includes(perm)) && canRole(user?.role, perm),
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
