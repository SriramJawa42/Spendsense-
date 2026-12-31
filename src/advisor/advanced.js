// Deterministic, bounded calculations. No eval, network, or writes.
import { repayment } from "../loan.js";
const card=(title,rows,note="")=>({title,rows,note});
const nfmt=n=>Number.isFinite(n)?String(Number(n.toPrecision(11))):"Undefined";
const fail=(title,text)=>card(title,[["Check inputs",text]]);
const amount=s=>{const m=String(s).match(/^\s*([\d,.]+)\s*(k|thousand|lakhs?|crores?|cr)?\s*$/i);return m?Number(m[1].replaceAll(",",""))*(!m[2]?1:/^la/i.test(m[2])?1e5:/^cr/i.test(m[2])?1e7:1e3):NaN;};
function readMatrix(s){
  const a=JSON.parse(s);
  if(!Array.isArray(a)||!a.length||a.length>8||!Array.isArray(a[0])||!a[0].length||a[0].length>8||!a.every(r=>Array.isArray(r)&&r.length===a[0].length&&r.every(v=>typeof v==="number"&&Number.isFinite(v)&&Math.abs(v)<=1e12)))throw Error("Use rectangular numeric matrices, at most 8 × 8.");
  return a;
}
const show=a=>a.map(r=>"["+r.map(nfmt).join(", ")+"]").join("\n");
const transpose=a=>a[0].map((_,j)=>a.map(r=>r[j]));
function eliminate(a, augment){
  const n=a.length;if(a[0].length!==n)throw Error("This operation requires a square matrix.");
  const b=a.map((r,i)=>[...r,...(augment?augment[i]:[])]);let det=1;
  for(let i=0;i<n;i++){
    let p=i;for(let j=i+1;j<n;j++)if(Math.abs(b[j][i])>Math.abs(b[p][i]))p=j;
    if(Math.abs(b[p][i])<1e-12)return {det:0};
    if(p!==i){[b[i],b[p]]=[b[p],b[i]];det=-det;}
    const pivot=b[i][i];det*=pivot;
    b[i]=b[i].map(v=>v/pivot);
    for(let j=0;j<n;j++)if(j!==i){const k=b[j][i];b[j]=b[j].map((v,h)=>v-k*b[i][h]);}
  }
  return {det,result:b.map(r=>r.slice(n))};
}
export function matrixCalc(q){
  const t=q.toLowerCase();
  if(!/\b(matrix|matrices|determinant|transpose|inverse|linear system)\b/.test(t))return null;
  // Extract complete JSON arrays using bracket balancing, including separate matrices.
  const found=[];let depth=0,start=-1;
  for(let i=0;i<q.length;i++){if(q[i]==="["){if(!depth)start=i;depth++;}else if(q[i]==="]"&&depth){if(!--depth)found.push(q.slice(start,i+1));}}
  if(!found.length)return card("Matrix calculator",[["Example","determinant [[1,2],[3,4]]"],["Multiply","matrix [[1,2],[3,4]] * [[5,6],[7,8]]"],["Inverse","inverse [[1,2],[3,4]]"],["Linear system","linear system [[2,1],[1,-1]] = [[5],[1]]"]],"Use JSON-style rows; up to 8 × 8.");
  try{
    const a=readMatrix(found[0]),b=found[1]?readMatrix(found[1]):null;
    let r,title="Matrix result";
    if(/determinant/.test(t))return card("Determinant",[["Result",nfmt(eliminate(a).det)]]);
    if(/transpose/.test(t))r=transpose(a);
    else if(/inverse/.test(t)){const z=eliminate(a,a.map((_,i)=>a.map((_,j)=>+(i===j))));if(!z.result)throw Error("Matrix is singular or numerically near-singular.");r=z.result;}
    else if(/linear system/.test(t)){if(!b||b.length!==a.length)throw Error("Supply a matching right-hand-side column matrix.");const z=eliminate(a,b);if(!z.result)throw Error("No unique solution.");r=z.result;title="Linear system solution";}
    else if(b&&(/multiply|\*/.test(t))){if(a[0].length!==b.length)throw Error("Columns of A must equal rows of B.");r=a.map(row=>transpose(b).map(col=>row.reduce((s,v,i)=>s+v*col[i],0)));}
    else if(b&&(/subtract|add|\]\s*[+-]\s*\[/.test(t))){if(a.length!==b.length||a[0].length!==b[0].length)throw Error("Both matrices must have the same dimensions.");const sign=/subtract|\]\s*-\s*\[/.test(t)?-1:1;r=a.map((row,i)=>row.map((v,j)=>v+sign*b[i][j]));}
    else throw Error("Choose determinant, transpose, inverse, multiply, add, subtract or linear system.");
    if(r.flat().some(x=>!Number.isFinite(x)))throw Error("Result outside numeric range.");
    return card(title,[["Result",show(r)]],"Numerical calculation; ill-conditioned matrices may lose precision.");
  }catch(e){return fail("Matrix calculator",e.message);}
}
function polynomial(q){
  const m=q.match(/^(?:calculate\s+)?(differentiate|derivative(?: of)?|integrate|integral(?: of)?)\s+(.+?)(?:\s+from\s+(-?\d+(?:\.\d+)?)\s+to\s+(-?\d+(?:\.\d+)?))?\s*\??$/i);
  if(!m)return null;
  const e=m[2].toLowerCase().replace(/\s|\*/g,"").replace(/−/g,"-").replace(/\^\+/g,"^");
  if(!/^[+\-0-9.x^]+$/.test(e))return null;
  const parts=e.match(/[+-]?[^+-]+/g)||[];
  if(parts.join("")!==e||parts.length>30)return null;
  const coeff=new Map();
  for(const part of parts){
    const x=part.match(/^([+-]?)(?:(\d+(?:\.\d+)?|\.\d+)?x(?:\^(\d+))?|(\d+(?:\.\d+)?|\.\d+))$/);
    if(!x)return null;const power=x[4]!==undefined?0:Number(x[3]??1),c=(x[1]==="-"?-1:1)*Number(x[4]??x[2]??1);
    if(power>20||!Number.isFinite(c))return fail("Polynomial calculus","Use polynomial powers 0–20.");
    coeff.set(power,(coeff.get(power)||0)+c);
  }
  const deriv=/^d/i.test(m[1]),terms=[...coeff.entries()].filter(([p,c])=>c!==0&&(!deriv||p>0)).map(([p,c])=>deriv?[p-1,c*p]:[p+1,c/(p+1)]).sort((a,b)=>b[0]-a[0]);
  const expr=terms.map(([p,c],i)=>`${c<0?"-":i?"+":""}${Math.abs(c)===1&&p?"":nfmt(Math.abs(c))}${p?"x"+(p===1?"":"^"+p):""}`).join("")||"0";
  if(!deriv&&m[3]!=null){const a=+m[3],b=+m[4],f=x=>terms.reduce((v,[p,c])=>v+c*x**p,0);return card("Definite integral",[["Antiderivative",expr],["Result",nfmt(f(b)-f(a))]],"Power rule; evaluated at upper minus lower bound.");}
  return card(deriv?"Polynomial derivative":"Polynomial integral",[["Result",expr+(deriv?"":" + C")]],"Power rule applied term by term.");
}
export function advancedCalculation(q,fmt){
  const matrix=matrixCalc(q);if(matrix)return matrix;
  const poly=polynomial(q);if(poly)return poly;
  // Explicit two-scenario syntax; all model inputs are visible.
  const loan=q.match(/(?:compare|comparison)\s+(?:emi|loans?)\s+(?:for\s+)?([\d,.]+\s*(?:k|lakhs?|crores?|cr)?)\s+at\s+([\d.]+)%\s+(?:for\s+)?(\d+)\s*(years?|months?)\s+(?:vs\.?|versus|and)\s+([\d.]+)%\s+(?:for\s+)?(\d+)\s*(years?|months?)/i);
  if(loan){
    const p=amount(loan[1]),a=repayment(p,+loan[2],+loan[3]*(loan[4].startsWith("year")?12:1)),b=repayment(p,+loan[5],+loan[6]*(loan[7].startsWith("year")?12:1));
    if(!a||!b)return fail("Loan comparison","Use positive principal, 0–100% annual rates and 1–600 months.");
    return card("Loan comparison",[["Plan A EMI",fmt(a.emi)],["Plan A interest",fmt(a.interest)],["Plan B EMI",fmt(b.emi)],["Plan B interest",fmt(b.interest)],["B minus A EMI",fmt(b.emi-a.emi)],["B minus A total",fmt(b.total-a.total)]],"Fixed interest, monthly payments, no fees. Compare affordability as well as total cost.");
  }
  const pre=q.match(/(?:emi|loan)\s+(?:for\s+)?([\d,.]+\s*(?:k|lakhs?|crores?|cr)?)\s+at\s+([\d.]+)%\s+(?:for\s+)?(\d+)\s*(years?|months?)\s+(?:with\s+)?extra\s+([\d,.]+\s*(?:k|lakhs?|crores?|cr)?)/i);
  if(pre){
    const p=amount(pre[1]),r=+pre[2],n=+pre[3]*(pre[4].startsWith("year")?12:1),e=amount(pre[5]),a=repayment(p,r,n),b=repayment(p,r,n,e);
    if(!a||!b)return fail("EMI prepayment","Check amount, rate, term and extra payment.");
    return card("EMI prepayment",[["Regular monthly EMI",fmt(a.emi)],["With extra",fmt(a.emi+e)],["Old tenure",a.months+" months"],["New tenure",b.months+" months"],["Interest saved",fmt(Math.max(0,a.interest-b.interest))],["Total payment",fmt(b.total)]],"Fixed-rate monthly repayment; no prepayment fees.");
  }
  const dep=q.match(/(?:straight[- ]line\s+)?depreciation\s+([\d,.]+\s*(?:k|lakhs?|crores?)?)\s+(?:residual|salvage)\s+([\d,.]+\s*(?:k|lakhs?|crores?)?)\s+(?:for\s+)?([\d.]+)\s*years?/i);
  if(dep){const a=amount(dep[1]),b=amount(dep[2]),y=+dep[3];return a>=b&&y>0?card("Straight-line depreciation",[["Annual depreciation",fmt((a-b)/y)],["Monthly equivalent",fmt((a-b)/y/12)],["Residual value",fmt(b)]],"Accounting estimate, not a tax depreciation calculation."):fail("Depreciation","Cost must be at least residual value; years must be positive.");}
  const h=q.match(/(?:area\s+of\s+)?(?:rectangle|room)\s+(\d+(?:\.\d+)?)\s*(?:x|×|by|\*)\s*(\d+(?:\.\d+)?)(?:\s*(ft|m|cm))?/i);
  if(h){const a=+h[1],b=+h[2],u=h[3]||"units";return card("Rectangle",[["Area",nfmt(a*b)+" "+u+"²"],["Perimeter",nfmt(2*(a+b))+" "+u]]);}
  return null;
}
