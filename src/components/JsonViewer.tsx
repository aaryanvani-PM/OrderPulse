"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

interface JsonViewerProps {
  title: string;
  data: unknown;
  highlightKeys?: string[];
  highlightMode?: "error" | "expected" | "none";
  subtitle?: string;
  maxHeightClass?: string;
}

export function JsonViewer({
  title,
  data,
  highlightKeys = [],
  highlightMode = "none",
  subtitle,
  maxHeightClass = "max-h-72",
}: JsonViewerProps) {
  const [copied, setCopied] = useState(false);
  const formatted = JSON.stringify(data, null, 2);
  const lines = formatted.split("\n");

  const normalizedKeys = highlightKeys.map((k) => {
    const parts = k.replace(/\[\d+\]/g, "").split(".");
    return parts[parts.length - 1];
  });

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(formatted);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <div className="flex flex-col rounded-lg border border-slate-800 bg-slate-950 overflow-hidden min-w-0 w-full">
      <div className="flex items-center justify-between gap-2 border-b border-slate-800/90 bg-slate-900 px-3 py-1.5 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[11px] font-medium text-slate-200 truncate">
            {title}
          </span>
          {subtitle && (
            <span className="hidden sm:inline-block rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-400 shrink-0">
              {subtitle}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={`Copy ${title}`}
          className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-300 transition hover:bg-slate-700 hover:text-white shrink-0"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" aria-hidden="true" />
              Copy
            </>
          )}
        </button>
      </div>
      <div
        className={`code-scroll overflow-auto ${maxHeightClass} w-full min-w-0 py-2.5 text-xs leading-5 font-mono text-slate-100`}
      >
        <pre className="min-w-full w-max">
          <code>
            {lines.map((line, index) => {
              const isHighlighted =
                highlightMode !== "none" &&
                normalizedKeys.some(
                  (key) => key && line.includes(`"${key}"`)
                );

              let lineBg = "border-l-2 border-transparent";
              let gutterColor = "text-slate-600";
              if (isHighlighted && highlightMode === "error") {
                lineBg = "bg-rose-500/20 border-l-2 border-rose-400 text-rose-100";
                gutterColor = "text-rose-400";
              } else if (isHighlighted && highlightMode === "expected") {
                lineBg =
                  "bg-emerald-500/15 border-l-2 border-emerald-400 text-emerald-100";
                gutterColor = "text-emerald-400";
              }

              return (
                <div key={index} className={`flex px-3 whitespace-pre ${lineBg}`}>
                  <span
                    aria-hidden="true"
                    className={`mr-3 inline-block w-5 shrink-0 select-none text-right tabular-nums ${gutterColor}`}
                  >
                    {index + 1}
                  </span>
                  <span>{line}</span>
                </div>
              );
            })}
          </code>
        </pre>
      </div>
    </div>
  );
}
