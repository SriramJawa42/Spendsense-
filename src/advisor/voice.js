// Speaks answers aloud. Android app: the phone's text-to-speech through a Capacitor plugin. Browser: speechSynthesis.
import { voiceLanguage } from "../auth/languages";
import { isNative } from "../native";

const KEY = "spendsense:advisor-speak";
export const speakPref = () => { try { return localStorage.getItem(KEY) === "1"; } catch { return false; } };
export const setSpeakPref = (on) => { try { localStorage.setItem(KEY, on ? "1" : "0"); } catch { /* ignore */ } };

// Read money the way a person says it: no symbols, no markdown, no disclaimers.
const speakable = (t) => String(t).replace(/₹\s?([\d,]+(?:\.\d+)?)/g, "$1 rupees").replace(/[•*_#`>]/g, " ").replace(/\s+/g, " ").trim().slice(0, 900);

export async function speak(text, lang = voiceLanguage()) {
  const t = speakable(text);
  if (!t) return;
  try {
    if (isNative()) {
      const { TextToSpeech } = await import("@capacitor-community/text-to-speech");
      if(!(await TextToSpeech.isLanguageSupported({lang})).supported)return {error:"This voice language is unavailable. Install a matching text-to-speech voice or choose another language in Profile."};
      await TextToSpeech.stop().catch(() => {});
      await TextToSpeech.speak({ text: t, lang, rate: 1.0, pitch: 1.0, volume: 1.0, category: "ambient" });
      return {ok:true};
    }
    if (typeof speechSynthesis === "undefined") return {error:"Text-to-speech is unavailable on this device."};
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t); u.lang = lang;
    const voices=speechSynthesis.getVoices();const v=voices.find(v=>v.lang.toLowerCase()===lang.toLowerCase())||voices.find(v=>v.lang.split("-")[0]===lang.split("-")[0]);if(voices.length&&!v)return {error:"No matching voice installed. Choose another speech language in Profile."};if(v)u.voice=v;
    speechSynthesis.speak(u);return {ok:true};
  } catch { return {error:"Could not play speech. Check your device speech settings."}; }
}
export async function stopSpeaking() {
  try {
    if (isNative()) { const { TextToSpeech } = await import("@capacitor-community/text-to-speech"); await TextToSpeech.stop(); }
    else if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
  } catch { /* ignore */ }
}
