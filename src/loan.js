// Fixed rate, end-of-month payments, no fees. Retain precision until display.
export function repayment(principal,annual,months,extra=0){
  if(![principal,annual,extra].every(Number.isFinite)||principal<0.01||principal>1e12||annual<0||annual>100||extra<0||extra>1e12||!Number.isInteger(months)||months<1||months>600)return null;
  const i=annual/1200;
  const emi=i?principal*i/(-Math.expm1(-months*Math.log1p(i))):principal/months;
  let balance=principal,interest=0;
  const rows=[],years=[];
  for(let m=1;m<=months&&balance>0;m++){
    const charge=balance*i;
    let paid=Math.min(balance,emi+extra-charge);
    if(m===months || balance-paid<1e-7)paid=balance;
    balance-=paid;
    interest+=charge;
    rows.push({index:m,principal:paid,interest:charge,payment:paid+charge,balance});
    if(m%12===1)years.push({index:years.length+1,principal:0,interest:0,payment:0});
    const year=years.at(-1);
    year.principal+=paid;year.interest+=charge;year.payment+=paid+charge;year.balance=balance;
  }
  return {emi,interest,total:principal+interest,rows,years,months:rows.length};
}
