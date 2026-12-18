"use client";

import { useState } from "react";
import {
  ShieldCheck,
  Play,
  FileText,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Copy,
  Check,
  Sparkles,
  Loader2,
  ChevronRight,
  Code2,
} from "lucide-react";

type Decision = "eligible" | "ineligible" | "insufficient_info";

interface DocRecord {
  id: string;
  title?: string;
  type?: string;
  date?: string;
  text?: string;
  content?: string;
}

interface TestCase {
  id: string;
  label: string;
  question: string;
  expectedDecision: Decision;
  expectedEvidence: string[];
  documents: DocRecord[];
}

const SAMPLE_CASES: TestCase[] = [
  {
    id: "nexa-demo",
    label: "1. Nexa Demo (Draft vs Final)",
    question: "Does Asha qualify for the Nexa campus placement drive?",
    expectedDecision: "eligible",
    expectedEvidence: ["D1", "D3", "D5"],
    documents: [
      { id: "D1", type: "Final Policy", date: "2026-12-10", text: "Nexa final drive policy: Requires CGPA of at least 7.0 and zero active backlogs." },
      { id: "D2", type: "Draft Policy", date: "2026-12-01", text: "DRAFT: Nexa requires CGPA of at least 7.5 and no history of backlogs. Subject to change." },
      { id: "D3", type: "Official Record", date: "2026-12-05", text: "Academic Registrar: Asha holds a verified cumulative GPA (CGPA) of 7.2." },
      { id: "D4", type: "WhatsApp Rumor", date: "2026-12-11", text: "Friend message: I heard Nexa only takes CSE students above 8.0 CGPA this year." },
      { id: "D5", type: "Official Record", date: "2026-12-06", text: "Examination Cell: Asha has zero active backlogs as of the current semester." },
      { id: "D6", type: "Unrelated", date: "2026-11-28", text: "Library notice: Return borrowed books before December 20 to avoid late fees." },
    ],
  },
  {
    id: "correction-reversal",
    label: "2. Official Correction Reversal",
    question: "Is Rohan eligible for the Vertex Cloud Systems drive?",
    expectedDecision: "ineligible",
    expectedEvidence: ["D1", "D4"],
    documents: [
      { id: "D1", type: "Final Policy", date: "2026-12-09", text: "Vertex Cloud Systems final policy: Minimum 7.5 CGPA and zero active backlogs required." },
      { id: "D2", type: "Earlier Record", date: "2026-12-02", text: "Preliminary sheet: Rohan listed with 7.8 CGPA and 0 active backlogs." },
      { id: "D3", type: "Informal Mail", date: "2026-12-04", text: "Student club email: Vertex might relax backlog rules for hackathon winners." },
      { id: "D4", type: "Official Correction", date: "2026-12-12", text: "Registrar Official Correction: Rohan's re-evaluation result updates his status to 1 active backlog in DBMS." },
      { id: "D5", type: "Unrelated", date: "2026-12-08", text: "Hostel circular: Mess timings shifted 30 minutes earlier during exam week." },
    ],
  },
  {
    id: "missing-evidence",
    label: "3. Missing Critical Record",
    question: "Does Meera qualify for the Orion FinTech placement drive?",
    expectedDecision: "insufficient_info",
    expectedEvidence: ["D1", "D2"],
    documents: [
      { id: "D1", type: "Final Policy", date: "2026-12-11", text: "Orion FinTech final policy: Requires CGPA >= 6.8, zero active backlogs, and a valid Python certification." },
      { id: "D2", type: "Official Record", date: "2026-12-07", text: "Academic Registrar: Meera has a CGPA of 8.1 and zero active backlogs. No certification record uploaded yet." },
      { id: "D3", type: "Draft Policy", date: "2026-12-01", text: "DRAFT: Orion FinTech may require CGPA >= 7.0." },
      { id: "D4", type: "Unrelated", date: "2026-12-03", text: "Sports committee: Cricket trials begin Monday at 4:00 PM." },
    ],
  },
];

