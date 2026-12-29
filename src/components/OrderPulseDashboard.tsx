"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  Activity,
  Code2,
  FileWarning,
  HelpCircle,
  Loader2,
  Play,
  RotateCcw,
  TrendingUp,
} from "lucide-react";
import { SCENARIOS, SCENARIO_MAP } from "@/lib/scenarios";
import type {
  EscalationTicket,
  PipelineTrace,
  ScenarioId,
  StageId,
} from "@/lib/types";
import { AboutGuideModal } from "./AboutGuideModal";
import { EscalationTab } from "./EscalationTab";
import { FunnelSqlTab } from "./FunnelSqlTab";
import { KpiStrip } from "./KpiStrip";
import { PayloadDiffTab } from "./PayloadDiffTab";
import { PipelineTraceView } from "./PipelineTrace";
import { ScenarioSwitcher } from "./ScenarioSwitcher";

type WorkspaceTab = "payload" | "funnel" | "escalate";

const TABS: Array<{ id: WorkspaceTab; label: string; icon: typeof Code2 }> = [
  { id: "payload", label: "Payload Diff & Replay", icon: Code2 },
  { id: "funnel", label: "GA4 Funnel & SQL", icon: TrendingUp },
  { id: "escalate", label: "AI Escalation Ticket", icon: FileWarning },
];

interface OrderPulseDashboardProps {
  initialTrace: PipelineTrace;
}

