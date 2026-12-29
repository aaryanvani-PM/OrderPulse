import { RotateCcw } from "lucide-react";
import { formatInr } from "@/lib/format";

interface KpiStripProps {
  checkoutCompletionPct: number;
  wmsSyncSuccessPct: number;
  ga4PurchaseMatchPct: number;
  revenueAtRiskInr: number;
  resolvedCount: number;
  totalIncidentScenarios: number;
  onResetAll: () => void;
}

export function KpiStrip({
  checkoutCompletionPct,
  wmsSyncSuccessPct,
  ga4PurchaseMatchPct,
  revenueAtRiskInr,
  resolvedCount,
  totalIncidentScenarios,
  onResetAll,
}: KpiStripProps) {
  const allCleared = resolvedCount === totalIncidentScenarios && revenueAtRiskInr === 0;

  return (
    <section
      aria-label="Sale-Day KPI Bar"
      className="w-full min-w-0 rounded-xl border border-slate-200 bg-white overflow-hidden"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-slate-200">
        {/* 1. Checkout Completion */}
        <div className="min-w-0 px-3.5 py-2.5 sm:px-4 flex flex-col justify-center">
          <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500 truncate">
            Checkout Completion
          </span>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
            <span className="text-xl font-semibold tracking-tight font-mono tabular-nums text-slate-900">
              {checkoutCompletionPct.toFixed(1)}%
            </span>
            <span className="text-[11px] font-medium text-amber-700 tabular-nums">
              Target ≥ 85.0%
            </span>
          </div>
        </div>

        {/* 2. WMS Sync Success */}
        <div className="min-w-0 px-3.5 py-2.5 sm:px-4 flex flex-col justify-center">
          <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500 truncate">
            WMS Sync Success
          </span>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
            <span className="text-xl font-semibold tracking-tight font-mono tabular-nums text-slate-900">
              {wmsSyncSuccessPct.toFixed(1)}%
            </span>
            <span
              className={`text-[11px] font-medium tabular-nums ${
                wmsSyncSuccessPct >= 99.0 ? "text-emerald-600" : "text-rose-600"
              }`}
            >
              {wmsSyncSuccessPct >= 99.0 ? "Recovered" : "Goal 99.4%"}
            </span>
          </div>
        </div>

        {/* 3. GA4 Purchase Match */}
        <div className="min-w-0 px-3.5 py-2.5 sm:px-4 flex flex-col justify-center">
          <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500 truncate">
            GA4 Purchase Match
          </span>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
            <span className="text-xl font-semibold tracking-tight font-mono tabular-nums text-slate-900">
              {ga4PurchaseMatchPct.toFixed(1)}%
            </span>
            <span
              className={`text-[11px] font-medium tabular-nums ${
                ga4PurchaseMatchPct >= 99.0 ? "text-emerald-600" : "text-rose-600"
              }`}
            >
              {ga4PurchaseMatchPct >= 99.0 ? "Recovered" : "Goal 99.1%"}
            </span>
          </div>
        </div>

        {/* 4. Revenue at Risk (INR) */}
        <div className="min-w-0 px-3.5 py-2.5 sm:px-4 flex flex-col justify-center">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500 truncate">
              Revenue at Risk
            </span>
            {resolvedCount > 0 && (
              <button
                type="button"
                onClick={onResetAll}
                className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition shrink-0"
              >
                <RotateCcw className="h-2.5 w-2.5" aria-hidden="true" />
                Reset All
              </button>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
            <span
              className={`text-xl font-semibold tracking-tight font-mono tabular-nums ${
                allCleared ? "text-emerald-700" : "text-rose-600"
              }`}
            >
              {formatInr(revenueAtRiskInr)}
            </span>
            {allCleared ? (
              <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0 text-[10px] font-semibold leading-4 text-emerald-700">
                3/3 cleared
              </span>
            ) : (
              <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                {resolvedCount}/{totalIncidentScenarios} fixed
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
