import { useState } from "react";
import { Accordion } from "../components/ui";

const GUIDE = [
  ["Home & records", ["Tap a record to edit it, or swipe it left or right to delete it (you can undo).", "Use Search and Filter at the top of Records to find a transaction quickly."]],
  ["Add a transaction", ["Tap the + button, pick a category, enter the amount, then save.", "Quick add: type or speak a phrase like \"Coffee 120\" or \"Uber 180 yesterday\" on the Dashboard.", "Choose Repeat to schedule it daily, weekly, monthly or yearly."]],
  ["Scan receipts", ["Open Scan, take a photo or upload an image, check the details and save.", "Choose the language of the receipt first. Use Pro reading for two local enhancement passes; install language packs locally if needed.", "Got a bank or UPI message? Use Paste text on the Scan page."]],
  ["Budgets", ["Set a total monthly budget and a limit for each category.", "Suggest budgets fills limits from your last three months."]],
  ["Accounts & transfers", ["Add your cash, bank, card and wallet accounts with an opening balance.", "Use Transfer to move money between accounts. Transfers are not counted as spending."]],
  ["Scheduled", ["Schedules are added automatically when they become due and grouped as Today, Tomorrow, This week and Later.", "Pause, edit or delete a schedule from the Scheduled page."]],
  ["Insights", ["Switch between Month, Year and Custom Range.", "Tap a slice of the chart to see its transactions, or a day on the calendar."]],
  ["Advisor", ["Tap the Advisor button for ideas to improve your finances. It handles calculations, record queries, troubleshooting and, on supported devices, general questions with the on-device model.", "The quick buttons (daily average, month-end prediction, overspending level, saving target) answer instantly on your device."]],
  ["Backup & restore", ["Settings, Backup & Restore: export a backup file, import it later, or turn on Auto backup to keep a daily copy on this device."]],
];
const FAQ = [
  ["Can I use it without internet?", "In the Android app, create a device-only profile or sign in to it with your password without internet. Google sign-in needs a connection. Existing verified profiles can also use their configured local password or fingerprint. Scanning in English works offline too. Other scan languages need installed local packs. The optional language model may need a one-time download. No AI inference needs internet."],
  ["Is my financial data safe? Where is it stored?", "Personal records and group ledgers are stored on this device. Google verifies your identity. Receipt photos and AI prompts stay here. Manual sharing sends selected information only when you choose to share it. The AI assistant never uploads it."],
  ["How do I back up my expenses?", "Settings, Backup & Restore, Export backup. Save the file somewhere safe. Auto backup also keeps a daily copy on the device."],
  ["How do I restore my data on a new phone?", "Export a backup from your old device. Sign in on the new device, then use Settings → Backup & Restore → Import file."],
  ["Can I change the currency or language?", "Currency: Settings, Region. For scanning, choose the receipt's language on the Scan page. The app screens are in English."],
  ["How can I lock the app so others cannot see my expenses?", "Settings, Security: turn on App lock to set a PIN, and Hide amounts to mask all money values."],
  ["Does the app read my SMS or notifications?", "No. SpendSense never reads your messages or notifications. To add a bank or UPI payment, copy the message into Scan, Paste text, or use Quick add."],
  ["What can I say for voice entry?", "Short phrases such as \"Coffee 120\", \"Lunch 250 UPI\" or \"Salary 50000\". Voice is enabled only if an installed offline recognizer is available for your language."],
  ["Who can add or remove categories?", "Admins manage the shared category and payment method lists (Settings, Categories, or directly in the Add form)."],
];

export default function Help() {
  const [query,search]=useState("");
  const found=row=>row.flat().join(" ").toLowerCase().includes(query.trim().toLowerCase());
  const [tab, setTab] = useState("guide");
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-3"><div className="eyebrow">Help</div><h2 className="text-2xl font-extrabold">How to use SpendSense</h2></div>
      <input type="search" className="mb-3" aria-label="Search help" placeholder="Search help" value={query} onChange={e=>search(e.target.value)}/>
      <div role="tablist" className="mb-4 grid grid-cols-2 rounded-xl border border-line bg-panel p-1">
        {[["guide", "Guide"], ["faq", "FAQ"]].map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-lg py-2 text-sm font-semibold ${tab === k ? "bg-panel2 text-accent" : "text-dim"}`}>{l}</button>)}
      </div>
      {!(tab==="guide"?GUIDE:FAQ).some(found)&&<p className="mb-3">No matches in this tab.</p>}
      {tab === "guide" ? GUIDE.filter(found).map(([t, pts]) => (
        <section key={t} className="card"><h3 className="mb-2 font-bold">{t}</h3><ul className="grid gap-1 text-sm text-dim">{pts.map((p) => <li key={p}>• {p}</li>)}</ul></section>
      )) : <section className="card !py-1">{FAQ.filter(found).map(([q, a]) => <Accordion key={q} title={q}>{a}</Accordion>)}</section>}
    </div>
  );
}
