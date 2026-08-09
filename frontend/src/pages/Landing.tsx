import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";

/* ── tiny savings calc logic ── */
const reservedDiscount: Record<string, number> = { azure: 0.40, aws: 0.42, gcp: 0.37 };
const storageCostPerVol: Record<string, number> = { azure: 18, aws: 12, gcp: 10 };

function fmt(n: number) {
  if (n >= 1000) return "$" + (n / 1000).toFixed(1) + "k";
  return "$" + Math.round(n);
}
function fmtFull(n: number) {
  return "$" + Math.round(n).toLocaleString();
}

function calcSavings(cloud: string, vms: number, avg: number, idle: number, over: number, storage: number) {
  const totalBill    = vms * avg;
  const unusedSave   = totalBill * (idle / 100);
  const remainBill   = totalBill - unusedSave;
  const resizeSave   = remainBill * (over / 100) * 0.45;
  const reservedSave = (remainBill - resizeSave) * reservedDiscount[cloud] * 0.3;
  const storageSave  = storage * storageCostPerVol[cloud];
  return { unusedSave, resizeSave, reservedSave, storageSave, total: unusedSave + resizeSave + reservedSave + storageSave };
}

/* ── SavingsBar ── */
function SavingsBar({ label, value, max, color }: { label: string; value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.round((value / max) * 100) : 0;
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-[#6b8080]">{label}</span>
        <span className="text-white font-semibold">{fmt(value)}/mo</span>
      </div>
      <div className="h-1.5 bg-white/5 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all duration-700`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

/* ── Detect card ── */
function DetectCard({ tag, tagColor, title, desc }: { tag: string; tagColor: string; title: string; desc: string }) {
  return (
    <div className="bg-[#0f1717] border border-white/7 rounded-2xl p-5 hover:border-teal-500/25 hover:-translate-y-0.5 transition-all duration-200">
      <span className={`inline-block text-xs font-bold uppercase tracking-wider px-2.5 py-1 rounded-md mb-3 ${tagColor}`}>{tag}</span>
      <h4 className="font-semibold text-sm text-white mb-1.5">{title}</h4>
      <p className="text-xs text-[#6b8080] leading-relaxed">{desc}</p>
    </div>
  );
}

/* ── Main component ── */
export default function Landing() {
  const navigate = useNavigate();
  const isLoggedIn = !!localStorage.getItem("token");

  // calculator state
  const [cloud, setCloud]     = useState("azure");
  const [vms, setVms]         = useState(20);
  const [avg, setAvg]         = useState(180);
  const [idle, setIdle]       = useState(35);
  const [over, setOver]       = useState(25);
  const [storage, setStorage] = useState(8);

  const s = calcSavings(cloud, vms, avg, idle, over, storage);
  const maxVal = Math.max(s.unusedSave, s.resizeSave, s.reservedSave, s.storageSave, 1);

  // live optimization demo state
  const [demoCloud, setDemoCloud] = useState("azure");
  const [demoScope, setDemoScope] = useState("");
  const [demoRunning, setDemoRunning] = useState(false);
  const [demoSteps, setDemoSteps] = useState<string[]>([]);
  const [demoResult, setDemoResult] = useState<null | { savings: string; removable: number; resize: number; methods: number }>(null);
  const wsRef = useRef<WebSocket | null>(null);

  function runDemo(e: React.FormEvent) {
    e.preventDefault();
    if (!isLoggedIn) { navigate("/login"); return; }
    if (!demoScope.trim()) return;
    setDemoSteps([]); setDemoResult(null); setDemoRunning(true);
    const token = localStorage.getItem("token");
    const ws = new WebSocket(`ws://${window.location.hostname}:8000/ws/optimize`);
    wsRef.current = ws;
    ws.onopen = () => ws.send(JSON.stringify({ token, cloud: demoCloud, scope: demoScope.trim() }));
    ws.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.error) { setDemoSteps(p => [...p, `❌ ${msg.error}`]); setDemoRunning(false); }
      else if (msg.step === "done") {
        const p = msg.plan as { total_estimated_savings: string; removable: unknown[]; resize: unknown[]; optimizations: unknown[] };
        setDemoResult({ savings: p.total_estimated_savings, removable: p.removable.length, resize: p.resize.length, methods: p.optimizations.length });
        setDemoRunning(false);
      } else {
        setDemoSteps(prev => [...prev, msg.message as string]);
      }
    };
    ws.onerror = () => { setDemoSteps(p => [...p, "Connection failed"]); setDemoRunning(false); };
  }

  // scroll-triggered counter
  const statsRef = useRef<HTMLDivElement>(null);
  const [counted, setCounted] = useState(false);
  useEffect(() => {
    const el = statsRef.current;
    if (!el) return;
    const ob = new IntersectionObserver(([entry]) => { if (entry.isIntersecting && !counted) setCounted(true); }, { threshold: 0.5 });
    ob.observe(el);
    return () => ob.disconnect();
  }, [counted]);

  const cloudPlaceholder: Record<string, string> = { azure: "Resource Group name", aws: "AWS Region (e.g. us-east-1)", gcp: "GCP Project ID" };
  const cloudDot: Record<string, string> = { azure: "bg-blue-400", aws: "bg-orange-400", gcp: "bg-red-400" };

  return (
    <div className="min-h-screen bg-[#080d0d] text-white" style={{ fontFamily: "'Inter',system-ui,sans-serif" }}>
      {/* grid bg */}
      <div className="fixed inset-0 pointer-events-none z-0" style={{
        backgroundImage: "linear-gradient(rgba(20,184,166,.03)1px,transparent 1px),linear-gradient(90deg,rgba(20,184,166,.03)1px,transparent 1px)",
        backgroundSize: "48px 48px"
      }} />

      {/* ── NAV ── */}
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-4 border-b border-white/5 bg-[#080d0d]/80 backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-sm bg-teal-400 inline-block" />
          <span className="font-bold text-white text-lg tracking-tight">CloudDetect</span>
        </div>
        <div className="hidden md:flex items-center gap-8">
          {[["#calculator","Simulator"],["#how","How it works"],["#detects","What it finds"],["#stack","Stack"]].map(([href,label]) => (
            <a key={href} href={href} className="text-sm text-[#6b8080] hover:text-white transition-colors">{label}</a>
          ))}
        </div>
        <button
          onClick={() => navigate(isLoggedIn ? "/app" : "/login")}
          className="text-sm border border-teal-500 text-teal-400 hover:bg-teal-500 hover:text-black px-4 py-1.5 rounded-lg font-semibold transition-all"
        >
          {isLoggedIn ? "Open App →" : "Sign In →"}
        </button>
      </nav>

      <div className="relative z-10 pt-20">
        {/* ── HERO ── */}
        <section className="px-8 py-24 text-center">
          <div className="inline-flex items-center gap-2 text-xs font-semibold tracking-widest uppercase text-teal-400 border border-teal-500/25 bg-teal-500/6 rounded-full px-4 py-1.5 mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse" />
            AI Cloud Cost Intelligence
          </div>
          <h1 className="text-5xl md:text-6xl font-black leading-tight tracking-tight max-w-3xl mx-auto mb-6">
            Stop paying for cloud capacity<br /><span className="text-teal-400">nobody is using.</span>
          </h1>
          <p className="text-[#6b8080] text-lg max-w-xl mx-auto mb-10 leading-relaxed">
            Multi-cloud cost detection and optimization for Azure, AWS &amp; GCP — powered by AI. Scan resources, surface waste, get exact fix commands.
          </p>
          <div className="flex gap-3 justify-center flex-wrap">
            <a href="#calculator" className="bg-teal-500 hover:bg-teal-400 text-black font-bold px-6 py-3 rounded-xl transition-all" style={{ boxShadow: "0 0 28px rgba(20,184,166,.25)" }}>
              Try Savings Calculator ↓
            </a>
            <button onClick={() => navigate(isLoggedIn ? "/app" : "/login")}
              className="border border-white/10 hover:border-teal-500/40 text-white px-6 py-3 rounded-xl transition-all hover:text-teal-300">
              {isLoggedIn ? "Open Dashboard →" : "Get Started →"}
            </button>
          </div>
        </section>

        {/* ── STATS ── */}
        <div ref={statsRef} className="border-y border-white/5 bg-[#0f1717] py-8">
          <div className="max-w-4xl mx-auto px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
            {[["3", "Clouds supported"], [counted?"12+":"0+","Issue categories"], ["~40%","Avg cloud waste"], ["<60s","Time to insight"]].map(([val, label]) => (
              <div key={label}>
                <div className="text-3xl font-black text-teal-400">{val}</div>
                <div className="text-xs text-[#6b8080] mt-1">{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* ── SAVINGS CALCULATOR ── */}
        <section id="calculator" className="px-8 py-20">
          <div className="max-w-5xl mx-auto">
            <p className="text-xs text-teal-400 font-semibold tracking-widest uppercase mb-2">Interactive Simulator</p>
            <h2 className="text-3xl md:text-4xl font-black tracking-tight mb-2">How much could you save?</h2>
            <p className="text-[#6b8080] mb-10">Adjust sliders to model your workload — numbers update live.</p>
            <div className="grid md:grid-cols-2 gap-6">
              {/* inputs */}
              <div className="bg-[#0f1717] border border-white/7 rounded-2xl p-6 flex flex-col gap-6">
                {/* cloud toggle */}
                <div>
                  <p className="text-xs text-[#6b8080] mb-2">Cloud provider</p>
                  <div className="flex gap-2">
                    {[["azure","Azure","border-blue-500/60 text-blue-400 bg-blue-500/10"],["aws","AWS","border-orange-500/60 text-orange-400 bg-orange-500/10"],["gcp","GCP","border-red-500/60 text-red-400 bg-red-500/10"]].map(([id,label,active]) => (
                      <button key={id} onClick={() => setCloud(id)}
                        className={`px-4 py-1.5 rounded-lg text-xs font-bold border transition-all ${cloud===id ? active : "border-white/10 text-[#6b8080] hover:border-white/20"}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                {[
                  { label: "Virtual Machines", val: vms,     set: setVms,     min: 1,  max: 200,  step: 1,  fmt: (v:number)=>String(v) },
                  { label: "Avg monthly cost per VM", val: avg, set: setAvg,  min: 20, max: 2000, step: 10, fmt: (v:number)=>"$"+v },
                  { label: "Idle / orphaned %", val: idle,    set: setIdle,   min: 5,  max: 80,   step: 1,  fmt: (v:number)=>v+"%" },
                  { label: "Over-provisioned %", val: over,   set: setOver,   min: 0,  max: 60,   step: 1,  fmt: (v:number)=>v+"%" },
                  { label: "Unattached volumes", val: storage, set: setStorage,min: 0, max: 100,  step: 1,  fmt: (v:number)=>String(v) },
                ].map(({ label, val, set, min, max, step, fmt: f }) => (
                  <div key={label}>
                    <div className="flex justify-between text-xs mb-2">
                      <span className="text-[#6b8080]">{label}</span>
                      <span className="text-white font-bold">{f(val)}</span>
                    </div>
                    <input type="range" min={min} max={max} step={step} value={val}
                      onChange={e => set(Number(e.target.value))}
                      className="w-full h-1 rounded-full appearance-none cursor-pointer accent-teal-400"
                      style={{ background: `linear-gradient(to right, #14b8a6 ${((val-min)/(max-min))*100}%, rgba(255,255,255,.08) ${((val-min)/(max-min))*100}%)` }}
                    />
                  </div>
                ))}
              </div>

              {/* results */}
              <div className="bg-[#0f1717] border border-teal-500/20 rounded-2xl p-6 flex flex-col gap-5">
                <div className="text-center bg-teal-500/5 border border-teal-500/12 rounded-xl py-5">
                  <p className="text-xs text-teal-400 uppercase tracking-widest mb-1">Monthly Savings</p>
                  <div className="text-5xl font-black text-teal-300 transition-all">{fmt(s.total)}</div>
                  <p className="text-xs text-[#6b8080] mt-1">per month</p>
                </div>
                <div className="flex flex-col gap-3">
                  <SavingsBar label="🗑 Remove unused"       value={s.unusedSave}   max={maxVal} color="bg-red-500" />
                  <SavingsBar label="⬇️ Resize over-sized"  value={s.resizeSave}   max={maxVal} color="bg-yellow-500" />
                  <SavingsBar label="⚙️ Reserved instances" value={s.reservedSave} max={maxVal} color="bg-teal-500" />
                  <SavingsBar label="💾 Storage cleanup"    value={s.storageSave}  max={maxVal} color="bg-blue-500" />
                </div>
                <div className="flex justify-between items-center bg-teal-500/5 border border-teal-500/10 rounded-xl px-4 py-3">
                  <span className="text-xs text-[#6b8080]">Annual projection</span>
                  <span className="font-black text-teal-300">{fmtFull(s.total * 12)}/yr</span>
                </div>
                <p className="text-xs text-[#6b8080] leading-relaxed">Estimates based on industry averages. CloudDetect scans your actual resources and returns findings with exact CLI fix commands.</p>
              </div>
            </div>
          </div>
        </section>

        {/* ── LIVE OPTIMIZATION WINDOW ── */}
        <section id="optimizer" className="px-8 py-16 bg-[#0a1212] border-y border-white/5">
          <div className="max-w-5xl mx-auto">
            <p className="text-xs text-teal-400 font-semibold tracking-widest uppercase mb-2">Live Demo</p>
            <h2 className="text-3xl md:text-4xl font-black tracking-tight mb-2">Run a real optimization scan</h2>
            <p className="text-[#6b8080] mb-8">{isLoggedIn ? "Connected to your account. Enter a scope and hit Analyze." : "Sign in to run a live scan against your cloud account."}</p>

            <div className="bg-[#0f1717] border border-white/7 rounded-2xl overflow-hidden">
              {/* terminal header */}
              <div className="flex items-center gap-2 px-5 py-3 border-b border-white/5 bg-black/20">
                <span className="w-3 h-3 rounded-full bg-red-500/70" />
                <span className="w-3 h-3 rounded-full bg-yellow-500/70" />
                <span className="w-3 h-3 rounded-full bg-green-500/70" />
                <span className="text-xs text-[#6b8080] ml-3 font-mono">clouddetect — optimizer</span>
              </div>

              <div className="p-6">
                <form onSubmit={runDemo} className="flex flex-col sm:flex-row gap-3 mb-6">
                  <div className="flex gap-2 shrink-0">
                    {[["azure","Azure","border-blue-500/50 text-blue-400 bg-blue-500/10"],
                      ["aws","AWS","border-orange-500/50 text-orange-400 bg-orange-500/10"],
                      ["gcp","GCP","border-red-500/50 text-red-400 bg-red-500/10"]].map(([id,label,active]) => (
                      <button key={id} type="button" onClick={() => { setDemoCloud(id); setDemoScope(""); }}
                        className={`px-3 py-2 rounded-lg text-xs font-bold border transition-all ${demoCloud===id ? active : "border-white/10 text-[#6b8080] hover:border-white/20"}`}>
                        <span className={`w-1.5 h-1.5 rounded-full inline-block mr-1.5 ${demoCloud===id ? cloudDot[id] : "bg-gray-600"}`} />
                        {label}
                      </button>
                    ))}
                  </div>
                  <input type="text" placeholder={cloudPlaceholder[demoCloud]} value={demoScope}
                    onChange={e => setDemoScope(e.target.value)} required
                    className="flex-1 bg-black/30 border border-white/8 text-white rounded-xl px-4 py-2.5 text-sm outline-none focus:border-teal-500/50 transition placeholder-[#6b8080] font-mono"
                  />
                  <button type="submit" disabled={demoRunning}
                    className="bg-teal-500 hover:bg-teal-400 disabled:opacity-50 text-black font-bold px-5 py-2.5 rounded-xl transition whitespace-nowrap text-sm">
                    {demoRunning ? "Scanning..." : "Analyze →"}
                  </button>
                </form>

                {/* terminal output */}
                {(demoSteps.length > 0 || demoResult) && (
                  <div className="font-mono text-xs bg-black/40 border border-white/5 rounded-xl p-4 space-y-1.5 min-h-[80px]">
                    {demoSteps.map((s, i) => (
                      <div key={i} className="flex items-center gap-2 text-[#6b8080]">
                        <span className="text-teal-500">›</span>{s}
                      </div>
                    ))}
                    {demoRunning && <div className="flex items-center gap-2 text-teal-400"><span className="animate-pulse">●</span>Processing...</div>}
                  </div>
                )}

                {/* result cards */}
                {demoResult && (
                  <div className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-3">
                    <div className="bg-teal-500/8 border border-teal-500/20 rounded-xl p-4 text-center col-span-2 md:col-span-1">
                      <p className="text-xs text-teal-400 mb-1">Total Savings</p>
                      <p className="text-2xl font-black text-teal-300">{demoResult.savings}</p>
                      <p className="text-xs text-[#6b8080]">per month</p>
                    </div>
                    <div className="bg-[#111818] border border-white/5 rounded-xl p-4 text-center">
                      <p className="text-xs text-red-400 mb-1">Removable</p>
                      <p className="text-2xl font-black">{demoResult.removable}</p>
                      <p className="text-xs text-[#6b8080]">resources</p>
                    </div>
                    <div className="bg-[#111818] border border-white/5 rounded-xl p-4 text-center">
                      <p className="text-xs text-yellow-400 mb-1">Resize</p>
                      <p className="text-2xl font-black">{demoResult.resize}</p>
                      <p className="text-xs text-[#6b8080]">resources</p>
                    </div>
                    <div className="bg-[#111818] border border-white/5 rounded-xl p-4 text-center">
                      <p className="text-xs text-blue-400 mb-1">Methods</p>
                      <p className="text-2xl font-black">{demoResult.methods}</p>
                      <p className="text-xs text-[#6b8080]">techniques</p>
                    </div>
                    <div className="col-span-2 md:col-span-4">
                      <button onClick={() => navigate("/optimize")}
                        className="w-full bg-teal-500 hover:bg-teal-400 text-black font-bold py-3 rounded-xl transition text-sm">
                        View Full Optimization Report →
                      </button>
                    </div>
                  </div>
                )}

                {!isLoggedIn && !demoResult && (
                  <div className="text-center py-6">
                    <p className="text-sm text-[#6b8080] mb-3">Sign in to run a live scan against your cloud account</p>
                    <button onClick={() => navigate("/login")}
                      className="bg-teal-500 hover:bg-teal-400 text-black font-bold px-6 py-2.5 rounded-xl transition text-sm">
                      Sign In to Analyze →
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ── HOW IT WORKS ── */}
        <section id="how" className="px-8 py-20 bg-[#0f1717] border-t border-white/5">
          <div className="max-w-5xl mx-auto">
            <p className="text-xs text-teal-400 font-semibold tracking-widest uppercase mb-2">How it works</p>
            <h2 className="text-3xl md:text-4xl font-black tracking-tight mb-12">From scan to fix in under a minute</h2>
            <div className="grid md:grid-cols-3 gap-5">
              {[
                { num:"01", icon:"🔍", title:"Scan your resources", desc:"Pick a cloud and enter your Resource Group, AWS region, or GCP project. Resources are fetched via Azure CLI, boto3, or Cloud Asset API — no CSV exports needed." },
                { num:"02", icon:"🤖", title:"AI cost analysis",     desc:"Resource metadata is sent to LLaMA 3.3 70B via Groq. It returns structured findings: severity, estimated savings, and the exact CLI fix command for each issue." },
                { num:"03", icon:"📊", title:"Optimization dashboard",desc:"Results land in a tabbed dashboard — what to remove, what to resize, which techniques to apply. Everything is saved to PostgreSQL for change tracking." },
              ].map(({ num, icon, title, desc }) => (
                <div key={num} className="bg-[#0a1212] border border-white/7 rounded-2xl p-6 hover:border-teal-500/25 transition-all duration-200">
                  <div className="text-xs font-bold tracking-widest text-teal-500 mb-4">{num}</div>
                  <div className="text-3xl mb-3">{icon}</div>
                  <h3 className="font-bold text-white mb-2">{title}</h3>
                  <p className="text-sm text-[#6b8080] leading-relaxed">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── WHAT IT DETECTS ── */}
        <section id="detects" className="px-8 py-20">
          <div className="max-w-5xl mx-auto">
            <p className="text-xs text-teal-400 font-semibold tracking-widest uppercase mb-2">Detection categories</p>
            <h2 className="text-3xl md:text-4xl font-black tracking-tight mb-3">What CloudDetect finds</h2>
            <p className="text-[#6b8080] mb-10 max-w-xl">Every finding includes severity, estimated savings, and a copy-ready CLI fix command.</p>
            <div className="grid md:grid-cols-2 gap-4">
              <DetectCard tag="High impact" tagColor="bg-red-500/12 text-red-400"
                title="Over-provisioned VMs & databases"
                desc="Instances at <10% CPU or memory — sized for peak load that never came. AI recommends the right SKU and generates the resize command." />
              <DetectCard tag="High impact" tagColor="bg-red-500/12 text-red-400"
                title="Unused / orphaned resources"
                desc="Stopped VMs still accruing storage costs, unattached public IPs, idle load balancers, forgotten dev environments." />
              <DetectCard tag="Medium impact" tagColor="bg-yellow-500/12 text-yellow-400"
                title="Pricing tier misconfigurations"
                desc="Databases on Premium when Basic suffices, App Services on oversized plans, missing reserved instance or committed-use coverage." />
              <DetectCard tag="Medium impact" tagColor="bg-yellow-500/12 text-yellow-400"
                title="Storage & logging waste"
                desc="Unattached EBS/managed disks, blob storage with no lifecycle policy, excessive log retention — all flagged with fix details." />
              <DetectCard tag="Optimization" tagColor="bg-blue-500/12 text-blue-400"
                title="Missing auto-shutdown policies"
                desc="Dev/test VMs running 24/7 but used 8 hours/day. Auto-shutdown can cut their cost by up to 65% with a single config change." />
              <DetectCard tag="Best practice" tagColor="bg-teal-500/12 text-teal-400"
                title="Network & egress cost drivers"
                desc="Unattached public IPs, cross-region traffic patterns, NAT gateway costs that can be eliminated by co-locating resources." />
            </div>
          </div>
        </section>

        {/* ── TECH STACK ── */}
        <section id="stack" className="px-8 py-16 bg-[#0f1717] border-t border-white/5">
          <div className="max-w-5xl mx-auto">
            <p className="text-xs text-teal-400 font-semibold tracking-widest uppercase mb-2">Tech stack</p>
            <h2 className="text-3xl font-black tracking-tight mb-8">Built with</h2>
            <div className="flex flex-wrap gap-3">
              {[
                { label:"React 18 + TypeScript", color:"bg-blue-400" },
                { label:"Vite + Tailwind CSS",   color:"bg-teal-400" },
                { label:"Python FastAPI",         color:"bg-purple-400" },
                { label:"FastAPI WebSocket",      color:"bg-purple-400" },
                { label:"Groq — LLaMA 3.3 70B",  color:"bg-yellow-400" },
                { label:"Azure CLI + SDK",        color:"bg-blue-300" },
                { label:"AWS boto3",              color:"bg-orange-400" },
                { label:"GCP Asset API",          color:"bg-red-400" },
                { label:"PostgreSQL / SQLite",    color:"bg-blue-400" },
                { label:"Docker + nginx",         color:"bg-gray-400" },
                { label:"JWT + bcrypt auth",      color:"bg-teal-400" },
              ].map(({ label, color }) => (
                <div key={label} className="flex items-center gap-2 px-4 py-2 bg-[#0a1212] border border-white/7 rounded-lg text-sm text-[#6b8080] hover:border-teal-500/25 hover:text-white transition-all">
                  <span className={`w-2 h-2 rounded-full ${color} shrink-0`} />
                  {label}
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA BANNER ── */}
        <section className="px-8 py-20">
          <div className="max-w-3xl mx-auto text-center bg-[#0f1717] border border-teal-500/20 rounded-3xl p-12"
            style={{ boxShadow: "0 0 60px rgba(20,184,166,.08)" }}>
            <p className="text-xs text-teal-400 font-semibold tracking-widest uppercase mb-4">Ready to start?</p>
            <h2 className="text-3xl md:text-4xl font-black tracking-tight mb-4">
              See what you're <span className="text-teal-400">actually</span> spending on
            </h2>
            <p className="text-[#6b8080] mb-8 max-w-md mx-auto">
              Connect your cloud account and get your first cost analysis in under 60 seconds.
            </p>
            <button onClick={() => navigate(isLoggedIn ? "/app" : "/login")}
              className="bg-teal-500 hover:bg-teal-400 text-black font-bold px-8 py-3.5 rounded-xl transition-all text-base"
              style={{ boxShadow: "0 0 28px rgba(20,184,166,.3)" }}>
              {isLoggedIn ? "Open Dashboard →" : "Get Started Free →"}
            </button>
          </div>
        </section>

        {/* ── FOOTER ── */}
        <footer className="px-8 py-10 border-t border-white/5 text-center">
          <div className="flex items-center gap-2 justify-center mb-3">
            <span className="w-2.5 h-2.5 rounded-sm bg-teal-400 inline-block" />
            <span className="font-bold text-white tracking-tight">CloudDetect</span>
          </div>
          <p className="text-sm text-[#6b8080]">AI-powered cloud cost intelligence for Azure, AWS &amp; GCP.</p>
          <p className="text-xs text-[#4a6060] mt-2">Built with FastAPI · React · Groq LLaMA 3.3 · Docker</p>
        </footer>

      </div>
    </div>
  );
}