const DEFAULT_CUSTOM_JSON = JSON.stringify(
  {
    case_id: "custom-judge-test",
    question: "Does Kabir qualify for the Atlas Data drive?",
    documents: [
      { id: "D1", type: "Final Policy", text: "Atlas Data final policy: Requires CGPA >= 7.5 and zero active backlogs." },
      { id: "D2", type: "Official Record", date: "2026-12-12", text: "Registrar Portal: Kabir has CGPA 7.8 and zero active backlogs." },
      { id: "D3", type: "Official Record", date: "2026-12-12", text: "Controller of Exams Sheet: Kabir has 1 active backlog in Networks." },
      { id: "D4", type: "Unrelated", text: "Cafeteria notice: Closed for maintenance on Sunday." },
    ],
  },
  null,
  2
);

function computeScore(
  decision: Decision,
  submitted: string[],
  expectedDecision: Decision,
  expectedEvidence: string[]
) {
  const decisionPts = decision === expectedDecision ? 40 : 0;
  const subSet = new Set(submitted);
  const expSet = new Set(expectedEvidence);
  let matching = 0;
  for (const id of subSet) {
    if (expSet.has(id)) matching++;
  }
  const denom = submitted.length + expectedEvidence.length;
  const evidencePts = denom > 0 ? Math.round((120 * matching) / denom) : 0;
  return { decisionPts, evidencePts, total: decisionPts + evidencePts, matching };
}

