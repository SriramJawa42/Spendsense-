// Called before cap add/sync. Without a valid Firebase config, exclude only the native Firebase plugin.
import fs from "node:fs";
const file="capacitor.config.json";
const cfg=JSON.parse(fs.readFileSync(file,"utf8"));
const pkg=JSON.parse(fs.readFileSync("package.json","utf8"));
const firebase=process.env.FIREBASE_ANDROID_JSON?.trim();
let enabled=false;
if(process.env.REQUIRE_FIREBASE==="true" && !firebase) throw Error("FIREBASE_ANDROID_JSON secret is required when Firebase is enabled.");
if(firebase) {
  const doc=JSON.parse(firebase);
  if(!doc.client?.some(client=>client.client_info?.android_client_info?.package_name===cfg.appId)) throw Error("FIREBASE_ANDROID_JSON does not contain "+cfg.appId);
  fs.writeFileSync("google-services.json",firebase);
  enabled=true;
  delete cfg.android.includePlugins;
  cfg.plugins ||= {};
  cfg.plugins.FirebaseAuthentication={providers:["phone","google.com"]};
}
if(!enabled) {
  // Capacitor discovers native plugins from installed packages. Include all existing native plugins except Firebase.
  cfg.android.includePlugins=Object.keys(pkg.dependencies).filter(name=>{
    if(name==="@capacitor-firebase/authentication") return false;
    try {return !!JSON.parse(fs.readFileSync("node_modules/"+name+"/package.json","utf8")).capacitor?.android;} catch {return false;}
  });
  cfg.plugins ||= {};
  delete cfg.plugins.FirebaseAuthentication;

}
fs.writeFileSync(file,JSON.stringify(cfg,null,2)+"\n");
console.log(enabled?"Google-enabled Android build (offline profiles also supported).":"Offline-first Android build; Google Firebase plugin omitted.");
