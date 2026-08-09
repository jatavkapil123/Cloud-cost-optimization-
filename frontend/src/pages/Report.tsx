import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { getAnalysis } from "../api/client";
import ReportCard from "../components/ReportCard";

type Finding = {
  resource: string; type: string; issue: string;
  severity: "high" | "medium" | "low"; savings: string; fix: string;
};

export default function Report() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<{ cloud: string; scope: string; findings: Finding[] } | null>(null);

  useEffect(() => {
    if (id) getAnalysis(Number(id)).then(setData).catch(console.error);
  }, [id]);

  if (!data) return (
    <div className="min-h-screen bg-[#0a0f0f] flex items-center justify-center text-white">
      <span className="text-teal-400 animate-pulse text-sm">Loading...</span>
    </div>
  );

  const high   = data.findings.filter((f: Finding) => f.severity === "high").length;
  const medium = data.findings.filter((f: Finding) => f.severity === "medium").length;
  const low    = data.findings.filter((f: Finding) => f.severity === "low").length;

  return (
    <div className="min-h-screen bg-[#0a0f0f] text-white">
      <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-4 border-b border-white/5 bg-[#0a0f0f]/80 backdrop-blur-md">
        <button onClick={() => navigate("/app")} className="text-sm text-gray-400 hover:text-white transition">← Back</button>
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${data.cloud === "azure" ? "bg-blue-400" : data.cloud === "aws" ? "bg-orange-400" : "bg-red-400"}`} />
          <span className="text-sm font-medium">{data.scope}</span>
          <span className="text-xs text-gray-600 uppercase">{data.cloud}</span>
        </div>
        <span className="text-xs text-gray-500">{data.findings.length} findings</span>
      </nav>

      <div className="max-w-3xl mx-auto px-8 pt-24 pb-16 space-y-8">
        <div className="grid grid-cols-3 gap-4">
          {[
            { label: "High",   count: high,   color: "text-red-400",    bg: "bg-red-500/10    border-red-500/15" },
            { label: "Medium", count: medium, color: "text-yellow-400", bg: "bg-yellow-500/10 border-yellow-500/15" },
            { label: "Low",    count: low,    color: "text-green-400",  bg: "bg-green-500/10  border-green-500/15" },
          ].map((s) => (
            <div key={s.label} className={`border rounded-2xl p-5 text-center ${s.bg}`}>
              <div className={`text-4xl font-black ${s.color}`}>{s.count}</div>
              <div className="text-xs text-gray-500 mt-1">{s.label} Severity</div>
            </div>
          ))}
        </div>

        {data.findings.length === 0 && (
          <div className="text-center py-16 text-gray-500">
            <p className="text-4xl mb-3">✓</p>
            <p className="font-medium text-white">No issues detected</p>
            <p className="text-sm mt-1">Your cloud resources look healthy.</p>
          </div>
        )}
        <div className="space-y-3">
          {data.findings.map((f: Finding, i: number) => <ReportCard key={i} finding={f} />)}
        </div>
      </div>
    </div>
  );
}
