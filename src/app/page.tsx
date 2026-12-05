"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownLeft, ArrowUpRight, Bell, ChartNoAxesCombined, ChevronDown,
  CircleHelp, CreditCard, Download, FileText, Home, LogOut, Menu,
  Plus, Search, Settings, ShieldCheck, Sparkles, Target, Trash2, Wallet,
  X, Pencil, TrendingUp, CalendarDays, Utensils, Car, ShoppingBag,
  GraduationCap, Receipt, HeartPulse, MoreHorizontal
} from "lucide-react";
import { supabase, supabaseReady } from "@/lib/supabase";

type Tx = {
  id: string; user_id: string; title: string; amount: number; kind: "income" | "expense";
  category: string; payment_method: string; transaction_date: string; note?: string | null; created_at?: string;
};
type Prefs = { monthly_budget: number; weekly_budget: number; savings_goal_name: string; savings_goal_target: number; savings_goal_saved: number; opening_balance: number; opening_balance_date: string };
const monthStart = () => `${new Date().getFullYear()}-${String(new Date().getMonth()+1).padStart(2,"0")}-01`
const defaultPrefs: Prefs = { monthly_budget: 30000, weekly_budget: 7500, savings_goal_name: "Emergency savings", savings_goal_target: 10000, savings_goal_saved: 0, opening_balance: 0, opening_balance_date: monthStart() };
const expenseCategories = ["Food & Dining", "Transport", "Shopping", "University", "Bills & Utilities", "Entertainment", "Health", "Personal", "Other"];
const incomeCategories = ["Salary", "Freelance", "Business", "Allowance", "Gift", "Other"];
const methods = ["Cash", "Bank", "Easypaisa", "JazzCash", "Debit/Credit Card", "Other"];
const money = (n: number) => new Intl.NumberFormat("en-PK", { style: "currency", currency: "PKR", maximumFractionDigits: 0 }).format(n || 0);
const localISODate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
const today = localISODate();
const dateLabel = (s: string) => new Date(s + "T00:00:00").toLocaleDateString("en-PK", { day: "numeric", month: "short", year: "numeric" });

function categoryIcon(category: string) {
  if (category.includes("Food")) return <Utensils size={17}/>;
  if (category.includes("Transport")) return <Car size={17}/>;
  if (category.includes("Shopping")) return <ShoppingBag size={17}/>;
  if (category.includes("University")) return <GraduationCap size={17}/>;
  if (category.includes("Health")) return <HeartPulse size={17}/>;
  return <Receipt size={17}/>;
}

