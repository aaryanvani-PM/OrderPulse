"use client";

import { CheckCircle2, Loader2 } from "lucide-react";
import type { ScenarioDefinition, ScenarioId } from "@/lib/types";

interface ScenarioSwitcherProps {
  scenarios: ScenarioDefinition[];
  activeScenarioId: ScenarioId;
  resolvedScenarioIds: Set<ScenarioId>;
  isLoading: boolean;
  onSelectAndRun: (id: ScenarioId) => void;
}

export function ScenarioSwitcher({
  scenarios,
  activeScenarioId,
  resolvedScenarioIds,
  isLoading,
  onSelectAndRun,
}: ScenarioSwitcherProps) {
  return (
    <section aria-label="Incident Scenarios" className="w-full min-w-0">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        {scenarios.map((scenario) => {
          const isActive = scenario.id === activeScenarioId;
          const isResolved = resolvedScenarioIds.has(scenario.id);
          const isHealthy = scenario.severity === "None";

          const displayCode =
            isResolved && !isHealthy ? "200" : scenario.pillCode;
          const dotColor =
            isHealthy || isResolved
              ? "bg-emerald-500"
              : scenario.pillCode === "409"
                ? "bg-amber-500"
                : "bg-rose-500";

          return (
            <button
              key={scenario.id}
              type="button"
              onClick={() => onSelectAndRun(scenario.id)}
              disabled={isLoading && isActive}
              aria-pressed={isActive}
              className={`min-w-0 h-11 rounded-lg px-3 flex items-center justify-between gap-2 text-left text-xs font-medium transition-all ${
                isActive
                  ? "ring-1 ring-slate-900 bg-white text-slate-900 shadow-sm"
                  : "bg-slate-100/80 text-slate-600 ring-1 ring-transparent hover:bg-white hover:text-slate-900 hover:ring-slate-200"
              }`}
            >
              <span className="flex items-center gap-1.5 min-w-0">
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full shrink-0 ${dotColor}`}
                />
                <span className="font-mono font-semibold tabular-nums shrink-0">
                  {displayCode}
                </span>
                <span aria-hidden="true" className="text-slate-300 shrink-0">
                  ·
                </span>
                <span className="truncate">{scenario.pillName}</span>
              </span>

              {isLoading && isActive ? (
                <Loader2
                  className="h-3.5 w-3.5 animate-spin text-slate-500 shrink-0"
                  aria-hidden="true"
                />
              ) : isResolved && !isHealthy ? (
                <CheckCircle2
                  className="h-3.5 w-3.5 text-emerald-600 shrink-0"
                  aria-hidden="true"
                />
              ) : (
                <span className="hidden xl:inline font-mono text-[10px] text-slate-400 shrink-0">
                  {scenario.orderId}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
