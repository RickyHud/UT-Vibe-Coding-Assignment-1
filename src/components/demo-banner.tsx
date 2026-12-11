export function DemoBanner({ children }: { children?: string }) {
  return (
    <p className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950">
      {children ??
        "Simulated demonstration. This screen uses scripted fictional data stored in your browser. It is not a live model response and it is not a real customer finding."}
    </p>
  );
}
