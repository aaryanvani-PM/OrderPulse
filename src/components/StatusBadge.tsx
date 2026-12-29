import type { ReactNode } from "react";

type BadgeTone = "emerald" | "rose" | "amber" | "slate" | "blue";

const TONE_CLASSES: Record<BadgeTone, string> = {
  emerald:
    "bg-emerald-50 text-emerald-700 border-emerald-200 ring-emerald-600/10",
  rose: "bg-rose-50 text-rose-700 border-rose-200 ring-rose-600/10",
  amber: "bg-amber-50 text-amber-800 border-amber-200 ring-amber-600/10",
  slate: "bg-slate-100 text-slate-700 border-slate-200 ring-slate-600/10",
  blue: "bg-sky-50 text-sky-700 border-sky-200 ring-sky-600/10",
};

const DOT_CLASSES: Record<BadgeTone, string> = {
  emerald: "bg-emerald-500",
  rose: "bg-rose-500",
  amber: "bg-amber-500",
  slate: "bg-slate-400",
  blue: "bg-sky-500",
};

export function StatusBadge({
  tone,
  children,
  dot = false,
  mono = false,
  className = "",
}: {
  tone: BadgeTone;
  children: ReactNode;
  dot?: boolean;
  mono?: boolean;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
        mono ? "font-mono tabular-nums" : ""
      } ${TONE_CLASSES[tone]} ${className}`}
    >
      {dot && (
        <span
          aria-hidden="true"
          className={`h-1.5 w-1.5 rounded-full shrink-0 ${DOT_CLASSES[tone]}`}
        />
      )}
      {children}
    </span>
  );
}
