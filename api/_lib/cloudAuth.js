import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { initializeApp, getApps, cert } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
export const digest = x => createHash("sha256").update(x).digest("hex");
export const random = () => randomBytes(32).toString("hex");
export const validSecret = x => typeof x === "string" && /^[a-f0-9]{64}$/.test(x);
export const authEnabled = () => !!process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
export const phoneAuthEnabled = () => process.env.VITE_ENABLE_PHONE_AUTH === "1";
export const storageConfigured = () => !!((process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL) && (process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN));
export const required = () => process.env.REQUIRE_CLOUD_AUTH === "1" || authEnabled();
export async function redis(args) {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (!url || !token) throw new Error("Storage unavailable");
  const r = await fetch(url.replace(/\/$/, ""), {method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(args),signal:AbortSignal.timeout(10000)});
  if (!r.ok) throw new Error("Storage unavailable");
  const j = await r.json(); if(j.error) throw new Error("Storage unavailable"); return j.result;
}
export async function identity(token) {
  if (!authEnabled() || typeof token !== "string" || token.length > 12000) throw new Error("Unverified identity");
  const app = getApps().find(a=>a.name==="spendsense-auth") || initializeApp({credential:cert(JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT_JSON))},"spendsense-auth");
  const v = await getAuth(app).verifyIdToken(token, true);
  const provider = v.firebase?.sign_in_provider;
  if (Date.now()/1000-v.auth_time > 600 || !((provider==="google.com" && v.email_verified && v.email) || (provider==="phone" && phoneAuthEnabled() && v.phone_number))) throw new Error("Recent verified sign-in required");
  return {uid:v.uid, project:v.aud, name:(v.name || "SpendSense member").slice(0,80), email:v.email_verified?v.email||"":"", phone:v.phone_number||"", provider};
}
const sessionKey = token => "spendsense:auth:session:"+digest(token);
export async function createSession(profile) {
  const session = random(), expires = Date.now()+8*3600000;
  await redis(["SET",sessionKey(session),JSON.stringify({profile,expires}),"EX",28800]);
  return {ok:true,profile,session,expires};
}
export async function readSession(token) {
  if (!validSecret(token)) return null;
  const s = JSON.parse(await redis(["GET",sessionKey(token)]) || "null");
  return s?.expires > Date.now() ? s.profile : null;
}
export async function revoke(token) { if(validSecret(token)) await redis(["DEL",sessionKey(token)]); }
const ticketKey = id => "spendsense:auth:ticket:"+id;
export async function start(id, challenge) {
  if (!validSecret(id)||!validSecret(challenge)) throw new Error("Invalid request");
  if(await redis(["SET",ticketKey(id),JSON.stringify({challenge}),"EX",600,"NX"])!=="OK") throw new Error("Ticket unavailable");
}
const CAS = "if redis.call('GET',KEYS[1])==ARGV[1] then redis.call('SET',KEYS[1],ARGV[2],'KEEPTTL'); return 1 end; return 0";
export async function complete(id, profile) {
  if(!validSecret(id)) throw new Error("Invalid request");
  const raw = await redis(["GET",ticketKey(id)]), t = JSON.parse(raw||"null");
  if(!t || t.profile) throw new Error("Ticket expired or used");
  if(await redis(["EVAL",CAS,1,ticketKey(id),raw,JSON.stringify({...t,profile})])!==1) throw new Error("Ticket unavailable");
}
export async function finish(id, verifier) {
  if(!validSecret(id)||!validSecret(verifier)) throw new Error("Invalid request");
  const raw = await redis(["GET",ticketKey(id)]), t = JSON.parse(raw||"null");
  if(!t || !timingSafeEqual(Buffer.from(t.challenge,"hex"),Buffer.from(digest(verifier),"hex"))) throw new Error("Ticket expired");
  if(!t.profile) return {ok:true,pending:true};
  if(await redis(["EVAL","if redis.call('GET',KEYS[1])==ARGV[1] then return redis.call('DEL',KEYS[1]) end; return 0",1,ticketKey(id),raw])!==1) throw new Error("Ticket used");
  return createSession(t.profile);
}
