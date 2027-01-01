import {useState} from "react";
import {ShieldCheck,LogOut,Settings,UserRound,Languages} from "lucide-react";
import {useAuth} from "../auth/AuthContext";
import VerifiedSignIn from "../auth/VerifiedSignIn";
import {VOICE_LANGS,voiceLanguage,setVoiceLanguage} from "../auth/languages";
import {cloudSession} from "../auth/cloudSession";
import Profile from "./Profile";
export default function ProfileCenter(){
 const {user,logout,loginCloud}=useAuth();const[lang,setLang]=useState(voiceLanguage);const[link,setLink]=useState(false);
 return <div className="max-w-4xl mx-auto"><h1 className="text-2xl font-bold mb-5">Profile</h1><section className="card flex items-center gap-4"><div className="h-16 w-16 rounded-2xl bg-accent/15 text-accent grid place-items-center text-2xl font-bold">{user.name[0]?.toUpperCase()}</div><div className="flex-1 min-w-0"><h2 className="text-xl font-bold truncate">{user.name}</h2><p className="text-sm text-dim">{user.email||user.username}</p><p className="text-xs text-accent">{user.cloudUid?"Verified account linked":"Local profile"}</p></div><button className="ghost" onClick={()=>logout()}><LogOut size={16}/> Sign out</button></section>
 <section className="card"><h2 className="font-bold flex items-center gap-2"><ShieldCheck size={19}/> Account & security</h2><p className="text-sm text-dim mt-2">{user.verifiedEmail||user.verifiedPhone||"Link Google or phone verification to your existing profile."}</p><p className="text-xs text-dim mt-1">{cloudSession()?"Verified session active":"Shared groups may require verified sign-in."}</p><div className="flex flex-wrap gap-2 mt-3"><button className="ghost" onClick={()=>setLink(v=>!v)}>{link?"Close verification":user.cloudUid?"Verify again":"Link verified identity"}</button><a href="#settings" className="ghost"><Settings size={16}/> Security settings</a></div>{link&&<div className="mt-4"><VerifiedSignIn link onVerified={async r=>{const v=await loginCloud(r,true);if(!v.ok)throw new Error(v.error);setLink(false);}}/></div>}</section>
 <section className="card"><h2 className="font-bold flex items-center gap-2"><Languages size={19}/> Voice language</h2><label className="lbl mt-3">Speak and listen<select value={lang} onChange={e=>{setLang(e.target.value);setVoiceLanguage(e.target.value);}}>{VOICE_LANGS.map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label><p className="text-xs text-dim mt-2">Speech availability depends on your installed language packs, browser and device. English and 22 scheduled Indian languages are selectable.</p></section>
 <section className="card"><h2 className="font-bold flex items-center gap-2 mb-4"><UserRound size={18}/> Personal details</h2><Profile/></section></div>;
}