export function OrderPulseDashboard({ initialTrace }: OrderPulseDashboardProps) {
  const [trace, setTrace] = useState<PipelineTrace>(initialTrace);
  const [selectedStageId, setSelectedStageId] = useState<StageId>(
    initialTrace.failingStageId ?? "wms"
  );
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("payload");
  const [isRunningTrace, setIsRunningTrace] = useState(false);
  const [isReplaying, setIsReplaying] = useState(false);
  const [resolvedScenarioIds, setResolvedScenarioIds] = useState<Set<ScenarioId>>(
    () => new Set()
  );
  const [ticket, setTicket] = useState<EscalationTicket | null>(null);
  const [isGeneratingTicket, setIsGeneratingTicket] = useState(false);
  const [ticketError, setTicketError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const incidentScenarios = useMemo(
    () => SCENARIOS.filter((s) => s.failingStageId !== null),
    []
  );

  const kpiMetrics = useMemo(() => {
    let checkoutDrop = 0;
    let wmsDrop = 0;
    let ga4Drop = 0;
    let revenueAtRisk = 0;

    for (const scenario of incidentScenarios) {
      if (!resolvedScenarioIds.has(scenario.id)) {
        checkoutDrop += scenario.baselineKpiImpact.checkoutDropPct;
        wmsDrop += scenario.baselineKpiImpact.wmsDropPct;
        ga4Drop += scenario.baselineKpiImpact.ga4DropPct;
        revenueAtRisk += scenario.revenueAtRiskInr;
      }
    }

    return {
      checkoutCompletionPct: Math.max(0, 99.4 - checkoutDrop),
      wmsSyncSuccessPct: Math.max(0, 99.6 - wmsDrop),
      ga4EventMatchPct: Math.max(0, 99.1 - ga4Drop),
      revenueAtRiskInr: revenueAtRisk,
      resolvedCount: resolvedScenarioIds.size,
      totalIncidentScenarios: incidentScenarios.length,
    };
  }, [incidentScenarios, resolvedScenarioIds]);

  const executePipeline = useCallback(
    async (
      scenarioId: ScenarioId,
      options?: {
        targetStageId?: StageId;
        customPayload?: Record<string, unknown>;
        isReplay?: boolean;
      }
    ) => {
      setApiError(null);
      if (options?.isReplay) {
        setIsReplaying(true);
      } else {
        setIsRunningTrace(true);
      }

      try {
        const res = await fetch("/api/pipeline/run", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            scenarioId,
            targetStageId: options?.targetStageId,
            customPayload: options?.customPayload,
          }),
        });

        if (!res.ok) {
          const errData = (await res.json().catch(() => null)) as {
            message?: string;
          } | null;
          throw new Error(errData?.message || `HTTP ${res.status}`);
        }

        const nextTrace = (await res.json()) as PipelineTrace;
        setTrace(nextTrace);
        setTicket(null);
        setTicketError(null);

        if (nextTrace.failingStageId) {
          setSelectedStageId(nextTrace.failingStageId);
        } else if (options?.targetStageId) {
          setSelectedStageId(options.targetStageId);
        } else {
          setSelectedStageId("wms");
        }

        setResolvedScenarioIds((prev) => {
          const next = new Set(prev);
          const scenarioDef = incidentScenarios.find((s) => s.id === scenarioId);
          if (scenarioDef) {
            if (nextTrace.overallStatus === "healthy") {
              next.add(scenarioId);
            } else if (!options?.isReplay) {
              next.delete(scenarioId);
            }
          }
          return next;
        });
      } catch (err) {
        setApiError(
          err instanceof Error
            ? err.message
            : "Failed to reach POST /api/pipeline/run."
        );
      } finally {
        setIsRunningTrace(false);
        setIsReplaying(false);
      }
    },
    [incidentScenarios]
  );

  const handleQuickAutoFix = useCallback(() => {
    const failingStage = trace.stages.find((s) => s.status === "failed");
    const suggested =
      failingStage?.suggestedFixPayload ??
      (failingStage ? SCENARIO_MAP[trace.scenarioId].suggestedFixes[failingStage.id] : undefined);
    if (!failingStage || !suggested) return;

    executePipeline(trace.scenarioId, {
      targetStageId: failingStage.id,
      customPayload: suggested,
      isReplay: true,
    });
  }, [executePipeline, trace]);

  const handleGenerateTicket = useCallback(async () => {
    setIsGeneratingTicket(true);
    setTicketError(null);
    try {
      const res = await fetch("/api/escalate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          trace,
          baseUrl:
            typeof window !== "undefined" ? window.location.origin : undefined,
        }),
      });
      if (!res.ok) {
        const errData = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        throw new Error(errData?.message || `HTTP ${res.status}`);
      }
      const generated = (await res.json()) as EscalationTicket;
      setTicket(generated);
    } catch (err) {
      setTicketError(
        err instanceof Error
          ? err.message
          : "Failed to reach POST /api/escalate."
      );
    } finally {
      setIsGeneratingTicket(false);
    }
  }, [trace]);

  const handleTabKeyDown = (e: React.KeyboardEvent, index: number) => {
    let nextIndex: number | null = null;
    if (e.key === "ArrowRight") nextIndex = (index + 1) % TABS.length;
    else if (e.key === "ArrowLeft")
      nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (e.key === "Home") nextIndex = 0;
    else if (e.key === "End") nextIndex = TABS.length - 1;

    if (nextIndex !== null) {
      e.preventDefault();
      const targetTab = TABS[nextIndex];
      setActiveTab(targetTab.id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const selectedStage =
    trace.stages.find((s) => s.id === selectedStageId) ?? trace.stages[0];

  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] text-slate-900 overflow-x-hidden">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-3 space-y-2.5 overflow-x-hidden">
        {/* Compact Top Header with 1-line description */}
        <header className="flex min-w-0 items-start sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-2.5 min-w-0">
            <span className="mt-0.5 sm:mt-0 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
              <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-sm sm:text-base font-semibold tracking-tight text-slate-900 leading-tight">
                  OrderPulse
                </h1>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0 text-[11px] leading-5 font-medium text-emerald-700 shrink-0">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-emerald-500"
                  />
                  Live API
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-500 truncate max-w-full">
                Headless D2C Incident Debugger — Simulates cross-system failures across Storefront, Payment Webhooks, WMS &amp; GA4, replays fixed JSON payloads, and drafts partner escalation tickets.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsAboutOpen(true)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition whitespace-nowrap"
            >
              <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">About &amp; Guide</span>
            </button>
            <span className="hidden lg:inline-flex items-center rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-[11px] text-slate-600 tabular-nums">
              {trace.traceId}
            </span>
            {resolvedScenarioIds.size > 0 && (
              <button
                type="button"
                onClick={() => {
                  setResolvedScenarioIds(new Set());
                  executePipeline(trace.scenarioId);
                }}
                aria-label="Reset resolved incidents"
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span className="hidden md:inline">Reset</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => executePipeline(trace.scenarioId)}
              disabled={isRunningTrace}
              className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 transition disabled:opacity-60 whitespace-nowrap"
            >
              {isRunningTrace ? (
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
              ) : (
                <Play className="h-3 w-3 fill-current" aria-hidden="true" />
              )}
              <span>Re-run Trace</span>
            </button>
          </div>
        </header>

        <main className="w-full min-w-0 space-y-2.5">
          {apiError && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800"
            >
              API Error: {apiError}
            </div>
          )}

          {/* Unified Single KPI Strip */}
          <KpiStrip
            checkoutCompletionPct={kpiMetrics.checkoutCompletionPct}
            wmsSyncSuccessPct={kpiMetrics.wmsSyncSuccessPct}
            ga4EventMatchPct={kpiMetrics.ga4EventMatchPct}
            revenueAtRiskInr={kpiMetrics.revenueAtRiskInr}
            resolvedCount={kpiMetrics.resolvedCount}
            totalIncidentScenarios={kpiMetrics.totalIncidentScenarios}
          />

          {/* Subtle Micro-Guidance + Single-Row Segmented Scenario Bar */}
          <div className="space-y-1.5 min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400 truncate">
              1. Select an incident scenario → 2. Inspect failing stage → 3. Fix payload or generate partner ticket
            </p>
            <ScenarioSwitcher
              scenarios={SCENARIOS}
              activeScenarioId={trace.scenarioId}
              resolvedScenarioIds={resolvedScenarioIds}
              isLoading={isRunningTrace}
              onSelectAndRun={(id) => executePipeline(id)}
            />
          </div>

          {/* Compact 4-Stage Pipeline Stepper + 1-Line Alert Bar */}
          <PipelineTraceView
            trace={trace}
            selectedStageId={selectedStageId}
            isReplaying={isReplaying}
            onSelectStage={(stageId) => {
              setSelectedStageId(stageId);
              setActiveTab("payload");
            }}
            onQuickAutoFix={handleQuickAutoFix}
          />

          {/* 3-Tab Diagnostic Workspace — Visual Hero Above the Fold */}
          <section
            aria-label="Diagnostic Workspace"
            className="w-full min-w-0 rounded-xl border border-slate-200 bg-white overflow-hidden"
          >
            {/* Clean Underline Tab Bar (Stripe / Linear style) */}
            <div
              role="tablist"
              aria-label="Diagnostic tools"
              className="op-tablist-scroll flex items-center gap-1 border-b border-slate-200 px-3 sm:px-4"
            >
              {TABS.map((tab, idx) => {
                const Icon = tab.icon;
                const isSelected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`tab-${tab.id}`}
                    aria-selected={isSelected}
                    tabIndex={isSelected ? 0 : -1}
                    onClick={() => setActiveTab(tab.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className={`op-tab inline-flex shrink-0 items-center gap-1.5 px-2.5 sm:px-3 py-2.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      isSelected
                        ? "text-slate-900"
                        : "text-slate-500 hover:text-slate-800"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>{tab.label}</span>
                    {tab.id === "payload" && selectedStage.diffs.length > 0 && (
                      <span className="ml-0.5 rounded-full bg-rose-100 px-1.5 py-0 font-mono text-[10px] font-semibold text-rose-700 leading-4">
                        {selectedStage.diffs.length}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Tab Panels */}
            <div
              role="tabpanel"
              aria-labelledby="tab-payload"
              hidden={activeTab !== "payload"}
            >
              <div className="p-3 sm:p-4 min-w-0">
                <PayloadDiffTab
                  key={`${trace.traceId}-${selectedStage.id}`}
                  stage={selectedStage}
                  isReplaying={isReplaying}
                  onReplayPayload={(stageId, customPayload) =>
                    executePipeline(trace.scenarioId, {
                      targetStageId: stageId,
                      customPayload,
                      isReplay: true,
                    })
                  }
                  onResetScenario={() => executePipeline(trace.scenarioId)}
                />
              </div>
            </div>

            <div
              role="tabpanel"
              aria-labelledby="tab-funnel"
              hidden={activeTab !== "funnel"}
            >
              <div className="p-3 sm:p-4 min-w-0">
                <FunnelSqlTab trace={trace} />
              </div>
            </div>

            <div
              role="tabpanel"
              aria-labelledby="tab-escalate"
              hidden={activeTab !== "escalate"}
            >
              <div className="p-3 sm:p-4 min-w-0">
                <EscalationTab
                  trace={trace}
                  ticket={ticket}
                  isGenerating={isGeneratingTicket}
                  error={ticketError}
                  onGenerateTicket={handleGenerateTicket}
                />
              </div>
            </div>
          </section>
        </main>

        {/* Minimal Footer */}
        <footer className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pt-2 pb-1 text-[11px] text-slate-400">
          <p className="min-w-0 truncate">
            OrderPulse · Next.js App Router Route Handlers · HMAC-SHA256 Webhook
            Verifier · GA4 Schema Validator · Gemini 2.5 Flash (fallback ready)
          </p>
          <p className="font-mono shrink-0">In-Memory · Zero DB</p>
        </footer>
      </div>

      <AboutGuideModal
        open={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
      />
    </div>
  );
}
