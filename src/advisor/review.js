export function review(question,data,fmt,now=new Date()){
  const q=question.toLowerCase();
  if(!/\b(monthly review|money checkup|spending forecast|forecast my spending|daily allowance|duplicate (payments|expenses|transactions)|budget pace)\b/.test(q))return null;
  if(data.privacy)return "Turn off privacy mode to see your review.";
  const year=now.getFullYear(), month=now.getMonth(), day=now.getDate();
  const days=new Date(year,month+1,0).getDate();
  const key=year+"-"+String(month+1).padStart(2,"0")+"-";
  const date=key+String(day).padStart(2,"0");
  const rows=data.tx.filter(x=>x.date.startsWith(key)&&x.date<=date);
  const expenses=rows.filter(x=>x.type==="expense");
  const sum=list=>list.reduce((s,x)=>s+Math.round(Number(x.amount)*100),0)/100;
  const spent=sum(expenses), income=sum(rows.filter(x=>x.type==="income"));
  if(q.includes("duplicate")){
    const seen=new Set(),matches=[];
    for(const x of expenses){
      const id=JSON.stringify([x.date,Number(x.amount),x.accountId,x.method,x.category,(x.note||"").trim().toLowerCase()]);
      if(seen.has(id))matches.push(x);
      seen.add(id);
    }
    return matches.length?"Possible repeated entries this month ("+matches.length+"). Review in Records before removing anything. "+matches.slice(0,5).map(x=>x.date+" · "+x.category+" · "+fmt(x.amount)).join("; "):"No matching repeated expenses found this month.";
  }
  const balance=data.budget-spent;
  const pace=expenses.length?"At the current daily average, estimated month-end spending is "+fmt(spent/day*days)+".":"No expenses recorded yet, so there is no forecast.";
  const budget=data.budget>0?(balance<0?"Over budget by "+fmt(-balance)+".":fmt(balance)+" left, or "+fmt(balance/(days-day+1))+" per day including today."):"Set a monthly budget to see your daily allowance.";
  const due=data.tasks.filter(t=>!t.done && t.due && t.due<=date).length;
  return "This month through "+date+" · Income "+fmt(income)+", spending "+fmt(spent)+", net "+fmt(income-spent)+". "+budget+" "+pace+" Tasks due or overdue: "+due+".";
}
