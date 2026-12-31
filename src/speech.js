// Fail closed unless the browser exposes installed on-device speech recognition.
const webSR=()=>typeof window!=="undefined"?(window.SpeechRecognition||window.webkitSpeechRecognition):null;
const langDefault=()=>typeof navigator!=="undefined"?(navigator.language||"en-IN"):"en-IN";
export async function speechSupported(lang=langDefault()){
 try{const SR=webSR();return !!SR&&"processLocally" in SR.prototype&&typeof SR.available==="function"&&await SR.available({langs:[lang],processLocally:true})==="available";}catch{return false;}
}
export async function listenOnce(lang=langDefault()){
 if(!await speechSupported(lang))return {error:"Offline speech recognition is not installed for this language. Type your question instead."};
 return new Promise(resolve=>{
  const r=new (webSR())();let done=false;const end=v=>{if(done)return;done=true;try{r.stop();}catch{}resolve(v);};
  r.processLocally=true;r.lang=lang;r.continuous=false;r.interimResults=false;r.maxAlternatives=1;
  r.onresult=e=>end({text:e.results[0][0].transcript});
  r.onerror=()=>end({error:"Local speech recognition was unavailable. Please type instead."});r.onend=()=>end({error:"No speech detected."});
  try{r.start();}catch{end({error:"Local microphone unavailable."});}
 });
}
