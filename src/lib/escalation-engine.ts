import { formatInr } from "./format";
import type { EscalationTicket, PipelineTrace } from "./types";

export function buildCurlCommand(trace: PipelineTrace, baseUrl: string): string {
  const cleanBase = baseUrl.replace(/\/$/, "");
  const targetStage =
    trace.stages.find((s) => s.id === trace.primaryEditStageId) ??
    trace.stages.find((s) => s.status === "failed") ??
    trace.stages[2];

  const payload = JSON.stringify(
    {
      scenarioId: trace.scenarioId,
      targetStageId: targetStage.id,
      customPayload: targetStage.requestBody,
    },
    null,
    2
  );

  return `curl -X POST "${cleanBase}/api/pipeline/run" \\
  -H "Content-Type: application/json" \\
  -d '${payload.replace(/'/g, "'\\''")}'`;
}

export function serializeTicketMarkdown(
  ticket: Omit<EscalationTicket, "markdown">
): string {
  const evidenceLines = ticket.attachedEvidence.failingDiffs.length
    ? ticket.attachedEvidence.failingDiffs
        .map(
          (f) =>
            `- \`${f.fieldPath}\`: sent \`${f.sent === null ? "null" : String(f.sent)}\` → expected \`${String(f.expected)}\` (${f.reason})`
        )
        .join("\n")
    : "- All checked fields matched (healthy baseline trace).";

  return `# [${ticket.severity}] ${ticket.title}

- **Ticket ID:** \`${ticket.ticketId}\`
- **Owning Partner:** ${ticket.owningPartner}
- **CC:** ${ticket.ccTeams.join(", ")}
- **Generator:** ${ticket.generatorSource}
- **Order ID:** \`${ticket.attachedEvidence.orderId}\`
- **SQL Impact Count:** ${ticket.attachedEvidence.sqlCount}

## Root Cause
${ticket.rootCause}

## Business Impact
${ticket.businessImpact}

## Action Items
${ticket.actionItems.map((item) => `- [ ] ${item}`).join("\n")}

## Acceptance Criteria
${ticket.acceptanceCriteria.map((c) => `- [ ] ${c}`).join("\n")}

## Attached Evidence
- **Stage:** ${ticket.attachedEvidence.stageName} (\`${ticket.attachedEvidence.httpStatus}\`)
- **Endpoint:** \`${ticket.attachedEvidence.endpoint}\`

${evidenceLines}

## Reproducible cURL (Live Endpoint)
\`\`\`bash
${ticket.curlCommand}
\`\`\`
`;
}

