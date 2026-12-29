import { formatInr } from "@/lib/format";

interface KpiStripProps {
  checkoutCompletionPct: number;
  wmsSyncSuccessPct: number;
  ga4EventMatchPct: number;
  revenueAtRiskInr: number;
  resolvedCount: number;
  totalIncidentScenarios: number;
}

export function KpiStrip({
  checkoutCompletionPct,
  wmsSyncSuccessPct,
  ga4EventMatchPct,
  revenueAtRiskInr,
  resolvedCount,
  totalIncidentScenarios,
}: KpiStripProps) {
  const metrics = [
    {
      label: "Checkout Rate",
      value: `${checkoutCompletionPct.toFixed(1)}%`,
      hint:
        checkoutCompletionPct >= 98.5
          ? "Healthy"
          : `${(checkoutCompletionPct - 99.4).toFixed(1)}% vs base`,
      tone:
        checkoutCompletionPct >= 98.5
          ? "text-emerald-600"
          : "text-slate-500",
      valueTone: "text-slate-900",
    },
    {
      label: "WMS Sync",
      value: `${wmsSyncSuccessPct.toFixed(1)}%`,
      hint:
        wmsSyncSuccessPct >= 99.0
          ? "Target met"
          : `${(wmsSyncSuccessPct - 99.6).toFixed(1)}% vs base`,
      tone:
        wmsSyncSuccessPct >= 99.0 ? "text-emerald-600" : "text-rose-600",
      valueTone: "text-slate-900",
    },
    {
      label: "GA4 Match",
      value: `${ga4EventMatchPct.toFixed(1)}%`,
      hint:
        ga4EventMatchPct >= 97.5
          ? "Target met"
          : `${(ga4EventMatchPct - 99.1).toFixed(1)}% vs base`,
      tone:
        ga4EventMatchPct >= 97.5 ? "text-emerald-600" : "text-rose-600",
      valueTone: "text-slate-900",
    },
    {
      label: "Revenue at Risk",
      value: formatInr(revenueAtRiskInr),
      hint:
        revenueAtRiskInr === 0
          ? `${totalIncidentScenarios}/${totalIncidentScenarios} resolved`
          : `${resolvedCount}/${totalIncidentScenarios} fixed`,
      tone: revenueAtRiskInr === 0 ? "text-emerald-600" : "text-rose-600",
      valueTone: revenueAtRiskInr === 0 ? "text-emerald-700" : "text-rose-600",
    },
  ];

  return (
    <section
      aria-label="Sale-Day KPI Strip"
      className="w-full min-w-0 rounded-xl border border-slate-200 bg-white overflow-hidden"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-slate-200">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="min-w-0 px-3.5 py-2.5 sm:px-4 flex flex-col justify-center"
          >
            <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500 truncate">
              {metric.label}
            </span>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
              <span
                className={`text-xl font-semibold tracking-tight font-mono tabular-nums ${metric.valueTone}`}
              >
                {metric.value}
              </span>
              <span
                className={`text-[11px] font-medium tabular-nums truncate ${metric.tone}`}
              >
                {metric.hint}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