export default function HomePage() {
  const [session, setSession] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [authMessage, setAuthMessage] = useState("");
  const [transactions, setTransactions] = useState<Tx[]>([]);
  const [prefs, setPrefs] = useState<Prefs>(defaultPrefs);
  const [page, setPage] = useState("Overview");
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<Tx | null>(null);
  const [kind, setKind] = useState<"expense" | "income">("expense");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Food & Dining");
  const [method, setMethod] = useState("Cash");
  const [transactionDate, setTransactionDate] = useState(today);
  const [note, setNote] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const [period, setPeriod] = useState("month");
  const [mobileNav, setMobileNav] = useState(false);
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); setLoading(false); });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (session?.user) loadData();
  }, [session?.user?.id]);

  async function loadData() {
    if (!supabase || !session?.user) return;
    setLoading(true);
    const [txRes, prefRes] = await Promise.all([
      supabase.from("transactions").select("*").order("transaction_date", { ascending: false }).order("created_at", { ascending: false }),
      supabase.from("user_preferences").select("*").maybeSingle()
    ]);
    if (!txRes.error) setTransactions(txRes.data || []);
    if (prefRes.data) setPrefs({
      monthly_budget: Number(prefRes.data.monthly_budget),
      weekly_budget: Number(prefRes.data.weekly_budget),
      savings_goal_name: prefRes.data.savings_goal_name,
      savings_goal_target: Number(prefRes.data.savings_goal_target),
      savings_goal_saved: Number(prefRes.data.savings_goal_saved),
      opening_balance: Number(prefRes.data.opening_balance ?? 0),
      opening_balance_date: prefRes.data.opening_balance_date || monthStart()
    });
    setLoading(false);
  }

  async function authenticate() {
    if (!supabase) return;
    setAuthBusy(true); setAuthMessage("");
    const result = authMode === "signin"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });
    if (result.error) setAuthMessage(result.error.message);
    else if (authMode === "signup" && !result.data.session) setAuthMessage("Account created. Check your email to confirm, then sign in.");
    setAuthBusy(false);
  }

  async function signOut() { await supabase?.auth.signOut(); setTransactions([]); }

  const now = new Date();
  const startOfWeek = new Date(now); startOfWeek.setDate(now.getDate() - ((now.getDay() + 6) % 7));
  const currentMonth = now.toISOString().slice(0, 7);
  const monthTx = transactions.filter(t => t.transaction_date.slice(0, 7) === currentMonth);
  const weekTx = transactions.filter(t => new Date(t.transaction_date + "T00:00:00") >= new Date(startOfWeek.toDateString()));
  const monthIncome = monthTx.filter(t => t.kind === "income").reduce((s,t)=>s+Number(t.amount),0);
  const monthExpense = monthTx.filter(t => t.kind === "expense").reduce((s,t)=>s+Number(t.amount),0);
  const weekExpense = weekTx.filter(t => t.kind === "expense").reduce((s,t)=>s+Number(t.amount),0);
  const net = monthIncome - monthExpense;
  const spentByCategory = useMemo(() => expenseCategories.map((c,i) => ({
    name:c, amount: monthTx.filter(t=>t.kind==="expense" && t.category===c).reduce((s,t)=>s+Number(t.amount),0),
    color:["#46D49A","#6C9CF4","#B18AF2","#E9B15D","#E77D7D","#56C5C1","#D68CB4","#A2ADBA","#77858D"][i]
  })).filter(c=>c.amount>0).sort((a,b)=>b.amount-a.amount), [transactions, currentMonth]);
  const totalExpense = transactions.filter(t=>t.kind==="expense").reduce((s,t)=>s+Number(t.amount),0);
  const totalIncome = transactions.filter(t=>t.kind==="income").reduce((s,t)=>s+Number(t.amount),0);
  const filteredTx = transactions.filter(t => (filter==="all" || t.kind===filter) && (t.title.toLowerCase().includes(query.toLowerCase()) || t.category.toLowerCase().includes(query.toLowerCase())));

  function openNew(kindValue: "expense"|"income" = "expense") {
    setEditing(null); setKind(kindValue); setTitle(""); setAmount(""); setCategory(kindValue==="expense"?"Food & Dining":"Salary");
    setMethod("Cash"); setTransactionDate(today); setNote(""); setShowForm(true);
  }
  function openEdit(tx: Tx) {
    setEditing(tx); setKind(tx.kind); setTitle(tx.title); setAmount(String(tx.amount)); setCategory(tx.category);
    setMethod(tx.payment_method); setTransactionDate(tx.transaction_date); setNote(tx.note || ""); setShowForm(true);
  }
  async function saveTransaction(e: React.FormEvent) {
    e.preventDefault(); if (!supabase || !session?.user || !title.trim() || Number(amount)<=0) return;
    const payload = { user_id: session.user.id, title: title.trim(), amount: Number(amount), kind, category, payment_method: method, transaction_date: transactionDate, note: note.trim() || null };
    const result = editing
      ? await supabase.from("transactions").update(payload).eq("id", editing.id).select().single()
      : await supabase.from("transactions").insert(payload).select().single();
    if (result.error) { setToast(result.error.message); return; }
    if (editing) setTransactions(old=>old.map(t=>t.id===editing.id?result.data: t));
    else setTransactions(old=>[result.data,...old]);
    setShowForm(false); setToast(editing?"Transaction updated":"Transaction saved");
  }
  async function deleteTransaction(id: string) {
    if (!supabase || !confirm("Delete this transaction permanently?")) return;
    const { error } = await supabase.from("transactions").delete().eq("id",id);
    if (error) setToast(error.message); else { setTransactions(old=>old.filter(t=>t.id!==id)); setToast("Transaction deleted"); }
  }
  async function savePrefs(next: Prefs) {
    if (!supabase || !session?.user) return;
    setPrefs(next);
    const { error } = await supabase.from("user_preferences").upsert({ user_id:session.user.id, ...next }, { onConflict:"user_id" });
    setToast(error ? error.message : "Settings saved");
  }
  function exportCsv() {
    const openingDate = prefs.opening_balance_date || monthStart();
    const ordered = [...transactions].sort((a,b) => a.transaction_date.localeCompare(b.transaction_date) || (a.created_at || "").localeCompare(b.created_at || ""));
    const rows: (string | number)[][] = [["Date","Type","Description","Category","Payment method","Income (PKR)","Expense (PKR)","Running balance (PKR)","Notes"]];
    let balance = 0;
    let openingApplied = false;
    let totalIncomeAfterOpening = 0;
    let totalExpenseAfterOpening = 0;
    const addOpening = () => {
      balance = Number(prefs.opening_balance) || 0;
      rows.push([openingDate,"Opening balance","Starting balance","—","—","","",balance.toFixed(2),"Balance carried forward from this date"]);
      openingApplied = true;
    };
    for (const t of ordered) {
      if (!openingApplied && t.transaction_date >= openingDate) addOpening();
      if (t.transaction_date < openingDate) {
        rows.push([t.transaction_date,t.kind,t.title,t.category,t.payment_method,t.kind === "income" ? Number(t.amount).toFixed(2) : "",t.kind === "expense" ? Number(t.amount).toFixed(2) : "","","Before opening balance date; excluded from running balance",]);
        continue;
      }
      const value = Number(t.amount) || 0;
      if (t.kind === "income") { balance += value; totalIncomeAfterOpening += value; }
      else { balance -= value; totalExpenseAfterOpening += value; }
      rows.push([t.transaction_date,t.kind,t.title,t.category,t.payment_method,t.kind === "income" ? value.toFixed(2) : "",t.kind === "expense" ? value.toFixed(2) : "",balance.toFixed(2),t.note || ""]);
    }
    if (!openingApplied) addOpening();
    rows.push([]);
    rows.push(["FINANCIAL SUMMARY"]);
    rows.push(["Opening balance (PKR)",Number(prefs.opening_balance || 0).toFixed(2)]);
    rows.push(["Total income since opening date (PKR)",totalIncomeAfterOpening.toFixed(2)]);
    rows.push(["Total expenses since opening date (PKR)",totalExpenseAfterOpening.toFixed(2)]);
    rows.push(["Closing balance (PKR)",balance.toFixed(2)]);
    rows.push([]);
    rows.push(["MONTHLY SUMMARY"]);
    rows.push(["Month","Opening balance (PKR)","Income (PKR)","Expenses (PKR)","Closing balance (PKR)"]);
    const monthly = new Map<string, { opening: number; income: number; expense: number }>();
    let carry = Number(prefs.opening_balance) || 0;
    for (const t of ordered) {
      if (t.transaction_date < openingDate) continue;
      const month = t.transaction_date.slice(0, 7);
      if (!monthly.has(month)) monthly.set(month, { opening: carry, income: 0, expense: 0 });
      const item = monthly.get(month)!;
      if (t.kind === "income") item.income += Number(t.amount) || 0;
      else item.expense += Number(t.amount) || 0;
      carry = item.opening + item.income - item.expense;
    }
    if (!monthly.has(openingDate.slice(0, 7))) monthly.set(openingDate.slice(0, 7), { opening: Number(prefs.opening_balance) || 0, income: 0, expense: 0 });
    for (const [month, item] of [...monthly.entries()].sort(([a],[b])=>a.localeCompare(b))) {
      rows.push([month,item.opening.toFixed(2),item.income.toFixed(2),item.expense.toFixed(2),(item.opening+item.income-item.expense).toFixed(2)]);
    }
    const csv = rows.map(r=>r.map(v=>`"${String(v ?? "").replaceAll('"','""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF",csv],{type:"text/csv;charset=utf-8;"}));
    const a=document.createElement("a"); a.href=url; a.download="penny-financial-statement.csv"; a.click(); URL.revokeObjectURL(url);
  }

  if (!supabaseReady) return <SetupScreen/>;
  if (loading && !session) return <div className="loading-screen"><div className="brand-mark"><Wallet/></div><p>Loading PENNY…</p></div>;
  if (!session) return <main className="auth-shell"><div className="auth-visual"><div className="auth-brand"><span className="brand-mark"><Wallet/></span><span>PENNY</span></div><div className="auth-copy"><span className="eyebrow">YOUR MONEY, IN FOCUS</span><h1>Make every<br/><em>rupee count.</em></h1><p>A calmer, clearer way to understand your spending, build better habits and stay in control.</p><div className="auth-mini-stats"><div><strong>PKR</strong><span>Built for your currency</span></div><div><strong>100%</strong><span>Your private account</span></div></div></div><div className="auth-foot">PERSONAL FINANCE, WITHOUT THE NOISE.</div></div><div className="auth-panel"><form className="auth-form" onSubmit={e=>{e.preventDefault();authenticate();}}><span className="eyebrow">{authMode==="signin"?"WELCOME BACK":"GET STARTED"}</span><h2>{authMode==="signin"?"Sign in to PENNY":"Create your account"}</h2><p className="muted">Your finances are private to your account.</p><label>Email address<input type="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label><label>Password<input type="password" required minLength={6} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 6 characters"/></label>{authMessage&&<div className="notice">{authMessage}</div>}<button className="primary full" disabled={authBusy}>{authBusy?"Please wait…":authMode==="signin"?"Sign in":"Create account"}</button><p className="switch-auth">{authMode==="signin"?"New to PENNY?":"Already have an account?"} <button type="button" onClick={()=>{setAuthMode(authMode==="signin"?"signup":"signin");setAuthMessage("");}}>{authMode==="signin"?"Create an account":"Sign in"}</button></p><div className="secure-note"><ShieldCheck size={15}/> Private account · Secure database access</div></form></div></main>;

  return <div className="app-shell">
    <aside className={`sidebar ${mobileNav?"open":""}`}>
      <div className="side-brand"><span className="brand-mark"><Wallet size={20}/></span><span>PENNY</span><button className="mobile-close" onClick={()=>setMobileNav(false)}><X/></button></div>
      <div className="side-label">WORKSPACE</div>
      <nav>{[{name:"Overview",icon:<Home/>},{name:"Transactions",icon:<Receipt/>},{name:"Insights",icon:<ChartNoAxesCombined/>},{name:"Budgets & goals",icon:<Target/>}].map(n=><button key={n.name} className={`nav-item ${page===n.name?"active":""}`} onClick={()=>{setPage(n.name);setMobileNav(false);}}>{n.icon}<span>{n.name}</span>{n.name==="Transactions"&&<span className="nav-count">{transactions.length}</span>}</button>)}</nav>
      <div className="sidebar-bottom"><div className="side-label">PREFERENCES</div><button className={`nav-item ${page==="Settings"?"active":""}`} onClick={()=>{setPage("Settings");setMobileNav(false);}}><Settings/><span>Settings</span></button><div className="profile-card"><div className="avatar">{session.user.email?.[0]?.toUpperCase()||"P"}</div><div className="profile-info"><strong>{session.user.email?.split("@")[0]}</strong><span>Personal account</span></div><button title="Sign out" onClick={signOut}><LogOut size={17}/></button></div></div>
    </aside>
    {mobileNav&&<div className="mobile-scrim" onClick={()=>setMobileNav(false)}/>}
    <main className="main-area">
      <header className="topbar"><div className="top-left"><button className="mobile-menu" onClick={()=>setMobileNav(true)}><Menu/></button><div><span className="crumb">Workspace</span><span className="crumb-sep">/</span><strong>{page}</strong></div></div><div className="top-actions"><span className="date-chip"><CalendarDays size={15}/>{now.toLocaleDateString("en-PK",{day:"numeric",month:"short",year:"numeric"})}</span><button className="icon-button" title="Help"><CircleHelp size={18}/></button><button className="avatar small" title={session.user.email||"Account"}>{session.user.email?.[0]?.toUpperCase()||"P"}</button></div></header>
      <div className="content">
        {page==="Overview"&&<><div className="page-heading"><div><span className="eyebrow">YOUR FINANCIAL SNAPSHOT</span><h1>Good to see you.</h1><p>Here’s what’s happening with your money this month.</p></div><button className="primary" onClick={()=>openNew("expense")}><Plus size={17}/> Add transaction</button></div>
          <section className="metric-grid"><Metric title="Total balance movement" value={money(net)} hint="Income minus expenses this month" icon={<Wallet/>} tone="mint"/><Metric title="Income this month" value={money(monthIncome)} hint="Money received" icon={<ArrowDownLeft/>} tone="blue"/><Metric title="Expenses this month" value={money(monthExpense)} hint="Money spent" icon={<ArrowUpRight/>} tone="rose"/><Metric title="Weekly spending" value={money(weekExpense)} hint="Since Monday" icon={<CalendarDays/>} tone="violet"/></section>
          <section className="overview-grid"><div className="panel spending-panel"><div className="panel-heading"><div><h3>Spending by category</h3><p>Your category breakdown for this month</p></div><span className="period-pill">This month <ChevronDown size={13}/></span></div>{spentByCategory.length===0?<EmptyState icon={<ChartNoAxesCombined/>} title="No spending data yet" text="Add an expense to start seeing your category breakdown."/>:<><div className="donut-wrap"><div className="donut" style={{background:`conic-gradient(${spentByCategory.map((c,i)=>`${c.color} ${spentByCategory.slice(0,i).reduce((s,x)=>s+x.amount,0)/monthExpense*100}% ${spentByCategory.slice(0,i+1).reduce((s,x)=>s+x.amount,0)/monthExpense*100}%`).join(",")})`}}><div className="donut-hole"><strong>{money(monthExpense)}</strong><span>Total spent</span></div></div><div className="legend">{spentByCategory.slice(0,6).map(c=><div className="legend-row" key={c.name}><span className="legend-dot" style={{background:c.color}}/><span>{c.name}</span><strong>{money(c.amount)}</strong></div>)}</div></div></>}</div>
          <div className="panel budget-panel"><div className="panel-heading"><div><h3>Budget overview</h3><p>Stay within your limits</p></div><button className="text-button" onClick={()=>setPage("Budgets & goals")}>Manage</button></div><BudgetLine label="Monthly budget" spent={monthExpense} budget={prefs.monthly_budget} tone="mint"/><BudgetLine label="Weekly budget" spent={weekExpense} budget={prefs.weekly_budget} tone="blue"/><div className="budget-tip"><Sparkles size={16}/><span>{monthExpense>prefs.monthly_budget?"You’re over your monthly limit. Review your spending.":"You’re tracking your spending. Keep your daily entries up to date."}</span></div></div></section>
          <section className="panel transactions-panel"><div className="panel-heading"><div><h3>Recent transactions</h3><p>Your latest money activity</p></div><button className="text-button" onClick={()=>setPage("Transactions")}>View all <ArrowUpRight size={14}/></button></div><TransactionTable items={transactions.slice(0,5)} onEdit={openEdit} onDelete={deleteTransaction}/></section>
        </>}
        {page==="Transactions"&&<><div className="page-heading"><div><span className="eyebrow">YOUR MONEY ACTIVITY</span><h1>Transactions</h1><p>Every rupee, accounted for.</p></div><button className="primary" onClick={()=>openNew()}><Plus size={17}/> Add transaction</button></div><section className="panel"><div className="toolbar"><div className="search-box"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search transactions…"/></div><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">All transactions</option><option value="expense">Expenses</option><option value="income">Income</option></select><button className="secondary" onClick={exportCsv}><Download size={16}/> Export CSV</button></div><TransactionTable items={filteredTx} onEdit={openEdit} onDelete={deleteTransaction}/></section></>}
        {page==="Insights"&&<><div className="page-heading"><div><span className="eyebrow">UNDERSTAND YOUR HABITS</span><h1>Insights</h1><p>A clearer picture of your financial patterns.</p></div></div><section className="metric-grid"><Metric title="All-time income" value={money(totalIncome)} hint="Total recorded" icon={<ArrowDownLeft/>} tone="blue"/><Metric title="All-time expenses" value={money(totalExpense)} hint="Total recorded" icon={<ArrowUpRight/>} tone="rose"/><Metric title="Net recorded" value={money(totalIncome-totalExpense)} hint="Income minus expenses" icon={<TrendingUp/>} tone="mint"/><Metric title="Transactions" value={String(transactions.length)} hint="All records" icon={<FileText/>} tone="violet"/></section><section className="panel"><div className="panel-heading"><div><h3>Category analysis</h3><p>Spending in the current month</p></div></div>{spentByCategory.length?spentByCategory.map(c=><div className="analysis-row" key={c.name}><div><span>{c.name}</span><strong>{money(c.amount)}</strong></div><div className="progress-track"><div style={{width:`${c.amount/monthExpense*100}%`,background:c.color}}/></div></div>):<EmptyState icon={<ChartNoAxesCombined/>} title="Insights will appear here" text="Record transactions to generate your spending analysis."/>}</section></>}
        {page==="Budgets & goals"&&<><div className="page-heading"><div><span className="eyebrow">PLAN WITH PURPOSE</span><h1>Budgets & goals</h1><p>Set limits that help you stay in control.</p></div></div><div className="settings-grid"><section className="panel settings-panel"><div className="panel-heading"><div><h3>Spending limits</h3><p>Set your weekly and monthly targets</p></div></div><label>Monthly budget (PKR)<input type="number" min="0" value={prefs.monthly_budget} onChange={e=>setPrefs({...prefs,monthly_budget:Number(e.target.value)})}/></label><label>Weekly budget (PKR)<input type="number" min="0" value={prefs.weekly_budget} onChange={e=>setPrefs({...prefs,weekly_budget:Number(e.target.value)})}/></label><button className="primary" onClick={()=>savePrefs(prefs)}>Save budgets</button></section><section className="panel settings-panel"><div className="panel-heading"><div><h3>Opening balance</h3><p>Set the amount you already had on a specific date. PENNY will carry it forward in your CSV statement.</p></div><Wallet/></div><label>Starting balance (PKR)<input type="number" min="0" step="0.01" value={prefs.opening_balance} onChange={e=>setPrefs({...prefs,opening_balance:Number(e.target.value)})}/></label><label>Balance start date<input type="date" value={prefs.opening_balance_date} onChange={e=>setPrefs({...prefs,opening_balance_date:e.target.value})}/></label><button className="primary" onClick={()=>savePrefs(prefs)}>Save opening balance</button></section><section className="panel settings-panel"><div className="panel-heading"><div><h3>Savings goal</h3><p>Give your savings a destination</p></div><Target/></div><label>Goal name<input value={prefs.savings_goal_name} onChange={e=>setPrefs({...prefs,savings_goal_name:e.target.value})}/></label><label>Target amount (PKR)<input type="number" min="0" value={prefs.savings_goal_target} onChange={e=>setPrefs({...prefs,savings_goal_target:Number(e.target.value)})}/></label><label>Already saved (PKR)<input type="number" min="0" value={prefs.savings_goal_saved} onChange={e=>setPrefs({...prefs,savings_goal_saved:Number(e.target.value)})}/></label><div className="goal-progress"><div><strong>{money(prefs.savings_goal_saved)}</strong><span>{Math.round(prefs.savings_goal_saved/Math.max(1,prefs.savings_goal_target)*100)}% complete</span></div><div className="progress-track"><div style={{width:`${Math.min(100,prefs.savings_goal_saved/Math.max(1,prefs.savings_goal_target)*100)}%`}}/></div></div><button className="primary" onClick={()=>savePrefs(prefs)}>Save goal</button></section></div></>}
        {page==="Settings"&&<><div className="page-heading"><div><span className="eyebrow">YOUR ACCOUNT</span><h1>Settings</h1><p>Manage your PENNY account and data.</p></div></div><section className="panel settings-panel"><div className="setting-row"><div><strong>Signed in as</strong><span>{session.user.email}</span></div><ShieldCheck/></div><div className="setting-row"><div><strong>Currency</strong><span>Pakistani Rupee (PKR)</span></div><CreditCard/></div><div className="setting-row"><div><strong>Data storage</strong><span>Supabase database · private account</span></div><ShieldCheck/></div><button className="secondary" onClick={exportCsv}><Download size={16}/> Export all transactions</button><button className="danger-button" onClick={signOut}><LogOut size={16}/> Sign out</button></section></>}
      </div>
      <footer className="app-footer"><span>© {now.getFullYear()} PENNY</span><span><ShieldCheck size={13}/> Your account · Your records</span></footer>
    </main>
    {showForm&&<div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setShowForm(false)}}><form className="transaction-modal" onSubmit={saveTransaction}><div className="modal-heading"><div><span className="eyebrow">{editing?"UPDATE RECORD":"NEW RECORD"}</span><h2>{editing?"Edit transaction":"Add transaction"}</h2></div><button type="button" className="icon-button" onClick={()=>setShowForm(false)}><X/></button></div><div className="kind-switch"><button type="button" className={kind==="expense"?"selected":""} onClick={()=>{setKind("expense");setCategory("Food & Dining")}}><ArrowUpRight size={16}/> Expense</button><button type="button" className={kind==="income"?"selected income":""} onClick={()=>{setKind("income");setCategory("Salary")}}><ArrowDownLeft size={16}/> Income</button></div><label>Description<input required autoFocus value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Lunch, petrol, salary"/></label><label>Amount (PKR)<input required type="number" min="1" step="1" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="0"/></label><div className="form-two"><label>Category<select value={category} onChange={e=>setCategory(e.target.value)}>{(kind==="expense"?expenseCategories:incomeCategories).map(c=><option key={c}>{c}</option>)}</select></label><label>Payment method<select value={method} onChange={e=>setMethod(e.target.value)}>{methods.map(m=><option key={m}>{m}</option>)}</select></label></div><label>Date<input type="date" required value={transactionDate} onChange={e=>setTransactionDate(e.target.value)}/></label><label>Note <span className="optional">(optional)</span><textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Add a note…"/></label><div className="modal-actions"><button type="button" className="secondary" onClick={()=>setShowForm(false)}>Cancel</button><button className="primary" type="submit">{editing?"Save changes":"Save transaction"}</button></div></form></div>}
    {toast&&<div className="toast"><span>{toast}</span><button onClick={()=>setToast("")}><X size={15}/></button></div>}
  </div>;
}

function Metric({title,value,hint,icon,tone}:{title:string;value:string;hint:string;icon:React.ReactNode;tone:string}) {
  return <div className="metric-card"><div className={`metric-icon ${tone}`}>{icon}</div><span className="metric-title">{title}</span><strong>{value}</strong><span className="metric-hint">{hint}</span></div>;
}
function BudgetLine({label,spent,budget,tone}:{label:string;spent:number;budget:number;tone:string}) {
  const pct=Math.min(100,spent/Math.max(1,budget)*100);
  return <div className="budget-line"><div className="budget-line-head"><span>{label}</span><strong>{money(spent)} <small>/ {money(budget)}</small></strong></div><div className="progress-track"><div className={tone} style={{width:`${pct}%`}}/></div><span className="budget-remaining">{money(Math.max(0,budget-spent))} remaining</span></div>;
}
function EmptyState({icon,title,text}:{icon:React.ReactNode;title:string;text:string}) {
  return <div className="empty-state"><div>{icon}</div><strong>{title}</strong><p>{text}</p></div>;
}
function TransactionTable({items,onEdit,onDelete}:{items:Tx[];onEdit:(t:Tx)=>void;onDelete:(id:string)=>void}) {
  if(!items.length)return <EmptyState icon={<Receipt/>} title="No transactions yet" text="Add your first income or expense to start building your financial picture."/>;
  return <div className="table-wrap"><table><thead><tr><th>TRANSACTION</th><th>CATEGORY</th><th>DATE</th><th>PAYMENT</th><th className="right">AMOUNT</th><th></th></tr></thead><tbody>{items.map(t=><tr key={t.id}><td><div className="transaction-name"><span className={`tx-icon ${t.kind}`}>{categoryIcon(t.category)}</span><div><strong>{t.title}</strong><small>{t.kind==="income"?"Income":"Expense"}</small></div></div></td><td><span className="category-pill">{t.category}</span></td><td>{dateLabel(t.transaction_date)}</td><td>{t.payment_method}</td><td className={`right amount ${t.kind}`}>{t.kind==="income"?"+":"−"}{money(Number(t.amount))}</td><td><div className="row-actions"><button title="Edit" onClick={()=>onEdit(t)}><Pencil size={15}/></button><button title="Delete" onClick={()=>onDelete(t.id)}><Trash2 size={15}/></button></div></td></tr>)}</tbody></table></div>;
}
function SetupScreen() {
  return <div className="setup-shell"><div className="setup-card"><div className="brand-mark"><Wallet/></div><span className="eyebrow">ONE-TIME SETUP</span><h1>Connect your database.</h1><p>To activate PENNY, create a Supabase project, run the included SQL schema, then add your project URL and anon key to <code>.env.local</code>.</p><ol><li>Create a project at <a href="https://supabase.com/dashboard" target="_blank" rel="noreferrer">Supabase</a>.</li><li>Open SQL Editor and run <code>supabase/schema.sql</code>.</li><li>Copy <code>.env.example</code> to <code>.env.local</code> and fill in your project URL and anon key.</li><li>Run <code>npm install</code>, then <code>npm run dev</code>.</li></ol><div className="secure-note"><ShieldCheck size={16}/> Row-level security is included in the database schema.</div></div></div>;
}