export function buildDeterministicTicket(
  trace: PipelineTrace,
  baseUrl: string,
  fallbackReason?: string
): EscalationTicket {
  const failingStage =
    trace.stages.find((s) => s.id === trace.failingStageId) ??
    trace.stages.find((s) => s.status === "failed") ??
    null;
  const curlCommand = buildCurlCommand(trace, baseUrl);
  const ticketId = `INC-${new Date().getFullYear()}-${String(
    (Math.abs(hashCode(trace.traceId)) % 9000) + 1000
  )}`;

  const failingDiffs = trace.tableDiffs.filter((d) => d.verdict === "mismatch");

  if (!failingStage) {
    const base: Omit<EscalationTicket, "markdown"> = {
      ticketId,
      generatedAt: new Date().toISOString(),
      generatorSource: "deterministic-fallback",
      fallbackReason,
      title: `Healthy Parity Verified — ${trace.orderId}`,
      severity: "None",
      owningPartner: "No Escalation Required",
      ccTeams: ["Product Management", "On-Call SRE"],
      rootCause:
        "All 5 stages (Storefront, Payment, Middleware, WMS, GA4) passed cleanly with zero contract drift.",
      businessImpact: "₹0 revenue at risk. Order verified end-to-end.",
      actionItems: [
        "No incident mitigation required.",
        "Archive this payload as a contract regression test.",
      ],
      acceptanceCriteria: [
        "POST /api/pipeline/run continues returning 200 OK across all 5 hops.",
      ],
      attachedEvidence: {
        orderId: trace.orderId,
        sqlCount: trace.sqlDiagnostics.countLabel,
        stageName: "All 5 Stages Passed",
        httpStatus: "200 OK",
        endpoint: "/api/pipeline/run",
        failingDiffs: [],
      },
      curlCommand,
    };
    return { ...base, markdown: serializeTicketMarkdown(base) };
  }

  let owningPartner = trace.failingOwner ?? failingStage.owner;
  let ccTeams = ["Product Management", "D2C Engineering Lead", "Customer Ops"];
  let actionItems: string[] = [];
  let acceptanceCriteria: string[] = [];

  if (trace.scenarioId === "wms-sku-mismatch") {
    owningPartner = "Catalog Middleware & WMS Partner";
    ccTeams = ["Product Management", "Supply Chain Ops", "Finance Recon"];
    actionItems = [
      "Update middleware SKU alias table to map TEE-SUP-M directly instead of retired TEE-SUP-M-OLD.",
      "Set retry_on_422: true with exponential backoff + Slack DLQ alert for any future 422 WMS rejection.",
      "Replay the 38 stuck paid orders from the last 24h SQL cohort and confirm AWB generation.",
    ];
    acceptanceCriteria = [
      "Replaying OP-7841 returns HTTP 200 OK at both Middleware and WMS stages.",
      "SQL query for captured orders missing/rejected in WMS returns 0 rows.",
      "WMS Sync Success KPI recovers from 96.8% to 99.4%.",
    ];
  } else if (trace.scenarioId === "ga4-revenue-drop") {
    owningPartner = "Middleware & Analytics Engineering";
    ccTeams = ["Product Management", "Performance Marketing", "BI Team"];
    actionItems = [
      "Remove double ÷100 unit conversion on app rupee values so GA4 receives 549.00 instead of 5.49.",
      "Enforce non-null currency: 'INR' before forwarding purchase events to sGTM / Measurement Protocol.",
      "Backfill impacted orders over the 7-day window via GA4 Measurement Protocol using transaction_id dedupe.",
    ];
    acceptanceCriteria = [
      "OP-7836 passes GA4 schema validation with value: 549 and currency: 'INR'.",
      "7-day reconciliation query returns 0 rows with ABS(g.value - o.amount) > 1 or NULL currency.",
      "GA4 Purchase Match KPI recovers from 91.4% to 99.1%.",
    ];
  } else {
    owningPartner = "Inventory Middleware & WMS Team";
    ccTeams = ["Product Management", "Marketplace Ops", "Customer Support"];
    actionItems = [
      "Acquire a short-TTL checkout reservation_id (e.g., RSV-9917) prior to payment capture on low-stock SKUs.",
      "Migrate stock sync from 15-minute polling (poll_15m) to real-time event_webhook pushes.",
      "Emit GA4 refund events automatically whenever an oversold order moves to unfulfillable/cancelled.",
    ];
    acceptanceCriteria = [
      "Replaying OP-7829 with reservation_id + event_webhook + refund_event_sent: true clears the 409 conflict.",
      "Unfulfillable captured orders query drops to 0 for new checkout traffic.",
      "All 12 oversold orders receive timely customer refunds and GA4 refund attribution.",
    ];
  }

  const base: Omit<EscalationTicket, "markdown"> = {
    ticketId,
    generatedAt: new Date().toISOString(),
    generatorSource: "deterministic-fallback",
    fallbackReason,
    title: `${trace.scenarioTitle} (${failingStage.pillLabel}) — ${trace.orderId}`,
    severity: trace.severity,
    owningPartner,
    ccTeams,
    rootCause: trace.plainEnglishSummary,
    businessImpact: `${trace.affectedLabel}. Total exposure: ${formatInr(trace.revenueAtRiskInr)} (sample order ${trace.orderId}, ${formatInr(trace.amountInr)}).`,
    actionItems,
    acceptanceCriteria,
    attachedEvidence: {
      orderId: trace.orderId,
      sqlCount: trace.sqlDiagnostics.countLabel,
      stageName: failingStage.name,
      httpStatus: `${failingStage.httpStatus} ${failingStage.httpStatusText}`,
      endpoint: failingStage.endpoint,
      failingDiffs,
    },
    curlCommand,
  };

  return { ...base, markdown: serializeTicketMarkdown(base) };
}

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}
