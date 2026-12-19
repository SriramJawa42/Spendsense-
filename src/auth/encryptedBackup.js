const enc=new TextEncoder(),dec=new TextDecoder(),iterations=600000;
const hex=b=>Array.from(new Uint8Array(b),x=>x.toString(16).padStart(2,"0")).join("");
const unhex=(v,n)=>{if(typeof v!=="string"||v.length!==n*2||!/^[0-9a-f]+$/.test(v))throw new Error("Invalid encrypted backup");return Uint8Array.from(v.match(/../g),x=>parseInt(x,16));};
const b64=b=>{const a=new Uint8Array(b);let s="";for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(s);};
const aad=enc.encode("SpendSense backup v1");
async function key(pass,salt){const material=await crypto.subtle.importKey("raw",enc.encode(pass),"PBKDF2",false,["deriveKey"]);return crypto.subtle.deriveKey({name:"PBKDF2",hash:"SHA-256",salt,iterations},material,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]);}
export async function encryptBackup(data,pass){
 if(typeof pass!=="string"||pass.length<15)throw new Error("Use a passphrase of at least 15 characters.");
 const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),k=await key(pass,salt);
 const encrypted=await crypto.subtle.encrypt({name:"AES-GCM",iv,additionalData:aad},k,enc.encode(JSON.stringify(data)));
 return {format:"spendsense-encrypted-v1",salt:hex(salt),iv:hex(iv),ciphertext:b64(encrypted)};
}
export async function decryptBackup(box,pass){
 if(box?.format!=="spendsense-encrypted-v1"||typeof box.ciphertext!=="string"||box.ciphertext.length>30000000)throw new Error("Invalid encrypted backup");
 try{const salt=unhex(box.salt,16),iv=unhex(box.iv,12),k=await key(pass,salt),b=Uint8Array.from(atob(box.ciphertext),x=>x.charCodeAt(0));return JSON.parse(dec.decode(await crypto.subtle.decrypt({name:"AES-GCM",iv,additionalData:aad},k,b)));}catch{throw new Error("Incorrect passphrase or damaged backup.");}
}
