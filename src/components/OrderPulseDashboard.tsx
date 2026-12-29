"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import {
  Activity,
  Code2,
  FileWarning,
  HelpCircle,
  Loader2,
  Play,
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
    initialTrace.failingStageId ?? initialTrace.primaryEditStageId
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

  const openIncidents = useMemo(
    () => SCENARIOS.filter((s) => s.severity !== "None"),
    []
  );

  // Exact reconciled KPI math
  const kpiMetrics = useMemo(() => {
    const wmsFixed = resolvedScenarioIds.has("wms-sku-mismatch");
    const ga4Fixed = resolvedScenarioIds.has("ga4-revenue-drop");

    const revenueAtRiskInr = openIncidents.reduce(
      (sum, s) => (resolvedScenarioIds.has(s.id) ? sum : sum + s.revenueAtRiskInr),
      0
    );

    return {
      checkoutCompletionPct: 84.2,
      wmsSyncSuccessPct: wmsFixed ? 99.4 : 96.8,
      ga4PurchaseMatchPct: ga4Fixed ? 99.1 : 91.4,
      revenueAtRiskInr,
      resolvedCount: resolvedScenarioIds.size,
      totalIncidentScenarios: openIncidents.length,
    };
  }, [openIncidents, resolvedScenarioIds]);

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
          setSelectedStageId(nextTrace.primaryEditStageId);
        }

        setResolvedScenarioIds((prev) => {
          const next = new Set(prev);
          const isOpenIncident = openIncidents.some((s) => s.id === scenarioId);
          if (isOpenIncident) {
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
    [openIncidents]
  );

  const handleQuickAutoFix = useCallback(() => {
    const scenario = SCENARIO_MAP[trace.scenarioId];
    const targetStageId = scenario.primaryEditStageId;
    const suggested = scenario.suggestedFixes[targetStageId];
    if (!suggested) return;

    executePipeline(trace.scenarioId, {
      targetStageId,
      customPayload: suggested,
      isReplay: true,
    });
  }, [executePipeline, trace.scenarioId]);

  const handleResetAll = useCallback(() => {
    setResolvedScenarioIds(new Set());
    executePipeline(trace.scenarioId);
  }, [executePipeline, trace.scenarioId]);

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
  const mismatchCount = trace.tableDiffs.filter(
    (d) => d.verdict === "mismatch"
  ).length;

  return (
    <div className="min-h-screen w-full bg-[#F8FAFC] text-slate-900 overflow-x-hidden">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 py-3 space-y-2.5 overflow-x-hidden">
        {/* Compact Top Header */}
        <header className="flex min-w-0 items-start sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <span className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-900 text-white">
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
              <p className="mt-0.5 text-xs leading-snug text-slate-500 line-clamp-2 max-w-3xl">
                Headless D2C Incident Debugger — Traces stuck orders across
                Storefront, Payment, Middleware, WMS &amp; GA4, exposes exact
                payload mismatches, replays fixed events, and drafts vendor
                escalation tickets.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="hidden lg:inline-flex items-center rounded-md border border-slate-200 bg-white px-2 py-1 font-mono text-[11px] text-slate-600 tabular-nums">
              {trace.traceId}
            </span>
            <button
              type="button"
              onClick={() => setIsAboutOpen(true)}
              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition whitespace-nowrap"
            >
              <HelpCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline">About &amp; Guide</span>
            </button>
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

          {/* Unified KPI Bar with Exact Reconciled Math */}
          <KpiStrip
            checkoutCompletionPct={kpiMetrics.checkoutCompletionPct}
            wmsSyncSuccessPct={kpiMetrics.wmsSyncSuccessPct}
            ga4PurchaseMatchPct={kpiMetrics.ga4PurchaseMatchPct}
            revenueAtRiskInr={kpiMetrics.revenueAtRiskInr}
            resolvedCount={kpiMetrics.resolvedCount}
            totalIncidentScenarios={kpiMetrics.totalIncidentScenarios}
            onResetAll={handleResetAll}
          />

          {/* Compact 4-Scenario Segmented Row */}
          <ScenarioSwitcher
            scenarios={SCENARIOS}
            activeScenarioId={trace.scenarioId}
            resolvedScenarioIds={resolvedScenarioIds}
            isLoading={isRunningTrace}
            onSelectAndRun={(id) => executePipeline(id)}
          />

          {/* Compact 5-Stage Pipeline Trace + 1-Line Stage Detail Strip */}
          <PipelineTraceView
            trace={trace}
            selectedStageId={selectedStageId}
            isReplaying={isReplaying}
            onSelectStage={(stageId) => {
              setSelectedStageId(stageId);
            }}
            onQuickAutoFix={handleQuickAutoFix}
          />

          {/* 3-Tab Diagnostic Workspace */}
          <section
            aria-label="Diagnostic Workspace"
            className="w-full min-w-0 rounded-xl border border-slate-200 bg-white overflow-hidden"
          >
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
                    {tab.id === "payload" && mismatchCount > 0 && (
                      <span className="ml-0.5 rounded-full bg-rose-100 px-1.5 py-0 font-mono text-[10px] font-semibold text-rose-700 leading-4">
                        {mismatchCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div
              role="tabpanel"
              aria-labelledby="tab-payload"
              hidden={activeTab !== "payload"}
            >
              <div className="p-3 sm:p-4 min-w-0">
                <PayloadDiffTab
                  key={`${trace.traceId}-${selectedStage.id}`}
                  trace={trace}
                  stage={selectedStage}
                  isReplaying={isReplaying}
                  onReplayPayload={(stageId, customPayload) =>
                    executePipeline(trace.scenarioId, {
                      targetStageId: stageId,
                      customPayload,
                      isReplay: true,
                    })
                  }
                  onQuickAutoFix={handleQuickAutoFix}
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

        <footer className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 pt-1 pb-1 text-[11px] text-slate-400">
          <p className="min-w-0 truncate">
            OrderPulse · Synthetic demo orders · Real Next.js API routes &amp;
            HMAC-SHA256 verification
          </p>
          <p className="font-mono shrink-0">Built by Aryan Vani</p>
        </footer>
      </div>

      <AboutGuideModal
        open={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
      />
    </div>
  );
}
