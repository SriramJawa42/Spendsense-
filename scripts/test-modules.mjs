import assert from "node:assert/strict";
import {repayment} from "../src/loan.js";
import {validateAlloc,shareMap,balances,suggest} from "../src/splitMath.js";

const close=(a,b)=>assert.ok(Math.abs(a-b)<0.0001,`${a} differs from ${b}`);
assert.equal(repayment(1000,0,10).emi,100);
assert.equal(repayment(200,0,10,500).rows[0].payment,200);
assert.equal(repayment(200,-1,10),null);
assert.equal(repayment(200,1,0),null);
assert.equal(repayment(200,1,601),null);
assert.equal(repayment(2500000,8.5,240).emi.toFixed(2),"21695.58");
for(const rate of [0,0.01,8.5,15])for(const n of [1,12,27,240,360])for(const extra of [0,1000,20000]){
  const p=repayment(320000,rate,n,extra);
  assert.equal(p.rows.at(-1).balance,0);
  assert(p.months<=n);
  close(p.rows.reduce((s,x)=>s+x.principal,0),320000);
  close(p.years.reduce((s,x)=>s+x.payment,0),p.total);
  assert(p.interest<=repayment(320000,rate,n).interest+0.0001);
}
const members=["A","B","C"], split=members;
assert.deepEqual(shareMap({amount:100,split}),{A:33.34,B:33.33,C:33.33});
for(const mode of ["exact","percent","shares"]){
  assert(!validateAlloc({mode,split,amount:100,alloc:{A:-10,B:110}}).ok);
}
assert(!validateAlloc({mode:"equal",split,amount:1.001}).ok);
assert.deepEqual(suggest({A:-0.3,B:0.29,C:0.01}).map(x=>x.amount),[0.29,0.01]);
for(let i=1;i<=100;i++){
  const group={members,items:[{amount:i/100,paidBy:"A",split},{amount:10.01,paidBy:"C",split}]};
  const payments=suggest(balances(group));
  group.items.push(...payments.map(s=>({...s,kind:"settle"})));
  assert.deepEqual(balances(group),{A:0,B:0,C:0});
}
console.log("Split rounding, settlement, input validation and EMI schedule tests passed.");
