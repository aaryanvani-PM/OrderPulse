"use client";

import { useId, useState } from "react";
import { Loader2, RotateCcw, Send, Sparkles } from "lucide-react";
import { safePrettyJson } from "@/lib/format";
import type { PipelineStageResult, StageId } from "@/lib/types";
import { JsonViewer } from "./JsonViewer";
import { StatusBadge } from "./StatusBadge";

interface PayloadDiffTabProps {
  stage: PipelineStageResult;
  isReplaying: boolean;
  onReplayPayload: (stageId: StageId, customPayload: Record<string, unknown>) => void;
  onResetScenario: () => void;
}

export function PayloadDiffTab({
  stage,
  isReplaying,
  onReplayPayload,
  onResetScenario,
}: PayloadDiffTabProps) {
  const textareaId = useId();
  const hintId = useId();
  const [draftJson, setDraftJson] = useState(() => safePrettyJson(stage.requestBody));
  const [autoApplyFix, setAutoApplyFix] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [showHeaders, setShowHeaders] = useState(false);

  function handleToggleAutoFix(checked: boolean) {
    setAutoApplyFix(checked);
    setParseError(null);
    if (checked && stage.suggestedFixPayload) {
      setDraftJson(safePrettyJson(stage.suggestedFixPayload));
    } else {
      setDraftJson(safePrettyJson(stage.requestBody));
    }
  }

  function handleSubmitReplay() {
    setParseError(null);
    try {
      const parsed: unknown = JSON.parse(draftJson);
      if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
        setParseError("Payload must be a valid JSON object ({ ... }).");
        return;
      }
      onReplayPayload(stage.id, parsed as Record<string, unknown>);
    } catch (err) {
      setParseError(
        err instanceof Error ? `Invalid JSON: ${err.message}` : "Invalid JSON syntax."
      );
    }
  }

  const diffKeys = stage.diffs.map((d) => d.fieldPath);
  const hasSuggestedFix = Boolean(stage.suggestedFixPayload) && stage.status === "failed";

  return (
    <div className="space-y-3 min-w-0">
      {/* Compact single-line stage context & inline diff summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <StatusBadge
            tone={stage.status === "failed" ? "rose" : "emerald"}
            mono
          >
            {stage.method} {stage.httpStatus} {stage.httpStatusText}
          </StatusBadge>
          <span className="font-mono text-xs text-slate-600 truncate max-w-full">
            {stage.endpoint}
          </span>
          {stage.diffs.length > 0 && (
            <span className="text-[11px] font-medium text-rose-700 truncate">
              · {stage.diffs.map((d) => `${d.fieldPath}: ${d.received === null ? "missing" : String(d.received)} → ${String(d.expected)}`).join(" | ")}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setShowHeaders((prev) => !prev)}
          aria-expanded={showHeaders}
          className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition shrink-0"
        >
          {showHeaders ? "Hide Headers" : "HTTP Headers"}
        </button>
      </div>

      {/* Collapsible Request/Response Headers */}
      {showHeaders && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 min-w-0">
          <JsonViewer
            title="Request Headers"
            subtitle="Outgoing HTTP"
            data={stage.requestHeaders}
            maxHeightClass="max-h-44"
          />
          <JsonViewer
            title="Response Headers"
            subtitle="Downstream"
            data={stage.responseHeaders}
            maxHeightClass="max-h-44"
          />
        </div>
      )}

      {/* Side-by-side Expected Schema vs Actual Response (compact height so Mini-Postman sits above the fold) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 min-w-0">
        <JsonViewer
          title="Expected Schema"
          subtitle={stage.shortName}
          data={stage.expectedSchema}
          highlightKeys={diffKeys}
          highlightMode={diffKeys.length > 0 ? "expected" : "none"}
          maxHeightClass="max-h-52"
        />
        <JsonViewer
          title="Actual Response"
          subtitle={`HTTP ${stage.httpStatus}`}
          data={stage.responseBody}
          highlightKeys={diffKeys}
          highlightMode={diffKeys.length > 0 ? "error" : "none"}
          maxHeightClass="max-h-52"
        />
      </div>

      {/* Mini-Postman Editable Request & Replay */}
      <div className="rounded-lg border border-slate-200 bg-white overflow-hidden min-w-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/70 px-3 py-2">
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0">
            <label
              htmlFor={textareaId}
              className="text-xs font-semibold text-slate-900"
            >
              Edit &amp; Replay Payload ({stage.shortName})
            </label>
            <span id={hintId} className="text-[11px] text-slate-500">
              POST /api/pipeline/run
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {hasSuggestedFix && (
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
  );
}
