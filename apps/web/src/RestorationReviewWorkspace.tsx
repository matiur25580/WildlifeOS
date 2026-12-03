import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ClipboardCheck, RefreshCw, Send, ShieldCheck } from "lucide-react";
const API = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api/v1";
type Restoration = { _id: string; title: string; intervention: string; status: string; targetAreaHectares?: number | null; actualAreaHectares?: number | null; targetPlants?: number | null; actualPlants?: number | null };
type Review = { _id: string; restorationId: string; summary: string; evidenceReferences: string[]; status: string; version: number; metrics: { area: Metric; plants: Metric }; proposerId: string; decisionRationale?: string };
type Metric = { state: string; target: number | null; actual: number | null; attainmentPercent: number | null; aboveTarget: boolean };
async function call<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers); if (init.body) headers.set("Content-Type", "application/json");
  headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API}${path}`, { ...init, headers, credentials: "include" });
  if (!response.ok) { const body = await response.json().catch(() => ({})); throw new Error(body.error?.message ?? `Request failed (${response.status})`); }
  return response.json() as Promise<T>;
}
function metricLabel(name: string, value?: Metric) {
  if (!value) return `${name}: unavailable`;
  if (value.state === "not_configured") return `${name}: no target recorded`;
  if (value.state === "not_supplied") return `${name}: actual measurement not supplied`;
  return `${name}: ${value.actual} / ${value.target} · ${value.attainmentPercent === null ? "zero target" : value.attainmentPercent + "%"}${value.aboveTarget ? " · above target" : ""}`;
}
export function RestorationReviewWorkspace({ token, role, userId }: { token: string; role: string; userId: string }) {
  const [restorations, setRestorations] = useState<Restoration[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [restorationId, setRestorationId] = useState("");
  const [summary, setSummary] = useState("");
  const [evidence, setEvidence] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const canReview = ["owner", "admin", "conservation_manager"].includes(role);
  const load = useCallback(async () => {
    const [source, register] = await Promise.all([
      call<{ data: Restoration[] }>("/conservation/projects/restoration?status=completed", token),
      call<{ data: Review[] }>("/conservation/restoration-reviews?limit=50", token)
    ]);
    setRestorations(source.data); setReviews(register.data);
  }, [token]);
  useEffect(() => { void load().catch(e => setError(e instanceof Error ? e.message : "Unable to load restoration reviews")); }, [load]);
  async function propose(e: FormEvent) {
    e.preventDefault(); if (!restorationId) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await call(`/conservation/restoration-reviews/restoration/${restorationId}/proposals`, token, { method: "POST", body: JSON.stringify({ summary, evidenceReferences: evidence.split(/\n|,/).map(v => v.trim()).filter(Boolean) }) });
      setSummary(""); setEvidence(""); setRestorationId(""); setMessage("Outcome review proposal submitted."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to submit outcome review"); }
    finally { setBusy(false); }
  }
  async function decide(item: Review, decision: "approved" | "returned_for_correction") {
    const rationale = window.prompt(decision === "approved" ? "Record the independent review rationale (minimum 20 characters):" : "Explain the correction required (minimum 20 characters):");
    if (!rationale || rationale.trim().length < 20) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await call(`/conservation/restoration-reviews/${item._id}/decision`, token, { method: "PATCH", body: JSON.stringify({ decision, rationale: rationale.trim(), expectedVersion: item.version }) });
      setMessage(decision === "approved" ? "Outcome record approved." : "Outcome record returned for correction."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to record decision"); }
    finally { setBusy(false); }
  }
  async function resubmit(item: Review) {
    const nextSummary = window.prompt("Update the outcome summary (minimum 20 characters):", item.summary);
    if (!nextSummary || nextSummary.trim().length < 20) return;
    setBusy(true); setError(""); setMessage("");
    try {
      await call(`/conservation/restoration-reviews/${item._id}/resubmit`, token, { method: "PATCH", body: JSON.stringify({ summary: nextSummary.trim(), evidenceReferences: item.evidenceReferences, expectedVersion: item.version }) });
      setMessage("Updated outcome snapshot resubmitted."); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to resubmit outcome review"); }
    finally { setBusy(false); }
  }
  return <section className="create-panel" style={{ marginTop: 24 }}>
    <div className="panel-heading"><div><span className="eyebrow">RESTORATION QUALITY GOVERNANCE · M14</span><h2>Outcome verification & evidence review</h2></div><button type="button" className="plain" onClick={() => void load()}><RefreshCw size={14}/> Refresh</button></div>
    <p className="muted">Independent review of recorded field measurements. Percentages compare supplied targets and actuals only; they do not certify ecological success.</p>
    {error && <div className="error inline">{error}</div>}{message && <div className="security-note">{message}</div>}
    <form onSubmit={propose}>
      <div className="form-grid">
        <label className="wide">Completed restoration work
          <select required value={restorationId} onChange={e => setRestorationId(e.target.value)}><option value="">Select a completed intervention</option>{restorations.map(item => <option key={item._id} value={item._id}>{item.title} · {item.intervention.replaceAll("_", " ")}</option>)}</select>
        </label>
        <label className="wide">Field outcome summary
          <textarea required minLength={20} maxLength={3000} rows={3} value={summary} onChange={e => setSummary(e.target.value)} placeholder="Describe what was measured, when and by whom; avoid unsupported ecological claims."/>
        </label>
        <label className="wide">Evidence references <small>Optional · one vault://, s3:// or gs:// reference per line</small>
          <textarea rows={2} value={evidence} onChange={e => setEvidence(e.target.value)} placeholder="vault://restoration/site-visit-001"/>
        </label>
      </div>
      <button className="primary" disabled={busy || !restorationId || summary.trim().length < 20}><Send size={15}/> Submit for independent review</button>
    </form>
    <div className="directory-head"><div><h2>Review register</h2><small>{reviews.length} records</small></div></div>
    <div className="area-list">{reviews.map(item => <article className="area-row" key={item._id}>
      <span className="area-symbol"><ClipboardCheck/></span>
      <div className="area-info">
        <div><h3>Restoration outcome · {item.restorationId.slice(-8)}</h3><span className={`tag ${item.status === "approved" ? "active" : ""}`}>{item.status.replaceAll("_", " ")}</span></div>
        <p>{metricLabel("Area", item.metrics?.area)} · {metricLabel("Plants", item.metrics?.plants)}</p>
        <p>{item.summary}</p>
        {item.decisionRationale && <p>Review note: {item.decisionRationale}</p>}
      </div>
      {canReview && item.status === "proposed" && item.proposerId !== userId && <div className="filters"><button className="plain" disabled={busy} onClick={() => void decide(item, "returned_for_correction")}>Return</button><button className="primary" disabled={busy} onClick={() => void decide(item, "approved")}><ShieldCheck size={14}/> Approve</button></div>}
      {item.status === "returned_for_correction" && (item.proposerId === userId || canReview) && <button className="plain" disabled={busy} onClick={() => void resubmit(item)}>Resubmit</button>}
    </article>)}{!reviews.length && <div className="empty">No restoration outcome reviews yet.</div>}</div>
  </section>;
}
