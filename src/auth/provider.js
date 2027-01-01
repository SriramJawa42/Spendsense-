import { Capacitor, registerPlugin } from "@capacitor/core";
import { initializeApp } from "@firebase/app";
import { initializeAuth, browserSessionPersistence, browserPopupRedirectResolver, GoogleAuthProvider, signInWithPopup, signInWithPhoneNumber, RecaptchaVerifier } from "@firebase/auth";
import { isNative } from "../native";


import defaults from "./firebase-web.json";
const overrides = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};
const config = import.meta.env.MODE !== "spendsense" && Object.values(overrides).some(Boolean) ? overrides : defaults;
export const projectName = config.projectId;
const native = isNative() && Capacitor.isPluginAvailable("FirebaseAuthentication") && registerPlugin("FirebaseAuthentication");
export const available = isNative() ? !!native : Object.values(config).every(Boolean);
export const googleReady = available;
let web;
function auth() {
  if (!available) throw Error("Google sign-in needs Firebase setup.");
  return web ||= initializeAuth(initializeApp(config), {
    persistence: browserSessionPersistence, popupRedirectResolver: browserPopupRedirectResolver,
  });
}

export async function googleProof() {

  if (!available) throw Error("Google sign-in is unavailable in this build.");
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  const {user} = native ? await native.signInWithGoogle() : await signInWithPopup(auth(), provider);
  // Google verifies identity only. Do not keep a Firebase session for storage.
  await (native || web).signOut();
  const sub = user.providerData.find(p => p.providerId === "google.com")?.uid;
  if (!user.emailVerified || !sub || !user.email) throw Error("Verify your Google email first.");
  return {sub, email:user.email.toLowerCase(), name:user.displayName || user.email.split("@")[0]};
}

async function proof({user}, phone) {
  await (native || web).signOut();
  if (!user?.uid || user.phoneNumber !== phone) throw Error("Phone verification failed.");
  return { phone, phoneUid:user.uid };
}

export async function sendCode(phone, resendCode=false) {
  if (!available) throw Error("Mobile verification is unavailable in this build.");
  if (!native) {
    const verifier = new RecaptchaVerifier(auth(), "captcha", {size:"invisible"});
    try {
      const challenge = await signInWithPhoneNumber(web, phone, verifier);
      return {confirm: async code => proof(await challenge.confirm(code), phone)};
    } finally { verifier.clear(); }
  }
  const handles = [];
  let timer;
  try {
    let finish, fail;
    const response = new Promise((resolve,reject) => { finish=resolve; fail=reject; });
    handles.push(await native.addListener("phoneCodeSent", ({verificationId}) =>
      finish({confirm:async verificationCode => proof(await native.confirmVerificationCode({verificationId,verificationCode}),phone)})));
    handles.push(await native.addListener("phoneVerificationCompleted", event => finish({instant:event})));
    handles.push(await native.addListener("phoneVerificationFailed", () => fail(Error("SMS verification failed. Check the number and try again."))));
    timer=setTimeout(()=>fail(Error("SMS request timed out. Try again.")),60000);
    native.signInWithPhoneNumber({phoneNumber:phone,resendCode,timeout:0}).catch(fail);
    const result = await response;
    return result.instant ? {verified:await proof(result.instant,phone)} : result;
  } finally { clearTimeout(timer); await Promise.all(handles.map(h=>h.remove())); }
}

export async function endCloudSession(){
  if (!available) return;
  try { await (native || auth()).signOut(); } catch { /* no active session */ }
}
