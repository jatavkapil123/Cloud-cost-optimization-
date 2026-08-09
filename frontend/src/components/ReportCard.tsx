import { useState } from "react";

type Finding = {
  resource: string; type: string; issue: string;
  severity: "high" | "medium" | "low"; savings: string; fix: string;
};

const sev: Record<string, { bar: string; badge: string; border: string }> = {
  high:   { bar: "bg-red-500",    badge: "bg-red-500/15 text-red-400 border-red-500/20",    border: "border-red-500/15" },
  medium: { bar: "bg-yellow-500", badge: "bg-yellow-500/15 text-yellow-400 border-yellow-500/20", border: "border-yellow-500/15" },
  low:    { bar: "bg-green-500",  badge: "bg-green-500/15 text-green-400 border-green-500/20",  border: "border-green-500/15" },
};

export default function ReportCard({ finding }: { finding: Finding }) {
  const [showFix, setShowFix] = useState<boolean>(false);
  const [copied, setCopied] = useState(false);
  const s = sev[finding.severity] ?? sev.low;

  function copy() {
    navigator.clipboard.writeText(finding.fix);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className={`bg-[#111818] border ${s.border} rounded-2xl overflow-hidden`}>
      {/* severity bar */}
      <div className={`h-0.5 w-full ${s.bar}`} />
      <div className="p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="font-semibold text-white truncate">{finding.resource}</p>
            <p className="text-xs text-gray-500 mt-0.5">{finding.type}</p>
          </div>
          <span className={`text-xs font-medium px-2.5 py-1 rounded-full border shrink-0 uppercase ${s.badge}`}>
            {finding.severity}
          </span>
        </div>

        <p className="text-sm text-gray-400 mt-3 leading-relaxed">{finding.issue}</p>

        {finding.savings && (
          <div className="flex items-center gap-2 mt-3">
            <span className="text-xs text-gray-600">Potential savings:</span>
            <span className="text-sm font-semibold text-teal-400">{finding.savings}</span>
          </div>
        )}

        {finding.fix && (
          <button onClick={() => setShowFix(v => !v)}
            className="mt-3 text-xs text-teal-500 hover:text-teal-300 transition flex items-center gap-1">
            {showFix ? "▾ Hide fix" : "▸ Show fix command"}
          </button>
        )}

        {showFix && finding.fix && (
          <div className="mt-2 bg-black/40 border border-white/5 rounded-xl p-4 flex items-start justify-between gap-3">
            <pre className="text-xs text-gray-300 overflow-x-auto whitespace-pre-wrap break-all flex-1">{finding.fix}</pre>
            <button onClick={copy}
              className="shrink-0 text-xs px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-teal-500/20 text-gray-400 hover:text-teal-300 border border-white/8 transition">
              {copied ? "✓" : "Copy"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
