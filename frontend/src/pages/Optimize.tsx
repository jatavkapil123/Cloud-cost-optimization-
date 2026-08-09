import { useState, useEffect } from "react";
import { startOptimize, getOptimizations, getOptimization } from "../api/client";
import CloudSelector from "../components/CloudSelector";
import ProgressTracker from "../components/ProgressTracker";
import Navbar from "../components/Navbar";

type RemovableItem = { resource: string; type: string; reason: string; monthly_cost: string; remove_command: string };
type ResizeItem = { resource: string; type: string; current_size: string; recommended_size: string; reason: string; savings: string; resize_command: string };
type OptimizationItem = { resource: string; type: string; method: string; description: string; savings: string; steps: string[] };
type Plan = { total_estimated_savings: string; summary: string; removable: RemovableItem[]; resize: ResizeItem[]; optimizations: OptimizationItem[] };
type Step = { step: string; message: string };
type HistoryItem = { id: number; cloud: string; scope: string; created_at: string };

function parseSavings(s: string): number {
  if (!s) return 0;
  const m = s.match(/\$?([\d,]+)/);
  return m ? parseFloat(m[1].replace(",", "")) : 0;
}

function CopyBtn({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
      className="shrink-0 text-xs px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-teal-500/20 text-gray-400 hover:text-teal-300 border border-white/8 transition">
      {copied ? "✓" : "Copy"}
    </button>
  );
}

