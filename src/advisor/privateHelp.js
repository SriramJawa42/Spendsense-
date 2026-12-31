// Local app troubleshooting and scoped analysis; never changes records.
import {buildStats} from "./local.js";
import {today} from "../utils.js";
export function privateHelp(q,data,fmt){
 const t=q.toLowerCase();
 if(/(?:financial health|money health|affordability check|cash flow forecast|financial checkup|financial check-up)/.test(t)){
   const s=buildStats(data),left=s.budget-s.spent, net=s.income-s.spent;
   const overdue=data.tasks.filter(x=>!x.done&&x.due&&x.due<=today()).length;
   return ["Your recorded financial check-up (this month)", "Income: "+fmt(s.income)+" · spending: "+fmt(s.spent),"Net recorded cash flow: "+fmt(net),s.income>0?"Savings rate: "+(100*net/s.income).toFixed(1)+"%":"Savings rate unavailable: no income recorded.",s.budget>0?(left>=0?"Budget remaining: ":"Over budget by: ")+fmt(Math.abs(left)):"No monthly budget set.",s.spent>0?"Projected expense at current pace: "+fmt(s.projected):"No spending forecast yet.", "Tasks due: "+overdue, "Next: check missing income, upcoming bills and emergency savings. Estimates use recorded data, not your bank balance."].join("\n");
 }
 if(/\b(?:google|gmail|sign.?in|login|auth)\b/.test(t)&&/\b(?:error|fix|problem|fail\w*|not working|unable|rejected|domain|help)\b/.test(t))
   return "Google sign-in only verifies identity. Check that the exact website hostname is authorized in Firebase Authentication and Google is enabled. Allow the sign-in popup. Keep the same browser and address so your local records remain available. Try your previously enabled local password or fingerprint if available. No financial records are synced.";
 if(/\b(?:missing|lost|disappeared|not showing|restore|recover)\b/.test(t)&&/\b(?:data|record|expense|transaction|group|backup)\b/.test(t))
   return "Check the Google-linked profile, original browser, exact site address and Records filters. Different devices and website addresses have independent stores. In Settings → Backup & Restore, restore a saved JSON backup only after exporting the current device's copy. Don't clear browser storage. Cloud sync is disabled.";
 if(/\b(?:scan|receipt|ocr)\b/.test(t)&&/\b(?:error|fix|failed|problem|not working|incorrect|wrong)\b/.test(t))
   return "Open Scan. Check the language pack is installed, crop the receipt, use good lighting and rotate it upright. Select enhanced reading or paste the text manually. Review the total, date, category and method before saving. No image leaves this device.";
 if(/\b(?:split|group|settle)\b/.test(t)&&/\b(?:wrong|fix|error|problem|incorrect|not matching)\b/.test(t))
   return "Open Split → your group → History. Check the payer, total, participants and shares; exact shares must add up to the amount. Review payments in Settle up and mark paid only after a real payment. Correct the entry instead of duplicating it. Groups are local only.";
 if(/\b(?:emi|loan)\b/.test(t)&&/\b(?:wrong|fix|incorrect|not matching|error)\b/.test(t))
   return "Check that the principal excludes fees, rate is annual, tenure is in the selected months or years, and extra payment is entered separately. SpendSense uses a fixed-rate reducing-balance loan with end-of-month payments. Bank fees, daily interest, variable rates and rounding can cause differences. Compare your lender's schedule.";
 if(/\b(?:live|current|today'?s|latest)\b/.test(t)&&/\b(?:stock|price|exchange rate|news|market|weather|tax rule|gold rate|rate of interest)\b/.test(t))
   return "I work offline, so I cannot verify live information or current market rates. Enter the rate, price or other figures you want me to use; I can calculate and compare scenarios locally.";
 return null;
}
