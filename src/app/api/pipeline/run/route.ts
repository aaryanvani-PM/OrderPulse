import { NextRequest, NextResponse } from "next/server";
import { runPipelineTrace } from "@/lib/pipeline-engine";
import { isValidScenarioId } from "@/lib/scenarios";
import type { StageId } from "@/lib/types";

const VALID_STAGE_IDS = new Set<StageId>([
  "storefront",
  "payment",
  "middleware",
  "wms",
  "ga4",
]);

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as {
      scenarioId?: string;
      targetStageId?: string;
      customPayload?: unknown;
    } | null;

    if (
      !body ||
      typeof body.scenarioId !== "string" ||
      !isValidScenarioId(body.scenarioId)
    ) {
      return NextResponse.json(
        {
          error: "INVALID_SCENARIO_ID",
          message:
            "Expected scenarioId to be one of: wms-sku-mismatch, ga4-revenue-drop, stock-oversell-409, healthy-order.",
        },
        { status: 400 }
      );
    }

    let customPayload: Record<string, unknown> | undefined;
    if (body.customPayload !== undefined) {
      if (
        typeof body.customPayload !== "object" ||
        body.customPayload === null ||
        Array.isArray(body.customPayload)
      ) {
        return NextResponse.json(
          {
            error: "INVALID_CUSTOM_PAYLOAD",
            message: "customPayload must be a valid JSON object.",
          },
          { status: 400 }
        );
      }
      customPayload = body.customPayload as Record<string, unknown>;
    }

    const targetStageId =
      typeof body.targetStageId === "string" &&
      VALID_STAGE_IDS.has(body.targetStageId as StageId)
        ? (body.targetStageId as StageId)
        : undefined;

    const trace = runPipelineTrace(body.scenarioId, customPayload, targetStageId);

    return NextResponse.json(trace, {
      status: 200,
      headers: {
        "x-orderpulse-trace-id": trace.traceId,
        "x-orderpulse-status": trace.overallStatus,
        "cache-control": "no-store",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error: "PIPELINE_EXECUTION_ERROR",
        message:
          err instanceof Error
            ? err.message
            : "Unexpected error executing pipeline.",
      },
      { status: 500 }
    );
  }
}
