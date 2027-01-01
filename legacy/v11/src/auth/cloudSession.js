import { isNative } from "../native";
import { randomHex, serverUrl } from "../sync/groupClient";
const KEY="spendsense:verified-session";
export const cloudSession=()=>{try{const c=JSON.parse(sessionStorage.getItem(KEY)||"null");return c?.expires>Date.now()&&c.base===serverUrl()?c:null;}catch{return null;}};
export function rememberCloud(r){if(r.base!==undefined&&r.base!==serverUrl())throw new Error("Server changed during verification. Sign in again.");sessionStorage.setItem(KEY,JSON.stringify({session:r.session,expires:r.expires,base:serverUrl()}));}
export async function authRequest(body,base=serverUrl()){
  if(isNative()&&!base)throw new Error("Enter your SpendSense server address first.");
  let r;try{r=await fetch(base+"/api/auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)});}catch{throw new Error("Cannot reach SpendSense server. Check your internet and full HTTPS production URL. Open that address in Chrome first.");}
  const j=await r.json().catch(()=>null);if(!j && [401,403].includes(r.status))throw new Error("Server access is restricted. Use the public production domain, not a protected preview.");if(!j)throw new Error("This address is not responding as a SpendSense API. Check the production deployment.");if(!r.ok||!j?.ok)throw new Error(j?.error||"Verified sign-in is unavailable. Check your server.");return {...j,base};
}
export function clearCloud(){const s=cloudSession();sessionStorage.removeItem(KEY);if(s)authRequest({type:"revoke",session:s.session},s.base).catch(()=>{});}
export async function nativeSignIn(){
  const base=serverUrl(), id=randomHex(32), verifier=randomHex(32);
  if(!base)throw new Error("Enter your SpendSense HTTPS server address.");
  const challenge=Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(verifier))),x=>x.toString(16).padStart(2,"0")).join("");
  await authRequest({type:"start",id,challenge},base);
  const {Browser}=await import("@capacitor/browser");
  let finished=false;const closed=await Browser.addListener("browserFinished",()=>{finished=true;});
  try{await Browser.open({url:base+"/?signin="+id});
    for(let i=0;i<115;i++){await new Promise(r=>setTimeout(r,5000));const result=await authRequest({type:"finish",id,verifier},base);if(!result.pending)return result;if(finished)throw new Error("Sign-in was cancelled or incomplete.");}
    throw new Error("The sign-in request expired.");
  }finally{await closed.remove().catch(()=>{});await Browser.close().catch(()=>{});}
}
