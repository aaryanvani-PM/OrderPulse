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

export function PipelineTraceView({
  trace,
  selectedStageId,
  isReplaying,
  onSelectStage,
  onQuickAutoFix,
}: PipelineTraceProps) {
  const selectedStage =
    trace.stages.find((s) => s.id === selectedStageId) ?? trace.stages[0];
  const isHealthy = trace.overallStatus === "healthy";
  const canAutoFix = !isHealthy && Boolean(onQuickAutoFix);

  return (
    <section
      aria-label="5-Stage Pipeline Trace"
      className="w-full min-w-0 space-y-2"
    >
      {/* Compact 5-Stage Row */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-2.5">
        {trace.stages.map((stage) => {
          const isSelected = stage.id === selectedStageId;
          const isFailed = stage.status === "failed";
          const isWarn = stage.status === "warning";

          const borderClass = isFailed
            ? isSelected
              ? "border-rose-500 bg-white ring-1 ring-rose-500/30"
              : "border-rose-300 bg-white hover:border-rose-400"
            : isWarn
              ? isSelected
                ? "border-amber-500 bg-white ring-1 ring-amber-500/30"
                : "border-amber-300 bg-white hover:border-amber-400"
              : isSelected
                ? "border-slate-900 bg-white ring-1 ring-slate-900/15"
                : "border-slate-200 bg-white hover:border-slate-300";

          const dotClass = isFailed
            ? "bg-rose-500"
            : isWarn
              ? "bg-amber-500"
              : "bg-emerald-500";

          const pillTone = isFailed
            ? "rose"
            : isWarn
              ? "amber"
              : "emerald";

          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => onSelectStage(stage.id)}
              aria-pressed={isSelected}
              className={`min-w-0 h-[66px] rounded-xl border px-3 py-2 text-left flex flex-col justify-between transition-all ${borderClass}`}
            >
              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <span className="text-xs font-semibold text-slate-900 truncate">
                  {stage.order}. {stage.shortName}
                </span>
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full shrink-0 ${dotClass}`}
                />
              </div>

              <div className="flex items-center justify-between gap-1.5 min-w-0">
                <StatusBadge
                  tone={pillTone}
                  mono
                  className="px-1.5 py-0 text-[10px] leading-5"
                >
                  {stage.pillLabel}
                </StatusBadge>
                <span className="font-mono text-[10px] text-slate-500 tabular-nums shrink-0">
                  {formatLatency(stage.latencyMs)}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Slim 1-Line Stage Detail Strip */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-1.5 text-xs min-w-0 ${
          selectedStage.status === "failed"
            ? "border-rose-200 bg-rose-50/70 text-rose-900"
            : selectedStage.status === "warning"
              ? "border-amber-200 bg-amber-50/70 text-amber-900"
              : "border-emerald-200 bg-emerald-50/60 text-emerald-900"
        }`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          {selectedStage.status === "passed" ? (
            <CheckCircle2
              className="h-3.5 w-3.5 text-emerald-600 shrink-0"
              aria-hidden="true"
            />
          ) : (
            <AlertCircle
              className={`h-3.5 w-3.5 shrink-0 ${
                selectedStage.status === "failed"
                  ? "text-rose-600"
                  : "text-amber-600"
              }`}
              aria-hidden="true"
            />
          )}
          <p className="min-w-0 truncate sm:whitespace-normal">
            <strong className="font-semibold">
              {selectedStage.order}. {selectedStage.name} ({selectedStage.pillLabel}):
            </strong>{" "}
            <span>{selectedStage.stageExplanation}</span>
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
                Replaying…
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
    </section>
  );
}
