// Local edition: reject requests from older clients; never forward data.
export default function handler(_req,res){res.statusCode=410;res.setHeader("content-type","application/json");res.setHeader("cache-control","no-store");res.end(JSON.stringify({ok:false,error:"local_only"}));}
