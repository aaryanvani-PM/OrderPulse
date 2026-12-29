export type ScenarioId =
  | "wms-sku-mismatch"
  | "ga4-schema-drop"
  | "exchange-race-409"
  | "healthy-order";

export type StageId = "storefront" | "payment" | "wms" | "ga4";

export type StageStatus = "passed" | "failed" | "warning" | "skipped";

export type Severity = "P0 - Critical" | "P1 - High" | "P2 - Medium" | "None";

export interface FieldDiff {
  fieldPath: string;
  expected: string | number | boolean | null;
  received: string | number | boolean | null;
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
  latencyMs: number;
  requestHeaders: Record<string, string>;
  requestBody: Record<string, unknown>;
  responseHeaders: Record<string, string>;
  responseBody: Record<string, unknown>;
  expectedSchema: Record<string, unknown>;
  diffs: FieldDiff[];
  suggestedFixPayload?: Record<string, unknown>;
  summary: string;
  errorCode?: string;
}

export interface FunnelStep {
  step: "PDP View" | "Add to Cart" | "Begin Checkout" | "Purchase Tracked";
  eventName: string;
  sessions: number;
  conversionFromPrevPct: number;
  conversionFromTopPct: number;
  status: "healthy" | "drop-off" | "impacted";
  note: string;
}

export interface AffectedOrderRow {
  orderId: string;
  timestampIst: string;
  skuCode: string;
  paymentStatus: "CAPTURED" | "AUTHORIZED";
  paymentMethod: string;
  amountInr: number;
  wmsStatus: "SYNCED" | "REJECTED_422" | "LOCK_CONFLICT_409";
  ga4Status: "MATCHED" | "DROPPED_SCHEMA";
  rootCauseTag: string;
}

export interface SqlDiagnostics {
  title: string;
  postgresQuery: string;
  bigqueryQuery: string;
  affectedOrders: AffectedOrderRow[];
  summaryNote: string;
}

export interface ScenarioDefinition {
  id: ScenarioId;
  title: string;
  shortTitle: string;
  subtitle: string;
  badgeLabel: string;
  expectedHttpCode: number;
  severity: Severity;
  failingStageId: StageId | null;
  failingOwner: string | null;
  orderId: string;
  customerName: string;
  city: string;
  amountInr: number;
  estimatedAffectedOrders: number;
  revenueAtRiskInr: number;
  baselineKpiImpact: {
    checkoutDropPct: number;
    wmsDropPct: number;
    ga4DropPct: number;
  };
  defaultPayloads: Record<StageId, Record<string, unknown>>;
  expectedSchemas: Record<StageId, Record<string, unknown>>;
  suggestedFixes: Partial<Record<StageId, Record<string, unknown>>>;
  funnelHealthy: FunnelStep[];
  funnelIncident: FunnelStep[];
  sqlDiagnostics: SqlDiagnostics;
}

export interface PipelineTrace {
  traceId: string;
  scenarioId: ScenarioId;
  scenarioTitle: string;
  executedAt: string;
  orderId: string;
  amountInr: number;
  overallStatus: "healthy" | "degraded" | "failed";
  totalLatencyMs: number;
  failingStageId: StageId | null;
  failingStageName: string | null;
  failingOwner: string | null;
  severity: Severity;
  revenueAtRiskInr: number;
  estimatedAffectedOrders: number;
  wasCustomReplay: boolean;
  stages: PipelineStageResult[];
  funnel: FunnelStep[];
  sqlDiagnostics: SqlDiagnostics;
  headline: string;
}

export interface EscalationTicket {
  ticketId: string;
  generatedAt: string;
  generatorSource: "gemini-2.5-flash" | "deterministic-fallback";
  fallbackReason?: string;
  assignTo: string;
  ccTeams: string[];
  severity: Severity;
  title: string;
  businessImpact: string;
  rootCauseSummary: string;
  payloadEvidence: {
    stageName: string;
    httpStatus: string;
    endpoint: string;
    failingFields: FieldDiff[];
  };
  stepsToReproduce: string[];
  curlCommand: string;
  mitigationPlan: string[];
  rollbackPlan: string;
  markdown: string;
}

export interface PipelineRunRequest {
  scenarioId: ScenarioId;
  targetStageId?: StageId;
  customPayload?: Record<string, unknown>;
}
