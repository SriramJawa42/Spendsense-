import { Component, useEffect, useState } from "react";
import "./theme";
import { useAuth } from "./auth/AuthContext";
import Layout from "./components/Layout";
import ProfileCenter from "./pages/ProfileCenter";
import VerifiedSignIn from "./auth/VerifiedSignIn";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Records from "./pages/Records";
import Insights from "./pages/Insights";
import Budgets from "./pages/Budgets";
import Accounts from "./pages/Accounts";
import Scheduled from "./pages/Scheduled";
import Settings from "./pages/Settings";
import Scan from "./pages/Scan";
import Tasks from "./pages/Tasks";
import Split from "./pages/Split";
import Hub from "./pages/Hub";
import Help from "./pages/Help";
import { Loan, Savings, Sip, TaxGst } from "./pages/Calculators";

const PAGES = { profile:ProfileCenter, dashboard: Dashboard, records: Records, insights: Insights, budgets: Budgets, accounts: Accounts, scheduled: Scheduled, scan: Scan, settings: Settings, tasks: Tasks, split: Split, tax: TaxGst, sip: Sip, loan: Loan, savings: Savings, hub: Hub, help: Help };

class Boundary extends Component {
  state = { err: null };
  static getDerivedStateFromError(err) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div role="alert" className="card">
        <h2 className="font-bold">Something went wrong on this page.</h2>
        <p className="mt-1 text-sm text-dim">Your data is safe. Go back to the dashboard and try again.</p>
        <a className="btn mt-3 inline-block" href="#dashboard">Back to dashboard</a>
      </div>
    );
  }
}

function useHashPage() {
  const get = () => window.location.hash.replace("#", "") || "dashboard";
  const [page, setPage] = useState(get);
  useEffect(() => {
    const h = () => setPage(get());
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, []);
  return page;
}

export default function App() {
  const { ready, user } = useAuth();
  const hash = useHashPage();
  const ticket=new URLSearchParams(location.search).get("signin");
  if(ticket&&/^[a-f0-9]{64}$/.test(ticket))return <main className="mx-auto max-w-md p-6"><h1 className="text-2xl font-bold mb-5">Sign in to SpendSense</h1><VerifiedSignIn ticket={ticket}/></main>;
  if (!ready) return <p className="p-8 text-dim">Loading…</p>;
  if (!user) return <Login />;
  if(user.mustChange)return <PasswordChange/>;
  let page = hash;
  if (!PAGES[page]) page = "dashboard";
  const Page = PAGES[page];
  return <Layout page={page}><Boundary key={page}><Page key={user.id} /></Boundary></Layout>;
}

function PasswordChange(){const {changePassword,logout}=useAuth();const[old,setOld]=useState(""),[next,setNext]=useState(""),[error,setError]=useState(""),[busy,setBusy]=useState(false);return <main className="mx-auto max-w-md p-6"><form className="card grid gap-4" onSubmit={async e=>{e.preventDefault();setBusy(true);try{const r=await changePassword(old,next);if(!r.ok)setError(r.error);}catch{setError("Could not change password.");}finally{setBusy(false);}}}><h1 className="text-xl font-bold">Secure your account</h1><p className="text-sm text-dim">Choose a new password before accessing your data.</p><label className="lbl">Current password<input type="password" autoComplete="current-password" required value={old} onChange={e=>setOld(e.target.value)}/></label><label className="lbl">New passphrase (15+ characters)<input type="password" autoComplete="new-password" required value={next} onChange={e=>setNext(e.target.value)}/></label>{error&&<p role="alert" className="text-danger text-sm">{error}</p>}<button className="btn" disabled={busy}>Change password</button><button type="button" className="ghost justify-center" onClick={()=>logout()}>Sign out</button></form></main>;}
