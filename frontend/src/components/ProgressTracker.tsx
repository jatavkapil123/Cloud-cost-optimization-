type Step = { step: string; message: string };

export default function ProgressTracker({ steps }: { steps: Step[] }) {
  return (
    <div className="mt-5 space-y-2 border-t border-white/5 pt-4">
      {steps.map((s, i) => (
        <div key={i} className="flex items-center gap-3">
          <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-pulse shrink-0" />
          <span className="text-sm text-gray-400">{s.message}</span>
        </div>
      ))}
    </div>
  );
}
