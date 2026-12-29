"use client";

import { useState } from "react";
import { Check, Copy, Database } from "lucide-react";
import { formatInr, formatNumberIn } from "@/lib/format";
import type { PipelineTrace } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

interface FunnelSqlTabProps {
  trace: PipelineTrace;
}

export function FunnelSqlTab({ trace }: FunnelSqlTabProps) {
  const [copiedSql, setCopiedSql] = useState(false);

  const topStepSessions = Math.max(trace.funnel[0]?.sessions ?? 1, 1);

  async function handleCopySql() {
    try {
      await navigator.clipboard.writeText(trace.sqlDiagnostics.query);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 min-w-0">
      {/* Left: Proportional Funnel Bars */}
      <div className="space-y-3 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Proportional Funnel
            </h3>
            <p className="text-xs text-slate-500">
              Bar widths scaled to exact session counts vs. PDP View.
            </p>
          </div>
          <StatusBadge
            tone={trace.overallStatus === "healthy" ? "emerald" : "rose"}
            dot
          >
            {trace.overallStatus === "healthy" ? "Parity Healthy" : "Leak Detected"}
          </StatusBadge>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3.5">
          {trace.funnel.map((step) => {
            const widthPct = Math.min(
              100,
              Math.max(0, (step.sessions / topStepSessions) * 100)
            );
            const isLeak = step.status === "leak";
            const isWarn = step.status === "warn";

            const barColor = isLeak
              ? "bg-rose-500"
              : isWarn
                ? "bg-amber-500"
                : "bg-emerald-500";

            const badgeTone = isLeak ? "rose" : isWarn ? "amber" : "slate";

            return (
              <div key={step.step} className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-slate-900">
                      {step.step}
                    </span>
                    <code className="rounded bg-slate-100 px-1.5 py-0 font-mono text-[10px] text-slate-600">
                      {step.eventName}
                    </code>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatNumberIn(step.sessions)}
                    </span>
                    <StatusBadge
                      tone={badgeTone}
                      mono
                      className="px-1.5 py-0 text-[10px] leading-4"
                    >
                      {widthPct.toFixed(1)}%
                    </StatusBadge>
                  </div>
                </div>

                {/* Proportional Fill Bar (min-w-[6px] floor for tiny percentages) */}
                <div
                  className="h-3 w-full rounded-full bg-slate-100 overflow-hidden"
                  role="img"
                  aria-label={`${step.step}: ${formatNumberIn(step.sessions)} sessions (${widthPct.toFixed(1)}% of PDP View)`}
                >
                  <div
                    className={`h-full min-w-[6px] rounded-full transition-all duration-300 ${barColor}`}
                    style={{ width: `${widthPct}%` }}
                  />
                </div>

                <p
                  className={`text-[11px] leading-snug ${
                    isLeak
                      ? "text-rose-700 font-medium"
                      : isWarn
                        ? "text-amber-700"
                        : "text-slate-500"
                  }`}
                >
                  {step.note}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Incident SQL Query + Compact 3-Row Preview Table */}
      <div className="space-y-3 min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Database className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold text-slate-900 truncate">
                {trace.sqlDiagnostics.title}
              </h3>
              <p className="text-xs text-slate-500">
                Cohort:{" "}
                <span className="font-mono font-medium text-slate-700">
                  {trace.sqlDiagnostics.countLabel}
                </span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCopySql}
            aria-label="Copy SQL query"
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50 transition shrink-0"
          >
            {copiedSql ? (
              <>
                <Check className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                Copied SQL
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" aria-hidden="true" />
                Copy SQL
              </>
            )}
          </button>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-950 overflow-hidden min-w-0">
          <pre className="code-scroll max-h-56 overflow-auto p-3 font-mono text-xs leading-5 text-slate-100">
            <code>{trace.sqlDiagnostics.query}</code>
          </pre>
        </div>

        {/* Compact 3-Row Synthetic Preview Table */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Synthetic affected orders preview"
          className="op-table-wrapper rounded-lg border border-slate-200 bg-white"
        >
          <table className="op-sql-table w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
              <tr>
                <th scope="col" className="border-b border-slate-200 px-3 py-1.5 font-semibold">
                  Order
                </th>
                <th scope="col" className="border-b border-slate-200 px-2.5 py-1.5 font-semibold">
                  SKU
                </th>
                <th scope="col" className="border-b border-slate-200 px-2.5 py-1.5 font-semibold">
                  INR
                </th>
                <th scope="col" className="border-b border-slate-200 px-3 py-1.5 font-semibold">
                  State
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {trace.sqlDiagnostics.affectedOrders.slice(0, 3).map((row) => (
                <tr key={row.orderId}>
                  <th
                    scope="row"
                    className="px-3 py-1.5 font-mono font-semibold text-slate-900 whitespace-nowrap"
                  >
                    {row.orderId}
                  </th>
                  <td
                    data-label="SKU"
                    className="px-2.5 py-1.5 font-mono text-slate-600 whitespace-nowrap"
                  >
                    {row.sku}
                  </td>
                  <td
                    data-label="INR"
                    className="px-2.5 py-1.5 font-mono text-slate-900 tabular-nums whitespace-nowrap"
                  >
                    {formatInr(row.amountInr)}
                  </td>
                  <td
                    data-label="State"
                    className="px-3 py-1.5 font-mono text-[11px] text-slate-600 whitespace-nowrap"
                  >
                    {row.downstreamState}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
