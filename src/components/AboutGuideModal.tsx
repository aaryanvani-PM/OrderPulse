"use client";

import { useEffect, useRef } from "react";
import { Activity, ExternalLink, X } from "lucide-react";

interface AboutGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function AboutGuideModal({ open, onClose }: AboutGuideModalProps) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="about-guide-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        // Close on backdrop click
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-2xl rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/45 backdrop:backdrop-blur-[2px]"
    >
      {/* Modal Header */}
      <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2
              id="about-guide-title"
              className="text-sm font-semibold tracking-tight text-slate-900"
            >
              About OrderPulse &amp; Quick Guide
            </h2>
            <p className="text-[11px] text-slate-500">
              Interactive product &amp; operations walkthrough
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-transparent text-slate-500 hover:border-slate-200 hover:bg-slate-100 hover:text-slate-900 transition"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Modal Content */}
      <div className="max-h-[75vh] overflow-y-auto px-5 py-4 space-y-5 text-xs leading-relaxed text-slate-600">
        {/* Section 1: Why This Was Built */}
        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
            Why This Was Built
          </h3>
          <p>
            Headless D2C brands rely on external partners across storefronts,
            payment gateways, warehouse systems (WMS), and analytics. When a
            sale-day order breaks, PMs need to isolate which system failed with
            payload evidence before escalating. OrderPulse simulates that
            end-to-end debugging workflow using real Next.js API routes.
          </p>
        </section>

        {/* Section 2: 30-Second Interactive Walkthrough */}
        <section className="space-y-2">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
            30-Second Interactive Walkthrough
          </h3>
          <ol className="space-y-2">
            <li className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 font-mono text-[10px] font-semibold text-white">
                1
              </span>
              <p>
                <strong className="font-semibold text-slate-900">
                  Pick a failing scenario
                </strong>{" "}
                (<code className="font-mono text-slate-800">422 WMS Sync</code>,{" "}
                <code className="font-mono text-slate-800">400 GA4 Drop</code>,
                or{" "}
                <code className="font-mono text-slate-800">
                  409 Exchange Race
                </code>
                ) to trigger a live 4-stage trace.
              </p>
            </li>
            <li className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 font-mono text-[10px] font-semibold text-white">
                2
              </span>
              <p>
                <strong className="font-semibold text-slate-900">
                  Inspect &amp; fix the payload
                </strong>{" "}
                in Tab 1 (<em>Edit &amp; Replay Payload</em> or click{" "}
                <em>Auto-Fix &amp; Replay</em>) and watch the failing stage turn
                green and <em>Revenue at Risk</em> drop.
              </p>
            </li>
            <li className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 font-mono text-[10px] font-semibold text-white">
                3
              </span>
              <p>
                <strong className="font-semibold text-slate-900">
                  Verify impact &amp; escalate
                </strong>{" "}
                in Tab 2 (<em>GA4 Funnel &amp; BigQuery SQL</em>) and Tab 3 (
                <em>AI Partner Escalation Ticket</em> + copyable Postman cURL).
              </p>
            </li>
          </ol>
        </section>

        {/* Section 3: Architecture */}
        <section className="space-y-1.5">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900">
            Architecture
          </h3>
          <p>
            Live Next.js Route Handlers (
            <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
              POST /api/pipeline/run
            </code>
            ,{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
              POST /api/escalate
            </code>
            ), JSON schema diffing, GA4{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
              dataLayer
            </code>{" "}
            validation, and Gemini API ticket generation with deterministic
            fallback.
          </p>
        </section>
      </div>

      {/* Section 4: Footer Credit */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3 text-xs rounded-b-2xl">
        <span className="font-medium text-slate-700">Built by Aryan Vani</span>
        <div className="flex flex-wrap items-center gap-3">
          <a
            href="https://aryanvani.ai.studio"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 transition"
          >
            Portfolio
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          <a
            href="https://github.com/aaryanvani-PM"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 transition"
          >
            GitHub
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
          <a
            href="https://linkedin.com/in/aryan-vani"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-slate-600 hover:text-slate-900 transition"
          >
            LinkedIn
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      </div>
    </dialog>
  );
}
