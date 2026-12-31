// Only installed local speech voices. Never invoke a remote speech provider.
const KEY="spendsense:advisor-speak";
export const speakPref=()=>{try{return localStorage.getItem(KEY)==="1";}catch{return false;}};
export const setSpeakPref=on=>{try{localStorage.setItem(KEY,on?"1":"0");}catch{}};
export const localVoice=(lang=typeof navigator!=="undefined"?navigator.language:"en-IN")=>{
 try{const voices=globalThis.speechSynthesis?.getVoices().filter(v=>v.localService===true)||[];return voices.find(v=>v.lang===lang)||voices.find(v=>v.lang.split("-")[0]===lang.split("-")[0])||null;}catch{return null;}
};
export async function speak(text,lang=typeof navigator!=="undefined"?navigator.language:"en-IN"){
 try{const v=localVoice(lang);if(!v)return false;const u=new SpeechSynthesisUtterance(String(text).slice(0,900));u.voice=v;u.lang=v.lang;speechSynthesis.cancel();speechSynthesis.speak(u);return true;}catch{return false;}
}
export async function stopSpeaking(){try{globalThis.speechSynthesis?.cancel();}catch{}}
