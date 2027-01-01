// A React-level test with in-memory WebView storage, no Firebase configuration or network.
import assert from "node:assert/strict";
import React from "react";
import TestRenderer,{act} from "react-test-renderer";
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k),clear:()=>m.clear()}};
globalThis.localStorage=storage();
globalThis.sessionStorage=storage();
globalThis.window={androidBridge:{postMessage(){}},addEventListener(){},removeEventListener(){}};
globalThis.androidBridge=globalThis.window.androidBridge;
globalThis.fetch=()=>{throw Error("Network disabled in test")};
const {AuthProvider,useAuth}=await import("../src/auth/AuthContext.jsx");
const {available}=await import("../src/auth/provider.js");
const {isNative}=await import("../src/native.js");
assert.equal(isNative(),true);
assert.equal(available,false);
let auth,tree;
const Probe=()=>{auth=useAuth();return null};
async function mount(){await act(async()=>{tree=TestRenderer.create(<AuthProvider><Probe/></AuthProvider>)}); assert(auth.ready);}
async function call(fn){let r;await act(async()=>{r=await fn()});return r;}
await mount();
assert.equal(auth.user,null);
assert.equal((await call(()=>auth.createLocalProfile({name:"Demo",username:"offline",password:"bad"}))).ok,false);
assert.equal((await call(()=>auth.createLocalProfile({name:"Demo",username:"offline",password:"TestPass123"}))).ok,true);
const id=auth.user.id;
assert(auth.user.localProfile);
assert(auth.user.hash && auth.user.salt && !auth.user.googleSub);
assert.notEqual(auth.user.hash,"TestPass123");
await call(()=>auth.logout());
assert.equal(auth.user,null);
await act(async()=>tree.unmount());
sessionStorage.clear();
await mount();
assert.equal(auth.user,null);
assert.equal((await call(()=>auth.login("offline","WrongPass123"))).ok,false);
assert.equal((await call(()=>auth.login("offline","TestPass123"))).ok,true);
assert.equal(auth.user.id,id);
assert.equal((await call(()=>auth.createLocalProfile({name:"Duplicate",username:"offline",password:"TestPass123"}))).ok,false);
await act(async()=>tree.unmount());
console.log("PASS: offline signup, password protection, local persistence, logout and offline re-login; no network.");
