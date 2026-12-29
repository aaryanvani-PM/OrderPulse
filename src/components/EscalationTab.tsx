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
    <div className="space-y-4">
      {/* Action Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3.5">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-slate-700" aria-hidden="true" />
            AI Partner Escalation Ticket
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Calls{" "}
            <code className="rounded bg-white border border-slate-200 px-1 py-0.5 font-mono text-[11px] text-slate-700">
              POST /api/escalate
            </code>{" "}
            (uses Gemini 2.5 Flash if configured, otherwise deterministic
            evidence generator).
          </p>
        </div>

        <button
          type="button"
          onClick={onGenerateTicket}
          disabled={isGenerating}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-slate-800 transition disabled:opacity-60 shrink-0"
        >
          {isGenerating ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              Generating Ticket…
            </>
          ) : (
            <>
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              {ticket ? "Regenerate Escalation Ticket" : "Generate Escalation Ticket"}
            </>
          )}
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
        >
          {error}
        </div>
      )}

      {!ticket ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </span>
          <h4 className="mt-3 text-sm font-semibold text-slate-900">
            Ready to build ticket for {trace.orderId}
          </h4>
          <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
            Generate a Slack/Jira-ready escalation ticket complete with owner
            assignment, INR revenue impact, failing payload diff, copyable cURL
            pointing to this live server, and rollback steps.
          </p>
          <button
            type="button"
            onClick={onGenerateTicket}
            disabled={isGenerating}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-50 transition"
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Generate from Current Trace
          </button>
        </div>
      ) : (
        <article className="rounded-xl border border-slate-200 bg-white overflow-hidden">
          {/* Ticket Toolbar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-3">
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
              <StatusBadge
                tone={
                  ticket.generatorSource === "gemini-2.5-flash" ? "blue" : "slate"
                }
              >
                {ticket.generatorSource === "gemini-2.5-flash"
                  ? "Gemini 2.5 Flash"
                  : "Deterministic Engine"}
              </StatusBadge>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => copyText(ticket.curlCommand, "curl")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 transition"
              >
                {copiedCurl ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                    Copied cURL
                  </>
                ) : (
                  <>
                    <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy cURL for Postman
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => copyText(ticket.markdown, "md")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 transition"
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

          <div className="space-y-5 p-4 sm:p-5">
            {ticket.fallbackReason && (
              <p className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2 text-[11px] text-slate-600">
                <strong>Engine note:</strong> {ticket.fallbackReason}
              </p>
            )}

            <div>
              <h4 className="text-base font-semibold text-slate-900">
                {ticket.title}
              </h4>
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Assign To
                  </p>
                  <p className="mt-1 font-medium text-slate-900">
                    {ticket.assignTo}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    CC Teams
                  </p>
                  <p className="mt-1 font-medium text-slate-700">
                    {ticket.ccTeams.join(" · ")}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1.5">
                <h5 className="font-semibold text-slate-900">
                  Severity &amp; Business Impact
                </h5>
                <p className="leading-relaxed text-slate-600">
                  {ticket.businessImpact}
                </p>
              </div>
              <div className="space-y-1.5">
                <h5 className="font-semibold text-slate-900">
                  Root Cause Summary
                </h5>
                <p className="leading-relaxed text-slate-600">
                  {ticket.rootCauseSummary}
                </p>
              </div>
            </div>

            {/* Payload Evidence */}
            <div className="space-y-2">
              <h5 className="text-xs font-semibold text-slate-900">
                Payload Evidence ({ticket.payloadEvidence.stageName} ·{" "}
                <span className="font-mono text-rose-700">
                  {ticket.payloadEvidence.httpStatus}
                </span>
                )
              </h5>
              {ticket.payloadEvidence.failingFields.length > 0 ? (
                <div className="space-y-1.5">
                  {ticket.payloadEvidence.failingFields.map((field) => (
                    <div
                      key={field.fieldPath}
                      className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs"
                    >
                      <div className="flex flex-wrap items-center gap-2 font-mono">
                        <strong className="text-slate-900">{field.fieldPath}</strong>
                        <span className="text-rose-700 bg-rose-100 rounded px-1.5 py-0.5 text-[11px]">
                          Received: {field.received === null ? "missing" : String(field.received)}
                        </span>
                        <span className="text-emerald-700 bg-emerald-100 rounded px-1.5 py-0.5 text-[11px]">
                          Expected: {String(field.expected)}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-600">{field.reason}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-emerald-700">
                  No failing fields — all pipeline assertions passed.
                </p>
              )}
            </div>

            {/* Steps to Reproduce + cURL */}
            <div className="space-y-2">
              <h5 className="text-xs font-semibold text-slate-900">
                Steps to Reproduce
              </h5>
              <ol className="list-decimal list-inside space-y-1 text-xs text-slate-600">
                {ticket.stepsToReproduce.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
              <div className="rounded-lg border border-slate-800 bg-slate-950 overflow-hidden min-w-0">
                <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900 px-3.5 py-1.5">
                  <span className="font-mono text-[11px] text-slate-300">
                    cURL · Live Reproduction Command
                  </span>
                  <button
                    type="button"
                    onClick={() => copyText(ticket.curlCommand, "curl")}
                    className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-2 py-0.5 text-[10px] font-medium text-slate-300 hover:text-white transition"
                  >
                    {copiedCurl ? "Copied" : "Copy"}
                  </button>
                </div>
                <pre className="code-scroll max-h-72 overflow-auto p-3 font-mono text-xs leading-5 text-emerald-300">
                  <code>{ticket.curlCommand}</code>
                </pre>
              </div>
            </div>

            {/* Mitigation & Rollback */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-xs">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <h5 className="font-semibold text-slate-900">
                  Immediate Mitigation Plan
                </h5>
                <ul className="mt-2 list-disc list-inside space-y-1.5 text-slate-600">
                  {ticket.mitigationPlan.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <h5 className="font-semibold text-slate-900">Rollback Plan</h5>
                <p className="mt-2 leading-relaxed text-slate-600">
                  {ticket.rollbackPlan}
                </p>
              </div>
            </div>
          </div>
        </article>
      )}
    </div>
  );
}
