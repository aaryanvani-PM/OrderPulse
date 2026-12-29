"use client";

import { useState } from "react";
import { Check, Copy, Database, TrendingDown } from "lucide-react";
import { formatInr, formatNumberIn } from "@/lib/format";
import type { PipelineTrace } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

interface FunnelSqlTabProps {
  trace: PipelineTrace;
}

export function FunnelSqlTab({ trace }: FunnelSqlTabProps) {
  const [dialect, setDialect] = useState<"postgres" | "bigquery">("postgres");
  const [copiedSql, setCopiedSql] = useState(false);

  const sqlText =
    dialect === "postgres"
      ? trace.sqlDiagnostics.postgresQuery
      : trace.sqlDiagnostics.bigqueryQuery;

  const maxSessions = Math.max(...trace.funnel.map((s) => s.sessions), 1);

  async function handleCopySql() {
    try {
      await navigator.clipboard.writeText(sqlText);
      setCopiedSql(true);
      setTimeout(() => setCopiedSql(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="space-y-6">
      {/* 4-Step GA4 E-Commerce Funnel */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              GA4 E-Commerce Funnel Attribution
            </h3>
            <p className="text-xs text-slate-500">
              Tracks exact conversion drop-off point for the current pipeline state.
            </p>
          </div>
          <StatusBadge
            tone={trace.overallStatus === "healthy" ? "emerald" : "rose"}
            dot
          >
            {trace.overallStatus === "healthy"
              ? "Attribution Parity Healthy"
              : "Funnel Impacted by Active Incident"}
          </StatusBadge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
          {trace.funnel.map((step, idx) => {
            const barWidthPct = Math.max(
              Math.round((step.sessions / maxSessions) * 100),
              6
            );
            const isDrop = step.status === "drop-off";
            const isImpacted = step.status === "impacted";

            return (
              <div
                key={step.step}
                className={`flex flex-col justify-between rounded-xl border p-3.5 min-w-0 ${
                  isDrop
                    ? "border-rose-200 bg-rose-50/40"
                    : isImpacted
                      ? "border-rose-200 bg-rose-50/30"
                      : "border-slate-200 bg-white"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Step {idx + 1} ·{" "}
                      <code className="font-mono normal-case text-slate-600">
                        {step.eventName}
                      </code>
                    </span>
                    {(isDrop || isImpacted) && (
                      <TrendingDown
                        className={`h-3.5 w-3.5 shrink-0 ${
                          isDrop ? "text-rose-600" : "text-amber-600"
                        }`}
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <h4 className="mt-1 text-sm font-semibold text-slate-900">
                    {step.step}
                  </h4>

                  <div className="mt-2.5 flex items-baseline justify-between gap-2">
                    <span className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
                      {formatNumberIn(step.sessions)}
                    </span>
                    <span
                      className={`font-mono text-xs font-medium tabular-nums ${
                        isDrop
                          ? "text-rose-700"
                          : isImpacted
                            ? "text-amber-700"
                            : "text-emerald-700"
                      }`}
                    >
                      {step.conversionFromTopPct.toFixed(2)}% CVR
                    </span>
                  </div>

                  {/* Horizontal Funnel Fill Bar */}
                  <div
                    className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden"
                    role="img"
                    aria-label={`${step.step}: ${formatNumberIn(step.sessions)} sessions, ${step.conversionFromTopPct.toFixed(2)}% of PDP views`}
                  >
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isDrop
                          ? "bg-rose-500"
                          : isImpacted
                            ? "bg-amber-500"
                            : "bg-emerald-500"
                      }`}
                      style={{ width: `${barWidthPct}%` }}
                    />
                  </div>
                </div>

                <p className="mt-2.5 text-[11px] leading-snug text-slate-600">
                  {step.note}
                </p>
              </div>
            );
          })}
        </div>
      </div>

      {/* Read-Only SQL Reconciliation Query */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                {trace.sqlDiagnostics.title}
              </h3>
              <p className="text-xs text-slate-500">
                Read-only diagnostic join across{" "}
                <code className="font-mono text-slate-700">payment_webhooks</code>,{" "}
                <code className="font-mono text-slate-700">wms_orders</code>, and{" "}
                <code className="font-mono text-slate-700">ga4_events</code>.
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setDialect("postgres")}
              aria-pressed={dialect === "postgres"}
              className={`rounded-md px-2.5 py-1 font-medium transition ${
                dialect === "postgres"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              PostgreSQL
            </button>
            <button
              type="button"
              onClick={() => setDialect("bigquery")}
              aria-pressed={dialect === "bigquery"}
              className={`rounded-md px-2.5 py-1 font-medium transition ${
                dialect === "bigquery"
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              BigQuery
            </button>
          </div>
        </div>

        <div className="rounded-lg border border-slate-800 bg-slate-950 overflow-hidden min-w-0">
          <div className="flex items-center justify-between gap-2 border-b border-slate-800 bg-slate-900 px-3.5 py-2">
            <span className="font-mono text-[11px] text-slate-300">
              reconcile_{trace.scenarioId.replaceAll("-", "_")}.{dialect === "postgres" ? "sql" : "bq.sql"}
            </span>
            <button
              type="button"
              onClick={handleCopySql}
              aria-label="Copy SQL query"
              className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-800/80 px-2 py-1 text-[11px] font-medium text-slate-300 hover:bg-slate-700 hover:text-white transition"
            >
              {copiedSql ? (
                <>
                  <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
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
          <pre className="code-scroll max-h-72 overflow-auto p-3 font-mono text-xs leading-5 text-slate-100">
            <code>{sqlText}</code>
          </pre>
        </div>

        <p className="text-xs text-slate-600">
          {trace.overallStatus === "healthy" && trace.wasCustomReplay
            ? "Incident payload verified fixed via live replay. Re-running this query after backfilling DLQ rows will clear all mismatches below."
            : trace.sqlDiagnostics.summaryNote}
        </p>
      </div>

      {/* Responsive Affected Orders Table */}
      <div
        tabIndex={0}
        role="region"
        aria-labelledby="affected-orders-caption"
        className="op-table-wrapper rounded-xl border border-slate-200 bg-white"
      >
        <table className="op-sql-table text-left text-xs">
          <caption
            id="affected-orders-caption"
            className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-left text-xs font-semibold text-slate-700"
          >
            Sample Query Result — Affected Orders (
            {trace.sqlDiagnostics.affectedOrders.length} rows shown)
          </caption>
          <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
            <tr>
              <th scope="col" className="border-b border-slate-200 px-4 py-2.5 font-semibold">
                Order ID
              </th>
              <th scope="col" className="border-b border-slate-200 px-3 py-2.5 font-semibold">
                Time (IST)
              </th>
              <th scope="col" className="border-b border-slate-200 px-3 py-2.5 font-semibold">
                SKU
              </th>
              <th scope="col" className="border-b border-slate-200 px-3 py-2.5 font-semibold">
                Amount
              </th>
              <th scope="col" className="border-b border-slate-200 px-3 py-2.5 font-semibold">
                Payment
              </th>
              <th scope="col" className="border-b border-slate-200 px-3 py-2.5 font-semibold">
                WMS Status
              </th>
              <th scope="col" className="border-b border-slate-200 px-3 py-2.5 font-semibold">
                GA4 Status
              </th>
              <th scope="col" className="border-b border-slate-200 px-4 py-2.5 font-semibold">
                Diagnosis
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {trace.sqlDiagnostics.affectedOrders.map((row) => (
              <tr key={row.orderId} className="hover:bg-slate-50/80">
                <th
                  scope="row"
                  className="px-4 py-2.5 font-mono font-semibold text-slate-900 whitespace-nowrap"
                >
                  {row.orderId}
                </th>
                <td data-label="Time (IST)" className="px-3 py-2.5 font-mono text-slate-500 whitespace-nowrap">
                  {row.timestampIst}
                </td>
                <td data-label="SKU" className="px-3 py-2.5 font-mono text-slate-700 whitespace-nowrap">
                  {row.skuCode}
                </td>
                <td data-label="Amount" className="px-3 py-2.5 font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                  {formatInr(row.amountInr)}
                </td>
                <td data-label="Payment" className="px-3 py-2.5 whitespace-nowrap">
                  <StatusBadge tone="emerald" mono>
                    {row.paymentMethod} · OK
                  </StatusBadge>
                </td>
                <td data-label="WMS Status" className="px-3 py-2.5 whitespace-nowrap">
                  <StatusBadge
                    tone={
                      row.wmsStatus === "SYNCED"
                        ? "emerald"
                        : row.wmsStatus === "LOCK_CONFLICT_409"
                          ? "amber"
                          : "rose"
                    }
                    mono
                  >
                    {row.wmsStatus}
                  </StatusBadge>
                </td>
                <td data-label="GA4 Status" className="px-3 py-2.5 whitespace-nowrap">
                  <StatusBadge
                    tone={row.ga4Status === "MATCHED" ? "emerald" : "rose"}
                    mono
                  >
                    {row.ga4Status}
                  </StatusBadge>
                </td>
                <td data-label="Diagnosis" className="px-4 py-2.5 text-slate-600 whitespace-nowrap">
                  {row.rootCauseTag}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
