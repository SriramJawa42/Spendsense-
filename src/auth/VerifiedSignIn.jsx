import {useRef,useState,useEffect} from "react";
import {Phone,ShieldCheck} from "lucide-react";
import {isNative} from "../native";
import {serverUrl,setServerUrl} from "../sync/groupClient";
import {authRequest,nativeSignIn} from "./cloudSession";
import {initializeApp,getApps} from "firebase/app";
import {getAuth,GoogleAuthProvider,signInWithPopup,signInWithPhoneNumber,RecaptchaVerifier,signOut,setPersistence,inMemoryPersistence} from "firebase/auth";
const config={apiKey:import.meta.env.VITE_FIREBASE_API_KEY,authDomain:import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,projectId:import.meta.env.VITE_FIREBASE_PROJECT_ID,appId:import.meta.env.VITE_FIREBASE_APP_ID};
const phoneEnabled=import.meta.env.VITE_ENABLE_PHONE_AUTH==="1";
const configured=()=>!!(config.apiKey&&config.authDomain&&config.projectId&&config.appId);
let firebase;
async function getFirebase(){if(!configured())throw new Error("Verified sign-in needs Firebase configuration on the hosted app.");if(!firebase){const app=getApps()[0]||initializeApp(config);firebase=getAuth(app);await setPersistence(firebase,inMemoryPersistence);}return firebase;}
export default function VerifiedSignIn({onVerified,ticket="",link=false}){
  const [phone,setPhone]=useState("+91"),[otp,setOtp]=useState(""),[confirmation,setConfirmation]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(""),[base,setBase]=useState(serverUrl),[done,setDone]=useState(false);
  const captcha=useRef(null),container=useRef(null);
  useEffect(()=>()=>captcha.current?.clear(),[]);
  const run=async fn=>{setBusy(true);setError("");try{await fn();}catch(e){setError(e.code?"Verification failed. Check your number, code, or sign-in permissions.":e.message||"Sign-in failed.");}finally{setBusy(false);}};
  const finish=async user=>{const token=await user.getIdToken();try{if(ticket){await authRequest({type:"complete",id:ticket,idToken:token},"");setDone(true);}else await onVerified(await authRequest({type:"exchange",idToken:token}));}finally{await signOut(firebase).catch(()=>{});}};
  if(done)return <div className="card text-center"><ShieldCheck className="mx-auto text-ok" size={38}/><h2 className="font-bold mt-3">Verification complete</h2><p className="text-sm text-dim">Return to the SpendSense app to continue.</p></div>;
  return <section className="grid gap-3">
    <div className="text-sm font-semibold flex items-center gap-2"><ShieldCheck size={17} className="text-accent"/>{link?"Link verified identity":"Verified sign-in"}</div>
    {isNative()&&!ticket ? <><label className="lbl">SpendSense server<input type="url" placeholder="https://your-app.vercel.app" value={base} disabled={busy} onChange={e=>setBase(e.target.value)}/></label><button className="btn" disabled={busy} onClick={()=>run(async()=>{setServerUrl(base);const r=await nativeSignIn();if(!window.confirm("Continue as "+(r.profile.email||r.profile.phone)+"?"))return;await onVerified(r);})}>{busy?"Complete sign-in in your browser…":"Continue with Google"}</button><p className="text-xs text-dim">Use your shared SpendSense server to sign in with Google. A local account works without a server.</p></> :
    <><button className="ghost justify-center !py-3" disabled={busy||!configured()} onClick={()=>run(async()=>{const a=await getFirebase();await finish((await signInWithPopup(a,new GoogleAuthProvider())).user);})}><b className="text-accent">G</b> Continue with Google</button>
    {phoneEnabled ? <><label className="lbl">Mobile number (with country code)<input type="tel" autoComplete="tel" value={phone} disabled={!!confirmation} onChange={e=>setPhone(e.target.value)} /></label>
    <div ref={container}/>
    {!confirmation?<button className="ghost justify-center !py-3" disabled={busy||!configured()} onClick={()=>run(async()=>{if(!/^\+[1-9]\d{7,14}$/.test(phone))throw new Error("Enter a valid international phone number.");const a=await getFirebase();captcha.current?.clear();captcha.current=new RecaptchaVerifier(a,container.current,{size:"invisible"});setConfirmation(await signInWithPhoneNumber(a,phone,captcha.current));})}><Phone size={17}/> Send verification code</button>:
    <><label className="lbl">Verification code<input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={e=>setOtp(e.target.value)}/></label><button className="btn" disabled={busy||!/^\d{6}$/.test(otp)} onClick={()=>run(async()=>finish((await confirmation.confirm(otp)).user))}>Verify and continue</button><button className="text-sm text-accent" onClick={()=>{setConfirmation(null);setOtp("");captcha.current?.clear();captcha.current=null;}}>Change number</button></>}</> : <p className="text-xs text-dim">Google sign-in is the free-first option. SMS verification can be enabled by your server administrator.</p>}
    {!configured()&&<p className="text-xs text-dim">Google sign-in is available after Firebase is configured. Offline sign-in still works.</p>}</>}
    {error&&<p role="alert" className="text-sm text-danger">{error}</p>}
  </section>;
}
