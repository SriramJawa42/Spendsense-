import assert from "node:assert/strict";
import advisor from "../api/advisor.js";
import scan from "../api/scan.js";
globalThis.fetch=()=>{throw Error("Unexpected external request")};
for(const h of [advisor,scan]){
 for(const method of ["GET","POST","OPTIONS"]){
  const res={statusCode:0,setHeader(){},end(s){this.body=JSON.parse(s);}};
  await h({method,body:{question:"private",image:"private",summary:{income:50000}}},res);
  assert.equal(res.statusCode,410);assert.equal(res.body.error,"local_only");
 }
}
console.log("Both legacy cloud AI routes reject all requests without processing or forwarding input.");
