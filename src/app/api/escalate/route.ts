import { NextRequest, NextResponse } from "next/server";
import {
  buildCurlCommand,
  buildDeterministicTicket,
  serializeTicketMarkdown,
} from "@/lib/escalation-engine";
import type { EscalationTicket, PipelineTrace } from "@/lib/types";

interface GeminiJsonDraft {
  assignTo?: string;
  ccTeams?: string[];
  title?: string;
  businessImpact?: string;
  rootCauseSummary?: string;
  stepsToReproduce?: string[];
  mitigationPlan?: string[];
  rollbackPlan?: string;
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json().catch(() => null)) as {
      trace?: PipelineTrace;
      baseUrl?: string;
    } | null;

    if (!body?.trace || !Array.isArray(body.trace.stages)) {
      return NextResponse.json(
        {
          error: "INVALID_TRACE",
          message: "Request body must include a valid { trace } object from /api/pipeline/run.",
        },
        { status: 400 }
      );
    }

    const { trace } = body;
    const origin =
      body.baseUrl ||
      request.headers.get("origin") ||
      `${request.nextUrl.protocol}//${request.nextUrl.host}`;

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      const ticket = buildDeterministicTicket(
        trace,
        origin,
        "GEMINI_API_KEY not configured — used deterministic escalation template."
      );
      return NextResponse.json(ticket, { status: 200 });
    }

    const failingStage = trace.stages.find((s) => s.status === "failed") ?? null;
    if (!failingStage) {
      const ticket = buildDeterministicTicket(
        trace,
        origin,
        "Trace is healthy (no failing stage to escalate)."
      );
      return NextResponse.json(ticket, { status: 200 });
    }

    const prompt = `You are a Staff Technical Product Manager at an Indian headless D2C apparel brand. Generate a crisp, evidence-backed Partner Escalation Ticket in STRICT JSON format (no markdown fences, no prose outside JSON).

Trace Summary:
- Scenario: ${trace.scenarioTitle} (${trace.scenarioId})
- Order ID: ${trace.orderId}
- Amount INR: ₹${trace.amountInr}
- Severity: ${trace.severity}
- Estimated Affected Orders: ${trace.estimatedAffectedOrders}
- Revenue at Risk INR: ₹${trace.revenueAtRiskInr}
- Failing Stage: ${failingStage.name} (${failingStage.httpStatus} ${failingStage.httpStatusText})
- Failing Owner: ${failingStage.owner}
- Error Code: ${failingStage.errorCode ?? "UNKNOWN"}
- Field Diffs: ${JSON.stringify(failingStage.diffs)}

Return ONLY valid JSON with these exact keys:
{
  "assignTo": "string",
  "ccTeams": ["string"],
  "title": "string",
  "businessImpact": "string (mention INR ₹ revenue at risk and affected orders)",
  "rootCauseSummary": "string (2-3 crisp sentences citing exact failing field)",
  "stepsToReproduce": ["string", "string", "string"],
  "mitigationPlan": ["string", "string", "string"],
  "rollbackPlan": "string"
}`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: "application/json",
          },
        }),
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!geminiRes.ok) {
      const ticket = buildDeterministicTicket(
        trace,
        origin,
        `Gemini API returned HTTP ${geminiRes.status} — fell back to deterministic generator.`
      );
      return NextResponse.json(ticket, { status: 200 });
    }

    const geminiJson = (await geminiRes.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = geminiJson.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      const ticket = buildDeterministicTicket(
        trace,
        origin,
        "Gemini returned empty content — fell back to deterministic generator."
      );
      return NextResponse.json(ticket, { status: 200 });
    }

    const parsed = JSON.parse(rawText) as GeminiJsonDraft;
    const fallback = buildDeterministicTicket(trace, origin);
    const curlCommand = buildCurlCommand(trace, origin);

    const mergedBase: Omit<EscalationTicket, "markdown"> = {
      ticketId: fallback.ticketId,
      generatedAt: new Date().toISOString(),
      generatorSource: "gemini-2.5-flash",
      assignTo: parsed.assignTo || fallback.assignTo,
      ccTeams:
        Array.isArray(parsed.ccTeams) && parsed.ccTeams.length > 0
          ? parsed.ccTeams
          : fallback.ccTeams,
      severity: trace.severity,
      title: parsed.title || fallback.title,
      businessImpact: parsed.businessImpact || fallback.businessImpact,
      rootCauseSummary: parsed.rootCauseSummary || fallback.rootCauseSummary,
      payloadEvidence: {
        stageName: failingStage.name,
        httpStatus: `${failingStage.httpStatus} ${failingStage.httpStatusText}`,
        endpoint: failingStage.endpoint,
        failingFields: failingStage.diffs,
      },
      stepsToReproduce:
        Array.isArray(parsed.stepsToReproduce) && parsed.stepsToReproduce.length > 0
          ? parsed.stepsToReproduce
          : fallback.stepsToReproduce,
      curlCommand,
      mitigationPlan:
        Array.isArray(parsed.mitigationPlan) && parsed.mitigationPlan.length > 0
          ? parsed.mitigationPlan
          : fallback.mitigationPlan,
      rollbackPlan: parsed.rollbackPlan || fallback.rollbackPlan,
    };

    return NextResponse.json(
      {
        ...mergedBase,
        markdown: serializeTicketMarkdown(mergedBase),
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error: "ESCALATION_ERROR",
        message: err instanceof Error ? err.message : "Failed to generate escalation ticket.",
      },
      { status: 500 }
    );
  }
}