export default function ContextWarWorkbench() {
  const [selectedIdx, setSelectedIdx] = useState<number>(0);
  const isCustom = selectedIdx === -1;
  const activeCase = isCustom ? null : SAMPLE_CASES[selectedIdx];

  const [customJson, setCustomJson] = useState(DEFAULT_CUSTOM_JSON);
  const [parsedCustomDocs, setParsedCustomDocs] = useState<DocRecord[]>([]);
  const [parsedCustomQuestion, setParsedCustomQuestion] = useState<string>("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    decision: Decision;
    evidence: string[];
    reasoning?: string;
    latencyMs: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  async function runEvaluation() {
    setLoading(true);
    setError(null);
    const start = performance.now();

    let payload: { case_id?: string; question: string; documents: DocRecord[] };

    if (isCustom) {
      try {
        const parsed = JSON.parse(customJson);
        if (!parsed.question || !Array.isArray(parsed.documents) || parsed.documents.length === 0) {
          setError("Custom JSON must include 'question' and a non-empty 'documents' array.");
          setLoading(false);
          return;
        }
        payload = {
          case_id: parsed.case_id ?? parsed.caseId ?? "custom-case",
          question: String(parsed.question),
          documents: parsed.documents,
        };
        setParsedCustomDocs(parsed.documents);
        setParsedCustomQuestion(String(parsed.question));
      } catch {
        setError("Invalid JSON syntax. Please check commas, quotes, and brackets.");
        setLoading(false);
        return;
      }
    } else if (activeCase) {
      payload = {
        case_id: activeCase.id,
        question: activeCase.question,
        documents: activeCase.documents,
      };
    } else {
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/context-war", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-include-reasoning": "true",
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "API returned an error.");
        setResult(null);
      } else {
        setResult({
          decision: data.decision,
          evidence: data.evidence || [],
          reasoning: data.reasoning || "",
          latencyMs: Math.round(performance.now() - start),
        });
      }
    } catch (err) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }

  function copyJson() {
    if (!result) return;
    navigator.clipboard.writeText(
      JSON.stringify({ decision: result.decision, evidence: result.evidence }, null, 2)
    );
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  const displayedDocs = isCustom ? parsedCustomDocs : activeCase?.documents ?? [];
  const score =
    result && activeCase
      ? computeScore(
          result.decision,
          result.evidence,
          activeCase.expectedDecision,
          activeCase.expectedEvidence
        )
      : null;

  const badgeStyles: Record<Decision, string> = {
    eligible: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
    ineligible: "bg-rose-500/15 text-rose-400 border-rose-500/30",
    insufficient_info: "bg-amber-500/15 text-amber-400 border-amber-500/30",
  };

  return (
    <div className="min-h-screen bg-[#09090B] text-[#FAFAFA] font-sans selection:bg-blue-500/30">
      <header className="border-b border-[#27272A] bg-[#09090B]/90 backdrop-blur sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-lg bg-blue-500/15 border border-blue-500/30 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h1 className="text-sm font-semibold tracking-tight flex items-center gap-2">
                PocketPulse AI
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#18181B] border border-[#27272A] text-[#A1A1AA]">
                  Context War
                </span>
              </h1>
              <p className="text-xs text-[#A1A1AA]">
                POST <span className="font-mono text-blue-400">/api/context-war</span> · Minimal Evidence Verification Engine
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1.5 rounded-full">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            LIVE API READY
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-8 space-y-6">
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-[#111113] border border-[#27272A] rounded-xl p-4">
          <div className="flex flex-wrap gap-2">
            {SAMPLE_CASES.map((tc, idx) => (
              <button
                key={tc.id}
                onClick={() => {
                  setSelectedIdx(idx);
                  setResult(null);
                  setError(null);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition border cursor-pointer ${
                  idx === selectedIdx
                    ? "bg-blue-500/15 text-blue-300 border-blue-500/40"
                    : "bg-[#18181B] text-[#A1A1AA] border-[#27272A] hover:text-white hover:border-[#3F3F46]"
                }`}
              >
                {tc.label}
              </button>
            ))}
            <button
              onClick={() => {
                setSelectedIdx(-1);
                setResult(null);
                setError(null);
              }}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition border inline-flex items-center gap-1.5 cursor-pointer ${
                isCustom
                  ? "bg-purple-500/15 text-purple-300 border-purple-500/40"
                  : "bg-[#18181B] text-[#A1A1AA] border-[#27272A] hover:text-white hover:border-[#3F3F46]"
              }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              Custom JSON
            </button>
          </div>

          <button
            onClick={runEvaluation}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-medium transition shadow-lg shadow-blue-900/20 cursor-pointer whitespace-nowrap shrink-0"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Verifying...
              </>
            ) : (
              <>
                <Play className="w-4 h-4" />
                Run /api/context-war
              </>
            )}
          </button>
        </section>

        {!isCustom && activeCase && (
          <div className="bg-[#111113] border border-[#27272A] rounded-xl p-5 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-[#A1A1AA]">
                Case Question · {activeCase.id}
              </p>
              <p className="text-base font-medium text-white mt-1">{activeCase.question}</p>
            </div>
          </div>
        )}

        {isCustom && parsedCustomQuestion && (
          <div className="bg-[#111113] border border-purple-500/30 rounded-xl p-5 flex items-start gap-3">
            <Code2 className="w-5 h-5 text-purple-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-[11px] font-mono uppercase tracking-wider text-purple-300">
                Custom Packet Question
              </p>
              <p className="text-base font-medium text-white mt-1">{parsedCustomQuestion}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-3">
            {isCustom && (
              <div className="space-y-2 mb-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-mono uppercase tracking-wider text-[#A1A1AA] flex items-center gap-2">
                    <Code2 className="w-4 h-4 text-purple-400" />
                    Paste Any Context War JSON Payload
                  </h2>
                  <span className="text-[11px] font-mono text-[#71717A]">
                    Supports 30+ document packets
                  </span>
                </div>
                <textarea
                  value={customJson}
                  onChange={(e) => setCustomJson(e.target.value)}
                  rows={12}
                  spellCheck={false}
                  className="w-full rounded-xl bg-[#111113] border border-[#27272A] focus:border-purple-500/50 focus:outline-none p-4 font-mono text-xs text-[#E4E4E7] leading-relaxed"
                />
              </div>
            )}

            {displayedDocs.length > 0 && (
              <>
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-mono uppercase tracking-wider text-[#A1A1AA] flex items-center gap-2">
                    <FileText className="w-4 h-4" />
                    Document Packet ({displayedDocs.length} records)
                  </h2>
                  <span className="text-xs text-[#71717A]">Max 5 distinct citations allowed</span>
                </div>

                <div className="space-y-2.5">
                  {displayedDocs.map((doc) => {
                    const isCited = result?.evidence.includes(String(doc.id));
                    return (
                      <div
                        key={doc.id}
                        className={`rounded-xl border p-4 transition ${
                          isCited
                            ? "bg-emerald-500/10 border-emerald-500/40 ring-1 ring-emerald-500/20"
                            : "bg-[#111113] border-[#27272A]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1.5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-mono text-xs font-semibold px-2 py-0.5 rounded border ${
                                isCited
                                  ? "bg-emerald-500/20 text-emerald-300 border-emerald-500/40"
                                  : "bg-[#18181B] text-[#E4E4E7] border-[#27272A]"
                              }`}
                            >
                              {doc.id}
                            </span>
                            {doc.type && (
                              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#18181B] text-[#A1A1AA] border border-[#27272A]">
                                {doc.type}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            {doc.date && (
                              <span className="text-[11px] font-mono text-[#71717A]">{doc.date}</span>
                            )}
                            {isCited && (
                              <span className="text-[11px] font-mono text-emerald-400 flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" /> CITED
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="text-sm text-[#D4D4D8] leading-relaxed">
                          {doc.text ?? doc.content ?? JSON.stringify(doc)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>

          <div className="lg:col-span-5 space-y-4">
            <h2 className="text-xs font-mono uppercase tracking-wider text-[#A1A1AA] flex items-center gap-2">
              <ChevronRight className="w-4 h-4" />
              API Verification Output
            </h2>

            {error && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300 flex items-start gap-2.5">
                <XCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <p className="font-medium">Request Failed</p>
                  <p className="text-xs text-rose-200/80 mt-1">{error}</p>
                </div>
              </div>
            )}

            {!result && !error && (
              <div className="rounded-xl border border-dashed border-[#27272A] bg-[#111113]/50 p-10 text-center">
                <AlertTriangle className="w-8 h-8 text-[#52525B] mx-auto mb-3" />
                <p className="text-sm text-[#A1A1AA]">
                  Click <span className="text-white font-medium">Run /api/context-war</span> to execute live Gemini verification and highlight minimal proof citations.
                </p>
              </div>
            )}

            {result && (
              <div className="space-y-4">
                <div className="rounded-xl border border-[#27272A] bg-[#111113] p-5 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-[#A1A1AA]">DECISION</span>
                    <span className="text-xs font-mono text-[#71717A]">{result.latencyMs} ms</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-mono font-semibold border uppercase tracking-wide ${badgeStyles[result.decision]}`}
                    >
                      {result.decision}
                    </span>
                  </div>

                  <div>
                    <p className="text-xs font-mono text-[#A1A1AA] mb-2">
                      MINIMAL EVIDENCE ({result.evidence.length}/5 IDs)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {result.evidence.map((id) => (
                        <span
                          key={id}
                          className="font-mono text-sm font-semibold px-3 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30"
                        >
                          {id}
                        </span>
                      ))}
                    </div>
                  </div>

                  {result.reasoning && (
                    <div className="pt-3 border-t border-[#27272A]">
                      <p className="text-xs font-mono text-[#A1A1AA] mb-1">AUDIT REASONING</p>
                      <p className="text-sm text-[#D4D4D8] leading-relaxed">{result.reasoning}</p>
                    </div>
                  )}
                </div>

                {score && activeCase && (
                  <div className="rounded-xl border border-[#27272A] bg-[#111113] p-5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-[#A1A1AA]">
                        BENCHMARK SCORE ESTIMATE
                      </span>
                      <span className="font-mono text-xl font-bold text-white">
                        {score.total}
                        <span className="text-xs text-[#71717A] font-normal"> / 100</span>
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs font-mono">
                      <div className="p-3 rounded-lg bg-[#18181B] border border-[#27272A]">
                        <p className="text-[#A1A1AA]">Decision (40)</p>
                        <p className="text-lg font-semibold text-white mt-0.5">{score.decisionPts}</p>
                      </div>
                      <div className="p-3 rounded-lg bg-[#18181B] border border-[#27272A]">
                        <p className="text-[#A1A1AA]">Evidence (60)</p>
                        <p className="text-lg font-semibold text-emerald-400 mt-0.5">{score.evidencePts}</p>
                      </div>
                    </div>
                    <p className="text-[11px] font-mono text-[#71717A]">
                      Expected: {activeCase.expectedDecision} · [{activeCase.expectedEvidence.join(", ")}]
                    </p>
                  </div>
                )}

                <div className="rounded-xl border border-[#27272A] bg-[#111113] overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#27272A] bg-[#18181B]/60">
                    <span className="text-xs font-mono text-[#A1A1AA]">Exact API JSON Response</span>
                    <button
                      onClick={copyJson}
                      className="text-xs font-mono text-blue-400 hover:text-blue-300 flex items-center gap-1 cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? "Copied" : "Copy"}
                    </button>
                  </div>
                  <pre className="p-4 text-xs font-mono text-emerald-300 overflow-x-auto">
                    {JSON.stringify(
                      { decision: result.decision, evidence: result.evidence },
                      null,
                      2
                    )}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

