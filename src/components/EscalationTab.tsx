"use client";

import { useState } from "react";
import {
  Check,
  Copy,
  FileText,
  Loader2,
  ShieldAlert,
  Sparkles,
  Terminal,
} from "lucide-react";
import type { EscalationTicket, PipelineTrace } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

interface EscalationTabProps {
  trace: PipelineTrace;
  ticket: EscalationTicket | null;
  isGenerating: boolean;
  error: string | null;
  onGenerateTicket: () => void;
}

export function EscalationTab({
  trace,
  ticket,
  isGenerating,
  error,
  onGenerateTicket,
}: EscalationTabProps) {
  const [copiedMd, setCopiedMd] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);

  async function copyText(text: string, type: "md" | "curl") {
    try {
      await navigator.clipboard.writeText(text);
      if (type === "md") {
        setCopiedMd(true);
        setTimeout(() => setCopiedMd(false), 1800);
      } else {
        setCopiedCurl(true);
        setTimeout(() => setCopiedCurl(false), 1800);
      }
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="space-y-3 min-w-0">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5">
        <div className="min-w-0">
          <h3 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-slate-700" aria-hidden="true" />
            AI Partner Escalation Ticket
          </h3>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Calls{" "}
            <code className="font-mono text-slate-700">POST /api/escalate</code>{" "}
            (live Gemini model if{" "}
            <code className="font-mono text-slate-700">GEMINI_API_KEY</code> is
            set, otherwise deterministic template).
          </p>
        </div>

        <button
          type="button"
          onClick={onGenerateTicket}
          disabled={isGenerating}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition disabled:opacity-60 shrink-0"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Generating…
            </>
          ) : (
            <>
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              {ticket ? "Regenerate Ticket" : "Generate Escalation Ticket"}
            </>
          )}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs text-rose-800"
        >
          {error}
        </div>
      )}

      {!ticket ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-10 text-center">
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <ShieldAlert className="h-4 w-4" aria-hidden="true" />
          </span>
          <h4 className="mt-2.5 text-sm font-semibold text-slate-900">
            Ready to draft vendor ticket for {trace.orderId}
          </h4>
          <p className="mt-1 max-w-md text-xs text-slate-500">
            Includes owning partner, root cause, INR business impact, action
            items, acceptance criteria, attached SQL/diff evidence, and a live
            Postman cURL.
          </p>
        </div>
      ) : (
        <article className="rounded-xl border border-slate-200 bg-white overflow-hidden min-w-0">
          {/* Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-slate-900">
                {ticket.ticketId}
              </span>
              <StatusBadge
                tone={
                  ticket.severity === "None"
                    ? "emerald"
                    : ticket.severity === "P0 - Critical"
                      ? "rose"
                      : "amber"
                }
              >
                {ticket.severity}
              </StatusBadge>
              <StatusBadge tone="slate">
                {ticket.generatorSource === "deterministic-fallback"
                  ? "Deterministic Template"
                  : ticket.generatorSource}
              </StatusBadge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => copyText(ticket.curlCommand, "curl")}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
              >
                {copiedCurl ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    Copied cURL
                  </>
                ) : (
                  <>
                    <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy Postman cURL
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => copyText(ticket.markdown, "md")}
                className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-2.5 py-1 text-xs font-semibold text-white hover:bg-slate-800 transition"
              >
                {copiedMd ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    Copied Markdown
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy Markdown Ticket
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="p-4 space-y-4 text-xs min-w-0">
            {/* Title & Owning Partner */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-slate-900">
                {ticket.title}
              </h4>
              <span className="text-[11px] font-medium text-slate-600 shrink-0">
                Owning Partner:{" "}
                <strong className="font-semibold text-slate-900">
                  {ticket.owningPartner}
                </strong>
              </span>
            </div>

            {ticket.fallbackReason && (
              <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600">
                {ticket.fallbackReason}
              </p>
            )}

            {/* Root Cause & Business Impact */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 space-y-1">
                <h5 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Root Cause
                </h5>
                <p className="leading-relaxed text-slate-700">{ticket.rootCause}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/50 p-3 space-y-1">
                <h5 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Business Impact
                </h5>
                <p className="leading-relaxed text-slate-700">
                  {ticket.businessImpact}
                </p>
              </div>
            </div>

            {/* Action Items & Acceptance Criteria */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <h5 className="font-semibold text-slate-900">Action Items</h5>
                <ul className="list-disc list-inside space-y-1 text-slate-600 leading-relaxed">
                  {ticket.actionItems.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-1.5">
                <h5 className="font-semibold text-slate-900">
                  Acceptance Criteria
                </h5>
                <ul className="list-disc list-inside space-y-1 text-slate-600 leading-relaxed">
                  {ticket.acceptanceCriteria.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Attached Evidence */}
            <div className="space-y-1.5">
              <h5 className="font-semibold text-slate-900">
                Attached Evidence ·{" "}
                <span className="font-mono text-slate-600">
                  {ticket.attachedEvidence.orderId}
                </span>{" "}
                ·{" "}
                <span className="text-slate-500 font-normal">
                  SQL count: {ticket.attachedEvidence.sqlCount}
                </span>
              </h5>
              {ticket.attachedEvidence.failingDiffs.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {ticket.attachedEvidence.failingDiffs.map((f) => (
                    <span
                      key={f.fieldPath}
                      className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 font-mono text-[11px] text-rose-800"
                    >
                      <strong>{f.fieldPath}:</strong>{" "}
                      <span>{f.sent === null ? "null" : String(f.sent)}</span>
                      <span aria-hidden="true">→</span>
                      <span className="text-emerald-700">{String(f.expected)}</span>
                    </span>
                  ))}
                </div>
              ) : (
                <p className="text-emerald-700">No failing diffs attached.</p>
              )}
            </div>

            {/* Live Postman cURL */}
            <div className="rounded-lg border border-slate-800 bg-slate-950 overflow-hidden min-w-0">
              <pre className="code-scroll max-h-48 overflow-auto p-3 font-mono text-xs leading-5 text-emerald-300">
                <code>{ticket.curlCommand}</code>
              </pre>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}
