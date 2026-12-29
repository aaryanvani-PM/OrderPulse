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
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-2xl rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/45 backdrop:backdrop-blur-[2px]"
    >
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
              5-stage headless D2C incident debugger
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="max-h-[75vh] overflow-y-auto px-5 py-4 space-y-4 text-xs leading-relaxed text-slate-600">
        <section className="space-y-1.5">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-900">
            Why It Exists
          </h3>
          <p>
            Headless D2C brands split checkout across separate storefront,
            payment, middleware, WMS, and analytics partners. When a customer
            gets charged but the order never ships, teams lose hours in the
            blame loop. OrderPulse isolates the exact broken hop and payload
            mismatch before escalating.
          </p>
        </section>

        <section className="space-y-2">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-900">
            30-Second Walkthrough
          </h3>
          <ol className="space-y-2">
            <li className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 font-mono text-[10px] font-semibold text-white">
                1
              </span>
              <p>
                <strong className="font-semibold text-slate-900">
                  Pick an open incident
                </strong>{" "}
                (
                <code className="font-mono text-slate-800">422 WMS SKU Reject</code>
                ,{" "}
                <code className="font-mono text-slate-800">400 GA4 Revenue Drop</code>
                , or{" "}
                <code className="font-mono text-slate-800">409 Stock Oversell</code>
                ) to trigger a live 5-stage HTTP trace.
              </p>
            </li>
            <li className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 font-mono text-[10px] font-semibold text-white">
                2
              </span>
              <p>
                <strong className="font-semibold text-slate-900">
                  Inspect the failing stage &amp; payload diff
                </strong>{" "}
                in the Diff Table or switch to <em>Raw JSON &amp; Edit</em> to
                see exact unescaped mismatches.
              </p>
            </li>
            <li className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
              <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-slate-900 font-mono text-[10px] font-semibold text-white">
                3
              </span>
              <p>
                <strong className="font-semibold text-slate-900">
                  Replay &amp; escalate
                </strong>{" "}
                by clicking <em>Auto-Fix &amp; Replay</em> (watch KPIs &amp;
                Revenue at Risk update live), or copy the SQL &amp; vendor
                escalation ticket with live Postman cURL.
              </p>
            </li>
          </ol>
        </section>

        <section className="space-y-1.5">
          <h3 className="text-[11px] font-semibold uppercase tracking-wider text-slate-900">
            Architecture &amp; Synthetic Data Note
          </h3>
          <p>
            Runs real Next.js App Router Route Handlers (
            <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
              POST /api/pipeline/run
            </code>{" "}
            with Node <code className="font-mono text-slate-800">crypto</code>{" "}
            HMAC-SHA256 verification and{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
              POST /api/escalate
            </code>{" "}
            powered by{" "}
            <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px] text-slate-800">
              GEMINI_MODEL || &apos;gemini-2.5-flash&apos;
            </code>{" "}
            with deterministic fallback). All orders, SKUs, and revenue metrics
            are synthetic demo data for portfolio exploration — no customer PII
            or external DB.
          </p>
        </section>
      </div>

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
