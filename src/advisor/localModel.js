// Chrome's built-in on-device model only. No remote API, custom host, SDK or fetch.
// Inference is allowed ONLY after the browser reports that the model is installed.
const api=()=>globalThis.LanguageModel;
const SYSTEM="You are SpendSense's private on-device educational assistant. Answer general knowledge and problem-solving questions, with particular care for finance and mathematics. Explain steps, units, assumptions and uncertainty. Do not invent current prices, live facts, app records, or capabilities. You cannot access records or change anything; use the app tools for actual account calculations. Do not claim to be a licensed adviser. For investment decisions say I'm not a financial advisor. Never help with harmful or illegal actions. If unsure say so. For medical, legal or high-stakes issues give general guidance and recommend qualified help. Answer in the user's language if possible. Be concise and clear.";
export async function modelStatus(){
  try { return api()?.availability ? await api().availability() : "unavailable"; } catch { return "unavailable"; }
}
export async function prepareModel(onProgress=()=>{}){
  const status=await modelStatus();
  if(status==="unavailable")return false;
  let session;
  try{
    // Explicit user setup. No questions or records are provided during download.
    session=await api().create({monitor(m){m.addEventListener("downloadprogress",e=>onProgress(Math.round(e.loaded*100)));}});
    return true;
  }catch{return false;}finally{session?.destroy?.();}
}
export async function localModelAnswer(question){
  if(await modelStatus()!=="available")return null;
  let session;const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),45000);
  try{
    session=await api().create({initialPrompts:[{role:"system",content:SYSTEM}],signal:ctrl.signal});
    const out=await session.prompt(String(question).slice(0,800),{signal:ctrl.signal});
    return typeof out==="string"&&out.trim()?out.trim():null;
  }catch{return null;}finally{clearTimeout(timer);session?.destroy?.();}
}
