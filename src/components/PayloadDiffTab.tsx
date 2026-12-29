"use client";

import { useId, useState } from "react";
import {
  CheckCircle2,
  Loader2,
  Pencil,
  RotateCcw,
  Send,
  Sparkles,
  Terminal,
} from "lucide-react";
import { safePrettyJson } from "@/lib/format";
import type {
  DiffPrimitive,
  PipelineStageResult,
  PipelineTrace,
  StageId,
} from "@/lib/types";
import { JsonViewer } from "./JsonViewer";
import { StatusBadge } from "./StatusBadge";

interface PayloadDiffTabProps {
  trace: PipelineTrace;
  stage: PipelineStageResult;
  isReplaying: boolean;
  onReplayPayload: (stageId: StageId, customPayload: Record<string, unknown>) => void;
  onQuickAutoFix: () => void;
  onResetScenario: () => void;
}

function formatDiffVal(val: DiffPrimitive): string {
  if (val === null) return "null";
  if (typeof val === "string") return val;
  return String(val);
}

export function PayloadDiffTab({
  trace,
  stage,
  isReplaying,
  onReplayPayload,
  onQuickAutoFix,
  onResetScenario,
}: PayloadDiffTabProps) {
  const textareaId = useId();
  const hintId = useId();
  const [viewMode, setViewMode] = useState<"table" | "json">("table");
  const [draftJson, setDraftJson] = useState(() =>
    safePrettyJson(
      trace.stages.find((s) => s.id === stage.id)?.requestBody ??
        stage.requestBody
    )
  );
  const [autoApplyFix, setAutoApplyFix] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);

  const editTargetStage =
    trace.stages.find((s) => s.id === stage.id && s.suggestedFixPayload) ??
    trace.stages.find((s) => s.id === trace.primaryEditStageId) ??
    stage;

  function handleToggleAutoFix(checked: boolean) {
    setAutoApplyFix(checked);
    setParseError(null);
    if (checked && editTargetStage.suggestedFixPayload) {
      setDraftJson(safePrettyJson(editTargetStage.suggestedFixPayload));
    } else {
      setDraftJson(safePrettyJson(editTargetStage.requestBody));
    }
  }

  function handleSwitchToEdit() {
    setDraftJson(safePrettyJson(editTargetStage.requestBody));
    setAutoApplyFix(false);
    setParseError(null);
    setViewMode("json");
  }

  function handleSubmitReplay() {
    setParseError(null);
    try {
      const parsed: unknown = JSON.parse(draftJson);
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
        setParseError("Payload must be a valid JSON object ({ ... }).");
        return;
      }
      onReplayPayload(editTargetStage.id, parsed as Record<string, unknown>);
    } catch (err) {
      setParseError(
        err instanceof Error ? `Invalid JSON: ${err.message}` : "Invalid JSON syntax."
      );
    }
  }

  const diffKeys = trace.tableDiffs
    .filter((d) => d.verdict === "mismatch")
    .map((d) => d.fieldPath);
  const hasMismatch = diffKeys.length > 0;

  return (
    <div className="space-y-3 min-w-0">
      {/* Top Plain-English Callout + View Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-2.5 min-w-0">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              In plain English:
            </span>
            {trace.failingOwner ? (
              <StatusBadge tone="amber" className="px-2 py-0 text-[10px] leading-4">
                Owner: {trace.failingOwner}
              </StatusBadge>
            ) : (
              <StatusBadge tone="emerald" className="px-2 py-0 text-[10px] leading-4">
                Healthy Baseline
              </StatusBadge>
            )}
          </div>
          <p className="text-xs leading-relaxed text-slate-700">
            {trace.plainEnglishSummary}
          </p>
        </div>

        {/* Segmented View Switcher */}
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-medium shrink-0 self-start">
          <button
            type="button"
            onClick={() => setViewMode("table")}
            aria-pressed={viewMode === "table"}
            className={`rounded-md px-2.5 py-1 transition whitespace-nowrap ${
              viewMode === "table"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Diff Table
          </button>
          <button
            type="button"
            onClick={handleSwitchToEdit}
            aria-pressed={viewMode === "json"}
            className={`rounded-md px-2.5 py-1 transition whitespace-nowrap ${
              viewMode === "json"
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Raw JSON &amp; Edit
          </button>
        </div>
      </div>

      {/* Mode 1: Scannable Diff Table (default) */}
      {viewMode === "table" ? (
        <div className="space-y-3 min-w-0">
          <div
            tabIndex={0}
            role="region"
            aria-label="Payload field comparison table"
            className="op-table-wrapper rounded-lg border border-slate-200 bg-white"
          >
            <table className="op-sql-table w-full text-left text-xs">
              <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500">
                <tr>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-3.5 py-2 font-semibold"
                  >
                    Field
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-3.5 py-2 font-semibold"
                  >
                    Sent
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-3.5 py-2 font-semibold"
                  >
                    Expected
                  </th>
                  <th
                    scope="col"
                    className="border-b border-slate-200 px-3.5 py-2 font-semibold text-right"
                  >
                    Verdict
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {trace.tableDiffs.map((row) => {
                  const isMismatch = row.verdict === "mismatch";
                  return (
                    <tr
                      key={row.fieldPath}
                      className={isMismatch ? "bg-rose-50/70" : "bg-white"}
                    >
                      <th
                        scope="row"
                        className={`px-3.5 py-2 font-mono font-semibold whitespace-nowrap ${
                          isMismatch
                            ? "text-slate-900 bg-rose-50/70"
                            : "text-slate-600"
                        }`}
                      >
                        {row.fieldPath}
                      </th>
                      <td
                        data-label="Sent"
                        className={`px-3.5 py-2 font-mono whitespace-nowrap ${
                          isMismatch
                            ? "text-rose-700 font-medium"
                            : "text-slate-500"
                        }`}
                      >
                        {formatDiffVal(row.sent)}
                      </td>
                      <td
                        data-label="Expected"
                        className={`px-3.5 py-2 font-mono whitespace-nowrap ${
                          isMismatch
                            ? "text-emerald-700 font-medium"
                            : "text-slate-500"
                        }`}
                      >
                        {formatDiffVal(row.expected)}
                      </td>
                      <td
                        data-label="Verdict"
                        className="px-3.5 py-2 text-right whitespace-nowrap"
                      >
                        <StatusBadge
                          tone={isMismatch ? "rose" : "emerald"}
                          className="px-2 py-0 text-[10px] leading-5"
                        >
                          {isMismatch ? "Mismatch" : "Match"}
                        </StatusBadge>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {hasMismatch ? (
              <button
                type="button"
                onClick={onQuickAutoFix}
                disabled={isReplaying}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition disabled:opacity-60"
              >
                {isReplaying ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    Replaying via /api/pipeline/run…
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Auto-Fix &amp; Replay via /api/pipeline/run
                  </>
                )}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                All contract fields match — order healthy
              </span>
            )}

            <button
              type="button"
              onClick={handleSwitchToEdit}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit Payload Manually
            </button>
          </div>
        </div>
      ) : (
        /* Mode 2: Raw JSON & Edit */
        <div className="space-y-3 min-w-0">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 min-w-0">
            <JsonViewer
              title="Expected Schema"
              subtitle={stage.shortName}
              data={stage.expectedSchema}
              highlightKeys={diffKeys}
              highlightMode={diffKeys.length > 0 ? "expected" : "none"}
              maxHeightClass="max-h-48"
            />
            <JsonViewer
              title="Actual Response"
              subtitle={`HTTP ${stage.httpStatus}`}
              data={stage.responseBody}
              highlightKeys={diffKeys}
              highlightMode={diffKeys.length > 0 ? "error" : "none"}
              maxHeightClass="max-h-48"
            />
          </div>

          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-3 py-2">
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
                <label
                  htmlFor={textareaId}
                  className="text-xs font-semibold text-slate-900"
                >
                  Edit &amp; Replay ({editTargetStage.shortName})
                </label>
                <span id={hintId} className="text-[11px] text-slate-500">
                  POST /api/pipeline/run
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {Boolean(editTargetStage.suggestedFixPayload) && hasMismatch && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100/70 transition select-none">
                    <input
                      type="checkbox"
                      checked={autoApplyFix}
                      onChange={(e) => handleToggleAutoFix(e.target.checked)}
                      className="h-3.5 w-3.5 rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
                    />
                    <Sparkles className="h-3 w-3 text-emerald-600" aria-hidden="true" />
                    Auto-Apply Fix
                  </label>
                )}
                <button
                  type="button"
                  onClick={onResetScenario}
                  disabled={isReplaying}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-100 transition disabled:opacity-50"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Reset
                </button>
                <button
                  type="button"
                  onClick={handleSubmitReplay}
                  disabled={isReplaying}
                  className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1 text-[11px] font-semibold text-white hover:bg-slate-800 transition disabled:opacity-60"
                >
                  {isReplaying ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                      Replaying…
                    </>
                  ) : (
                    <>
                      <Send className="h-3 w-3" aria-hidden="true" />
                      Fix &amp; Replay
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="bg-slate-950 p-2.5 min-w-0">
              <textarea
                id={textareaId}
                aria-describedby={hintId}
                aria-invalid={Boolean(parseError)}
                spellCheck={false}
                value={draftJson}
                onChange={(e) => {
                  setDraftJson(e.target.value);
                  if (parseError) setParseError(null);
                }}
                rows={7}
                className="code-scroll w-full min-w-0 resize-y rounded-md border border-slate-800 bg-slate-950 p-2.5 font-mono text-xs leading-5 text-slate-100 focus:border-slate-500 focus:outline-none"
              />
              {parseError && (
                <p role="alert" className="mt-1.5 text-xs font-medium text-rose-400">
                  {parseError}
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Compact Dark Replay Execution Log */}
      {trace.replayLog && (
        <div className="rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2.5 font-mono text-[11px] text-slate-200 min-w-0 overflow-x-auto">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 whitespace-nowrap">
            <span className="inline-flex items-center gap-1.5 text-slate-400">
              <Terminal className="h-3 w-3" aria-hidden="true" />
              {trace.replayLog.endpoint}
            </span>
            <span
              className={`font-semibold ${
                trace.overallStatus === "healthy"
                  ? "text-emerald-400"
                  : "text-rose-400"
              }`}
            >
              {trace.replayLog.httpStatus}
            </span>
            <span className="text-slate-400">
              idempotency:{" "}
              <span className="text-slate-200">
                {trace.replayLog.idempotencyKey}
              </span>
            </span>
            <span className="text-slate-400">
              latency:{" "}
              <span className="text-slate-200 tabular-nums">
                {trace.replayLog.latencyMs} ms
              </span>
            </span>
          </div>
          <p
            className={`mt-1 ${
              trace.overallStatus === "healthy"
                ? "text-emerald-300/90"
                : "text-rose-300/90"
            }`}
          >
            {trace.replayLog.summary}
          </p>
        </div>
      )}
    </div>
  );
}
