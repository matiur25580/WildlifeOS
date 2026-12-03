import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ConservationWorkspace } from "./ConservationWorkspace.js";
import { ProjectWorkspace } from "./ProjectWorkspace.js";
import { RescueReleaseWorkspace } from "./RescueReleaseWorkspace.js";
import { MonitoringReviewWorkspace } from "./MonitoringReviewWorkspace.js";
import { RescueCloseoutWorkspace } from "./RescueCloseoutWorkspace.js";
import { RestorationReviewWorkspace } from "./RestorationReviewWorkspace.js";
import { Activity, ArrowUpRight, Leaf, LogOut, MapPinned, Plus, Search, ShieldCheck, Trees } from "lucide-react";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api/v1";
type Session = { accessToken: string; user: { id: string; name: string; email: string }; organization: { id: string; name: string; slug: string }; membership: { id: string; role: string } };
type Area = { _id: string; code: string; name: string; designation: string; country: string; region: string; areaHectares?: number | null; status: string };
async function api<T>(path: string, token?: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API}${path}`, { ...init, headers, credentials: "include" });
  if (!response.ok) { const body = await response.json().catch(() => ({})); throw new Error(body.error?.message ?? `Request failed (${response.status})`); }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}
const labels: Record<string,string> = { active:"Active", planning:"Planning", monitoring:"Monitoring", inactive:"Inactive" };
const designations = [["national_park","National park"],["wildlife_sanctuary","Wildlife sanctuary"],["reserve","Reserve"],["community_conserved","Community conserved"],["other","Other"]];

export default function App() {
  const [session,setSession] = useState<Session|null>(null);
  const [loading,setLoading] = useState(true);
  const [mode,setMode] = useState<"register"|"login">("register");
  const [identity,setIdentity] = useState({name:"",email:"",password:"",organizationName:"",organizationSlug:""});
  const [areas,setAreas] = useState<Area[]>([]);
  const [total,setTotal] = useState(0);
  const [query,setQuery] = useState("");
  const [status,setStatus] = useState("all");
  const [showForm,setShowForm] = useState(false);
  const [form,setForm] = useState({code:"",name:"",designation:"national_park",country:"",region:"",areaHectares:"",description:""});
  const [busy,setBusy] = useState(false);
  const [error,setError] = useState("");

  const loadAreas = useCallback(async (token:string) => {
    const params = new URLSearchParams({page:"1",limit:"50"});
    if(query.trim()) params.set("q",query.trim());
    if(status!=="all") params.set("status",status);
    const result = await api<{data:Area[];pagination:{total:number}}>(`/protected-areas?${params}`,token);
    setAreas(result.data); setTotal(result.pagination.total);
  },[query,status]);

  useEffect(() => {
    let alive = true;
    api<Session>("/auth/refresh",undefined,{method:"POST"}).then(v=>{if(alive)setSession(v);}).catch(()=>{if(alive)setSession(null);}).finally(()=>{if(alive)setLoading(false);});
    return ()=>{alive=false;};
  },[]);
  useEffect(()=>{if(session) loadAreas(session.accessToken).catch(e=>setError(e.message));},[session,loadAreas]);

  async function submitAuth(e:FormEvent) {
    e.preventDefault(); setBusy(true); setError("");
    try {
      const payload = mode==="register" ? {name:identity.name,email:identity.email,password:identity.password,organizationName:identity.organizationName} : {email:identity.email,password:identity.password,...(identity.organizationSlug?{organizationSlug:identity.organizationSlug}:{})};
      setSession(await api<Session>(mode==="register"?"/auth/register":"/auth/login",undefined,{method:"POST",body:JSON.stringify(payload)}));
    } catch(e) { setError(e instanceof Error?e.message:"Authentication failed"); } finally {setBusy(false);}
  }
  async function createArea(e:FormEvent) {
    e.preventDefault(); if(!session)return; setBusy(true); setError("");
    try {
      await api("/protected-areas",session.accessToken,{method:"POST",body:JSON.stringify({...form,areaHectares:form.areaHectares?Number(form.areaHectares):undefined})});
      setForm({code:"",name:"",designation:"national_park",country:"",region:"",areaHectares:"",description:""}); setShowForm(false); await loadAreas(session.accessToken);
    } catch(e) {setError(e instanceof Error?e.message:"Unable to save area");} finally {setBusy(false);}
  }
  async function logout(){try{await api("/auth/logout",undefined,{method:"POST"});}finally{setSession(null);setAreas([]);}}

  if(loading) return <div className="loading"><span className="brand-mark"><Leaf/></span><p>Preparing your workspace…</p></div>;
  if(!session) return <main className="auth-shell"><section className="auth-visual"><a className="brand light" href="#"><span className="brand-mark"><Leaf/></span> WildlifeOS</a><div className="visual-copy"><span className="eyebrow">CONSERVATION INTELLIGENCE</span><h1>Protect what<br/><em>cannot speak.</em></h1><p>A connected workspace for conservation organizations, protected landscapes, and field teams.</p></div><small>WILDLIFEOS · FIELD SYSTEMS</small></section><section className="auth-main"><div className="auth-card"><span className="eyebrow">YOUR CONSERVATION WORKSPACE</span><h2>{mode==="register"?"Create your organization":"Welcome back"}</h2><p className="muted">{mode==="register"?"Set up your team and begin your protected-area registry.":"Sign in to continue to your workspace."}</p><form onSubmit={submitAuth}>
    {mode==="register"&&<label>Your name<input required minLength={2} value={identity.name} onChange={e=>setIdentity({...identity,name:e.target.value})} placeholder="Full name"/></label>}
    <label>Work email<input required type="email" value={identity.email} onChange={e=>setIdentity({...identity,email:e.target.value})} placeholder="you@organization.org"/></label>
    <label>Password<input required type="password" minLength={mode==="register"?10:1} value={identity.password} onChange={e=>setIdentity({...identity,password:e.target.value})} placeholder={mode==="register"?"At least 10 characters":"Your password"}/></label>
    {mode==="register"?<label>Organization name<input required minLength={2} value={identity.organizationName} onChange={e=>setIdentity({...identity,organizationName:e.target.value})} placeholder="Eastern Forest Trust"/></label>:<label>Organization slug <small>Optional</small><input value={identity.organizationSlug} onChange={e=>setIdentity({...identity,organizationSlug:e.target.value})} placeholder="If you belong to multiple organizations"/></label>}
    {error&&<div className="error">{error}</div>}<button className="primary full" disabled={busy}>{busy?"Please wait…":mode==="register"?"Create workspace":"Sign in"} <ArrowUpRight size={16}/></button>
  </form><p className="switch">{mode==="register"?"Already have a workspace?":"New to WildlifeOS?"} <button onClick={()=>{setMode(mode==="register"?"login":"register");setError("");}}>{mode==="register"?"Sign in":"Create an organization"}</button></p><div className="security-note"><ShieldCheck size={15}/> Secure organization-scoped sessions</div></div></section></main>;

  const canCreate=["owner","admin","conservation_manager"].includes(session.membership.role);
  return <main className="app-shell"><aside className="sidebar"><a className="brand" href="#"><span className="brand-mark"><Leaf/></span> WildlifeOS</a><div className="org-card"><span>{session.organization.name.slice(0,1).toUpperCase()}</span><div><strong>{session.organization.name}</strong><small>{session.membership.role.replaceAll("_"," ")}</small></div></div><small className="side-caption">CONSERVATION</small><a className="side-item active"><MapPinned/> Protected areas <b>{total}</b></a><a className="side-item disabled"><Trees/> Species catalogue <small>Later</small></a><a className="side-item disabled"><Activity/> Field observations <small>Later</small></a><div className="sidebar-end"><div className="profile"><span>{session.user.name.slice(0,1).toUpperCase()}</span><div><strong>{session.user.name}</strong><small>{session.user.email}</small></div></div><button className="logout" onClick={logout}><LogOut size={16}/> Sign out</button></div></aside>
  <section className="main-area"><header className="topbar"><div><small>WORKSPACE / PROTECTED AREAS</small><strong>{session.organization.name}</strong></div><span className="secure"><ShieldCheck size={15}/> Secure workspace</span></header><div className="content">
    <div className="page-title"><div><span className="eyebrow">LAND & CONSERVATION ASSETS</span><h1>Protected areas</h1><p>Maintain a structured registry of the landscapes your organization protects.</p></div>{canCreate&&<button className="primary" onClick={()=>setShowForm(!showForm)}><Plus size={17}/> Add protected area</button>}</div>
    <div className="metrics"><article><small>REGISTERED AREAS</small><strong>{total}</strong><span><MapPinned size={14}/> Across your organization</span></article><article><small>ACTIVE IN RESULTS</small><strong>{areas.filter(a=>a.status==="active").length}</strong><span><ArrowUpRight size={14}/> Current filtered view</span></article><article><small>MONITORING</small><strong>{areas.filter(a=>a.status==="monitoring").length}</strong><span><Activity size={14}/> Current filtered view</span></article></div>
    {showForm&&<form className="create-panel" onSubmit={createArea}><div className="panel-heading"><div><span className="eyebrow">NEW RECORD</span><h2>Register a protected area</h2></div><button type="button" className="plain" onClick={()=>setShowForm(false)}>Close</button></div><div className="form-grid">
      <label>Area code<input required value={form.code} onChange={e=>setForm({...form,code:e.target.value})} placeholder="e.g. SUN-001"/></label><label>Area name<input required value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="Protected area name"/></label>
      <label>Designation<select value={form.designation} onChange={e=>setForm({...form,designation:e.target.value})}>{designations.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><label>Country<input required value={form.country} onChange={e=>setForm({...form,country:e.target.value})} placeholder="Country"/></label>
      <label>Region / state<input value={form.region} onChange={e=>setForm({...form,region:e.target.value})} placeholder="Region"/></label><label>Area (hectares)<input type="number" min="0.01" step="0.01" value={form.areaHectares} onChange={e=>setForm({...form,areaHectares:e.target.value})} placeholder="Optional"/></label>
      <label className="wide">Description<textarea rows={3} value={form.description} onChange={e=>setForm({...form,description:e.target.value})} placeholder="Conservation context and notes"/></label></div><div className="form-bottom"><small>Area codes are unique within your organization.</small><button className="primary" disabled={busy}>{busy?"Saving…":"Save protected area"}</button></div></form>}
    {error&&<div className="error inline">{error}</div>}
    <div className="directory-head"><div><h2>Area directory</h2><small>{total} records</small></div><div className="filters"><label><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search areas"/></label><select value={status} onChange={e=>setStatus(e.target.value)}><option value="all">All statuses</option><option value="active">Active</option><option value="planning">Planning</option><option value="monitoring">Monitoring</option><option value="inactive">Inactive</option></select></div></div>
    <div className="area-list">{areas.length?areas.map(area=><article className="area-row" key={area._id}><span className="area-symbol"><Trees/></span><div className="area-info"><div><h3>{area.name}</h3><span className={`tag ${area.status}`}>{labels[area.status]??area.status}</span></div><p>{area.code} · {area.designation.replaceAll("_"," ")} · {area.region?area.region+", ":""}{area.country}</p></div><span className="area-hectares">{area.areaHectares?area.areaHectares.toLocaleString()+" ha":"Area not set"}</span></article>):<div className="empty"><Trees size={28}/><strong>No protected areas found</strong><span>Add your first protected-area record or adjust the search filters.</span></div>}</div>
    <ConservationWorkspace token={session.accessToken} />
    <ProjectWorkspace token={session.accessToken} />
    <RescueReleaseWorkspace token={session.accessToken} />
    <MonitoringReviewWorkspace token={session.accessToken} role={session.membership.role} />
    <RescueCloseoutWorkspace token={session.accessToken} role={session.membership.role} userId={session.user.id} />
    <RestorationReviewWorkspace token={session.accessToken} role={session.membership.role} userId={session.user.id} />
    <footer className="foot"><span>WILDLIFEOS · CONSERVATION OPERATIONS</span><span>Tenant-isolated organization data</span></footer>
  </div></section></main>;
}
