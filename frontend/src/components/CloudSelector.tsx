const CLOUDS = [
  { id: "azure", label: "Azure", color: "text-blue-400 border-blue-500/50 bg-blue-500/10", dot: "bg-blue-400" },
  { id: "aws",   label: "AWS",   color: "text-orange-400 border-orange-500/50 bg-orange-500/10", dot: "bg-orange-400" },
  { id: "gcp",   label: "GCP",   color: "text-red-400 border-red-500/50 bg-red-500/10", dot: "bg-red-400" },
];

export default function CloudSelector({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="flex gap-2">
      {CLOUDS.map((c) => (
        <button
          key={c.id}
          type="button"
          onClick={() => onChange(c.id)}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium border transition ${
            value === c.id ? c.color : "border-white/10 text-gray-500 hover:border-white/20 hover:text-gray-300"
          }`}
        >
          <span className={`w-2 h-2 rounded-full ${value === c.id ? c.dot : "bg-gray-600"}`} />
          {c.label}
        </button>
      ))}
    </div>
  );
}
