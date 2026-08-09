import { useEffect, useState } from "react";
import { getAnalyses, getAnalysis, startScan } from "../api/client";
import CloudSelector from "../components/CloudSelector";
import ProgressTracker from "../components/ProgressTracker";
import ReportCard from "../components/ReportCard";
import Navbar from "../components/Navbar";

type Finding = { resource: string; type: string; issue: string; severity: "high" | "medium" | "low"; savings: string; fix: string };
type Analysis = { id: number; cloud: string; scope: string; created_at: string };
type Step = { step: string; message: string };

const cloudPlaceholder: Record<string, string> = {
  azure: "Resource Group name",
  aws: "AWS Region (e.g. us-east-1)",
  gcp: "GCP Project ID",
};

export default function Dashboard() {
  const [history, setHistory] = useState<Analysis[]>([]);
  const [cloud, setCloud] = useState("azure");
  const [scope, setScope] = useState("");
  const [running, setRunning] = useState(false);
  const [steps, setSteps] = useState<Step[]>([]);
  const [error, setError] = useState("");
  const [findings, setFindings] = useState<Finding[] | null>(null);

  useEffect(() => { getAnalyses().then(setHistory).catch(console.error); }, []);

  function runScan(e: React.FormEvent) {
    e.preventDefault();
    if (!scope.trim()) return;
    setError(""); setSteps([]); setFindings(null); setRunning(true);
    const ws = startScan(cloud, scope.trim(), (msg) => {
      if (msg.error) { setError(msg.error as string); setRunning(false); }
      else if (msg.step === "done") {
        setFindings(msg.findings as Finding[]);
        setRunning(false);
        getAnalyses().then(setHistory).catch(console.error);
      } else setSteps((p) => [...p, msg as unknown as Step]);
    });
    ws.onerror = () => { setError("Connection failed"); setRunning(false); };
  }

  async function loadAnalysis(id: number) {
    const data = await getAnalysis(id);
    setFindings(data.findings);
    setCloud(data.cloud);
    setScope(data.scope);
    setSteps([]); setError("");
  }

  const high   = findings?.filter(f => f.severity === "high").length ?? 0;
  const medium = findings?.filter(f => f.severity === "medium").length ?? 0;
  const low    = findings?.filter(f => f.severity === "low").length ?? 0;

  return (
    <div className="min-h-screen text-white" style={{ background: "#080d0d", fontFamily: "'Inter',system-ui,sans-serif" }}>
      <div className="fixed inset-0 pointer-events-none z-0" style={{
        backgroundImage: "linear-gradient(rgba(20,184,166,.03)1px,transparent 1px),linear-gradient(90deg,rgba(20,184,166,.03)1px,transparent 1px)",
        backgroundSize: "48px 48px"
      }} />
      <Navbar />
      <div className="relative z-10 pt-20">
        {!findings && (
          <div className="border-b px-8 py-20 text-center" style={{ borderColor: "rgba(255,255,255,.05)" }}>
            <div className="max-w-3xl mx-auto">
              <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest uppercase border rounded-full px-4 py-1.5 mb-8"
                style={{ color: "#14b8a6", borderColor: "rgba(20,184,166,.25)", background: "rgba(20,184,166,.06)" }}>
                <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
                Cloud Cost Analysis
              </div>
              <h1 className="text-5xl md:text-6xl font-black leading-tight mb-6" style={{ letterSpacing: "-0.03em" }}>
                Find what's costing you<br /><span style={{ color: "#14b8a6" }}>too much.</span>
              </h1>
              <p className="text-lg max-w-xl mx-auto leading-relaxed" style={{ color: "#6b8080" }}>
                Scan Azure, AWS, and GCP resources. Get AI-powered findings with severity ranking and exact CLI fix commands.
              </p>
            </div>
          </div>
        )}

        <div className="max-w-4xl mx-auto px-8 py-10 space-y-8">
          <div className="rounded-2xl p-6" style={{ background: "#0f1717", border: "1px solid rgba(255,255,255,.07)" }}>
            <p className="text-xs font-semibold uppercase tracking-widest mb-5" style={{ color: "#6b8080" }}>New Analysis</p>
            <form onSubmit={runScan} className="space-y-4">
              <CloudSelector value={cloud} onChange={(v) => { setCloud(v); setScope(""); }} />
              <div className="flex gap-3">
                <input type="text" placeholder={cloudPlaceholder[cloud]} value={scope}
                  onChange={(e) => setScope(e.target.value)} required
                  className="flex-1 text-white rounded-xl px-4 py-3 text-sm outline-none placeholder-gray-600"
                  style={{ background: "rgba(0,0,0,.3)", border: "1px solid rgba(255,255,255,.08)" }} />
                <button type="submit" disabled={running}
                  className="font-bold px-6 py-3 rounded-xl transition whitespace-nowrap text-sm"
                  style={{ background: "#14b8a6", color: "#000", opacity: running ? 0.6 : 1, boxShadow: "0 0 20px rgba(20,184,166,.25)" }}>
                  {running ? "Scanning..." : "Run Analysis →"}
                </button>
              </div>
            </form>
            {steps.length > 0 && <ProgressTracker steps={steps} />}
            {error && <p className="mt-4 text-xs px-3 py-2 rounded-lg" style={{ color: "#f87171", background: "rgba(248,113,113,.08)", border: "1px solid rgba(248,113,113,.2)" }}>{error}</p>}
          </div>

          {findings && (
            <div className="space-y-6">
              <div className="flex items-center justify-between flex-wrap gap-3">
                <div className="flex items-center gap-4 flex-wrap">
                  <h2 className="text-xl font-black">{findings.length} Issues Found</h2>
                  <div className="flex gap-2 text-xs">
                    {high > 0 && <span className="px-2.5 py-1 rounded-full border font-semibold" style={{ background: "rgba(248,113,113,.12)", color: "#f87171", borderColor: "rgba(248,113,113,.2)" }}>{high} High</span>}
                    {medium > 0 && <span className="px-2.5 py-1 rounded-full border font-semibold" style={{ background: "rgba(251,191,36,.12)", color: "#fbbf24", borderColor: "rgba(251,191,36,.2)" }}>{medium} Medium</span>}
                    {low > 0 && <span className="px-2.5 py-1 rounded-full border font-semibold" style={{ background: "rgba(52,211,153,.12)", color: "#34d399", borderColor: "rgba(52,211,153,.2)" }}>{low} Low</span>}
                  </div>
                </div>
                <button onClick={() => setFindings(null)} className="text-xs px-3 py-1.5 rounded-lg" style={{ color: "#6b8080", border: "1px solid rgba(255,255,255,.08)" }}>← New Scan</button>
              </div>
              {findings.length === 0 && (
                <div className="text-center py-16" style={{ color: "#6b8080" }}>
                  <p className="text-4xl mb-3">✓</p>
                  <p className="font-bold text-white text-lg">No issues detected</p>
                  <p className="text-sm mt-1">Your cloud looks healthy.</p>
                </div>
              )}
              <div className="space-y-3">{findings.map((f, i) => <ReportCard key={i} finding={f} />)}</div>
            </div>
          )}

          {!findings && history.length > 0 && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: "#6b8080" }}>Recent Analyses</p>
              <div className="space-y-2">
                {history.map((a) => (
                  <button key={a.id} onClick={() => loadAnalysis(a.id)}
                    className="w-full flex items-center justify-between rounded-xl px-5 py-4 text-left transition"
                    style={{ background: "#0f1717", border: "1px solid rgba(255,255,255,.05)" }}>
                    <div className="flex items-center gap-3">
                      <span className={`w-2 h-2 rounded-full ${a.cloud === "azure" ? "bg-blue-400" : a.cloud === "aws" ? "bg-orange-400" : "bg-red-400"}`} />
                      <span className="text-sm text-white">{a.scope}</span>
                      <span className="text-xs uppercase" style={{ color: "#6b8080" }}>{a.cloud}</span>
                    </div>
                    <span className="text-xs" style={{ color: "#4a6060" }}>{new Date(a.created_at).toLocaleDateString()}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
