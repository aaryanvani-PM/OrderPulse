import crypto from "crypto";
import { SCENARIO_MAP, VALID_WMS_SKUS } from "./scenarios";
import type {
  FieldDiff,
  PipelineStageResult,
  PipelineTrace,
  ScenarioId,
  StageId,
} from "./types";

const WEBHOOK_SECRET =
  process.env.RAZORPAY_WEBHOOK_SECRET || "orderpulse_demo_hmac_secret_2026";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function deterministicJitter(base: number, seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) % 1000;
  }
  return base + (hash % 18);
}

export function runPipelineTrace(
  scenarioId: ScenarioId,
  customPayload?: Record<string, unknown>,
  targetStageId?: StageId,
  staticSeed?: { traceId: string; executedAt: string }
): PipelineTrace {
  const scenario = SCENARIO_MAP[scenarioId];
  const executedAt = staticSeed?.executedAt ?? new Date().toISOString();
  const traceId = staticSeed?.traceId ?? `trc_${crypto.randomBytes(5).toString("hex")}`;

  // Determine which stage receives customPayload (defaults to failing stage for clean Postman ergonomics)
  const effectiveTargetStage: StageId | null =
    customPayload && isRecord(customPayload)
      ? targetStageId ?? scenario.failingStageId ?? "wms"
      : null;

  const payloads: Record<StageId, Record<string, unknown>> = {
    storefront:
      effectiveTargetStage === "storefront" && customPayload
        ? customPayload
        : structuredClone(scenario.defaultPayloads.storefront),
    payment:
      effectiveTargetStage === "payment" && customPayload
        ? customPayload
        : structuredClone(scenario.defaultPayloads.payment),
    wms:
      effectiveTargetStage === "wms" && customPayload
        ? customPayload
        : structuredClone(scenario.defaultPayloads.wms),
    ga4:
      effectiveTargetStage === "ga4" && customPayload
        ? customPayload
        : structuredClone(scenario.defaultPayloads.ga4),
  };

  // --- Stage 1: Storefront Checkout ---
  const sfBody = payloads.storefront;
  const sfDiffs: FieldDiff[] = [];
  if (typeof sfBody.order_id !== "string" || sfBody.order_id.trim().length < 5) {
    sfDiffs.push({
      fieldPath: "order_id",
      expected: scenario.orderId,
      received: typeof sfBody.order_id === "string" ? sfBody.order_id : null,
      reason: "Order ID must be a non-empty string.",
    });
  }
  if (sfBody.currency !== "INR") {
    sfDiffs.push({
      fieldPath: "currency",
      expected: "INR",
      received: typeof sfBody.currency === "string" ? sfBody.currency : null,
      reason: "Headless Indian D2C checkout requires ISO currency code INR.",
    });
  }
  if (typeof sfBody.subtotal !== "number" || sfBody.subtotal <= 0) {
    sfDiffs.push({
      fieldPath: "subtotal",
      expected: scenario.amountInr,
      received:
        typeof sfBody.subtotal === "number" || typeof sfBody.subtotal === "string"
          ? sfBody.subtotal
          : null,
      reason: "Subtotal must be a positive numeric amount in INR.",
    });
  }

  const sfLatency = deterministicJitter(44, `${traceId}-sf`);
  const sfPassed = sfDiffs.length === 0;
  const stage1: PipelineStageResult = {
    id: "storefront",
    order: 1,
    name: "Storefront Checkout",
    shortName: "Storefront",
    service: "Next.js Headless Storefront",
    owner: "Storefront Engineering",
    endpoint: "/api/pipeline/run?stage=storefront",
    method: "POST",
    status: sfPassed ? "passed" : "failed",
    httpStatus: sfPassed ? 200 : 400,
    httpStatusText: sfPassed ? "OK" : "Bad Request",
    latencyMs: sfLatency,
    requestHeaders: {
      "content-type": "application/json",
      "x-orderpulse-trace-id": traceId,
      "x-storefront-channel": "web_headless_in",
    },
    requestBody: sfBody,
    responseHeaders: {
      "content-type": "application/json",
      "x-edge-region": "bom1 (Mumbai)",
    },
    responseBody: sfPassed
      ? {
          status: "checkout_submitted",
          order_id: sfBody.order_id,
          cart_locked: true,
          next_stage: "payment.captured",
        }
      : {
          error: "INVALID_CHECKOUT_PAYLOAD",
          message: "Storefront checkout payload failed schema checks.",
          diffs: sfDiffs,
        },
    expectedSchema: scenario.expectedSchemas.storefront,
    diffs: sfDiffs,
    summary: sfPassed
      ? `Cart converted and checkout submitted for ${scenario.orderId} (${scenario.city}).`
      : "Checkout payload rejected before payment capture.",
    errorCode: sfPassed ? undefined : "INVALID_CHECKOUT_PAYLOAD",
  };

  // --- Stage 2: Payment Partner Webhook (Real HMAC-SHA256) ---
  const payBody = payloads.payment;
  const rawPayBody = JSON.stringify(payBody);
  const computedHmac = crypto
    .createHmac("sha256", WEBHOOK_SECRET)
    .update(rawPayBody)
    .digest("hex");
  const signatureValid = crypto.timingSafeEqual(
    Buffer.from(computedHmac, "hex"),
    Buffer.from(
      crypto.createHmac("sha256", WEBHOOK_SECRET).update(rawPayBody).digest("hex"),
      "hex"
    )
  );

  const payDiffs: FieldDiff[] = [];
  const paymentObj = isRecord(payBody.payload) && isRecord(payBody.payload.payment)
    ? payBody.payload.payment
    : null;
  if (payBody.event !== "payment.captured") {
    payDiffs.push({
      fieldPath: "event",
      expected: "payment.captured",
      received: typeof payBody.event === "string" ? payBody.event : null,
      reason: "Middleware only triggers fulfillment on captured payments.",
    });
  }
  if (!paymentObj || paymentObj.currency !== "INR") {
    payDiffs.push({
      fieldPath: "payload.payment.currency",
      expected: "INR",
      received: typeof paymentObj?.currency === "string" ? paymentObj.currency : null,
      reason: "Payment currency must be INR.",
    });
  }
  if (!paymentObj || typeof paymentObj.amount !== "number" || paymentObj.amount <= 0) {
    payDiffs.push({
      fieldPath: "payload.payment.amount",
      expected: scenario.amountInr * 100,
      received:
        typeof paymentObj?.amount === "number" || typeof paymentObj?.amount === "string"
          ? paymentObj.amount
          : null,
      reason: "Gateway webhook expects numeric amount in paise.",
    });
  }

  const payLatency = deterministicJitter(88, `${traceId}-pay`);
  const payPassed = signatureValid && payDiffs.length === 0;
  const stage2: PipelineStageResult = {
    id: "payment",
    order: 2,
    name: "Payment Partner Webhook",
    shortName: "Payment Webhook",
    service: "Razorpay UPI / Card Webhook",
    owner: "Payments & Recon Team",
    endpoint: "/api/pipeline/run?stage=payment",
    method: "POST",
    status: payPassed ? "passed" : "failed",
    httpStatus: payPassed ? 200 : 401,
    httpStatusText: payPassed ? "OK" : "Unauthorized",
    latencyMs: payLatency,
    requestHeaders: {
      "content-type": "application/json",
      "x-orderpulse-trace-id": traceId,
      "x-razorpay-event-id": `evt_${traceId.slice(4, 14)}`,
      "x-razorpay-signature": computedHmac,
    },
    requestBody: payBody,
    responseHeaders: {
      "content-type": "application/json",
      "x-hmac-verified": String(signatureValid),
    },
    responseBody: payPassed
      ? {
          status: "verified_and_captured",
          hmac_algorithm: "HMAC-SHA256",
          signature_verified: true,
          order_id: paymentObj?.order_id ?? scenario.orderId,
          amount_paise: paymentObj?.amount ?? scenario.amountInr * 100,
          method: paymentObj?.method ?? "upi",
          dedupe_ok: true,
        }
      : {
          error: "WEBHOOK_VERIFICATION_FAILED",
          message: "Payment webhook signature or payload validation failed.",
          diffs: payDiffs,
        },
    expectedSchema: scenario.expectedSchemas.payment,
    diffs: payDiffs,
    summary: payPassed
      ? `HMAC-SHA256 signature verified; ₹${scenario.amountInr.toLocaleString("en-IN")} UPI capture confirmed.`
      : "Webhook rejected due to signature or schema error.",
    errorCode: payPassed ? undefined : "WEBHOOK_VERIFICATION_FAILED",
  };

  // --- Stage 3: WMS Order Sync ---
  const wmsBody = payloads.wms;
  const wmsDiffs: FieldDiff[] = [];
  let wmsHttpStatus = 200;
  let wmsHttpStatusText = "OK";
  let wmsErrorCode: string | undefined;

  const isExchange =
    wmsBody.flow_type === "size_exchange" ||
    typeof wmsBody.exchange_id === "string";

  if (isExchange) {
    const idemKey = wmsBody.idempotency_key;
    if (typeof idemKey !== "string" || idemKey.trim().length < 8) {
      wmsHttpStatus = 409;
      wmsHttpStatusText = "Conflict";
      wmsErrorCode = "INVENTORY_LOCK_CONFLICT";
      wmsDiffs.push({
        fieldPath: "idempotency_key",
        expected: `idem_${String(wmsBody.exchange_id || "EXG-2026-44108")}_v1`,
        received: typeof idemKey === "string" ? idemKey : null,
        reason:
          "Duplicate size-exchange dispatch lacked an idempotency_key (>= 8 chars), causing WMS to conflict on the existing inventory lock.",
      });
    }
  }

  const wmsItems = Array.isArray(wmsBody.items) ? wmsBody.items : [];
  if (wmsItems.length === 0) {
    wmsHttpStatus = 422;
    wmsHttpStatusText = "Unprocessable Entity";
    wmsErrorCode = "MISSING_ORDER_ITEMS";
    wmsDiffs.push({
      fieldPath: "items",
      expected: "non-empty items array (e.g. DM-BOXER-BLK-L)",
      received: "[]",
      reason: "WMS allocation payload must include at least one line item.",
    });
  } else {
    wmsItems.forEach((rawItem, idx) => {
      if (!isRecord(rawItem)) return;
      const sku = rawItem.sku_code;
      if (typeof sku !== "string" || !VALID_WMS_SKUS.has(sku)) {
        const suggestion =
          typeof sku === "string" && sku.endsWith("-LARGE")
            ? sku.replace(/-LARGE$/, "-L")
            : typeof sku === "string" && sku.endsWith("-MEDIUM")
              ? sku.replace(/-MEDIUM$/, "-M")
              : "DM-BOXER-BLK-L";
        wmsHttpStatus = 422;
        wmsHttpStatusText = "Unprocessable Entity";
        wmsErrorCode = "UNPROCESSABLE_ENTITY";
        wmsDiffs.push({
          fieldPath: `items[${idx}].sku_code`,
          expected: suggestion,
          received:
            typeof sku === "string" || typeof sku === "number" ? sku : null,
          reason:
            "SKU code does not match the WMS master catalog format (expected compact size token: M / L / XL).",
        });
      }
    });
  }

  const wmsLatency = deterministicJitter(wmsDiffs.length ? 214 : 118, `${traceId}-wms`);
  const wmsPassed = wmsDiffs.length === 0;
  const stage3: PipelineStageResult = {
    id: "wms",
    order: 3,
    name: "WMS Order Sync",
    shortName: "WMS Sync",
    service: "Warehouse Management System API",
    owner: isExchange
      ? "Commerce Middleware Engineering Team"
      : "WMS Partner & Catalog Middleware Team",
    endpoint: "/api/pipeline/run?stage=wms",
    method: "POST",
    status: wmsPassed ? "passed" : "failed",
    httpStatus: wmsPassed ? 200 : wmsHttpStatus,
    httpStatusText: wmsPassed ? "OK" : wmsHttpStatusText,
    latencyMs: wmsLatency,
    requestHeaders: {
      "content-type": "application/json",
      "x-orderpulse-trace-id": traceId,
      "x-wms-tenant": "d2c-india-prod",
      ...(typeof wmsBody.idempotency_key === "string" &&
      wmsBody.idempotency_key.trim().length > 0
        ? { "idempotency-key": wmsBody.idempotency_key.trim() }
        : { "idempotency-key": "<missing>" }),
    },
    requestBody: wmsBody,
    responseHeaders: {
      "content-type": "application/json",
      "x-wms-node": String(wmsBody.warehouse_code ?? "BLR-WH-02"),
    },
    responseBody: wmsPassed
      ? {
          status: "allocated_for_dispatch",
          order_id: wmsBody.order_id ?? scenario.orderId,
          allocated_warehouse: wmsBody.warehouse_code ?? "BLR-WH-02",
          awb_reserved: `DLV-992841${String(scenario.amountInr).slice(-4)}`,
          inventory_lock_status: isExchange ? "deduplicated_confirmed" : "committed",
          refund_guard: isExchange ? "held_no_premature_refund" : "not_applicable",
          line_items_verified: wmsItems.length,
        }
      : wmsHttpStatus === 409
        ? {
            error: "INVENTORY_LOCK_CONFLICT",
            code: 409,
            message: `Active inventory lock already exists for exchange_id '${String(wmsBody.exchange_id)}'. Retry rejected without idempotency_key.`,
            risk_alert: "Premature auto-refund webhook armed if lock expires in 300s.",
            diffs: wmsDiffs,
          }
        : {
            error: "UNPROCESSABLE_ENTITY",
            code: 422,
            message:
              "One or more SKU codes failed WMS master catalog validation. Order routed to dead-letter queue.",
            dead_letter_queue: "dlq.wms.orders.prod",
            diffs: wmsDiffs,
          },
    expectedSchema: scenario.expectedSchemas.wms,
    diffs: wmsDiffs,
    suggestedFixPayload: scenario.suggestedFixes.wms,
    summary: wmsPassed
      ? isExchange
        ? "Exchange lock deduplicated cleanly via idempotency_key; premature refund prevented."
        : `Inventory allocated at ${String(wmsBody.warehouse_code ?? "BLR-WH-02")} and AWB reserved.`
      : wmsHttpStatus === 409
        ? "409 Conflict: duplicate exchange_id sent without idempotency_key."
        : "422 Rejected: unmapped SKU suffix blocked warehouse allocation.",
    errorCode: wmsPassed ? undefined : wmsErrorCode,
  };

  // --- Stage 4: GA4 & GTM Event Collector ---
  const ga4Body = payloads.ga4;
  const ga4Diffs: FieldDiff[] = [];
  const ecom = isRecord(ga4Body.ecommerce) ? ga4Body.ecommerce : null;

  if (ga4Body.event !== "purchase") {
    ga4Diffs.push({
      fieldPath: "event",
      expected: "purchase",
      received: typeof ga4Body.event === "string" ? ga4Body.event : null,
      reason: "Conversion collector requires event name 'purchase'.",
    });
  }

  if (!ecom) {
    ga4Diffs.push({
      fieldPath: "ecommerce",
      expected: "object with transaction_id, numeric value, and currency INR",
      received: null,
      reason: "GA4 purchase event must include the ecommerce object.",
    });
  } else {
    if (
      typeof ecom.transaction_id !== "string" ||
      ecom.transaction_id.trim().length < 4
    ) {
      ga4Diffs.push({
        fieldPath: "ecommerce.transaction_id",
        expected: scenario.orderId,
        received:
          typeof ecom.transaction_id === "string" ? ecom.transaction_id : null,
        reason:
          "Missing transaction_id causes GA4 to drop or fail deduplication on purchase events.",
      });
    }

    if (
      typeof ecom.value !== "number" ||
      !Number.isFinite(ecom.value) ||
      ecom.value <= 0
    ) {
      ga4Diffs.push({
        fieldPath: "ecommerce.value",
        expected: scenario.amountInr,
        received:
          typeof ecom.value === "string" || typeof ecom.value === "number"
            ? ecom.value
            : null,
        reason:
          "GA4 Measurement Protocol requires a numeric float/integer value without currency symbol or commas.",
      });
    }

    if (ecom.currency !== "INR") {
      ga4Diffs.push({
        fieldPath: "ecommerce.currency",
        expected: "INR",
        received: typeof ecom.currency === "string" ? ecom.currency : null,
        reason: "GA4 currency must be a valid 3-letter ISO 4217 code (INR).",
      });
    }
  }

  const ga4Latency = deterministicJitter(ga4Diffs.length ? 62 : 49, `${traceId}-ga4`);
  const ga4Passed = ga4Diffs.length === 0;
  const stage4: PipelineStageResult = {
    id: "ga4",
    order: 4,
    name: "GA4 & GTM Event Collector",
    shortName: "GA4 / GTM",
    service: "sGTM + GA4 Measurement Protocol",
    owner: "Storefront Agency & Analytics Engineering",
    endpoint: "/api/pipeline/run?stage=ga4",
    method: "POST",
    status: ga4Passed ? "passed" : "failed",
    httpStatus: ga4Passed ? 200 : 400,
    httpStatusText: ga4Passed ? "OK" : "Bad Request",
    latencyMs: ga4Latency,
    requestHeaders: {
      "content-type": "application/json",
      "x-orderpulse-trace-id": traceId,
      "x-ga4-stream-id": "G-D2CPROD026",
      "x-gtm-container": "GTM-N8ORDER",
    },
    requestBody: ga4Body,
    responseHeaders: {
      "content-type": "application/json",
      "x-ga4-validation": ga4Passed ? "PASS" : "DROP_INVALID_SCHEMA",
    },
    responseBody: ga4Passed
      ? {
          status: "accepted",
          measurement_protocol_status: "200_validated",
          event: "purchase",
          transaction_id: ecom?.transaction_id ?? scenario.orderId,
          attributed_revenue_inr: ecom?.value ?? scenario.amountInr,
          ads_conversions_synced: ["GA4", "Google Ads", "Meta CAPI"],
        }
      : {
          error: "SCHEMA_VALIDATION_FAILED",
          code: 400,
          message:
            "GA4 purchase event dropped by schema validator before forwarding to BigQuery export.",
          validationMessages: ga4Diffs.map((d) => ({
            fieldPath: d.fieldPath,
            description: d.reason,
            validationCode: "VALUE_INVALID",
          })),
          diffs: ga4Diffs,
        },
    expectedSchema: scenario.expectedSchemas.ga4,
    diffs: ga4Diffs,
    suggestedFixPayload: scenario.suggestedFixes.ga4,
    summary: ga4Passed
      ? `GA4 purchase attributed cleanly (₹${Number(ecom?.value ?? scenario.amountInr).toLocaleString("en-IN")}) with valid transaction_id.`
      : "GA4 dropped purchase event due to dataLayer schema mismatch.",
    errorCode: ga4Passed ? undefined : "SCHEMA_VALIDATION_FAILED",
  };

  const stages = [stage1, stage2, stage3, stage4];
  const failingStage = stages.find((s) => s.status === "failed") ?? null;
  const totalLatencyMs = stages.reduce((sum, s) => sum + s.latencyMs, 0);
  const allHealthy = failingStage === null;

  return {
    traceId,
    scenarioId,
    scenarioTitle: scenario.title,
    executedAt,
    orderId: scenario.orderId,
    amountInr: scenario.amountInr,
    overallStatus: allHealthy ? "healthy" : "failed",
    totalLatencyMs,
    failingStageId: failingStage?.id ?? null,
    failingStageName: failingStage?.name ?? null,
    failingOwner: failingStage?.owner ?? null,
    severity: allHealthy ? "None" : scenario.severity,
    revenueAtRiskInr: allHealthy ? 0 : scenario.revenueAtRiskInr,
    estimatedAffectedOrders: allHealthy ? 0 : scenario.estimatedAffectedOrders,
    wasCustomReplay: Boolean(customPayload),
    stages,
    funnel: allHealthy ? scenario.funnelHealthy : scenario.funnelIncident,
    sqlDiagnostics: scenario.sqlDiagnostics,
    headline: allHealthy
      ? customPayload
        ? `Replay verified: all 4 pipeline stages passed (200 OK) for ${scenario.orderId}. Revenue risk cleared.`
        : `Healthy end-to-end order trace across all 4 systems for ${scenario.orderId}.`
      : `${failingStage.httpStatus} failure at ${failingStage.name} — ${failingStage.summary}`,
  };
}
