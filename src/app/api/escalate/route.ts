import { NextRequest, NextResponse } from "next/server";
import {
  buildCurlCommand,
  buildDeterministicTicket,
  serializeTicketMarkdown,
} from "@/lib/escalation-engine";
import type { EscalationTicket, PipelineTrace } from "@/lib/types";

interface GeminiDraft {
  title?: string;
  owningPartner?: string;
  ccTeams?: string[];
  rootCause?: string;
  businessImpact?: string;
  actionItems?: string[];
  acceptanceCriteria?: string[];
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
          message:
            "Request body must include a valid { trace } object from /api/pipeline/run.",
        },
        { status: 400 }
      );
    }

    const { trace } = body;
    const origin =
      body.baseUrl ||
      request.headers.get("origin") ||
      `${request.nextUrl.protocol}//${request.nextUrl.host}`;

    const modelName = process.env.GEMINI_MODEL?.trim() || "gemini-2.5-flash";
    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      return NextResponse.json(
        buildDeterministicTicket(
          trace,
          origin,
          "GEMINI_API_KEY not configured — used deterministic escalation template."
        ),
        { status: 200 }
      );
    }

    const failingStage =
      trace.stages.find((s) => s.id === trace.failingStageId) ??
      trace.stages.find((s) => s.status === "failed") ??
      null;

    if (!failingStage) {
      return NextResponse.json(
        buildDeterministicTicket(
          trace,
          origin,
          "Trace is healthy (no failing stage to escalate)."
        ),
        { status: 200 }
      );
    }

    const failingDiffs = trace.tableDiffs.filter((d) => d.verdict === "mismatch");
    const prompt = `You are a Staff Technical Product Manager at an Indian headless D2C men's essentials brand. Generate a concise, evidence-backed partner escalation ticket in STRICT JSON (no markdown fences).

Incident Context:
- Title/Scenario: ${trace.scenarioTitle} (${trace.scenarioId})
- Order ID: ${trace.orderId}
- Amount: ₹${trace.amountInr}
- Affected: ${trace.affectedLabel}
- Severity: ${trace.severity}
- Owning Partner: ${trace.failingOwner ?? failingStage.owner}
- Plain-English Summary: ${trace.plainEnglishSummary}
- Failing Diffs: ${JSON.stringify(failingDiffs)}

Return ONLY valid JSON with these exact keys:
{
  "title": "string",
  "owningPartner": "string",
  "ccTeams": ["string"],
  "rootCause": "string",
  "businessImpact": "string (cite ₹ amount and SQL count)",
  "actionItems": ["string", "string", "string"],
  "acceptanceCriteria": ["string", "string", "string"]
}`;

    const geminiRes = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(modelName)}:generateContent?key=${encodeURIComponent(apiKey)}`,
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
      return NextResponse.json(
        buildDeterministicTicket(
          trace,
          origin,
          `Gemini API (${modelName}) returned HTTP ${geminiRes.status} — used deterministic fallback.`
        ),
        { status: 200 }
      );
    }

    const geminiJson = (await geminiRes.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const rawText = geminiJson.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!rawText) {
      return NextResponse.json(
        buildDeterministicTicket(
          trace,
          origin,
          `Gemini (${modelName}) returned empty content — used deterministic fallback.`
        ),
        { status: 200 }
      );
    }

    const parsed = JSON.parse(rawText) as GeminiDraft;
    const fallback = buildDeterministicTicket(trace, origin);
    const curlCommand = buildCurlCommand(trace, origin);

    const base: Omit<EscalationTicket, "markdown"> = {
      ticketId: fallback.ticketId,
      generatedAt: new Date().toISOString(),
      generatorSource: modelName,
      title: parsed.title || fallback.title,
      severity: trace.severity,
      owningPartner: parsed.owningPartner || fallback.owningPartner,
      ccTeams:
        Array.isArray(parsed.ccTeams) && parsed.ccTeams.length > 0
          ? parsed.ccTeams
          : fallback.ccTeams,
      rootCause: parsed.rootCause || fallback.rootCause,
      businessImpact: parsed.businessImpact || fallback.businessImpact,
      actionItems:
        Array.isArray(parsed.actionItems) && parsed.actionItems.length > 0
          ? parsed.actionItems
          : fallback.actionItems,
      acceptanceCriteria:
        Array.isArray(parsed.acceptanceCriteria) &&
        parsed.acceptanceCriteria.length > 0
          ? parsed.acceptanceCriteria
          : fallback.acceptanceCriteria,
      attachedEvidence: fallback.attachedEvidence,
      curlCommand,
    };

    return NextResponse.json(
      {
        ...base,
        markdown: serializeTicketMarkdown(base),
      },
      { status: 200 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error: "ESCALATION_ERROR",
        message:
          err instanceof Error
            ? err.message
            : "Failed to generate escalation ticket.",
      },
      { status: 500 }
    );
  }
}
