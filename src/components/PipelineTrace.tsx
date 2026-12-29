"use client";

import { AlertCircle, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { formatLatency } from "@/lib/format";
import type { PipelineTrace, StageId } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

interface PipelineTraceProps {
  trace: PipelineTrace;
  selectedStageId: StageId;
  isReplaying: boolean;
  onSelectStage: (stageId: StageId) => void;
  onQuickAutoFix?: () => void;
}

const COMPACT_STAGE_NAMES: Record<StageId, string> = {
  storefront: "Storefront",
  payment: "Payment",
  wms: "WMS Sync",
  ga4: "GA4 / GTM",
};

export function PipelineTraceView({
  trace,
  selectedStageId,
  isReplaying,
  onSelectStage,
  onQuickAutoFix,
}: PipelineTraceProps) {
  const isHealthy = trace.overallStatus === "healthy";
  const failingStage = trace.stages.find((s) => s.status === "failed") ?? null;
  const canAutoFix = Boolean(failingStage?.suggestedFixPayload && onQuickAutoFix);

  return (
    <section
      aria-label="4-Stage Pipeline Stepper"
      className="w-full min-w-0 space-y-2"
    >
      {/* Compact 4-node horizontal stepper */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
        {trace.stages.map((stage) => {
          const isSelected = stage.id === selectedStageId;
          const isFailed = stage.status === "failed";

          const cardClass = isFailed
            ? isSelected
              ? "border-rose-500 bg-white ring-1 ring-rose-500/30"
              : "border-rose-300 bg-white hover:border-rose-400"
            : isSelected
              ? "border-slate-900 bg-white ring-1 ring-slate-900/15"
              : "border-slate-200 bg-white hover:border-slate-300";

          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => onSelectStage(stage.id)}
              aria-pressed={isSelected}
              className={`min-w-0 h-[68px] rounded-xl border px-3.5 py-2.5 text-left flex flex-col justify-between transition-all ${cardClass}`}
            >
              <div className="flex items-center justify-between gap-2 min-w-0">
                <span className="text-xs font-semibold text-slate-900 truncate">
                  {stage.order}. {COMPACT_STAGE_NAMES[stage.id]}
                </span>
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full shrink-0 ${
                    isFailed ? "bg-rose-500" : "bg-emerald-500"
                  }`}
                />
              </div>

              <div className="flex items-center justify-between gap-2 min-w-0">
                <StatusBadge
                  tone={isFailed ? "rose" : "emerald"}
                  mono
                  className="px-2 py-0 text-[11px] leading-5"
                >
                  {stage.httpStatus} {isFailed ? "ERR" : "OK"}
                </StatusBadge>
                <span className="font-mono text-[11px] text-slate-500 tabular-nums shrink-0">
                  {formatLatency(stage.latencyMs)}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Slim 1-line incident / healthy status bar */}
      {failingStage ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs min-w-0">
          <div className="flex items-center gap-2 min-w-0 flex-1">
            <AlertCircle
              className="h-3.5 w-3.5 text-rose-600 shrink-0"
              aria-hidden="true"
            />
            <p className="text-rose-900 min-w-0 truncate sm:whitespace-normal">
              <strong className="font-semibold">
                Failing System: {COMPACT_STAGE_NAMES[failingStage.id]} (
                {failingStage.httpStatus})
              </strong>
              <span className="mx-1.5 text-rose-300">·</span>
              <span>{failingStage.summary}</span>
              <span className="mx-1.5 text-rose-300">·</span>
              <span className="font-mono tabular-nums font-medium">
                {trace.estimatedAffectedOrders} orders affected
              </span>
            </p>
          </div>

          {canAutoFix && (
            <button
              type="button"
              onClick={onQuickAutoFix}
              disabled={isReplaying}
              className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800 transition disabled:opacity-60 shrink-0"
            >
              {isReplaying ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                  Fixing…
                </>
              ) : (
                <>
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  Auto-Fix &amp; Replay
                </>
              )}
            </button>
          )}
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-1.5 text-xs text-emerald-800 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <CheckCircle2
              className="h-3.5 w-3.5 text-emerald-600 shrink-0"
              aria-hidden="true"
            />
            <span className="truncate">
              <strong className="font-semibold">
                {isHealthy && trace.wasCustomReplay
                  ? "Replay Verified"
                  : "All 4 Systems Healthy"}
              </strong>
              <span className="mx-1.5 text-emerald-300">·</span>
              {trace.orderId} · {formatLatency(trace.totalLatencyMs)} total
              latency
            </span>
          </div>
          <span className="font-mono text-[11px] text-emerald-700 shrink-0">
            ₹0 at risk
          </span>
        </div>
      )}
    </section>
  );
}
