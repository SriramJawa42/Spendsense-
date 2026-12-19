import {authEnabled,storageConfigured,identity,createSession,readSession,revoke,start,complete,finish} from "./_lib/cloudAuth.js";
import {limiter,clientIp} from "./_lib/common.js";
const limited=limiter(30,300);
export default async function auth(req,res) {
  res.setHeader("Access-Control-Allow-Origin","*");res.setHeader("Access-Control-Allow-Headers","content-type");res.setHeader("Access-Control-Allow-Methods","POST, OPTIONS");res.setHeader("Cache-Control","no-store");res.setHeader("Content-Type","application/json");
  const send=(n,b)=>{res.statusCode=n;res.end(JSON.stringify(b));};
  if(req.method==="OPTIONS"){res.statusCode=204;return res.end();}
  if(req.method!=="POST")return send(405,{ok:false,error:"Method not allowed."});
  if(!authEnabled())return send(503,{ok:false,error:"Verified sign-in is not configured on this SpendSense server."});
  if(!storageConfigured())return send(503,{ok:false,error:"Shared storage is not configured. Add the Upstash REST URL and token on your SpendSense server."});
  if(limited(clientIp(req)))return send(429,{ok:false,error:"Try again later."});
  try {
    const b=typeof req.body==="string"?JSON.parse(req.body):req.body;
    if(JSON.stringify(b||{}).length>18000)return send(413,{ok:false,error:"Request too large."});
    if(b.type==="exchange")return send(200,await createSession(await identity(b.idToken)));
    if(b.type==="start"){await start(b.id,b.challenge);return send(200,{ok:true});}
    if(b.type==="complete"){await complete(b.id,await identity(b.idToken));return send(200,{ok:true});}
    if(b.type==="finish")return send(200,await finish(b.id,b.verifier));
    if(b.type==="revoke"){await revoke(b.session);return send(200,{ok:true});}
    if(b.type==="check"){const profile=await readSession(b.session);return send(profile?200:401,{ok:!!profile,profile,error:profile?undefined:"Sign in again."});}
    return send(400,{ok:false,error:"Invalid request."});
  } catch {return send(401,{ok:false,error:"Could not verify sign-in. Restart the sign-in flow or check server configuration."});}
}