function Bar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5">
        <span className="text-gray-400">{label}</span>
        <span className="text-white font-medium">${value}/mo · {pct}%</span>
      </div>
      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all duration-700`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

const tabs = [
  { id: "dashboard", label: "Dashboard" },
  { id: "removable", label: "Remove" },
  { id: "resize",    label: "Resize" },
  { id: "methods",   label: "Methods" },
] as const;
type TabId = typeof tabs[number]["id"];

export default function Optimize() {
  const [cloud, setCloud] = useState("azure");
  const [scope, setScope] = useState("");
  const [running, setRunning] = useState(false);
  const [steps, setSteps] = useState<Step[]>([]);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [error, setError] = useState("");
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [tab, setTab] = useState<TabId>("dashboard");

  const cloudPlaceholder: Record<string, string> = {
    azure: "Resource Group name", aws: "AWS Region", gcp: "GCP Project ID",
  };

  useEffect(() => { getOptimizations().then(setHistory).catch(console.error); }, []);

  async function loadHistory(id: number) {
    const data = await getOptimization(id);
    setPlan(data.plan); setSteps([]); setError(""); setTab("dashboard");
  }

  function runOptimize(e: React.FormEvent) {
    e.preventDefault();
    if (!scope.trim()) return;
    setError(""); setSteps([]); setPlan(null); setRunning(true); setTab("dashboard");
    const ws = startOptimize(cloud, scope.trim(), (msg) => {
      if (msg.error) { setError(msg.error as string); setRunning(false); }
      else if (msg.step === "done") { setPlan(msg.plan as Plan); setRunning(false); getOptimizations().then(setHistory).catch(console.error); }
      else setSteps((p) => [...p, msg as unknown as Step]);
    });
    ws.onerror = () => { setError("Connection failed"); setRunning(false); };
  }

  const removableSavings = plan?.removable.reduce((s, r) => s + parseSavings(r.monthly_cost), 0) ?? 0;
  const resizeSavings    = plan?.resize.reduce((s, r) => s + parseSavings(r.savings), 0) ?? 0;
  const methodSavings    = plan?.optimizations.reduce((s, o) => s + parseSavings(o.savings), 0) ?? 0;
  const maxSavings       = Math.max(removableSavings, resizeSavings, methodSavings, 1);

  return (
    <div className="min-h-screen bg-[#0a0f0f] text-white">
      <Navbar />
      <div className="pt-20">

        {!plan && (
          <div className="bg-grid border-b border-white/5 px-8 py-16">
            <div className="max-w-5xl mx-auto">
              <p className="text-xs text-teal-400 font-medium tracking-widest uppercase mb-4">— Cost Optimization</p>
              <h1 className="text-5xl font-bold leading-tight mb-4">
                Stop paying for capacity<br />nobody is <span className="text-teal-400">using.</span>
              </h1>
              <p className="text-gray-500 text-lg max-w-xl">
                Get a full optimization plan — what to remove, what to resize, and which techniques will save you the most.
              </p>
            </div>
          </div>
        )}

        <div className="max-w-5xl mx-auto px-8 py-10 space-y-8">

          {/* Scan form */}
          <div className="bg-[#111818] border border-white/8 rounded-2xl p-6">
            <h2 className="text-xs font-semibold text-gray-500 mb-5 uppercase tracking-wider">Run Optimization Plan</h2>
            <form onSubmit={runOptimize} className="space-y-4">
              <CloudSelector value={cloud} onChange={(v) => { setCloud(v); setScope(""); }} />
              <div className="flex gap-3">
                <input
                  type="text" placeholder={cloudPlaceholder[cloud]} value={scope}
                  onChange={(e) => setScope(e.target.value)} required
                  className="flex-1 bg-black/30 border border-white/8 text-white rounded-xl px-4 py-3 text-sm outline-none focus:border-teal-500/50 transition placeholder-gray-600"
                />
                <button type="submit" disabled={running}
                  className="bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-black font-semibold px-6 py-3 rounded-xl transition whitespace-nowrap">
                  {running ? "Analyzing..." : "Analyze →"}
                </button>
              </div>
            </form>
            {steps.length > 0 && <ProgressTracker steps={steps} />}
            {error && <p className="mt-4 text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">{error}</p>}
          </div>

          {/* History */}
          {!plan && !running && history.length > 0 && (
            <div>
              <h3 className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">Recent Optimizations</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {history.map((h) => (
                  <button key={h.id} onClick={() => loadHistory(h.id)}
                    className="flex items-center justify-between bg-[#111818] hover:bg-[#161f1f] border border-white/5 hover:border-teal-500/20 rounded-xl px-4 py-3 transition text-left group">
                    <div className="flex items-center gap-3">
                      <span className={`w-2 h-2 rounded-full ${h.cloud === "azure" ? "bg-blue-400" : h.cloud === "aws" ? "bg-orange-400" : "bg-red-400"}`} />
                      <span className="text-sm">{h.scope}</span>
                      <span className="text-xs text-gray-600 uppercase">{h.cloud}</span>
                    </div>
                    <span className="text-xs text-gray-600 group-hover:text-teal-400 transition">{new Date(h.created_at).toLocaleDateString()}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Results */}
          {plan && (
            <div className="space-y-6">
              {/* Savings hero */}
              <div className="bg-[#0d1a1a] border border-teal-500/20 rounded-2xl p-6 flex flex-col md:flex-row items-start md:items-center gap-6">
                <div className="shrink-0">
                  <p className="text-xs text-teal-400 uppercase tracking-wider mb-1">Total Estimated Savings</p>
                  <p className="text-5xl font-bold text-teal-300">{plan.total_estimated_savings}</p>
                  <p className="text-xs text-gray-500 mt-1">per month</p>
                </div>
                <div className="w-px h-12 bg-white/10 hidden md:block" />
                <p className="text-sm text-gray-400 leading-relaxed">{plan.summary}</p>
              </div>

              {/* Tabs */}
              <div className="flex gap-1 bg-[#111818] border border-white/5 rounded-xl p-1">
                {tabs.map((t) => {
                  const count = t.id === "removable" ? plan.removable.length : t.id === "resize" ? plan.resize.length : t.id === "methods" ? plan.optimizations.length : null;
                  return (
                    <button key={t.id} onClick={() => setTab(t.id)}
                      className={`flex-1 py-2.5 px-3 rounded-lg text-sm font-medium transition flex items-center justify-center gap-2 ${tab === t.id ? "bg-teal-500 text-black" : "text-gray-500 hover:text-white"}`}>
                      {t.label}
                      {count !== null && <span className={`text-xs px-1.5 py-0.5 rounded-full ${tab === t.id ? "bg-black/20" : "bg-white/10"}`}>{count}</span>}
                    </button>
                  );
                })}
              </div>

              {/* Dashboard tab */}
              {tab === "dashboard" && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-[#111818] border border-white/5 rounded-2xl p-5">
                      <p className="text-xs text-red-400 uppercase tracking-wider mb-2">Removable</p>
                      <p className="text-4xl font-bold">{plan.removable.length}</p>
                      <p className="text-xs text-gray-500 mt-1">unused resources</p>
                    </div>
                    <div className="bg-[#111818] border border-white/5 rounded-2xl p-5">
                      <p className="text-xs text-yellow-400 uppercase tracking-wider mb-2">To Resize</p>
                      <p className="text-4xl font-bold">{plan.resize.length}</p>
                      <p className="text-xs text-gray-500 mt-1">over-provisioned</p>
                    </div>
                    <div className="bg-[#111818] border border-white/5 rounded-2xl p-5">
                      <p className="text-xs text-blue-400 uppercase tracking-wider mb-2">Optimizations</p>
                      <p className="text-4xl font-bold">{plan.optimizations.length}</p>
                      <p className="text-xs text-gray-500 mt-1">techniques available</p>
                    </div>
                  </div>

                  <div className="bg-[#111818] border border-white/5 rounded-2xl p-6 space-y-4">
                    <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Savings Breakdown</p>
                    <Bar label="Remove unused resources"    value={removableSavings} max={maxSavings} color="bg-red-500" />
                    <Bar label="Resize over-provisioned"    value={resizeSavings}    max={maxSavings} color="bg-yellow-500" />
                    <Bar label="Apply optimization methods" value={methodSavings}    max={maxSavings} color="bg-teal-500" />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-[#111818] border border-white/5 rounded-2xl p-5">
                      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Where You're Wasting</p>
                      <div className="space-y-3">
                        {plan.removable.slice(0, 4).map((r, i) => (
                          <div key={i} className="flex items-center justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-sm text-white truncate">{r.resource}</p>
                              <p className="text-xs text-gray-600 truncate">{r.type}</p>
                            </div>
                            <span className="text-xs text-red-400 shrink-0">{r.monthly_cost || "unknown"}</span>
                          </div>
                        ))}
                        {plan.removable.length === 0 && <p className="text-xs text-gray-600">No removable resources found</p>}
                      </div>
                    </div>
                    <div className="bg-[#111818] border border-white/5 rounded-2xl p-5">
                      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">How You Can Save</p>
                      <div className="space-y-3">
                        {[
                          ...plan.removable.slice(0, 2).map(r => ({ label: `Remove ${r.resource}`, savings: r.monthly_cost, color: "text-red-400" })),
                          ...plan.resize.slice(0, 2).map(r => ({ label: `Resize ${r.resource}`, savings: r.savings, color: "text-yellow-400" })),
                          ...plan.optimizations.slice(0, 2).map(o => ({ label: o.method, savings: o.savings, color: "text-teal-400" })),
                        ].slice(0, 5).map((item, i) => (
                          <div key={i} className="flex items-center justify-between gap-2">
                            <p className="text-sm text-gray-300 truncate">{item.label}</p>
                            <span className={`text-xs font-semibold shrink-0 ${item.color}`}>{item.savings || "unknown"}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {plan.optimizations.length > 0 && (
                    <div className="bg-[#111818] border border-white/5 rounded-2xl p-5">
                      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Optimization Techniques Applied</p>
                      <div className="flex flex-wrap gap-2">
                        {Array.from(new Set(plan.optimizations.map(o => o.method))).map((m, i) => (
                          <span key={i} className="text-xs bg-teal-500/10 text-teal-300 border border-teal-500/20 px-3 py-1.5 rounded-full">{m}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Removable tab */}
              {tab === "removable" && (
                <div className="space-y-3">
                  {plan.removable.length === 0 && <p className="text-gray-500 text-center py-16">No removable resources found.</p>}
                  {plan.removable.map((r, i) => (
                    <div key={i} className="bg-[#111818] border border-red-500/10 rounded-2xl p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="font-semibold text-white">{r.resource}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{r.type}</p>
                          <p className="text-sm text-gray-400 mt-2 leading-relaxed">{r.reason}</p>
                          {r.monthly_cost && <p className="text-sm text-red-400 mt-2">Wasting {r.monthly_cost}</p>}
                        </div>
                        <span className="text-xs bg-red-500/10 text-red-400 border border-red-500/20 px-2.5 py-1 rounded-full whitespace-nowrap shrink-0">Safe to remove</span>
                      </div>
                      {r.remove_command && (
                        <div className="mt-4 bg-black/40 border border-white/5 rounded-xl p-4 flex items-start justify-between gap-3">
                          <code className="text-xs text-gray-300 break-all">{r.remove_command}</code>
                          <CopyBtn text={r.remove_command} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Resize tab */}
              {tab === "resize" && (
                <div className="space-y-3">
                  {plan.resize.length === 0 && <p className="text-gray-500 text-center py-16">No resize recommendations found.</p>}
                  {plan.resize.map((r, i) => (
                    <div key={i} className="bg-[#111818] border border-yellow-500/10 rounded-2xl p-5">
                      <p className="font-semibold text-white">{r.resource}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{r.type}</p>
                      <div className="flex items-center gap-3 mt-3 flex-wrap">
                        <span className="text-xs bg-white/5 text-gray-300 px-3 py-1.5 rounded-lg border border-white/8">{r.current_size}</span>
                        <span className="text-gray-600 text-sm">→</span>
                        <span className="text-xs bg-teal-500/10 text-teal-300 px-3 py-1.5 rounded-lg border border-teal-500/20">{r.recommended_size}</span>
                      </div>
                      <p className="text-sm text-gray-400 mt-3 leading-relaxed">{r.reason}</p>
                      {r.savings && <p className="text-sm text-teal-400 font-semibold mt-2">Saves {r.savings}</p>}
                      {r.resize_command && (
                        <div className="mt-4 bg-black/40 border border-white/5 rounded-xl p-4 flex items-start justify-between gap-3">
                          <code className="text-xs text-gray-300 break-all">{r.resize_command}</code>
                          <CopyBtn text={r.resize_command} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Methods tab */}
              {tab === "methods" && (
                <div className="space-y-3">
                  {plan.optimizations.length === 0 && <p className="text-gray-500 text-center py-16">No optimization methods found.</p>}
                  {plan.optimizations.map((o, i) => (
                    <div key={i} className="bg-[#111818] border border-teal-500/10 rounded-2xl p-5">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="font-semibold text-white">{o.resource}</p>
                          <p className="text-xs text-gray-500 mt-0.5">{o.type}</p>
                        </div>
                        <span className="text-xs bg-teal-500/10 text-teal-300 border border-teal-500/20 px-2.5 py-1 rounded-full whitespace-nowrap shrink-0">{o.method}</span>
                      </div>
                      <p className="text-sm text-gray-400 mt-3 leading-relaxed">{o.description}</p>
                      {o.savings && <p className="text-sm text-teal-400 font-semibold mt-2">Saves {o.savings}</p>}
                      {o.steps?.length > 0 && (
                        <ol className="mt-4 space-y-2 border-t border-white/5 pt-4">
                          {o.steps.map((s, j) => (
                            <li key={j} className="text-xs text-gray-400 flex gap-3">
                              <span className="text-teal-500 font-bold shrink-0">{j + 1}.</span>{s}
                            </li>
                          ))}
                        </ol>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
