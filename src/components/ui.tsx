import type { ButtonHTMLAttributes, ReactNode } from "react";

import type { EvidenceClass, Source } from "@/lib/types";

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
}) {
  const styles = {
    primary: "bg-accent text-white hover:bg-accent-dark",
    secondary: "border border-line bg-card text-ink hover:bg-chip",
    ghost: "text-ink hover:bg-chip",
    danger: "border border-contradict/30 text-contradict hover:bg-red-50",
  }[variant];
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center rounded-full px-4 py-2 text-sm font-semibold transition duration-200 ease-out active:scale-[0.98] motion-reduce:transform-none disabled:cursor-not-allowed disabled:opacity-50 ${styles} ${className}`}
    />
  );
}

export function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <label className="block">
      <span className="text-sm font-semibold">{label}</span>
      {hint ? <span className="mt-1 block text-sm text-muted">{hint}</span> : null}
      <span className="mt-2 block">{children}</span>
    </label>
  );
}

export function SourceBadge({ source }: { source: Source }) {
  const founder = source === "founder";
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${founder ? "bg-pine-soft text-pine" : "bg-amber-100 text-mixed"}`}
    >
      {founder ? "Founder-provided" : "AI-inferred"}
    </span>
  );
}

export function EvidenceBadge({ value }: { value: EvidenceClass }) {
  const label = {
    supports: "Supports",
    contradicts: "Contradicts",
    mixed: "Mixed",
    insufficient: "Insufficient",
  }[value];
  const tone = {
    supports: "bg-pine-soft text-support",
    contradicts: "bg-red-100 text-contradict",
    mixed: "bg-amber-100 text-mixed",
    insufficient: "bg-chip text-muted",
  }[value];
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}>{label}</span>;
}

export function Panel({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`rounded-3xl border border-line bg-card p-5 shadow-sm ${className}`}>
      {children}
    </section>
  );
}
