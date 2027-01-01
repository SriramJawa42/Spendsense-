import { useState, useEffect } from "react";
import { Fingerprint } from "lucide-react";
import { bioAvailable, bioLastUser } from "../auth/biometric";
import { available, googleReady, projectName } from "../auth/provider";
import { useAuth } from "../auth/AuthContext";
import Logo from "../components/Logo";
import { isNative } from "../native";

export default function Login(){
  const a=useAuth();
  const [step,setStep]=useState("google"), [mode,setMode]=useState("new");
  const [phone,setPhone]=useState(""), [code,setCode]=useState("");
  const [name,setName]=useState(""), [username,setUsername]=useState(""), [password,setPassword]=useState("");
  const [busy,setBusy]=useState(false), [error,setError]=useState(""), [seconds,setSeconds]=useState(0);
  const [bio,setBio]=useState(false);
  const [domainError,setDomainError]=useState(false);
  const host=window.location.hostname;
  const localAlias=host==="127.0.0.1" || host==="[::1]";
  useEffect(()=>{bioAvailable().then(setBio)},[]);
  useEffect(()=>{
    if(seconds<=0)return;
    const timer=setTimeout(()=>setSeconds(seconds-1),1000);
    return ()=>clearTimeout(timer);
  },[seconds]);
  const localAllowed=isNative();
  const verified=a.users.filter(u=>(u.phoneUid || u.googleSub || (localAllowed && u.localProfile)) && u.active);
  const legacy=a.users.filter(u=>!u.googleSub && !u.phoneUid && !u.localProfile && u.active && !(u.username==="admin" && u.mustChange));
  const mobile=phone.replace(/[\s()-]/g,"").replace(/^(\d{10})$/,"+91$1");
  function reset(next){
    a.cancelOtp();setStep(next);setPhone(next==="phone"?"+91 ":"");setError("");setCode("");setPassword("");setMode("new");
  }
  async function run(fn){
    if(busy)return;
    setBusy(true);setDomainError(false);setError("");a.clearNotice();
    try{
      const r=await fn();
      if(r.sent){setStep("otp");setCode("");setSeconds(45)}
      if(r.setup){setStep("setup");setCode("")}
      if(r.error && r.error!=="cancelled")setError(r.error);
    }catch(e){
      setDomainError(e.code==="auth/unauthorized-domain");
      setError(({
        "auth/operation-not-allowed":"Google sign-in is disabled. Enable Google in Firebase Authentication.",
        "auth/unauthorized-domain":host ? "Google sign-in rejected for "+location.origin+" in Firebase project "+projectName+"." : "Open SpendSense from a web server to use Google sign-in.",
        "auth/billing-not-enabled":"SMS billing is not enabled. Use a Firebase test number or enable billing.",
        "auth/invalid-api-key":"Check the Firebase web API key.",
        "auth/quota-exceeded":"The project SMS limit has been reached. Try later.",
        "auth/invalid-verification-code":"Incorrect OTP. Check the six digits.",
        "auth/code-expired":"This OTP expired. Request another.",
        "auth/too-many-requests":"Too many requests. Please try later.",
        "auth/invalid-phone-number":"Check your number and country code.",
        "auth/network-request-failed":"Check your connection and try again.",
        "auth/popup-blocked":"Allow pop-ups for SpendSense and try again.",
        "auth/popup-closed-by-user":"Google sign-in cancelled."
      })[e.code] || "Verification failed. Check your connection or try again later.");
    }finally{setBusy(false)}
  }
  function submit(e){
    e.preventDefault();
    if(step==="google")return run(a.loginGoogle);
    if(step==="password")return run(()=>a.login(phone.includes("@")?phone:mobile,password));
    if(step==="local-login")return run(()=>a.login(username,password));
    if(step==="local-create")return run(()=>a.createLocalProfile({username,name,password}));
    if(step==="otp")return run(()=>a.verifyOtp(code));
    if(step==="setup")return run(()=>a.finish({mode,name,username,password}));
    if(!/^\+[1-9]\d{7,14}$/.test(mobile))return setError("Enter your mobile number with country code.");
    run(()=>a.requestOtp(mobile,false));
  }
  const title={google:"Sign in to SpendSense",phone:"Recover mobile profile",otp:"Verify your number",setup:"Set up your profile",password:"Sign in with password","local-login":"Offline sign-in","local-create":"Create offline profile"}[step];
  return <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-5 py-8">
    <div className="mb-6 text-center">
      <Logo size={68} className="mx-auto mb-3"/>
      <h1 className="text-3xl font-extrabold tracking-tight">Spend<span className="brand-text">Sense</span></h1>
      <p className="mt-1 text-sm text-dim">Track spending, split bills and ask your advisor.</p>
    </div>
    {a.notice && <p role="status">{a.notice}</p>}
    <form onSubmit={submit} className="card">
      <fieldset disabled={busy} className="grid min-w-0 gap-4">
        <h2 className="text-xl font-bold">{title}</h2>
        {step==="google" && <>
          <p className="text-sm text-dim">Your financial records stay on this device. Google sign-in requires internet.</p>
          <button disabled={!googleReady} className="flex min-h-12 items-center justify-center gap-3 rounded-full bg-white px-3 py-3 text-sm font-semibold text-gray-900 disabled:opacity-60">
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.09Z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.29-2.66l-3.57-2.76C11.85 20.18 7.18 18.05 5.74 14H2.05v2.84A11 11 0 0 0 12 23Z"/><path fill="#FBBC05" d="M5.74 14a6.6 6.6 0 0 1 0-4V7.16H2.05a11 11 0 0 0 0 9.68Z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.2 1.64l3.15-3.15A11 11 0 0 0 2.05 7.16L5.74 10A6.6 6.6 0 0 1 12 5.38Z"/></svg>
            {busy?"Signing in…":"Continue with Google"}
          </button>
          {!googleReady && <p className="text-xs text-dim">{localAllowed ? "Google is not configured in this build. Use a device-only profile instead." : "Check your Firebase web settings."}</p>}
          {localAllowed && <><button type="button" className="btn" onClick={()=>reset(verified.some(u=>u.localProfile && u.passwordEnabled)?"local-login":"local-create")}>Continue offline</button>{verified.some(u=>u.localProfile) && <button type="button" className="ghost justify-center" onClick={()=>reset("local-create")}>Create another offline profile</button>}</>}
          {verified.some(u=>u.passwordEnabled && (u.googleSub || u.phoneUid)) && <button type="button" className="ghost justify-center" onClick={()=>reset("password")}>Use password</button>}
          {bio && verified.some(u=>u.id===bioLastUser()) && <button type="button" className="ghost justify-center" onClick={()=>run(a.loginBiometric)}><Fingerprint size={18}/> Use fingerprint</button>}
          {verified.some(u=>u.phoneUid) && <button type="button" className="text-sm text-accent" onClick={()=>reset("phone")}>Recover a mobile profile</button>}
        </>}
        {(step==="local-login" || step==="local-create") && <>
          <p className="text-sm text-dim">This profile works without an internet connection, even on first launch. It stays on this device.</p>
          {step==="local-create" && <label className="lbl">Display name<input required maxLength={60} value={name} onChange={e=>setName(e.target.value)}/></label>}
          <label className="lbl">Username<input required autoComplete="username" minLength={3} maxLength={20} value={username} onChange={e=>setUsername(e.target.value)}/></label>
          {step==="local-create" && <p className="text-xs text-dim">Use at least 8 characters for your password, including a letter and a number. Remember it: offline profiles have no cloud recovery.</p>}
        </>}
        {step==="phone" && <label className="lbl">Mobile number<input type="tel" required autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)}/></label>}
        {step==="password" && <label className="lbl">Google email or verified mobile<input required autoComplete="username" value={phone} onChange={e=>setPhone(e.target.value)}/></label>}
        {step==="phone" && <p className="text-xs text-dim">{available?"Google Firebase uses your number for verification and abuse prevention. SMS charges may apply.":"Mobile sign-in is unavailable until Firebase is configured."}</p>}
        {step==="otp" && <label className="lbl">Enter the code sent to {mobile}<input autoFocus required autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" maxLength={6} placeholder="6-digit OTP" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,""))}/></label>}
        {step==="setup" && <>
          <p className="text-sm text-dim">This Google account is new here. Create a separate profile or keep your previous records.</p>
          {legacy.length>0 && <label className="lbl">Profile<select value={mode} onChange={e=>setMode(e.target.value)}><option value="new">New profile</option><option value="old">Link an older username</option></select></label>}
          {mode==="old" && <label className="lbl">Previous username<input required value={username} onChange={e=>setUsername(e.target.value)}/></label>}
          {verified.some(u=>u.phoneUid && !u.googleSub) && <p className="text-sm text-dim">For a mobile profile, go back and sign in with its password, fingerprint or mobile recovery. Link Google in Settings.</p>}
        </>}
        {(step==="password" || step==="local-login" || step==="local-create" || (step==="setup" && mode==="old")) && <label className="lbl">Password<input type="password" required autoComplete={step==="local-create"?"new-password":"current-password"} value={password} onChange={e=>setPassword(e.target.value)}/></label>}
        {step!=="google" && <button className="btn" disabled={step==="phone" && (!available || seconds>0)}>{busy?"Please wait…":step==="phone" && seconds?"Try again in "+seconds+"s":{phone:"Send OTP",otp:"Verify OTP",setup:mode==="google"?"Verify with Google":"Continue",password:"Sign in","local-login":"Sign in offline","local-create":"Create profile"}[step]}</button>}
        {step==="otp" && <button type="button" disabled={seconds>0} className="text-sm text-accent" onClick={()=>run(()=>a.requestOtp(mobile,true))}>{seconds?"Resend in "+seconds+"s":"Resend OTP"}</button>}
        {step!=="google" && <button type="button" className="text-sm text-accent" onClick={()=>reset("google")}>Back to sign-in options</button>}
        {error && <p role="alert" className="break-words text-sm text-danger">{error}</p>}
        {error && domainError && <div className="grid gap-3 rounded-xl bg-panel2 p-3 text-sm">
          {localAlias ? <a className="font-bold text-accent underline" href={location.protocol+"//localhost:"+location.port+"/"}>Open this app on localhost</a> :
           host==="localhost" ? <p>Restart with start-local.bat and refresh the page. If this continues, check the project ID above and its authorized domains.</p> : <p>Check the exact hostname in Firebase Authentication → Settings → Authorized domains. Only add a website you control.</p>}
          {host!=="spendsense-przg.vercel.app" && <p className="text-xs text-dim">Local records stay at their original address. Switching addresses opens separate storage.</p>}
        </div>}
      </fieldset>
      <div id="captcha"/>
    </form>
  </main>
}
