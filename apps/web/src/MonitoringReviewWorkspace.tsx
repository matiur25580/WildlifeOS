import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ClipboardCheck, RefreshCw, ShieldCheck } from "lucide-react";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api/v1";
type MonitoringEntry = {
  _id: string;
  observedAt: string;
  outcome: string;
  notes: string;
  recordedBy: string;
  review?: { status?: "verified" | "follow_up_required"; reviewerId?: string; reviewedAt?: string; notes?: string };
};
type RescueCase = { _id: string; reference: string; status: string; monitoringEntries: MonitoringEntry[] };
type Oversight = { asOf:string; metrics:{releasedCases:number;observations:number;pendingReview:number;verified:number;followUpRequired:number;healthy:number;needsFollowUp:number;unobserved:number;deceased:number;reviewed:number;coveragePercent:number|null}; followUpQueue:Array<{caseId:string;reference:string;observationId:string;observedAt:string;outcome:string;notes:string;reviewerNotes?:string}> };

async function call<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${token}`);
  if (init.body) headers.set("Content-Type", "application/json");
  const response = await fetch(`${API}${path}`, { ...init, headers, credentials: "include" });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error?.message ?? `Request failed (${response.status})`);
  return body as T;
}

export function MonitoringReviewWorkspace({ token, role }: { token: string; role: string }) {
  const [cases, setCases] = useState<RescueCase[]>([]);\n  const [oversight, setOversight] = useState<Oversight|null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [drafts, setDrafts] = useState<Record<string, { decision: "verified" | "follow_up_required"; notes: string }>>({});
  const canReview = ["owner", "admin", "conservation_manager"].includes(role);
  const load = useCallback(async () => {
    try {
      setError("");
      const [result,summary] = await Promise.all([
        call<{ data: RescueCase[] }>("/conservation/rescue-cases?limit=50", token),
        call<{ data: Oversight }>("/conservation/rescue-cases/monitoring-oversight", token)
      ]);
      setCases(result.data.filter(item => item.status === "released" && item.monitoringEntries?.length));
      setOversight(summary.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to load monitoring records");
    }
  }, [token]);
  useEffect(() => { void load(); }, [load]);

  async function review(e: FormEvent, item: RescueCase, entry: MonitoringEntry) {
    e.preventDefault();
    const draft = drafts[entry._id] ?? { decision: "verified" as const, notes: "" };
    setBusy(true); setError(""); setMessage("");
    try {
      await call(`/conservation/rescue-cases/${item._id}/monitoring/${entry._id}/review`, token, {
        method: "PATCH", body: JSON.stringify(draft)
      });
      setMessage(`Monitoring observation ${entry._id.slice(-6)} reviewed.`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Unable to submit monitoring review");
    } finally {
      setBusy(false);
    }
  }

  return <section className="create-panel" style={{ marginTop: 24 }}>
    <div className="panel-heading">
      <div><span className="eyebrow">FIELD QUALITY ASSURANCE · M12</span><h2>Post-release monitoring reviews</h2></div>
      <button type="button" className="plain" onClick={() => void load()}><RefreshCw size={14}/> Refresh</button>
    </div>
    <p className="muted">Independent review and follow-up oversight for field-submitted observations after wildlife release. Review coverage reflects recorded manager decisions, not animal survival or ecological impact.</p>
    {error && <div className="error inline">{error}</div>}
    {message && <div className="security-note"><ShieldCheck size={14}/>{message}</div>}
    {oversight&&<><div className="metrics" aria-live="polite">
      <article><small>RELEASED CASES</small><strong>{oversight.metrics.releasedCases}</strong><span>Tenant-scoped cases</span></article>
      <article><small>OBSERVATIONS</small><strong>{oversight.metrics.observations}</strong><span>{oversight.metrics.pendingReview} pending independent review</span></article>
      <article><small>REVIEW COVERAGE</small><strong>{oversight.metrics.coveragePercent===null?"—":oversight.metrics.coveragePercent+"%"}</strong><span>{oversight.metrics.reviewed} reviewed observations</span></article>
      <article><small>FOLLOW-UP REQUIRED</small><strong>{oversight.metrics.followUpRequired}</strong><span>{oversight.metrics.needsFollowUp} field outcomes flagged</span></article>
    </div><div className="area-list"><div className="panel-heading"><div><span className="eyebrow">M12 · FOLLOW-UP QUEUE</span><h3>Oldest manager-confirmed follow-ups</h3></div><small className="muted">As of {new Date(oversight.asOf).toLocaleString()}</small></div>
      {oversight.followUpQueue.length?oversight.followUpQueue.map(item=><article className="area-row" key={item.observationId}><span className="area-symbol"><ClipboardCheck/></span><div className="area-info"><div><h3>{item.reference} · {item.outcome.replaceAll("_"," ")}</h3><span className="tag">Follow-up required</span></div><p>{new Date(item.observedAt).toLocaleString()} · {item.notes}</p>{item.reviewerNotes&&<p><strong>Review:</strong> {item.reviewerNotes}</p>}</div></article>):<div className="empty">No manager-confirmed follow-up items are currently recorded.</div>}
    </div></>}
    <div className="area-list">
      {cases.flatMap(item => item.monitoringEntries.map(entry => ({ item, entry }))).map(({ item, entry }) => {
        const draft = drafts[entry._id] ?? { decision: "verified" as const, notes: "" };
        return <article className="area-row" key={entry._id} style={{ alignItems: "flex-start" }}>
          <span className="area-symbol"><ClipboardCheck/></span>
          <div className="area-info" style={{ width: "100%" }}>
            <div><h3>{item.reference} · {entry.outcome.replaceAll("_", " ")}</h3><span className="tag">{entry.review?.status?.replaceAll("_", " ") ?? "pending review"}</span></div>
            <p>{new Date(entry.observedAt).toLocaleString()} · {entry.notes}</p>
            {entry.review ? <p><strong>Reviewer rationale:</strong> {entry.review.notes}</p> : canReview && <form onSubmit={e => void review(e, item, entry)} className="form-grid">
              <label>Decision<select value={draft.decision} onChange={e => setDrafts(current => ({ ...current, [entry._id]: { ...draft, decision: e.target.value as "verified" | "follow_up_required" } }))}>
                <option value="verified">Verify observation</option><option value="follow_up_required">Follow-up required</option>
              </select></label>
              <label>Review rationale<input required minLength={5} maxLength={2000} value={draft.notes} onChange={e => setDrafts(current => ({ ...current, [entry._id]: { ...draft, notes: e.target.value } }))} /></label>
              <button className="primary" disabled={busy}>Submit independent review</button>
            </form>}
          </div>
        </article>;
      })}
      {!cases.length && <div className="empty">No post-release monitoring observations are available for review.</div>}
    </div>
    <small className="muted">A field observer cannot review their own observation. Decisions are recorded once and retained in the audit history.</small>
  </section>;
}
