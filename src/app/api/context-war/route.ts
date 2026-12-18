import { NextRequest, NextResponse } from "next/server";

type Decision = "eligible" | "ineligible" | "insufficient_info";

interface InputDocument {
  id: string;
  text?: string;
  content?: string;
  title?: string;
  type?: string;
  date?: string;
  [key: string]: unknown;
}

interface ContextWarRequest {
  case_id?: string;
  caseId?: string;
  question: string;
  documents: InputDocument[];
}

function normalizeDoc(doc: InputDocument) {
  const text = doc.text ?? doc.content ?? JSON.stringify(doc);
  const meta = [doc.title, doc.type, doc.date].filter(Boolean).join(" | ");
  return {
    id: String(doc.id).trim(),
    line: `[${String(doc.id).trim()}]${meta ? ` (${meta})` : ""} ${String(text)}`,
  };
}

function sanitizeResult(
  raw: { decision?: string; evidence?: unknown; reasoning?: string },
  validIds: Set<string>,
  orderedIds: string[]
) {
  const allowedDecisions: Decision[] = ["eligible", "ineligible", "insufficient_info"];
  const decision: Decision = allowedDecisions.includes(raw.decision as Decision)
    ? (raw.decision as Decision)
    : "insufficient_info";

  const seen = new Set<string>();
  const evidence: string[] = [];

  if (Array.isArray(raw.evidence)) {
    for (const item of raw.evidence) {
      const id = String(item).trim();
      if (validIds.has(id) && !seen.has(id)) {
        seen.add(id);
        evidence.push(id);
        if (evidence.length === 5) break;
      }
    }
  }

  // Fallback guarantee: always return at least 1 valid distinct ID if available
  if (evidence.length === 0 && orderedIds.length > 0) {
    evidence.push(orderedIds[0]);
  }

  return {
    decision,
    evidence,
    reasoning: typeof raw.reasoning === "string" ? raw.reasoning : "",
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ContextWarRequest;
    const caseId = body.case_id ?? body.caseId ?? "unknown";
    const question = body.question?.trim();
    const documents = Array.isArray(body.documents) ? body.documents : [];

    if (!question || documents.length === 0) {
      return NextResponse.json(
        { error: "Request must include 'question' and non-empty 'documents' array." },
        { status: 400 }
      );
    }

    const normalized = documents.map(normalizeDoc);
    const validIds = new Set(normalized.map((d) => d.id));
    const orderedIds = normalized.map((d) => d.id);

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: "Server missing GEMINI_API_KEY environment variable." },
        { status: 500 }
      );
    }

    const systemPrompt = `You are a strict campus placement verification engine for the "Context War" benchmark.

RULES (FOLLOW EXACTLY):
1. Determine whether the student qualifies for the drive based ONLY on the provided records.
2. Authority hierarchy:
   - A FINAL policy overrides a DRAFT policy or outdated rule.
   - An OFFICIAL correction/update overrides an earlier record.
   - Ignore misleading, informal, rumor, or unrelated messages.
3. Decision logic:
   - "eligible": ALL required final criteria are clearly proven met by authoritative records.
   - "ineligible": At least ONE required final criterion is clearly proven violated with NO contradicting equal-authority record (a single uncontested disqualifier is enough).
   - "insufficient_info": Required evidence is missing, unverified, or two records of equal authority directly conflict.
4. Evidence minimization (CRITICAL FOR SCORING):
   - Return the SMALLEST set of distinct document IDs that strictly proves your decision.
   - Minimum 1 ID, MAXIMUM 5 IDs.
   - NEVER include draft/superseded policies or unrelated records unless the decision depends on an official correction overriding an earlier record.
   - Every ID MUST come verbatim from the provided records list.

Return ONLY valid JSON matching this exact schema:
{
  "decision": "eligible" | "ineligible" | "insufficient_info",
  "evidence": ["D1", "D3"],
  "reasoning": "One concise sentence explaining the exact proof and why superseded/irrelevant docs were excluded."
}`;

    const userPrompt = `CASE ID: ${caseId}
QUESTION: ${question}

RECORDS:
${normalized.map((d) => d.line).join("\n")}`;

    let geminiRes: Response | null = null;
    for (let attempt = 0; attempt < 3; attempt++) {
      geminiRes = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            system_instruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: "user", parts: [{ text: userPrompt }] }],
            generationConfig: {
              temperature: 0,
              responseMimeType: "application/json",
            },
          }),
        }
      );
      if (geminiRes.ok || ![429, 500, 502, 503, 504].includes(geminiRes.status)) break;
      await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
    }
    if (!geminiRes) {
      return NextResponse.json({ error: "No response from Gemini API" }, { status: 502 });
    }

    if (!geminiRes.ok) {
      const errText = await geminiRes.text();
      return NextResponse.json(
        { error: "Upstream Gemini API error", details: errText },
        { status: 502 }
      );
    }

    const geminiJson = await geminiRes.json();
    const rawText =
      geminiJson?.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";

    let parsed: { decision?: string; evidence?: unknown; reasoning?: string };
    try {
      parsed = JSON.parse(rawText);
    } catch {
      parsed = { decision: "insufficient_info", evidence: [orderedIds[0]] };
    }

    const clean = sanitizeResult(parsed, validIds, orderedIds);

    return NextResponse.json({
      decision: clean.decision,
      evidence: clean.evidence,
      ...(req.headers.get("x-include-reasoning") === "true"
        ? { reasoning: clean.reasoning, case_id: caseId }
        : {}),
    });
  } catch (err) {
    return NextResponse.json(
      { error: "Invalid request payload", details: String(err) },
      { status: 400 }
    );
  }
}



