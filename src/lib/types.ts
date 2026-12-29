export type ScenarioId =
  | "wms-sku-mismatch"
  | "ga4-revenue-drop"
  | "stock-oversell-409"
  | "healthy-order";

export type StageId = "storefront" | "payment" | "middleware" | "wms" | "ga4";

export type StageStatus = "passed" | "warning" | "failed";

export type Severity = "P0 - Critical" | "P1 - High" | "P2 - Medium" | "None";

export type DiffPrimitive = string | number | boolean | null;

export interface FieldDiffRow {
  fieldPath: string;
  sent: DiffPrimitive;
  expected: DiffPrimitive;
  verdict: "match" | "mismatch";
  reason: string;
}

export interface PipelineStageResult {
  id: StageId;
  order: number;
  name: string;
  shortName: string;
  service: string;
  owner: string;
  endpoint: string;
  method: "POST";
  status: StageStatus;
  httpStatus: number;
  httpStatusText: string;
  pillLabel: string;
  latencyMs: number;
  stageExplanation: string;
  requestHeaders: Record<string, string>;
  requestBody: Record<string, unknown>;
  responseHeaders: Record<string, string>;
  responseBody: Record<string, unknown>;
  expectedSchema: Record<string, unknown>;
  diffs: FieldDiffRow[];
  suggestedFixPayload?: Record<string, unknown>;
  errorCode?: string;
}

export interface FunnelStep {
  step: "PDP View" | "Add to Cart" | "Begin Checkout" | "Purchase Tracked";
  eventName: string;
  sessions: number;
  conversionFromTopPct: number;
  conversionFromPrevPct: number;
  status: "healthy" | "leak" | "warn";
  note: string;
}

export interface AffectedOrderRow {
  orderId: string;
  sku: string;
  amountInr: number;
  payment: string;
  downstreamState: string;
  issue: string;
}

export interface SqlDiagnostics {
  title: string;
  countLabel: string;
  query: string;
  affectedOrders: AffectedOrderRow[];
}

export interface ScenarioDefinition {
  id: ScenarioId;
  title: string;
  pillCode: string;
  pillName: string;
  badgeLabel: string;
  severity: Severity;
  failingOwner: string | null;
  primaryEditStageId: StageId;
  orderId: string;
  amountInr: number;
  affectedLabel: string;
  revenueAtRiskInr: number;
  plainEnglishSummary: string;
  defaultPayloads: Record<StageId, Record<string, unknown>>;
  expectedSchemas: Record<StageId, Record<string, unknown>>;
  suggestedFixes: Partial<Record<StageId, Record<string, unknown>>>;
  funnelHealthy: FunnelStep[];
  funnelIncident: FunnelStep[];
  sqlDiagnostics: SqlDiagnostics;
}

export interface ReplayExecutionLog {
  executedAt: string;
  httpStatus: string;
  idempotencyKey: string;
  latencyMs: number;
  endpoint: string;
  summary: string;
}

export interface PipelineTrace {
  traceId: string;
  scenarioId: ScenarioId;
  scenarioTitle: string;
  executedAt: string;
  orderId: string;
  amountInr: number;
  affectedLabel: string;
  overallStatus: "healthy" | "failed";
  totalLatencyMs: number;
  failingStageId: StageId | null;
  primaryEditStageId: StageId;
  failingStageName: string | null;
  failingOwner: string | null;
  severity: Severity;
  revenueAtRiskInr: number;
  plainEnglishSummary: string;
  wasCustomReplay: boolean;
  replayLog?: ReplayExecutionLog;
  stages: PipelineStageResult[];
  tableDiffs: FieldDiffRow[];
  funnel: FunnelStep[];
  sqlDiagnostics: SqlDiagnostics;
  headline: string;
}

export interface EscalationTicket {
  ticketId: string;
  generatedAt: string;
  generatorSource: string;
  fallbackReason?: string;
  title: string;
  severity: Severity;
  owningPartner: string;
  ccTeams: string[];
  rootCause: string;
  businessImpact: string;
  actionItems: string[];
  acceptanceCriteria: string[];
  attachedEvidence: {
    orderId: string;
    sqlCount: string;
    stageName: string;
    httpStatus: string;
    endpoint: string;
    failingDiffs: FieldDiffRow[];
  };
  curlCommand: string;
  markdown: string;
}

export interface PipelineRunRequest {
  scenarioId: ScenarioId;
  targetStageId?: StageId;
  customPayload?: Record<string, unknown>;
}
